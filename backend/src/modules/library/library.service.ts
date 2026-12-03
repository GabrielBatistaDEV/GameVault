import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { GameStatus } from '../../common/enums/game-status.enum';
import { Game } from '../games/entities/game.entity';
import { GamesService } from '../games/games.service';
import { SteamService } from '../steam/steam.service';
import { UsersService } from '../users/users.service';
import { AddManualGameDto } from './dto/add-manual-game.dto';
import { LibraryQueryDto, LibrarySortBy } from './dto/library-query.dto';
import { UpdateLibraryEntryDto } from './dto/update-library-entry.dto';
import { UserGame } from './entities/user-game.entity';

export interface LibrarySummary {
  totalGames: number;
  backlog: number;
  playing: number;
  completed: number;
  dropped: number;
}

@Injectable()
export class LibraryService {
  constructor(
    @InjectRepository(UserGame)
    private readonly userGamesRepository: Repository<UserGame>,
    private readonly usersService: UsersService,
    private readonly gamesService: GamesService,
    private readonly steamService: SteamService,
  ) {}

  async syncSteamLibrary(userId: string) {
    const user = await this.usersService.findByIdOrFail(userId);
    if (!user.steamId) {
      throw new BadRequestException(
        'Vincule uma conta Steam ao seu perfil antes de sincronizar a biblioteca.',
      );
    }

    const ownedGames = await this.steamService.getOwnedGames(user.steamId);
    const syncedAt = new Date();

    if (ownedGames.length === 0) {
      return {
        imported: 0,
        updated: 0,
        total: 0,
        syncedAt,
      };
    }

    const gamesByAppId = await this.gamesService.upsertSteamGames(ownedGames);
    const gameIds = [...gamesByAppId.values()].map((game) => game.id);

    const existingEntries = await this.userGamesRepository.find({
      where: { userId, gameId: In(gameIds) },
    });
    const entriesByGameId = new Map(
      existingEntries.map((entry) => [entry.gameId, entry]),
    );

    const toSave = new Set<UserGame>();
    let imported = 0;
    let updated = 0;

    for (const steamGame of ownedGames) {
      const game = gamesByAppId.get(steamGame.appId);
      if (!game) {
        continue;
      }

      const existingEntry = entriesByGameId.get(game.id);
      if (existingEntry) {
        existingEntry.playtimeMinutes = steamGame.playtimeMinutes;
        existingEntry.lastSyncedAt = syncedAt;
        toSave.add(existingEntry);
        updated += 1;
      } else {
        const entry = this.userGamesRepository.create({
          userId,
          gameId: game.id,
          status: GameStatus.BACKLOG,
          playtimeMinutes: steamGame.playtimeMinutes,
          lastSyncedAt: syncedAt,
        });
        entriesByGameId.set(game.id, entry);
        toSave.add(entry);
        imported += 1;
      }
    }

    if (toSave.size > 0) {
      await this.userGamesRepository.save([...toSave], { chunk: 100 });
    }

    return {
      imported,
      updated,
      total: ownedGames.length,
      syncedAt,
    };
  }

  async addManualGame(
    userId: string,
    dto: AddManualGameDto,
  ): Promise<UserGame> {
    let game: Game;

    if (dto.gameId) {
      game = await this.gamesService.findByIdOrFail(dto.gameId);
    } else {
      if (!dto.title?.trim()) {
        throw new BadRequestException(
          'Informe o título do jogo ou um gameId válido.',
        );
      }

      const existingBySteamId = dto.steamAppId
        ? await this.gamesService.findBySteamAppId(dto.steamAppId)
        : null;

      game =
        existingBySteamId ??
        (await this.gamesService.createManual({
          title: dto.title.trim(),
          steamAppId: dto.steamAppId,
          coverUrl: dto.coverUrl,
        }));
    }

    const duplicate = await this.userGamesRepository.findOne({
      where: { userId, gameId: game.id },
    });

    if (duplicate) {
      throw new ConflictException('Este jogo já está na sua biblioteca.');
    }

    const entry = this.userGamesRepository.create({
      userId,
      gameId: game.id,
      status: dto.status ?? GameStatus.BACKLOG,
      playtimeMinutes: dto.playtimeMinutes ?? 0,
      rating: dto.rating ?? null,
      review: dto.review?.trim() ?? null,
    });

    const saved = await this.userGamesRepository.save(entry);
    return this.findOneForUser(userId, saved.id);
  }

  async findAllForUser(userId: string, query: LibraryQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.userGamesRepository
      .createQueryBuilder('userGame')
      .leftJoinAndSelect('userGame.game', 'game')
      .where('userGame.userId = :userId', { userId });

    if (query.status) {
      qb.andWhere('userGame.status = :status', { status: query.status });
    }

    if (query.search?.trim()) {
      qb.andWhere('game.title ILIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }

    if (query.minRating) {
      qb.andWhere('userGame.rating >= :minRating', {
        minRating: query.minRating,
      });
    }

    const sortMap: Record<
      LibrarySortBy,
      { column: string; order: 'ASC' | 'DESC' }
    > = {
      [LibrarySortBy.RECENT]: { column: 'userGame.updatedAt', order: 'DESC' },
      [LibrarySortBy.PLAYTIME_DESC]: {
        column: 'userGame.playtimeMinutes',
        order: 'DESC',
      },
      [LibrarySortBy.PLAYTIME_ASC]: {
        column: 'userGame.playtimeMinutes',
        order: 'ASC',
      },
    };
    const sort = sortMap[query.sortBy ?? LibrarySortBy.RECENT];

    qb.orderBy(sort.column, sort.order)
      .addOrderBy('game.title', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();
    const summary = await this.getUserSummary(userId);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary,
    };
  }

  async findOneForUser(userId: string, entryId: string): Promise<UserGame> {
    const entry = await this.userGamesRepository.findOne({
      where: { id: entryId, userId },
      relations: ['game'],
    });

    if (!entry) {
      throw new NotFoundException('Jogo não encontrado na sua biblioteca.');
    }

    return entry;
  }

  async updateEntry(
    userId: string,
    entryId: string,
    dto: UpdateLibraryEntryDto,
  ): Promise<UserGame> {
    const entry = await this.findOneForUser(userId, entryId);

    if (dto.status !== undefined) {
      entry.status = dto.status;
    }

    if (dto.rating !== undefined) {
      entry.rating = dto.rating;
    }

    if (dto.review !== undefined) {
      entry.review = dto.review === null ? null : dto.review.trim() || null;
    }

    if (dto.playtimeMinutes !== undefined) {
      entry.playtimeMinutes = dto.playtimeMinutes;
    }

    await this.userGamesRepository.save(entry);
    return this.findOneForUser(userId, entryId);
  }

  async removeEntry(userId: string, entryId: string): Promise<void> {
    const entry = await this.findOneForUser(userId, entryId);
    await this.userGamesRepository.remove(entry);
  }

  private async getUserSummary(userId: string): Promise<LibrarySummary> {
    const rows: Array<{ status: GameStatus; count: string }> =
      await this.userGamesRepository
        .createQueryBuilder('userGame')
        .select('userGame.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .where('userGame.userId = :userId', { userId })
        .groupBy('userGame.status')
        .getRawMany();

    const summary: LibrarySummary = {
      totalGames: 0,
      backlog: 0,
      playing: 0,
      completed: 0,
      dropped: 0,
    };

    for (const row of rows) {
      const count = Number(row.count);
      summary.totalGames += count;
      if (row.status === GameStatus.BACKLOG) summary.backlog = count;
      if (row.status === GameStatus.PLAYING) summary.playing = count;
      if (row.status === GameStatus.COMPLETED) summary.completed = count;
      if (row.status === GameStatus.DROPPED) summary.dropped = count;
    }

    return summary;
  }
}
