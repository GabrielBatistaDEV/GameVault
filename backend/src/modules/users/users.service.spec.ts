import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SteamService } from '../steam/steam.service';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let usersRepository: jest.Mocked<Repository<User>>;
  let steamService: jest.Mocked<SteamService>;

  const makeUser = (overrides: Partial<User> = {}): User =>
    ({
      id: 'user-1',
      name: 'Gabriel',
      email: 'gabriel@gamevault.dev',
      passwordHash: 'hashed',
      steamId: null,
      steamPersonaName: null,
      steamAvatarUrl: null,
      userGames: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    }) as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn((data) => data),
            save: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: SteamService,
          useValue: {
            resolveSteamId: jest.fn(),
            getPlayerSummary: jest.fn(),
          },
        },
      ],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
    usersRepository = module.get(getRepositoryToken(User));
    steamService = module.get(SteamService);
  });

  describe('create', () => {
    it('deve criar usuário normalizando e-mail para minúsculas', async () => {
      const savedUser = makeUser({ email: 'gabriel@gamevault.dev' });
      usersRepository.findOne
        .mockResolvedValueOnce(null) // check duplicate
        .mockResolvedValueOnce(savedUser); // findByIdOrFail
      usersRepository.save.mockResolvedValue(savedUser);

      const result = await usersService.create({
        name: 'Gabriel',
        email: 'Gabriel@GameVault.dev',
        passwordHash: 'hashed',
      });

      expect(usersRepository.create).toHaveBeenCalledWith({
        name: 'Gabriel',
        email: 'gabriel@gamevault.dev',
        passwordHash: 'hashed',
      });
      expect(result).toEqual(savedUser);
    });

    it('deve lançar ConflictException quando e-mail já estiver em uso', async () => {
      usersRepository.findOne.mockResolvedValueOnce(makeUser());

      await expect(
        usersService.create({
          name: 'Outro',
          email: 'gabriel@gamevault.dev',
          passwordHash: 'hashed',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findByIdOrFail', () => {
    it('deve lançar NotFoundException se usuário não existir', async () => {
      usersRepository.findOne.mockResolvedValue(null);

      await expect(usersService.findByIdOrFail('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('linkSteamProfile', () => {
    it('deve resolver SteamID, buscar resumo e salvar no usuário', async () => {
      const user = makeUser();
      usersRepository.findOne
        .mockResolvedValueOnce(user) // findByIdOrFail
        .mockResolvedValueOnce(null); // steamId owner check

      steamService.resolveSteamId.mockResolvedValue('76561198000000000');
      steamService.getPlayerSummary.mockResolvedValue({
        steamId: '76561198000000000',
        personaName: 'GabrielDEV',
        avatarUrl: 'https://avatars.steamstatic.com/avatar.jpg',
        profileUrl: 'https://steamcommunity.com/id/gabrieldev',
        communityVisibilityState: 3,
      });
      usersRepository.save.mockImplementation(async (u) => u as User);

      const result = await usersService.linkSteamProfile(
        'user-1',
        'gabrieldev',
      );

      expect(result.steamId).toBe('76561198000000000');
      expect(result.steamPersonaName).toBe('GabrielDEV');
      expect(result.steamAvatarUrl).toBe(
        'https://avatars.steamstatic.com/avatar.jpg',
      );
    });

    it('deve lançar ConflictException se a conta Steam já pertencer a outro usuário', async () => {
      const user = makeUser({ id: 'user-1' });
      const anotherUser = makeUser({
        id: 'user-2',
        steamId: '76561198000000000',
      });

      usersRepository.findOne
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(anotherUser);
      steamService.resolveSteamId.mockResolvedValue('76561198000000000');

      await expect(
        usersService.linkSteamProfile('user-1', '76561198000000000'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('unlinkSteamProfile', () => {
    it('deve limpar os metadados Steam do usuário', async () => {
      const linkedUser = makeUser({
        steamId: '76561198000000000',
        steamPersonaName: 'GabrielDEV',
        steamAvatarUrl: 'https://avatars.steamstatic.com/avatar.jpg',
      });
      usersRepository.findOne.mockResolvedValue(linkedUser);
      usersRepository.save.mockImplementation(async (u) => u as User);

      const result = await usersService.unlinkSteamProfile('user-1');

      expect(result.steamId).toBeNull();
      expect(result.steamPersonaName).toBeNull();
      expect(result.steamAvatarUrl).toBeNull();
    });
  });
});
