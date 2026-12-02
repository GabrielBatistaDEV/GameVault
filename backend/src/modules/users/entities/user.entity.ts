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

@Entity('users')
export class User {
  @ApiProperty({ example: 'd3b07384-d9a3-4e1e-b8c4-1234567890ab' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Gabriel Batista' })
  @Column({ length: 120 })
  name: string;

  @ApiProperty({ example: 'gabriel@gamevault.dev' })
  @Column({ unique: true, length: 180 })
  email: string;

  @Column({ name: 'password_hash', select: false })
  passwordHash: string;

  @ApiPropertyOptional({ example: '76561198000000000', nullable: true })
  @Column({
    name: 'steam_id',
    type: 'varchar',
    length: 32,
    unique: true,
    nullable: true,
  })
  steamId: string | null;

  @ApiPropertyOptional({ example: 'GabrielDEV', nullable: true })
  @Column({
    name: 'steam_persona_name',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  steamPersonaName: string | null;

  @ApiPropertyOptional({
    example: 'https://avatars.steamstatic.com/example_full.jpg',
    nullable: true,
  })
  @Column({
    name: 'steam_avatar_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  steamAvatarUrl: string | null;

  @OneToMany(() => UserGame, (userGame) => userGame.user)
  userGames: UserGame[];

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
