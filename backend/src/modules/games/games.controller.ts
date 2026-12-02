import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateGameDto } from './dto/create-game.dto';
import { Game } from './entities/game.entity';
import { GamesService } from './games.service';

@ApiTags('Games')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar jogos do catálogo global' })
  @ApiQuery({ name: 'search', required: false, example: 'Elden' })
  @ApiResponse({ status: 200, type: [Game] })
  async findAll(@Query('search') search?: string): Promise<Game[]> {
    return this.gamesService.findAll(search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar detalhes de um jogo do catálogo' })
  @ApiResponse({ status: 200, type: Game })
  @ApiResponse({ status: 404, description: 'Jogo não encontrado.' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Game> {
    return this.gamesService.findByIdOrFail(id);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastrar um jogo manualmente no catálogo' })
  @ApiResponse({ status: 201, type: Game })
  @ApiResponse({ status: 409, description: 'Steam AppID já cadastrado.' })
  async create(@Body() dto: CreateGameDto): Promise<Game> {
    return this.gamesService.createManual(dto);
  }
}
