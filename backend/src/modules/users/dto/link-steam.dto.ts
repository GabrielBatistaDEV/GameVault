import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LinkSteamDto {
  @ApiProperty({
    example: 'https://steamcommunity.com/id/gabelogannewell',
    description:
      'SteamID64 (17 dígitos), URL completa do perfil Steam ou Vanity Name.',
  })
  @IsString()
  @IsNotEmpty({ message: 'Informe o SteamID64, URL ou Vanity Name.' })
  @MaxLength(255)
  steamInput: string;
}
