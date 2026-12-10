import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Charger, ChargerConnector } from './entities/charger.entity';
import { ChargersService } from './chargers.service';
import { ChargersController } from './chargers.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Charger, ChargerConnector])],
  providers: [ChargersService],
  controllers: [ChargersController],
  exports: [ChargersService],
})
export class ChargersModule {}
