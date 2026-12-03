import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Game } from './entities/game.entity';
import { GamesService } from './games.service';

describe('GamesService', () => {
  let gamesService: GamesService;
  let gamesRepository: jest.Mocked<Repository<Game>>;

  const makeGame = (overrides: Partial<Game> = {}): Game =>
    ({
      id: 'game-uuid-1',
      steamAppId: 367520,
      title: 'Hollow Knight',
      coverUrl: 'https://example.com/cover.jpg',
      iconUrl: null,
      isManual: false,
      userGames: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    }) as Game;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamesService,
        {
          provide: getRepositoryToken(Game),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn((data) => data),
            save: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
      ],
    }).compile();

    gamesService = module.get<GamesService>(GamesService);
    gamesRepository = module.get(getRepositoryToken(Game));
  });

  describe('createManual', () => {
    it('deve criar jogo manual com sucesso', async () => {
      gamesRepository.findOne.mockResolvedValue(null);
      gamesRepository.save.mockImplementation(async (g) => g as Game);

      const result = await gamesService.createManual({
        title: '  Chrono Trigger  ',
        steamAppId: 613830,
      });

      expect(result.title).toBe('Chrono Trigger');
      expect(result.steamAppId).toBe(613830);
      expect(result.isManual).toBe(true);
    });

    it('deve lançar ConflictException se steamAppId já estiver cadastrado', async () => {
      gamesRepository.findOne.mockResolvedValue(makeGame());

      await expect(
        gamesService.createManual({
          title: 'Hollow Knight',
          steamAppId: 367520,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findByIdOrFail', () => {
    it('deve lançar NotFoundException quando jogo não existir', async () => {
      gamesRepository.findOne.mockResolvedValue(null);

      await expect(gamesService.findByIdOrFail('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('upsertSteamGame', () => {
    it('deve criar novo jogo quando ainda não existir no catálogo', async () => {
      gamesRepository.findOne.mockResolvedValue(null);
      gamesRepository.save.mockImplementation(async (g) => g as Game);

      const result = await gamesService.upsertSteamGame({
        appId: 1245620,
        title: 'Elden Ring',
        playtimeMinutes: 100,
        coverUrl: 'https://example.com/elden.jpg',
        iconUrl: 'https://example.com/icon.jpg',
      });

      expect(gamesRepository.create).toHaveBeenCalledWith({
        steamAppId: 1245620,
        title: 'Elden Ring',
        coverUrl: 'https://example.com/elden.jpg',
        iconUrl: 'https://example.com/icon.jpg',
        isManual: false,
      });
      expect(result.title).toBe('Elden Ring');
    });

    it('deve atualizar metadados se jogo existente na Steam tiver título ou capa alterados', async () => {
      const existing = makeGame({
        steamAppId: 1245620,
        title: 'Old Title',
        coverUrl: 'https://old.jpg',
      });
      gamesRepository.findOne.mockResolvedValue(existing);
      gamesRepository.save.mockImplementation(async (g) => g as Game);

      const result = await gamesService.upsertSteamGame({
        appId: 1245620,
        title: 'Elden Ring',
        playtimeMinutes: 100,
        coverUrl: 'https://new.jpg',
        iconUrl: null,
      });

      expect(gamesRepository.save).toHaveBeenCalled();
      expect(result.title).toBe('Elden Ring');
      expect(result.coverUrl).toBe('https://new.jpg');
    });

    it('não deve salvar novamente se metadados forem idênticos', async () => {
      const existing = makeGame({
        steamAppId: 1245620,
        title: 'Elden Ring',
        coverUrl: 'https://new.jpg',
        iconUrl: 'https://icon.jpg',
      });
      gamesRepository.findOne.mockResolvedValue(existing);

      const result = await gamesService.upsertSteamGame({
        appId: 1245620,
        title: 'Elden Ring',
        playtimeMinutes: 200,
        coverUrl: 'https://new.jpg',
        iconUrl: 'https://icon.jpg',
      });

      expect(gamesRepository.save).not.toHaveBeenCalled();
      expect(result).toBe(existing);
    });
  });

  describe('upsertSteamGames', () => {
    it('deve fazer upsert em lote criando novos e atualizando existentes', async () => {
      const existing = makeGame({
        id: 'game-existing',
        steamAppId: 1245620,
        title: 'Old Elden',
        coverUrl: 'https://old.jpg',
      });
      gamesRepository.find.mockResolvedValue([existing]);
      gamesRepository.save.mockImplementation(async (items: any) =>
        items.map((item: any, idx: number) => ({
          id: item.id ?? `new-${idx}`,
          ...item,
        })),
      );

      const map = await gamesService.upsertSteamGames([
        {
          appId: 1245620,
          title: 'Elden Ring',
          playtimeMinutes: 100,
          coverUrl: 'https://new.jpg',
          iconUrl: null,
        },
        {
          appId: 367520,
          title: 'Hollow Knight',
          playtimeMinutes: 50,
          coverUrl: 'https://hk.jpg',
          iconUrl: null,
        },
      ]);

      expect(map.size).toBe(2);
      expect(map.get(1245620)?.title).toBe('Elden Ring');
      expect(map.get(367520)?.title).toBe('Hollow Knight');
      expect(gamesRepository.save).toHaveBeenCalledTimes(1);
    });
  });
});
