import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GameStatus } from '../../../common/enums/game-status.enum';
import { User } from '../../users/entities/user.entity';
import { Game } from '../../games/entities/game.entity';

@Entity('user_games')
@Unique(['userId', 'gameId'])
export class UserGame {
  @ApiProperty({ example: 'f0e1d2c3-b4a5-6789-0123-456789abcdef' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ApiProperty()
  @Column({ name: 'game_id', type: 'uuid' })
  gameId: string;

  @ManyToOne(() => User, (user) => user.userGames, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ApiProperty({ type: () => Game })
  @ManyToOne(() => Game, (game) => game.userGames, {
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn({ name: 'game_id' })
  game: Game;

  @ApiProperty({ enum: GameStatus, example: GameStatus.PLAYING })
  @Column({
    type: 'enum',
    enum: GameStatus,
    default: GameStatus.BACKLOG,
  })
  status: GameStatus;

  @ApiProperty({ example: 1420, description: 'Tempo total jogado em minutos' })
  @Column({ name: 'playtime_minutes', type: 'int', default: 0 })
  playtimeMinutes: number;

  @ApiPropertyOptional({
    example: 5,
    minimum: 1,
    maximum: 5,
    nullable: true,
    description: 'Avaliação pessoal de 1 a 5 estrelas',
  })
  @Column({ type: 'int', nullable: true })
  rating: number | null;

  @ApiPropertyOptional({
    example: 'Combate desafiador, direção de arte impecável.',
    nullable: true,
  })
  @Column({ type: 'text', nullable: true })
  review: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'last_synced_at', type: 'timestamp', nullable: true })
  lastSyncedAt: Date | null;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
