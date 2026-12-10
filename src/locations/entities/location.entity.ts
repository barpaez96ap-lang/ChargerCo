import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { Charger } from '../../chargers/entities/charger.entity';

@Entity('locations')
export class Location extends BaseEntity {
  @Column()
  name: string;

  @Column()
  address: string;

  @Column({ nullable: true })
  city: string;

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  longitude: number;

  @Column({ nullable: true })
  description: string;

  @Column('simple-json', { nullable: true })
  amenities: string[];

  @Column('simple-json', { nullable: true })
  photos: string[];

  @Column({ default: true })
  isPublic: boolean;

  @Column()
  hostId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'hostId' })
  host: User;

  @OneToMany(() => Charger, (charger) => charger.location)
  chargers: Charger[];
}
