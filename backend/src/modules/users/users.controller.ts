import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LinkSteamDto } from './dto/link-steam.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Obter perfil do usuário autenticado' })
  @ApiResponse({ status: 200, type: User })
  async getProfile(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.usersService.findByIdOrFail(currentUser.userId);
  }

  @Patch('me/steam')
  @ApiOperation({
    summary: 'Vincular conta Steam ao usuário autenticado',
    description:
      'Resolve o SteamID64 ou Vanity URL na Steam Web API e salva os metadados do perfil.',
  })
  @ApiResponse({ status: 200, type: User })
  @ApiResponse({ status: 404, description: 'Perfil Steam não encontrado.' })
  @ApiResponse({
    status: 409,
    description: 'Conta Steam já vinculada a outro usuário.',
  })
  async linkSteam(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: LinkSteamDto,
  ) {
    return this.usersService.linkSteamProfile(
      currentUser.userId,
      dto.steamInput,
    );
  }

  @Delete('me/steam')
  @ApiOperation({ summary: 'Desvincular conta Steam do usuário autenticado' })
  @ApiResponse({ status: 200, type: User })
  async unlinkSteam(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.usersService.unlinkSteamProfile(currentUser.userId);
  }
}
