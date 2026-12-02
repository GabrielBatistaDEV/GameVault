import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { GameStatus } from '../../../common/enums/game-status.enum';

export class AddManualGameDto {
  @ApiPropertyOptional({
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description:
      'ID de um jogo já existente no catálogo. Se omitido, informe "title" para criar um novo jogo.',
  })
  @IsOptional()
  @IsUUID()
  gameId?: string;

  @ApiProperty({
    example: 'Chrono Trigger',
    description: 'Título do jogo (obrigatório quando gameId não for informado).',
  })
  @ValidateIf((o) => !o.gameId)
  @IsString()
  @IsNotEmpty({ message: 'Informe o título do jogo ou um gameId válido.' })
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ example: 613830 })
  @IsOptional()
  @IsInt()
  @Min(1)
  steamAppId?: number;

  @ApiPropertyOptional({
    example:
      'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/613830/header.jpg',
  })
  @IsOptional()
  @IsUrl({}, { message: 'A URL da capa deve ser válida.' })
  @MaxLength(500)
  coverUrl?: string;

  @ApiPropertyOptional({ enum: GameStatus, default: GameStatus.BACKLOG })
  @IsOptional()
  @IsEnum(GameStatus)
  status?: GameStatus;

  @ApiPropertyOptional({ example: 120, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  playtimeMinutes?: number;

  @ApiPropertyOptional({
    example: 5,
    minimum: 1,
    maximum: 5,
    description: 'Nota de 1 a 5 estrelas',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({
    example: 'Clássico absoluto de RPG com trilha sonora memorável.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  review?: string;
}
