import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from './entities/transaction.entity';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private txRepo: Repository<Transaction>,
  ) {}

  async findAll(): Promise<Transaction[]> {
    return this.txRepo.find({
      relations: { user: true, session: true },
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  async findOne(id: string): Promise<Transaction> {
    const tx = await this.txRepo.findOne({
      where: { id },
      relations: { user: true, session: true },
    });
    if (!tx) throw new NotFoundException('Transaction not found');
    return tx;
  }

  async findByUser(userId: string): Promise<Transaction[]> {
    return this.txRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}
