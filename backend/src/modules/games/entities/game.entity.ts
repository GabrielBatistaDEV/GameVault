import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserGame } from '../../library/entities/user-game.entity';

@Entity('games')
export class Game {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiPropertyOptional({ example: 1245620, nullable: true })
  @Column({
    name: 'steam_app_id',
    type: 'int',
    unique: true,
    nullable: true,
  })
  steamAppId: number | null;

  @ApiProperty({ example: 'Elden Ring' })
  @Column({ length: 200 })
  title: string;

  @ApiPropertyOptional({
    example:
      'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/header.jpg',
    nullable: true,
  })
  @Column({ name: 'cover_url', type: 'varchar', length: 500, nullable: true })
  coverUrl: string | null;

  @ApiPropertyOptional({
    example:
      'https://media.steampowered.com/steamcommunity/public/images/apps/1245620/icon.jpg',
    nullable: true,
  })
  @Column({ name: 'icon_url', type: 'varchar', length: 500, nullable: true })
  iconUrl: string | null;

  @ApiProperty({ example: false })
  @Column({ name: 'is_manual', type: 'boolean', default: false })
  isManual: boolean;

  @OneToMany(() => UserGame, (userGame) => userGame.game)
  userGames: UserGame[];

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
