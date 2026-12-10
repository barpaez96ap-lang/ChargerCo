import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Charger } from '../chargers/entities/charger.entity';
import { ChargingSession } from '../sessions/entities/charging-session.entity';
import { UsersModule } from '../users/users.module';
import { OwnerController, HostGuard, MapController } from './owner.controller';
import { Location } from '../locations/entities/location.entity';
import { OwnerService } from './owner.service';

@Module({
  imports: [TypeOrmModule.forFeature([Charger, ChargingSession, Location]), UsersModule],
  controllers: [OwnerController, MapController],
  providers: [OwnerService, HostGuard],
})
export class OwnerModule {}
