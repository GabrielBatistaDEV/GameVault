import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameStatus } from '../../common/enums/game-status.enum';
import { LibrarySortBy } from './dto/library-query.dto';
import { Game } from '../games/entities/game.entity';
import { GamesService } from '../games/games.service';
import { SteamService } from '../steam/steam.service';
import { UsersService } from '../users/users.service';
import { UserGame } from './entities/user-game.entity';
import { LibraryService } from './library.service';

describe('LibraryService', () => {
  let libraryService: LibraryService;
  let userGamesRepository: jest.Mocked<Repository<UserGame>>;
  let usersService: jest.Mocked<UsersService>;
  let gamesService: jest.Mocked<GamesService>;
  let steamService: jest.Mocked<SteamService>;

  const makeGame = (id = 'game-1', title = 'Elden Ring'): Game =>
    ({
      id,
      steamAppId: 1245620,
      title,
      coverUrl: 'https://example.com/cover.jpg',
      iconUrl: null,
      isManual: false,
      userGames: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    }) as Game;

  const makeEntry = (overrides: Partial<UserGame> = {}): UserGame =>
    ({
      id: 'entry-1',
      userId: 'user-1',
      gameId: 'game-1',
      game: makeGame(),
      status: GameStatus.BACKLOG,
      playtimeMinutes: 100,
      rating: null,
      review: null,
      lastSyncedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    }) as UserGame;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LibraryService,
        {
          provide: getRepositoryToken(UserGame),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn((data) => data),
            save: jest.fn(),
            remove: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findByIdOrFail: jest.fn(),
          },
        },
        {
          provide: GamesService,
          useValue: {
            upsertSteamGame: jest.fn(),
            upsertSteamGames: jest.fn(),
            findByIdOrFail: jest.fn(),
            findBySteamAppId: jest.fn(),
            createManual: jest.fn(),
          },
        },
        {
          provide: SteamService,
          useValue: {
            getOwnedGames: jest.fn(),
          },
        },
      ],
    }).compile();

    libraryService = module.get<LibraryService>(LibraryService);
    userGamesRepository = module.get(getRepositoryToken(UserGame));
    usersService = module.get(UsersService);
    gamesService = module.get(GamesService);
    steamService = module.get(SteamService);
  });

  describe('syncSteamLibrary', () => {
    it('deve lançar BadRequestException se usuário não tiver conta Steam vinculada', async () => {
      usersService.findByIdOrFail.mockResolvedValue({
        id: 'user-1',
        steamId: null,
      } as any);

      await expect(libraryService.syncSteamLibrary('user-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('deve retornar zeros quando a biblioteca Steam estiver vazia', async () => {
      usersService.findByIdOrFail.mockResolvedValue({
        id: 'user-1',
        steamId: '76561198000000000',
      } as any);
      steamService.getOwnedGames.mockResolvedValue([]);

      const result = await libraryService.syncSteamLibrary('user-1');

      expect(result.imported).toBe(0);
      expect(result.updated).toBe(0);
      expect(result.total).toBe(0);
      expect(gamesService.upsertSteamGames).not.toHaveBeenCalled();
    });

    it('deve importar novos jogos como BACKLOG e atualizar tempo jogado preservando status/nota/review existentes', async () => {
      usersService.findByIdOrFail.mockResolvedValue({
        id: 'user-1',
        steamId: '76561198000000000',
      } as any);

      steamService.getOwnedGames.mockResolvedValue([
        {
          appId: 1245620,
          title: 'Elden Ring',
          playtimeMinutes: 1500,
          coverUrl: 'https://cover1.jpg',
          iconUrl: null,
        },
        {
          appId: 367520,
          title: 'Hollow Knight',
          playtimeMinutes: 300,
          coverUrl: 'https://cover2.jpg',
          iconUrl: null,
        },
      ]);

      const eldenGame = makeGame('game-1', 'Elden Ring');
      const hollowGame = makeGame('game-2', 'Hollow Knight');
      gamesService.upsertSteamGames.mockResolvedValue(
        new Map<number, Game>([
          [1245620, eldenGame],
          [367520, hollowGame],
        ]),
      );

      const existingEntry = makeEntry({
        id: 'entry-1',
        gameId: 'game-1',
        status: GameStatus.COMPLETED,
        rating: 5,
        review: 'Obra-prima',
        playtimeMinutes: 1200,
      });

      userGamesRepository.find.mockResolvedValueOnce([existingEntry]);
      userGamesRepository.save.mockImplementation(async (e) => e as UserGame);

      const result = await libraryService.syncSteamLibrary('user-1');

      expect(result.imported).toBe(1);
      expect(result.updated).toBe(1);
      expect(result.total).toBe(2);
      expect(userGamesRepository.save).toHaveBeenCalledTimes(1);

      // Garante preservação das escolhas pessoais do jogador
      expect(existingEntry.playtimeMinutes).toBe(1500);
      expect(existingEntry.status).toBe(GameStatus.COMPLETED);
      expect(existingEntry.rating).toBe(5);
      expect(existingEntry.review).toBe('Obra-prima');
    });
  });

  describe('addManualGame', () => {
    it('deve adicionar jogo manual na biblioteca com status, estrelas e review', async () => {
      const createdGame = makeGame('game-manual-1', 'Chrono Trigger');
      gamesService.findBySteamAppId.mockResolvedValue(null);
      gamesService.createManual.mockResolvedValue(createdGame);

      const savedEntry = makeEntry({
        id: 'entry-manual-1',
        gameId: 'game-manual-1',
        game: createdGame,
        status: GameStatus.PLAYING,
        rating: 5,
        review: 'Fantástico!',
      });

      userGamesRepository.findOne
        .mockResolvedValueOnce(null) // duplicate check
        .mockResolvedValueOnce(savedEntry); // findOneForUser
      userGamesRepository.save.mockResolvedValue(savedEntry);

      const result = await libraryService.addManualGame('user-1', {
        title: 'Chrono Trigger',
        status: GameStatus.PLAYING,
        rating: 5,
        review: '  Fantástico!  ',
      });

      expect(result.status).toBe(GameStatus.PLAYING);
      expect(result.rating).toBe(5);
      expect(result.review).toBe('Fantástico!');
    });

    it('deve lançar ConflictException se o jogo já estiver na biblioteca do usuário', async () => {
      const existingGame = makeGame('game-1', 'Elden Ring');
      gamesService.findByIdOrFail.mockResolvedValue(existingGame);
      userGamesRepository.findOne.mockResolvedValue(makeEntry());

      await expect(
        libraryService.addManualGame('user-1', { gameId: 'game-1' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateEntry', () => {
    it('deve atualizar status, estrelas (1-5) e review', async () => {
      const entry = makeEntry();
      userGamesRepository.findOne
        .mockResolvedValueOnce(entry)
        .mockResolvedValueOnce({
          ...entry,
          status: GameStatus.DROPPED,
          rating: 2,
          review: 'Não curti o ritmo.',
        } as UserGame);
      userGamesRepository.save.mockImplementation(async (e) => e as UserGame);

      const updated = await libraryService.updateEntry('user-1', 'entry-1', {
        status: GameStatus.DROPPED,
        rating: 2,
        review: '  Não curti o ritmo. ',
      });

      expect(updated.status).toBe(GameStatus.DROPPED);
      expect(updated.rating).toBe(2);
      expect(updated.review).toBe('Não curti o ritmo.');
    });

    it('deve lançar NotFoundException se a entrada não existir ou pertencer a outro usuário', async () => {
      userGamesRepository.findOne.mockResolvedValue(null);

      await expect(
        libraryService.updateEntry('user-1', 'entry-999', {
          status: GameStatus.COMPLETED,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeEntry', () => {
    it('deve remover jogo da biblioteca pessoal', async () => {
      const entry = makeEntry();
      userGamesRepository.findOne.mockResolvedValue(entry);

      await libraryService.removeEntry('user-1', 'entry-1');

      expect(userGamesRepository.remove).toHaveBeenCalledWith(entry);
    });
  });

  describe('findAllForUser', () => {
    it('deve retornar lista paginada e resumo de contagens por status', async () => {
      const listQb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[makeEntry()], 1]),
      };

      const summaryQb = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          { status: GameStatus.BACKLOG, count: '3' },
          { status: GameStatus.PLAYING, count: '2' },
          { status: GameStatus.COMPLETED, count: '4' },
          { status: GameStatus.DROPPED, count: '1' },
        ]),
      };

      userGamesRepository.createQueryBuilder
        .mockReturnValueOnce(listQb as any)
        .mockReturnValueOnce(summaryQb as any);

      const result = await libraryService.findAllForUser('user-1', {
        status: GameStatus.BACKLOG,
        search: 'Elden',
        minRating: 4,
        page: 1,
        limit: 10,
      });

      expect(result.items).toHaveLength(1);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
      expect(result.summary).toEqual({
        totalGames: 10,
        backlog: 3,
        playing: 2,
        completed: 4,
        dropped: 1,
      });
    });

    it('deve ordenar por playtimeMinutes DESC quando sortBy for PLAYTIME_DESC', async () => {
      const listQb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      const summaryQb = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      };

      userGamesRepository.createQueryBuilder
        .mockReturnValueOnce(listQb as any)
        .mockReturnValueOnce(summaryQb as any);

      await libraryService.findAllForUser('user-1', {
        sortBy: LibrarySortBy.PLAYTIME_DESC,
      });

      expect(listQb.orderBy).toHaveBeenCalledWith(
        'userGame.playtimeMinutes',
        'DESC',
      );
      expect(listQb.addOrderBy).toHaveBeenCalledWith('game.title', 'ASC');
    });
  });
});
