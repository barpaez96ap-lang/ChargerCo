import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Location } from './entities/location.entity';

@Injectable()
export class LocationsService {
  constructor(@InjectRepository(Location) private repo: Repository<Location>) {}

  findAll() { return this.repo.find({ relations: { chargers: true } }); }
  findOne(id: string) { return this.repo.findOne({ where: { id }, relations: { chargers: true } }); }
  create(data: Partial<Location>) { return this.repo.save(this.repo.create(data)); }
  async update(id: string, data: Partial<Location>) { await this.repo.update(id, data); return this.findOne(id); }
  delete(id: string) { return this.repo.delete(id); }
}
