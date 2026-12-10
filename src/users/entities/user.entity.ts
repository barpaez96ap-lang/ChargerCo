import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { UserRole, PaymentMethod } from '../../common/enums';

@Entity('users')
export class User extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  password: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @Column({ type: 'bigint', default: 0 })
  walletBalance: number;

  @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
  preferredPaymentMethod: PaymentMethod;

  @Column({ nullable: true, select: false })
  refreshToken: string;

  // Una sola cuenta: todo usuario puede cargar su carro; si además tiene cargadores, isHost = true
  @Column({ default: false })
  isHost: boolean;

  @Column({ default: true })
  isActive: boolean;

  // ── Perfil ("Mis datos") ──
  @Column({ type: 'date', nullable: true })
  birthDate: string;

  @Column({ type: 'varchar', length: 10, default: 'natural' })
  personType: string; // natural | empresa

  @Column({ type: 'varchar', length: 5, nullable: true })
  documentType: string; // CC | CE | PP | NIT

  @Column({ type: 'varchar', length: 30, nullable: true })
  documentNumber: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  companyName: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  city: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  avatarUrl: string;
}
