import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateGameDto {
  @ApiProperty({ example: 'Hollow Knight' })
  @IsString()
  @IsNotEmpty({ message: 'O título do jogo é obrigatório.' })
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ example: 367520 })
  @IsOptional()
  @IsInt()
  @Min(1)
  steamAppId?: number;

  @ApiPropertyOptional({
    example:
      'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/367520/header.jpg',
  })
  @IsOptional()
  @IsUrl({}, { message: 'A URL da capa deve ser válida.' })
  @MaxLength(500)
  coverUrl?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/icon.png',
  })
  @IsOptional()
  @IsUrl({}, { message: 'A URL do ícone deve ser válida.' })
  @MaxLength(500)
  iconUrl?: string;
}
