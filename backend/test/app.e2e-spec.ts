import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { GameStatus } from '../src/common/enums/game-status.enum';
import { Game } from '../src/modules/games/entities/game.entity';
import { SteamService } from '../src/modules/steam/steam.service';
import { User } from '../src/modules/users/entities/user.entity';

describe('GameVault API (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const runId = Date.now();
  const steamAppId = 900000 + (runId % 100000);
  const fakeSteamId = `7656119${String(runId).slice(-10)}`;

  const userA = {
    name: 'Tester A',
    email: `e2e.a.${runId}@gamevault.dev`,
    password: 'Password123',
  };

  const userB = {
    name: 'Tester B',
    email: `e2e.b.${runId}@gamevault.dev`,
    password: 'Password123',
  };

  let tokenA = '';
  let tokenB = '';
  let syncedEntryId = '';
  let manualEntryId = '';
  const createdGameIds: string[] = [];

  let currentSteamPlaytime = 120;

  const mockSteamService = {
    resolveSteamId: jest.fn(() => Promise.resolve(fakeSteamId)),
    getPlayerSummary: jest.fn((steamId: string) =>
      Promise.resolve({
        steamId,
        personaName: 'TesterSteam',
        avatarUrl: 'https://avatars.steamstatic.com/e2e.jpg',
        profileUrl: `https://steamcommunity.com/profiles/${steamId}`,
        communityVisibilityState: 3,
      }),
    ),
    getOwnedGames: jest.fn(() =>
      Promise.resolve([
        {
          appId: steamAppId,
          title: `E2E Steam Game ${runId}`,
          playtimeMinutes: currentSteamPlaytime,
          coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamAppId}/header.jpg`,
          iconUrl: null,
        },
      ]),
    ),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SteamService)
      .useValue(mockSteamService)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource
        .createQueryBuilder()
        .delete()
        .from(User)
        .where('email IN (:...emails)', {
          emails: [userA.email, userB.email],
        })
        .execute();

      if (createdGameIds.length > 0) {
        await dataSource
          .createQueryBuilder()
          .delete()
          .from(Game)
          .where('id IN (:...ids)', { ids: createdGameIds })
          .execute();
      }
    }

    if (app) {
      await app.close();
    }
  });

  it('GET /api/health deve retornar status ok e database up', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('up');
  });

  describe('Autenticação e Usuários', () => {
    it('POST /api/auth/register deve validar DTO, criar usuários e bloquear duplicados', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Short', email: 'invalid-email', password: '123' })
        .expect(400);

      const resA = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(userA)
        .expect(201);

      expect(resA.body.accessToken).toBeDefined();
      expect(resA.body.user.email).toBe(userA.email);
      tokenA = resA.body.accessToken;

      const resB = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(userB)
        .expect(201);
      tokenB = resB.body.accessToken;

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(userA)
        .expect(409);
    });

    it('POST /api/auth/login deve autenticar e rejeitar senha incorreta', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: userA.email, password: 'WrongPassword' })
        .expect(401);

      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: userA.email, password: userA.password })
        .expect(200);

      expect(res.body.accessToken).toBeDefined();
    });

    it('GET /api/users/me deve exigir JWT e retornar perfil autenticado', async () => {
      await request(app.getHttpServer()).get('/api/users/me').expect(401);

      const res = await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);

      expect(res.body.email).toBe(userA.email);
    });

    it('PATCH /api/users/me/steam deve vincular perfil Steam', async () => {
      const res = await request(app.getHttpServer())
        .patch('/api/users/me/steam')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ steamInput: fakeSteamId })
        .expect(200);

      expect(res.body.steamId).toBe(fakeSteamId);
      expect(res.body.steamPersonaName).toBe('TesterSteam');
    });
  });

  describe('Biblioteca, Steam Sync, Criação Manual e Reviews', () => {
    it('POST /api/library/sync deve importar jogos da Steam para a biblioteca', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/library/sync')
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);

      expect(res.body.imported).toBe(1);
      expect(res.body.updated).toBe(0);
      expect(res.body.total).toBe(1);
    });

    it('POST /api/library/manual deve validar nota (1-5) e criar jogo manual', async () => {
      await request(app.getHttpServer())
        .post('/api/library/manual')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: `Manual Invalid Rating ${runId}`,
          rating: 6,
        })
        .expect(400);

      const res = await request(app.getHttpServer())
        .post('/api/library/manual')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          title: `Chrono Trigger E2E ${runId}`,
          status: GameStatus.PLAYING,
          rating: 4,
          review: 'Excelente RPG',
          playtimeMinutes: 90,
        })
        .expect(201);

      manualEntryId = res.body.id;
      createdGameIds.push(res.body.game.id);
      expect(res.body.status).toBe(GameStatus.PLAYING);
      expect(res.body.rating).toBe(4);
    });

    it('GET /api/library deve listar com filtros e resumo por status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/library')
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);

      expect(res.body.summary).toEqual({
        totalGames: 2,
        backlog: 1,
        playing: 1,
        completed: 0,
        dropped: 0,
      });

      const steamItem = res.body.items.find(
        (item: any) => item.game.steamAppId === steamAppId,
      );
      expect(steamItem).toBeDefined();
      syncedEntryId = steamItem.id;
      createdGameIds.push(steamItem.game.id);

      const filtered = await request(app.getHttpServer())
        .get('/api/library')
        .query({ status: GameStatus.PLAYING, minRating: 4 })
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);

      expect(filtered.body.items).toHaveLength(1);
      expect(filtered.body.items[0].id).toBe(manualEntryId);
    });

    it('PATCH /api/library/:id deve atualizar status/estrelas/review e isolar outros usuários', async () => {
      // Usuário B não pode editar entrada do Usuário A
      await request(app.getHttpServer())
        .patch(`/api/library/${syncedEntryId}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ status: GameStatus.DROPPED })
        .expect(404);

      const res = await request(app.getHttpServer())
        .patch(`/api/library/${syncedEntryId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          status: GameStatus.COMPLETED,
          rating: 5,
          review: 'Zerado com sucesso!',
        })
        .expect(200);

      expect(res.body.status).toBe(GameStatus.COMPLETED);
      expect(res.body.rating).toBe(5);
      expect(res.body.review).toBe('Zerado com sucesso!');
    });

    it('POST /api/library/sync (re-sync) deve atualizar playtime preservando status/nota/review', async () => {
      currentSteamPlaytime = 450;

      const syncRes = await request(app.getHttpServer())
        .post('/api/library/sync')
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);

      expect(syncRes.body.imported).toBe(0);
      expect(syncRes.body.updated).toBe(1);

      const entryRes = await request(app.getHttpServer())
        .get(`/api/library/${syncedEntryId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);

      expect(entryRes.body.playtimeMinutes).toBe(450);
      expect(entryRes.body.status).toBe(GameStatus.COMPLETED);
      expect(entryRes.body.rating).toBe(5);
      expect(entryRes.body.review).toBe('Zerado com sucesso!');
    });

    it('DELETE /api/library/:id deve remover entrada da biblioteca', async () => {
      await request(app.getHttpServer())
        .delete(`/api/library/${manualEntryId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/library/${manualEntryId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(404);
    });
  });
});
