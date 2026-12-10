import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { Charger } from '../../chargers/entities/charger.entity';
import { ChargingSessionStatus } from '../../common/enums';

@Entity('charging_sessions')
export class ChargingSession extends BaseEntity {
  @Column({ nullable: true })
  userId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  chargerId: string;

  @ManyToOne(() => Charger)
  @JoinColumn({ name: 'chargerId' })
  charger: Charger;

  @Column({ type: 'int', nullable: true })
  connectorId: number;

  @Column({ type: 'int', nullable: true })
  ocppTransactionId: number;

  @Column({ type: 'enum', enum: ChargingSessionStatus, default: ChargingSessionStatus.PENDING })
  status: ChargingSessionStatus;

  @Column({ type: 'timestamp', nullable: true })
  startTime: Date;

  @Column({ type: 'timestamp', nullable: true })
  endTime: Date;

  @Column({ type: 'int', default: 0 })
  meterStart: number; // Wh

  @Column({ type: 'int', default: 0 })
  meterStop: number; // Wh

  @Column({ type: 'int', default: 0 })
  energyCost: number; // centavos

  @Column({ type: 'int', default: 0 })
  idleCost: number; // centavos

  @Column({ type: 'int', default: 0 })
  totalCost: number; // centavos

  @Column({ type: 'decimal', precision: 5, scale: 4, default: 0.20 })
  commissionRate: number;

  @Column({ type: 'int', default: 0 })
  commissionAmount: number; // centavos

  @Column('simple-json', { nullable: true })
  meterValues: any[];
}
