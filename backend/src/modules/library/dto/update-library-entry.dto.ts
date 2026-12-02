import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { GameStatus } from '../../../common/enums/game-status.enum';

export class UpdateLibraryEntryDto {
  @ApiPropertyOptional({ enum: GameStatus, example: GameStatus.COMPLETED })
  @IsOptional()
  @IsEnum(GameStatus)
  status?: GameStatus;

  @ApiPropertyOptional({
    example: 5,
    minimum: 1,
    maximum: 5,
    nullable: true,
    description: 'Nota de 1 a 5 estrelas (envie null para remover a nota)',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number | null;

  @ApiPropertyOptional({
    example: 'Finalizado com 100% das conquistas.',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  review?: string | null;

  @ApiPropertyOptional({ example: 360, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  playtimeMinutes?: number;
}
