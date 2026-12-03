import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AxiosError } from 'axios';
import { of, throwError } from 'rxjs';
import { SteamService } from './steam.service';

const VALID_FAKE_KEY = '0123456789abcdef0123456789abcdef';

describe('SteamService', () => {
  let steamService: SteamService;
  let httpService: jest.Mocked<HttpService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SteamService,
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(VALID_FAKE_KEY),
          },
        },
      ],
    }).compile();

    steamService = module.get<SteamService>(SteamService);
    httpService = module.get(HttpService);
    configService = module.get(ConfigService);
  });

  describe('resolveSteamId', () => {
    it('deve retornar SteamID64 diretamente quando informado 17 dígitos', async () => {
      const result = await steamService.resolveSteamId('76561198000000000');
      expect(result).toBe('76561198000000000');
      expect(httpService.get).not.toHaveBeenCalled();
    });

    it('deve extrair SteamID64 de uma URL /profiles/', async () => {
      const result = await steamService.resolveSteamId(
        'https://steamcommunity.com/profiles/76561198000000000/',
      );
      expect(result).toBe('76561198000000000');
      expect(httpService.get).not.toHaveBeenCalled();
    });

    it('deve resolver Vanity URL via Steam Web API', async () => {
      httpService.get.mockReturnValue(
        of({
          data: {
            response: { success: 1, steamid: '76561197960435530' },
          },
        } as any),
      );

      const result = await steamService.resolveSteamId(
        'https://steamcommunity.com/id/gabelogannewell',
      );

      expect(result).toBe('76561197960435530');
      expect(httpService.get).toHaveBeenCalledWith(
        'https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/',
        {
          params: {
            key: VALID_FAKE_KEY,
            vanityurl: 'gabelogannewell',
          },
        },
      );
    });

    it('deve lançar BadRequestException para entrada vazia', async () => {
      await expect(steamService.resolveSteamId('   ')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('deve lançar NotFoundException quando vanity name não existir', async () => {
      httpService.get.mockReturnValue(
        of({
          data: { response: { success: 42 } },
        } as any),
      );

      await expect(
        steamService.resolveSteamId('usuario_inexistente'),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve lançar ServiceUnavailableException quando STEAM_API_KEY não estiver configurada', async () => {
      configService.get.mockReturnValue('your_steam_web_api_key_here');

      await expect(
        steamService.resolveSteamId('gabelogannewell'),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('deve lançar ServiceUnavailableException quando STEAM_API_KEY tiver formato inválido (ex: URL)', async () => {
      configService.get.mockReturnValue(
        'https://steamcommunity.com/profiles/76561199012737491/',
      );

      await expect(
        steamService.resolveSteamId('gabelogannewell'),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('deve lançar ServiceUnavailableException quando a Steam recusar a chave (HTTP 403)', async () => {
      const axiosError = new AxiosError(
        'Forbidden',
        'ERR_BAD_REQUEST',
        undefined,
        undefined,
        { status: 403 } as any,
      );
      httpService.get.mockReturnValue(throwError(() => axiosError));

      await expect(
        steamService.resolveSteamId('gabelogannewell'),
      ).rejects.toThrow(
        'STEAM_API_KEY inválida ou recusada pela Steam. Verifique a chave configurada em https://steamcommunity.com/dev/apikey.',
      );
    });

    it('deve lançar ServiceUnavailableException quando a Steam aplicar rate limit (HTTP 429)', async () => {
      const axiosError = new AxiosError(
        'Too Many Requests',
        'ERR_BAD_REQUEST',
        undefined,
        undefined,
        { status: 429 } as any,
      );
      httpService.get.mockReturnValue(throwError(() => axiosError));

      await expect(
        steamService.resolveSteamId('gabelogannewell'),
      ).rejects.toThrow(
        'A Steam limitou temporariamente as requisições (429). Aguarde alguns instantes e tente novamente.',
      );
    });
  });

  describe('getPlayerSummary', () => {
    it('deve retornar os dados públicos do jogador', async () => {
      httpService.get.mockReturnValue(
        of({
          data: {
            response: {
              players: [
                {
                  steamid: '76561198000000000',
                  personaname: 'GabrielDEV',
                  avatarfull: 'https://avatars.steamstatic.com/full.jpg',
                  profileurl: 'https://steamcommunity.com/id/gabrieldev/',
                  communityvisibilitystate: 3,
                },
              ],
            },
          },
        } as any),
      );

      const summary = await steamService.getPlayerSummary('76561198000000000');

      expect(summary).toEqual({
        steamId: '76561198000000000',
        personaName: 'GabrielDEV',
        avatarUrl: 'https://avatars.steamstatic.com/full.jpg',
        profileUrl: 'https://steamcommunity.com/id/gabrieldev/',
        communityVisibilityState: 3,
      });
    });

    it('deve lançar NotFoundException se a Steam não retornar jogador', async () => {
      httpService.get.mockReturnValue(
        of({ data: { response: { players: [] } } } as any),
      );

      await expect(
        steamService.getPlayerSummary('76561198000000000'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getOwnedGames', () => {
    it('deve mapear jogos e montar URLs de capa e ícone', async () => {
      httpService.get.mockReturnValue(
        of({
          data: {
            response: {
              game_count: 1,
              games: [
                {
                  appid: 1245620,
                  name: 'Elden Ring',
                  playtime_forever: 640,
                  img_icon_url: 'abc123',
                },
              ],
            },
          },
        } as any),
      );

      const games = await steamService.getOwnedGames('76561198000000000');

      expect(games).toEqual([
        {
          appId: 1245620,
          title: 'Elden Ring',
          playtimeMinutes: 640,
          coverUrl:
            'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/header.jpg',
          iconUrl:
            'https://media.steampowered.com/steamcommunity/public/images/apps/1245620/abc123.jpg',
        },
      ]);
    });

    it('deve retornar lista vazia quando game_count for 0', async () => {
      httpService.get.mockReturnValue(
        of({
          data: { response: { game_count: 0 } },
        } as any),
      );

      const games = await steamService.getOwnedGames('76561198000000000');
      expect(games).toEqual([]);
    });

    it('deve lançar UnprocessableEntityException quando detalhes dos jogos estiverem privados', async () => {
      httpService.get.mockReturnValue(
        of({
          data: { response: {} },
        } as any),
      );

      await expect(
        steamService.getOwnedGames('76561198000000000'),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });
});
