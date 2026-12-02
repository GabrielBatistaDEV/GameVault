import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SteamService } from '../steam/steam.service';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly steamService: SteamService,
  ) {}

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<User> {
    const existing = await this.findByEmail(data.email);
    if (existing) {
      throw new ConflictException('Este e-mail já está em uso.');
    }

    const user = this.usersRepository.create({
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash: data.passwordHash,
    });

    const saved = await this.usersRepository.save(user);
    return this.findByIdOrFail(saved.id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: email.toLowerCase() },
    });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: email.toLowerCase() })
      .getOne();
  }

  async findByIdOrFail(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    return user;
  }

  async linkSteamProfile(userId: string, steamInput: string): Promise<User> {
    const user = await this.findByIdOrFail(userId);
    const steamId = await this.steamService.resolveSteamId(steamInput);

    const owner = await this.usersRepository.findOne({ where: { steamId } });
    if (owner && owner.id !== userId) {
      throw new ConflictException(
        'Esta conta Steam já está vinculada a outro usuário.',
      );
    }

    const summary = await this.steamService.getPlayerSummary(steamId);

    user.steamId = summary.steamId;
    user.steamPersonaName = summary.personaName;
    user.steamAvatarUrl = summary.avatarUrl;

    return this.usersRepository.save(user);
  }

  async unlinkSteamProfile(userId: string): Promise<User> {
    const user = await this.findByIdOrFail(userId);
    user.steamId = null;
    user.steamPersonaName = null;
    user.steamAvatarUrl = null;
    return this.usersRepository.save(user);
  }
}
