import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamesModule } from '../games/games.module';
import { SteamModule } from '../steam/steam.module';
import { UsersModule } from '../users/users.module';
import { UserGame } from './entities/user-game.entity';
import { LibraryController } from './library.controller';
import { LibraryService } from './library.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserGame]),
    UsersModule,
    GamesModule,
    SteamModule,
  ],
  controllers: [LibraryController],
  providers: [LibraryService],
  exports: [LibraryService],
})
export class LibraryModule {}
