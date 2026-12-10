import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
  ) {}

  findAll() { return this.repo.find(); }
  findOne(id: string) { return this.repo.findOne({ where: { id } }); }
  findByEmail(email: string) { return this.repo.findOne({ where: { email: email.toLowerCase().trim() } }); }
  findWithSecrets(where: { email?: string; id?: string }) {
    const q = this.repo.createQueryBuilder('u').addSelect(['u.password', 'u.refreshToken']);
    if (where.email) q.where('u.email = :email', { email: where.email.toLowerCase().trim() });
    if (where.id) q.where('u.id = :id', { id: where.id });
    return q.getOne();
  }
  create(data: Partial<User>) { return this.repo.save(this.repo.create(data)); }
  async update(id: string, data: Partial<User>) { await this.repo.update(id, data); return this.findOne(id); }
  async updateRefreshToken(id: string, token: string) { await this.repo.update(id, { refreshToken: token }); }
}
