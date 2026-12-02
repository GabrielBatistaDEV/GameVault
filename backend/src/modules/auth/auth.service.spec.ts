import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  const mockUser = {
    id: 'user-uuid-1',
    name: 'Gabriel Batista',
    email: 'gabriel@gamevault.dev',
    steamId: null,
    steamPersonaName: null,
    steamAvatarUrl: null,
    userGames: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            create: jest.fn(),
            findByEmailWithPassword: jest.fn(),
            findByIdOrFail: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
          },
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
  });

  describe('register', () => {
    it('deve criptografar a senha, criar o usuário e retornar accessToken', async () => {
      usersService.create.mockResolvedValue(mockUser);

      const result = await authService.register({
        name: '  Gabriel Batista  ',
        email: '  gabriel@gamevault.dev  ',
        password: 'Password123',
      });

      expect(usersService.create).toHaveBeenCalledWith({
        name: 'Gabriel Batista',
        email: 'gabriel@gamevault.dev',
        passwordHash: expect.any(String),
      });

      const savedHash = usersService.create.mock.calls[0][0].passwordHash;
      expect(savedHash).not.toBe('Password123');
      expect(await bcrypt.compare('Password123', savedHash)).toBe(true);

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
      });
      expect(result).toEqual({
        accessToken: 'mock-jwt-token',
        user: mockUser,
      });
    });
  });

  describe('login', () => {
    it('deve autenticar usuário válido e retornar accessToken', async () => {
      const passwordHash = await bcrypt.hash('Password123', 10);
      usersService.findByEmailWithPassword.mockResolvedValue({
        ...mockUser,
        passwordHash,
      });
      usersService.findByIdOrFail.mockResolvedValue(mockUser);

      const result = await authService.login({
        email: 'gabriel@gamevault.dev',
        password: 'Password123',
      });

      expect(result).toEqual({
        accessToken: 'mock-jwt-token',
        user: mockUser,
      });
    });

    it('deve lançar UnauthorizedException se o usuário não existir', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'naoexiste@gamevault.dev',
          password: 'Password123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('deve lançar UnauthorizedException se a senha estiver incorreta', async () => {
      const passwordHash = await bcrypt.hash('SenhaCorreta', 10);
      usersService.findByEmailWithPassword.mockResolvedValue({
        ...mockUser,
        passwordHash,
      });

      await expect(
        authService.login({
          email: 'gabriel@gamevault.dev',
          password: 'SenhaErrada',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
