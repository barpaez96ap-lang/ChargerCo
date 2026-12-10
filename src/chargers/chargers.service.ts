import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Charger, ChargerConnector } from './entities/charger.entity';

@Injectable()
export class ChargersService {
  constructor(
    @InjectRepository(Charger) private repo: Repository<Charger>,
    @InjectRepository(ChargerConnector) private connRepo: Repository<ChargerConnector>,
  ) {}

  findAll() { return this.repo.find({ relations: { connectors: true, location: true } }); }
  findOne(id: string) { return this.repo.findOne({ where: { id }, relations: { connectors: true, location: true } }); }
  findByIdentity(ocppIdentity: string) { return this.repo.findOne({ where: { ocppIdentity }, relations: { connectors: true } }); }
  create(data: Partial<Charger>) { return this.repo.save(this.repo.create(data)); }
  async update(id: string, data: Partial<Charger>) { await this.repo.update(id, data); return this.findOne(id); }
  delete(id: string) { return this.repo.delete(id); }
}
