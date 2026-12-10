import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Location } from '../../locations/entities/location.entity';
import { User } from '../../users/entities/user.entity';
import { ChargerStatus, ConnectorType, PowerType, OcppVersion } from '../../common/enums';

@Entity('chargers')
export class Charger extends BaseEntity {
  @Column({ unique: true })
  ocppIdentity: string;

  @Column({ nullable: true })
  manufacturer: string;

  @Column({ nullable: true })
  model: string;

  @Column({ nullable: true })
  serialNumber: string;

  @Column({ nullable: true })
  firmwareVersion: string;

  @Column({ type: 'enum', enum: OcppVersion, default: OcppVersion.V16 })
  ocppVersion: OcppVersion;

  @Column({ type: 'enum', enum: ChargerStatus, default: ChargerStatus.OFFLINE })
  status: ChargerStatus;

  @Column({ type: 'enum', enum: PowerType, default: PowerType.AC })
  powerType: PowerType;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0 })
  maxPowerKw: number;

  @Column({ nullable: true })
  locationId: string;

  @ManyToOne(() => Location, (location) => location.chargers, { nullable: true })
  @JoinColumn({ name: 'locationId' })
  location: Location;

  @Column({ nullable: true })
  hostId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'hostId' })
  host: User;

  @OneToMany(() => ChargerConnector, (connector) => connector.charger)
  connectors: ChargerConnector[];

  @Column({ type: 'int', default: 0 })
  pricePerKwh: number; // centavos

  @Column({ type: 'int', default: 0 })
  idleFeePerMinute: number; // centavos

  @Column({ type: 'timestamp', nullable: true })
  lastHeartbeat: Date;

  @Column('simple-json', { nullable: true })
  lastBootNotification: any;

  @Column({ type: 'bigint', default: 0 })
  totalEnergyKwh: number;

  @Column({ type: 'int', default: 0 })
  totalSessions: number;
}

@Entity('charger_connectors')
export class ChargerConnector extends BaseEntity {
  @Column()
  connectorId: number;

  @Column({ type: 'enum', enum: ConnectorType })
  type: ConnectorType;

  @Column({ type: 'enum', enum: ChargerStatus, default: ChargerStatus.AVAILABLE })
  status: ChargerStatus;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0 })
  maxPowerKw: number;

  @Column()
  chargerId: string;

  @ManyToOne(() => Charger, (charger) => charger.connectors)
  @JoinColumn({ name: 'chargerId' })
  charger: Charger;
}
