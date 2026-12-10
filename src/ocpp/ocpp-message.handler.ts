import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Charger } from '../chargers/entities/charger.entity';
import { ChargerConnector } from '../chargers/entities/charger.entity';
import { ChargingSession } from '../sessions/entities/charging-session.entity';
import { ChargerStatus, ChargingSessionStatus, ConnectorType } from '../common/enums';

@Injectable()
export class OcppMessageHandler {
  private readonly logger = new Logger('OcppMessageHandler');

  constructor(
    @InjectRepository(Charger)
    private chargerRepo: Repository<Charger>,
    @InjectRepository(ChargerConnector)
    private connectorRepo: Repository<ChargerConnector>,
    @InjectRepository(ChargingSession)
    private sessionRepo: Repository<ChargingSession>,
  ) {}

  async handleCall(identity: string, action: string, payload: any): Promise<any> {
    switch (action) {
      case 'BootNotification':
        return this.handleBootNotification(identity, payload);
      case 'Heartbeat':
        return this.handleHeartbeat(identity);
      case 'StatusNotification':
        return this.handleStatusNotification(identity, payload);
      case 'Authorize':
        return this.handleAuthorize(payload);
      case 'StartTransaction':
        return this.handleStartTransaction(identity, payload);
      case 'StopTransaction':
        return this.handleStopTransaction(identity, payload);
      case 'MeterValues':
        return this.handleMeterValues(identity, payload);
      default:
        this.logger.warn(`Unknown action: ${action}`);
        return {};
    }
  }

  async handleDisconnect(identity: string) {
    await this.chargerRepo.update(
      { ocppIdentity: identity },
      { status: ChargerStatus.OFFLINE },
    );
  }

  private async handleBootNotification(identity: string, payload: any) {
    let charger = await this.chargerRepo.findOne({ where: { ocppIdentity: identity } });

    if (!charger) {
      // Auto-register new charger
      charger = this.chargerRepo.create({
        ocppIdentity: identity,
        manufacturer: payload.chargePointVendor || 'Unknown',
        model: payload.chargePointModel || 'Unknown',
        serialNumber: payload.chargePointSerialNumber || null,
        firmwareVersion: payload.firmwareVersion || null,
        status: ChargerStatus.AVAILABLE,
        lastBootNotification: payload,
      });
      await this.chargerRepo.save(charger);
      this.logger.log(`Auto-registered charger: ${identity}`);
    } else {
      charger.manufacturer = payload.chargePointVendor || charger.manufacturer;
      charger.model = payload.chargePointModel || charger.model;
      charger.firmwareVersion = payload.firmwareVersion || charger.firmwareVersion;
      charger.status = ChargerStatus.AVAILABLE;
      charger.lastBootNotification = payload;
      await this.chargerRepo.save(charger);
    }

    return {
      status: 'Accepted',
      currentTime: new Date().toISOString(),
      interval: 60, // heartbeat every 60s
    };
  }

  private async handleHeartbeat(identity: string) {
    await this.chargerRepo.update(
      { ocppIdentity: identity },
      { lastHeartbeat: new Date() },
    );
    return { currentTime: new Date().toISOString() };
  }

  private async handleStatusNotification(identity: string, payload: any) {
    const { connectorId, status, errorCode } = payload;

    const charger = await this.chargerRepo.findOne({ where: { ocppIdentity: identity } });
    if (!charger) return {};

    // Map OCPP status to our enum
    const statusMap: Record<string, ChargerStatus> = {
      Available: ChargerStatus.AVAILABLE,
      Preparing: ChargerStatus.PREPARING,
      Charging: ChargerStatus.CHARGING,
      SuspendedEV: ChargerStatus.SUSPENDED_EV,
      SuspendedEVSE: ChargerStatus.SUSPENDED_EVSE,
      Finishing: ChargerStatus.FINISHING,
      Unavailable: ChargerStatus.UNAVAILABLE,
      Faulted: ChargerStatus.FAULTED,
    };

    const mappedStatus = statusMap[status] || ChargerStatus.UNAVAILABLE;

    if (connectorId === 0) {
      // Charger-level status
      charger.status = mappedStatus;
      await this.chargerRepo.save(charger);
    } else {
      // Connector-level status
      let connector = await this.connectorRepo.findOne({
        where: { chargerId: charger.id, connectorId },
      });

      if (!connector) {
        connector = this.connectorRepo.create({
          chargerId: charger.id,
          connectorId,
          status: mappedStatus,
          type: ConnectorType.TYPE_2,
        });
      } else {
        connector.status = mappedStatus;
      }
      await this.connectorRepo.save(connector);
    }

    return {};
  }

  private async handleAuthorize(payload: any) {
    // For now accept all — in production, validate idTag against user DB
    return {
      idTagInfo: { status: 'Accepted' },
    };
  }

  private async handleStartTransaction(identity: string, payload: any) {
    const { connectorId, idTag, meterStart, timestamp } = payload;

    const charger = await this.chargerRepo.findOne({ where: { ocppIdentity: identity } });
    if (!charger) {
      return { transactionId: 0, idTagInfo: { status: 'Invalid' } };
    }

    // Create charging session
    const session = this.sessionRepo.create({
      chargerId: charger.id,
      connectorId,
      meterStart: meterStart || 0,
      startTime: timestamp ? new Date(timestamp) : new Date(),
      status: ChargingSessionStatus.ACTIVE,
      // userId would come from idTag lookup in production
    });
    const saved = await this.sessionRepo.save(session);

    // Generate a numeric transaction ID from the session
    const transactionId = Math.floor(Date.now() / 1000) % 1000000;
    saved.ocppTransactionId = transactionId;
    await this.sessionRepo.save(saved);

    // Update connector status
    await this.connectorRepo.update(
      { chargerId: charger.id, connectorId },
      { status: ChargerStatus.CHARGING },
    );

    this.logger.log(`Transaction started: ${transactionId} on ${identity} connector ${connectorId}`);

    return {
      transactionId,
      idTagInfo: { status: 'Accepted' },
    };
  }

  private async handleStopTransaction(identity: string, payload: any) {
    const { transactionId, meterStop, timestamp, reason } = payload;

    const session = await this.sessionRepo.findOne({
      where: { ocppTransactionId: transactionId },
    });

    if (!session) {
      this.logger.warn(`No session found for transaction ${transactionId}`);
      return { idTagInfo: { status: 'Accepted' } };
    }

    const charger = await this.chargerRepo.findOne({ where: { id: session.chargerId } });

    // Calculate energy consumed (Wh)
    const energyWh = (meterStop || 0) - session.meterStart;
    const energyKwh = energyWh / 1000;

    // Calculate cost (centavos)
    const pricePerKwh = Number(charger?.pricePerKwh) || 0; // centavos por kWh; sin precio configurado = 0
    const energyCost = Math.round(energyKwh * pricePerKwh); // centavos
    const commissionRate = session.commissionRate || 0.20;
    const commissionAmount = Math.round(energyCost * commissionRate);

    session.meterStop = meterStop || 0;
    session.endTime = timestamp ? new Date(timestamp) : new Date();
    session.status = ChargingSessionStatus.COMPLETED;
    session.energyCost = energyCost;
    session.totalCost = energyCost;
    session.commissionAmount = commissionAmount;

    await this.sessionRepo.save(session);

    // Update charger stats
    if (charger) {
      charger.totalEnergyKwh = (Number(charger.totalEnergyKwh) || 0) + energyKwh;
      charger.totalSessions = (charger.totalSessions || 0) + 1;
      await this.chargerRepo.save(charger);
    }

    // Update connector status
    if (session.connectorId) {
      await this.connectorRepo.update(
        { chargerId: session.chargerId, connectorId: session.connectorId },
        { status: ChargerStatus.AVAILABLE },
      );
    }

    this.logger.log(`Transaction stopped: ${transactionId} - ${energyKwh.toFixed(2)} kWh - ${energyCost} centavos`);

    return { idTagInfo: { status: 'Accepted' } };
  }

  private async handleMeterValues(identity: string, payload: any) {
    const { connectorId, transactionId, meterValue } = payload;

    if (transactionId) {
      const session = await this.sessionRepo.findOne({
        where: { ocppTransactionId: transactionId },
      });
      if (session) {
        session.meterValues = [...(session.meterValues || []), ...meterValue];
        await this.sessionRepo.save(session);
      }
    }

    return {};
  }
}
