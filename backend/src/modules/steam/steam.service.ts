import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { SteamOwnedGame, SteamPlayerSummary } from './steam.types';

const STEAM_API_BASE = 'https://api.steampowered.com';

@Injectable()
export class SteamService {
  private readonly logger = new Logger(SteamService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  private getApiKey(): string {
    const apiKey = this.configService.get<string>('STEAM_API_KEY')?.trim();
    if (!apiKey || apiKey === 'your_steam_web_api_key_here') {
      throw new ServiceUnavailableException(
        'STEAM_API_KEY não configurada no servidor. Configure a variável de ambiente STEAM_API_KEY para usar a integração com a Steam.',
      );
    }
    if (!/^[a-f0-9]{32}$/i.test(apiKey)) {
      throw new ServiceUnavailableException(
        'STEAM_API_KEY inválida no servidor. Informe uma chave de 32 caracteres gerada em https://steamcommunity.com/dev/apikey (não a URL do perfil).',
      );
    }
    return apiKey;
  }

  private handleSteamError(
    error: unknown,
    context: string,
    fallbackMessage: string,
  ): never {
    if (error instanceof HttpException) {
      throw error;
    }

    if (isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 401 || status === 403) {
        this.logger.warn(`${context}: STEAM_API_KEY recusada (HTTP ${status})`);
        throw new ServiceUnavailableException(
          'STEAM_API_KEY inválida ou recusada pela Steam. Verifique a chave configurada em https://steamcommunity.com/dev/apikey.',
        );
      }
      if (status === 429) {
        this.logger.warn(`${context}: Rate limit da Steam (HTTP 429)`);
        throw new ServiceUnavailableException(
          'A Steam limitou temporariamente as requisições (429). Aguarde alguns instantes e tente novamente.',
        );
      }
    }

    this.logger.error(context, error);
    throw new BadGatewayException(fallbackMessage);
  }

  async resolveSteamId(rawInput: string): Promise<string> {
    const input = rawInput.trim();
    if (!input) {
      throw new BadRequestException('Informe um SteamID64 ou URL de perfil.');
    }

    if (/^\d{17}$/.test(input)) {
      return input;
    }

    const profileMatch = /steamcommunity\.com\/profiles\/(\d{17})/i.exec(input);
    if (profileMatch) {
      return profileMatch[1];
    }

    const vanityMatch = /steamcommunity\.com\/id\/([^/?#]+)/i.exec(input);
    const vanityName = vanityMatch ? vanityMatch[1] : input;

    const apiKey = this.getApiKey();

    try {
      const { data } = await firstValueFrom(
        this.httpService.get(
          `${STEAM_API_BASE}/ISteamUser/ResolveVanityURL/v1/`,
          {
            params: { key: apiKey, vanityurl: vanityName },
          },
        ),
      );

      if (data?.response?.success !== 1 || !data?.response?.steamid) {
        throw new NotFoundException(
          `Perfil Steam "${vanityName}" não encontrado.`,
        );
      }

      return data.response.steamid;
    } catch (error) {
      this.handleSteamError(
        error,
        'Erro ao resolver Vanity URL na Steam',
        'Falha ao consultar o serviço ResolveVanityURL da Steam.',
      );
    }
  }

  async getPlayerSummary(steamId: string): Promise<SteamPlayerSummary> {
    const apiKey = this.getApiKey();

    try {
      const { data } = await firstValueFrom(
        this.httpService.get(
          `${STEAM_API_BASE}/ISteamUser/GetPlayerSummaries/v2/`,
          {
            params: { key: apiKey, steamids: steamId },
          },
        ),
      );

      const player = data?.response?.players?.[0];
      if (!player) {
        throw new NotFoundException(
          `Nenhum jogador encontrado na Steam para o ID ${steamId}.`,
        );
      }

      return {
        steamId: player.steamid,
        personaName: player.personaname,
        avatarUrl:
          player.avatarfull || player.avatarmedium || player.avatar || null,
        profileUrl: player.profileurl,
        communityVisibilityState: player.communityvisibilitystate,
      };
    } catch (error) {
      this.handleSteamError(
        error,
        'Erro ao buscar resumo do jogador na Steam',
        'Falha ao consultar o perfil do jogador na Steam Web API.',
      );
    }
  }

  async getOwnedGames(steamId: string): Promise<SteamOwnedGame[]> {
    const apiKey = this.getApiKey();

    try {
      const { data } = await firstValueFrom(
        this.httpService.get(
          `${STEAM_API_BASE}/IPlayerService/GetOwnedGames/v1/`,
          {
            params: {
              key: apiKey,
              steamid: steamId,
              include_appinfo: 1,
              include_played_free_games: 1,
              format: 'json',
            },
          },
        ),
      );

      const response = data?.response;
      if (!response || (response.game_count === undefined && !response.games)) {
        throw new UnprocessableEntityException(
          'Não foi possível ler os jogos deste perfil Steam. Verifique se os "Detalhes dos jogos" estão definidos como Públicos nas configurações de privacidade da Steam.',
        );
      }

      const games: any[] = Array.isArray(response.games) ? response.games : [];

      return games.map((game) => ({
        appId: game.appid,
        title: game.name || `Steam App ${game.appid}`,
        playtimeMinutes: game.playtime_forever ?? 0,
        coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${game.appid}/header.jpg`,
        iconUrl: game.img_icon_url
          ? `https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`
          : null,
      }));
    } catch (error) {
      this.handleSteamError(
        error,
        'Erro ao buscar jogos da biblioteca Steam',
        'Falha ao consultar os jogos da Steam Web API.',
      );
    }
  }
}
