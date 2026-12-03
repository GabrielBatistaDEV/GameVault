import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { SteamOwnedGame } from '../steam/steam.types';
import { CreateGameDto } from './dto/create-game.dto';
import { Game } from './entities/game.entity';

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(Game)
    private readonly gamesRepository: Repository<Game>,
  ) {}

  async findAll(search?: string): Promise<Game[]> {
    const qb = this.gamesRepository
      .createQueryBuilder('game')
      .orderBy('game.title', 'ASC');

    if (search?.trim()) {
      qb.where('game.title ILIKE :search', { search: `%${search.trim()}%` });
    }

    return qb.getMany();
  }

  async findByIdOrFail(id: string): Promise<Game> {
    const game = await this.gamesRepository.findOne({ where: { id } });
    if (!game) {
      throw new NotFoundException('Jogo não encontrado no catálogo.');
    }
    return game;
  }

  async findBySteamAppId(steamAppId: number): Promise<Game | null> {
    return this.gamesRepository.findOne({ where: { steamAppId } });
  }

  async createManual(dto: CreateGameDto): Promise<Game> {
    if (dto.steamAppId) {
      const existing = await this.findBySteamAppId(dto.steamAppId);
      if (existing) {
        throw new ConflictException(
          `Já existe um jogo cadastrado com o Steam AppID ${dto.steamAppId}.`,
        );
      }
    }

    const game = this.gamesRepository.create({
      title: dto.title.trim(),
      steamAppId: dto.steamAppId ?? null,
      coverUrl: dto.coverUrl ?? null,
      iconUrl: dto.iconUrl ?? null,
      isManual: true,
    });

    return this.gamesRepository.save(game);
  }

  private applySteamGameUpdates(
    existing: Game,
    steamGame: SteamOwnedGame,
  ): boolean {
    let changed = false;
    if (existing.title !== steamGame.title) {
      existing.title = steamGame.title;
      changed = true;
    }
    if (existing.coverUrl !== steamGame.coverUrl) {
      existing.coverUrl = steamGame.coverUrl;
      changed = true;
    }
    if (steamGame.iconUrl && existing.iconUrl !== steamGame.iconUrl) {
      existing.iconUrl = steamGame.iconUrl;
      changed = true;
    }
    return changed;
  }

  async upsertSteamGame(steamGame: SteamOwnedGame): Promise<Game> {
    const existing = await this.findBySteamAppId(steamGame.appId);

    if (existing) {
      return this.applySteamGameUpdates(existing, steamGame)
        ? this.gamesRepository.save(existing)
        : existing;
    }

    const created = this.gamesRepository.create({
      steamAppId: steamGame.appId,
      title: steamGame.title,
      coverUrl: steamGame.coverUrl,
      iconUrl: steamGame.iconUrl,
      isManual: false,
    });

    return this.gamesRepository.save(created);
  }

  async upsertSteamGames(
    steamGames: SteamOwnedGame[],
  ): Promise<Map<number, Game>> {
    if (steamGames.length === 0) {
      return new Map();
    }

    const appIds = [...new Set(steamGames.map((game) => game.appId))];
    const existingGames = await this.gamesRepository.find({
      where: { steamAppId: In(appIds) },
    });

    const gamesByAppId = new Map<number, Game>(
      existingGames
        .filter(
          (game): game is Game & { steamAppId: number } =>
            game.steamAppId !== null,
        )
        .map((game) => [game.steamAppId, game]),
    );

    const toSave = new Set<Game>();
    for (const steamGame of steamGames) {
      const existing = gamesByAppId.get(steamGame.appId);
      if (!existing) {
        const created = this.gamesRepository.create({
          steamAppId: steamGame.appId,
          title: steamGame.title,
          coverUrl: steamGame.coverUrl,
          iconUrl: steamGame.iconUrl,
          isManual: false,
        });
        gamesByAppId.set(steamGame.appId, created);
        toSave.add(created);
      } else if (this.applySteamGameUpdates(existing, steamGame)) {
        toSave.add(existing);
      }
    }

    if (toSave.size === 0) {
      return gamesByAppId;
    }

    const saved = await this.gamesRepository.save([...toSave], { chunk: 100 });
    for (const game of saved) {
      if (game.steamAppId !== null) {
        gamesByAppId.set(game.steamAppId, game);
      }
    }

    return gamesByAppId;
  }
}
