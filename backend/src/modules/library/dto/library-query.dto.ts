import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { GameStatus } from '../../../common/enums/game-status.enum';

export enum LibrarySortBy {
  RECENT = 'RECENT',
  PLAYTIME_DESC = 'PLAYTIME_DESC',
  PLAYTIME_ASC = 'PLAYTIME_ASC',
}

export class LibraryQueryDto {
  @ApiPropertyOptional({ enum: GameStatus })
  @IsOptional()
  @IsEnum(GameStatus)
  status?: GameStatus;

  @ApiPropertyOptional({ example: 'Elden' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 4, minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  minRating?: number;

  @ApiPropertyOptional({
    enum: LibrarySortBy,
    default: LibrarySortBy.RECENT,
    description:
      'Ordenação da biblioteca (RECENT, PLAYTIME_DESC para mais jogados, PLAYTIME_ASC para menos jogados)',
  })
  @IsOptional()
  @IsEnum(LibrarySortBy)
  sortBy?: LibrarySortBy = LibrarySortBy.RECENT;

  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
