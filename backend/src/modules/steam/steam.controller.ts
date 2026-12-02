import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SteamService } from './steam.service';

@ApiTags('Steam')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('steam')
export class SteamController {
  constructor(private readonly steamService: SteamService) {}

  @Get('profile/:steamInput')
  @ApiOperation({
    summary: 'Pré-visualizar um perfil público da Steam',
    description:
      'Aceita SteamID64 (17 dígitos), URL do perfil ou Vanity Name da Steam.',
  })
  @ApiParam({
    name: 'steamInput',
    example: '76561197960435530',
    description: 'SteamID64 ou nome personalizado (vanity) da Steam',
  })
  @ApiResponse({
    status: 200,
    description: 'Dados públicos do perfil Steam retornados com sucesso.',
  })
  @ApiResponse({ status: 404, description: 'Perfil Steam não encontrado.' })
  async previewProfile(@Param('steamInput') steamInput: string) {
    const steamId = await this.steamService.resolveSteamId(steamInput);
    return this.steamService.getPlayerSummary(steamId);
  }
}
