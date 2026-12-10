import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Charger } from '../chargers/entities/charger.entity';
import { ChargingSession } from '../sessions/entities/charging-session.entity';
import { ClaimChargerDto, ListQueryDto, NearbyQueryDto, SetLocationDto, UpdatePriceDto } from './owner.dto';
import { Location } from '../locations/entities/location.entity';

@Injectable()
export class OwnerService {
  constructor(
    @InjectRepository(Charger) private chargers: Repository<Charger>,
    @InjectRepository(ChargingSession) private sessions: Repository<ChargingSession>,
    @InjectRepository(Location) private locations: Repository<Location>,
  ) {}

  private view(c: Charger) {
    return {
      id: c.id, ocppIdentity: c.ocppIdentity, manufacturer: c.manufacturer, model: c.model,
      status: c.status, powerType: c.powerType, maxPowerKw: c.maxPowerKw,
      pricePerKwh: Number(c.pricePerKwh), idleFeePerMinute: Number(c.idleFeePerMinute),
      lastHeartbeat: c.lastHeartbeat, totalEnergyKwh: Number(c.totalEnergyKwh), totalSessions: c.totalSessions,
      locationId: c.locationId,
      location: c.location ? { name: c.location.name, address: c.location.address, city: c.location.city, latitude: Number(c.location.latitude), longitude: Number(c.location.longitude) } : null,
      connectors: (c.connectors || []).map((k) => ({ connectorId: k.connectorId, type: k.type, status: k.status })),
    };
  }

  async myChargers(hostId: string) {
    const list = await this.chargers.find({ where: { hostId }, relations: { connectors: true, location: true }, order: { createdAt: 'ASC' } });
    return list.map((c) => this.view(c));
  }

  /** El dueño agrega a su cuenta un cargador que ya se conectó a la red. */
  async claim(hostId: string, dto: ClaimChargerDto) {
    const c = await this.chargers.findOne({ where: { ocppIdentity: dto.ocppIdentity.trim() }, relations: { connectors: true } });
    // Mismo mensaje si no existe o si el serial no coincide: no revela qué cargadores hay
    if (!c || (c.serialNumber || '').trim().toLowerCase() !== dto.serialNumber.trim().toLowerCase()) {
      throw new NotFoundException('No encontramos un cargador conectado con ese ID y número de serie');
    }
    if (c.hostId === hostId) return this.view(c);
    if (c.hostId) throw new ConflictException('Este cargador ya pertenece a otra cuenta. Escríbenos para revisarlo.');
    c.hostId = hostId;
    await this.chargers.save(c);
    return this.view(c);
  }

  private async own(hostId: string, id: string) {
    const c = await this.chargers.findOne({ where: { id }, relations: { connectors: true, location: true } });
    if (!c) throw new NotFoundException('Cargador no encontrado');
    if (c.hostId !== hostId) throw new ForbiddenException('Este cargador no es tuyo');
    return c;
  }

  async getCharger(hostId: string, id: string) {
    return this.view(await this.own(hostId, id));
  }

  async updatePrice(hostId: string, id: string, dto: UpdatePriceDto) {
    const c = await this.own(hostId, id);
    if (dto.pricePerKwh !== undefined) c.pricePerKwh = dto.pricePerKwh;
    if (dto.idleFeePerMinute !== undefined) c.idleFeePerMinute = dto.idleFeePerMinute;
    await this.chargers.save(c);
    return this.view(c);
  }

  async mySessions(hostId: string, q: ListQueryDto, chargerId?: string) {
    const qb = this.sessions.createQueryBuilder('s')
      .innerJoin('s.charger', 'c')
      .addSelect(['c.id', 'c.ocppIdentity', 'c.model'])
      .where('c.hostId = :hostId', { hostId })
      .orderBy('s.createdAt', 'DESC')
      .take(q.limit ?? 50).skip(q.offset ?? 0);
    if (chargerId) qb.andWhere('c.id = :chargerId', { chargerId });
    const [rows, total] = await qb.getManyAndCount();
    return {
      total,
      items: rows.map((s) => {
        const kwh = Math.max(0, (s.meterStop - s.meterStart) / 1000);
        const commission = Number(s.commissionAmount);
        return {
          id: s.id, status: s.status, startTime: s.startTime, endTime: s.endTime,
          charger: { id: s.charger.id, ocppIdentity: s.charger.ocppIdentity, model: s.charger.model },
          connectorId: s.connectorId, energyKwh: Math.round(kwh * 1000) / 1000,
          totalCost: Number(s.totalCost), commission, ownerEarnings: Number(s.totalCost) - commission,
        };
      }),
    };
  }

  /** El dueño ubica su cargador en el mapa. Cada cargador tiene su propio punto (un lugar puede repetirse por nombre). */
  async setLocation(hostId: string, id: string, dto: SetLocationDto) {
    const c = await this.own(hostId, id);
    let loc = c.locationId ? await this.locations.findOne({ where: { id: c.locationId } }) : null;
    if (!loc || loc.hostId !== hostId) loc = this.locations.create({ hostId });
    Object.assign(loc, { name: dto.name.trim(), address: dto.address.trim(), city: dto.city?.trim() || null, latitude: dto.latitude, longitude: dto.longitude });
    loc = await this.locations.save(loc);
    c.locationId = loc.id; c.location = loc;
    await this.chargers.save(c);
    return this.view(c);
  }

  /** Mapa público para conductores: solo cargadores con dueño y ubicación. Sin datos privados. */
  async nearby(q: NearbyQueryDto) {
    const list = await this.chargers.createQueryBuilder('c')
      .innerJoinAndSelect('c.location', 'l')
      .leftJoinAndSelect('c.connectors', 'k')
      .where('c.hostId IS NOT NULL')
      .getMany();
    const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
    const dist = (la: number, lo: number) => {
      if (q.lat === undefined || q.lng === undefined) return null;
      const a = Math.sin(rad(la - q.lat) / 2) ** 2 + Math.cos(rad(q.lat)) * Math.cos(rad(la)) * Math.sin(rad(lo - q.lng) / 2) ** 2;
      return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
    };
    return list
      .map((c) => {
        const la = Number(c.location.latitude), lo = Number(c.location.longitude);
        return {
          id: c.id, name: c.location.name, address: c.location.address, city: c.location.city,
          latitude: la, longitude: lo, distanceKm: dist(la, lo),
          status: c.status, pricePerKwh: Number(c.pricePerKwh), idleFeePerMinute: Number(c.idleFeePerMinute),
          maxPowerKw: Number(c.maxPowerKw) || null, powerType: c.powerType,
          connectors: (c.connectors || []).map((k) => ({ type: k.type, status: k.status })),
        };
      })
      .filter((x) => x.distanceKm === null || x.distanceKm <= (q.radiusKm ?? 30))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }
}
