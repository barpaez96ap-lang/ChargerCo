import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChargingSession } from './entities/charging-session.entity';

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(ChargingSession)
    private sessionsRepo: Repository<ChargingSession>,
  ) {}

  async findAll(): Promise<ChargingSession[]> {
    return this.sessionsRepo.find({
      relations: { user: true, charger: true },
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  async findOne(id: string): Promise<ChargingSession> {
    const session = await this.sessionsRepo.findOne({
      where: { id },
      relations: { user: true, charger: true },
    });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async findByUser(userId: string): Promise<ChargingSession[]> {
    return this.sessionsRepo.find({
      where: { userId },
      relations: { charger: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findActiveByCharger(chargerId: string): Promise<ChargingSession[]> {
    return this.sessionsRepo.find({
      where: { chargerId, status: 'CHARGING' as any },
      relations: { user: true },
    });
  }
}
