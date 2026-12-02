import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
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
import { AddManualGameDto } from './dto/add-manual-game.dto';
import { LibraryQueryDto } from './dto/library-query.dto';
import { UpdateLibraryEntryDto } from './dto/update-library-entry.dto';
import { UserGame } from './entities/user-game.entity';
import { LibraryService } from './library.service';

@ApiTags('Library')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('library')
export class LibraryController {
  constructor(private readonly libraryService: LibraryService) {}

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sincronizar biblioteca de jogos da Steam',
    description:
      'Importa os jogos da conta Steam vinculada sem sobrescrever status, notas ou reviews já salvos.',
  })
  @ApiResponse({
    status: 200,
    description: 'Biblioteca sincronizada com sucesso.',
  })
  @ApiResponse({
    status: 400,
    description: 'Usuário ainda não vinculou uma conta Steam.',
  })
  @ApiResponse({
    status: 422,
    description: 'Perfil Steam com detalhes dos jogos privados.',
  })
  async syncSteam(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.libraryService.syncSteamLibrary(currentUser.userId);
  }

  @Post('manual')
  @ApiOperation({
    summary: 'Adicionar jogo manualmente à biblioteca pessoal',
    description:
      'Permite cadastrar jogos que não estão na Steam ou adicionar diretamente informando gameId ou title.',
  })
  @ApiResponse({ status: 201, type: UserGame })
  @ApiResponse({
    status: 409,
    description: 'Este jogo já está na biblioteca do usuário.',
  })
  async addManual(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: AddManualGameDto,
  ): Promise<UserGame> {
    return this.libraryService.addManualGame(currentUser.userId, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar jogos da biblioteca pessoal com filtros e resumo',
  })
  @ApiResponse({ status: 200, description: 'Lista paginada da biblioteca.' })
  async findAll(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query() query: LibraryQueryDto,
  ) {
    return this.libraryService.findAllForUser(currentUser.userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de um jogo na biblioteca pessoal' })
  @ApiResponse({ status: 200, type: UserGame })
  @ApiResponse({ status: 404, description: 'Entrada não encontrada.' })
  async findOne(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserGame> {
    return this.libraryService.findOneForUser(currentUser.userId, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Atualizar status, nota (1-5 estrelas) e review de um jogo',
  })
  @ApiResponse({ status: 200, type: UserGame })
  @ApiResponse({ status: 404, description: 'Entrada não encontrada.' })
  async update(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLibraryEntryDto,
  ): Promise<UserGame> {
    return this.libraryService.updateEntry(currentUser.userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover um jogo da biblioteca pessoal' })
  @ApiResponse({ status: 204, description: 'Jogo removido da biblioteca.' })
  @ApiResponse({ status: 404, description: 'Entrada não encontrada.' })
  async remove(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.libraryService.removeEntry(currentUser.userId, id);
  }
}
