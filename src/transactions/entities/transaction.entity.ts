import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { ChargingSession } from '../../sessions/entities/charging-session.entity';
import { TransactionStatus, PaymentMethod, Currency } from '../../common/enums';

@Entity('transactions')
export class Transaction extends BaseEntity {
  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  sessionId: string;

  @ManyToOne(() => ChargingSession, { nullable: true })
  @JoinColumn({ name: 'sessionId' })
  session: ChargingSession;

  @Column({ type: 'enum', enum: TransactionStatus, default: TransactionStatus.PENDING })
  status: TransactionStatus;

  @Column({ type: 'int' })
  amount: number; // centavos

  @Column({ type: 'enum', enum: Currency, default: Currency.COP })
  currency: Currency;

  @Column({ type: 'enum', enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @Column({ nullable: true })
  externalId: string; // ID de pasarela de pago

  @Column({ nullable: true })
  description: string;

  @Column('simple-json', { nullable: true })
  metadata: any;
}
