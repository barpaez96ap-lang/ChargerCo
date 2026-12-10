import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OcppGateway } from './ocpp.gateway';
import { OcppMessageHandler } from './ocpp-message.handler';
import { Charger, ChargerConnector } from '../chargers/entities/charger.entity';
import { ChargingSession } from '../sessions/entities/charging-session.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Charger, ChargerConnector, ChargingSession])],
  providers: [OcppGateway, OcppMessageHandler],
  exports: [OcppGateway],
})
export class OcppModule {}
