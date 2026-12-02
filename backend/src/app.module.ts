import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { Game } from './modules/games/entities/game.entity';
import { GamesModule } from './modules/games/games.module';
import { HealthModule } from './modules/health/health.module';
import { UserGame } from './modules/library/entities/user-game.entity';
import { LibraryModule } from './modules/library/library.module';
import { SteamModule } from './modules/steam/steam.module';
import { User } from './modules/users/entities/user.entity';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: Number(configService.get<string>('DB_PORT', '5432')),
        username: configService.get<string>('DB_USERNAME', 'gamevault'),
        password: configService.get<string>('DB_PASSWORD', 'gamevault_pass'),
        database: configService.get<string>('DB_NAME', 'gamevault_db'),
        entities: [User, Game, UserGame],
        synchronize:
          configService.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
        logging: configService.get<string>('DB_LOGGING', 'false') === 'true',
      }),
    }),
    AuthModule,
    UsersModule,
    SteamModule,
    GamesModule,
    LibraryModule,
    HealthModule,
  ],
})
export class AppModule {}
