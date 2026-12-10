import { Body, CanActivate, Controller, ExecutionContext, ForbiddenException, Get, Injectable, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { UsersService } from '../users/users.service';
import { OwnerService } from './owner.service';
import { ClaimChargerDto, ListQueryDto, NearbyQueryDto, SetLocationDto, UpdatePriceDto } from './owner.dto';

/** Solo cuentas con "Mi negocio de carga" activo. Se revisa en la base, no solo en el token. */
@Injectable()
export class HostGuard implements CanActivate {
  constructor(private users: UsersService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const u = await this.users.findOne(req.user?.userId);
    if (!u?.isActive || !u.isHost) throw new ForbiddenException('Activa "Mi negocio de carga" en tu cuenta');
    return true;
  }
}

@ApiTags('owner — Mi negocio de carga')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), HostGuard)
@Controller('owner')
export class OwnerController {
  constructor(private readonly owner: OwnerService) {}

  @Get('chargers')
  @ApiOperation({ summary: 'Mis cargadores, con estado en vivo' })
  chargers(@Req() req: any) { return this.owner.myChargers(req.user.userId); }

  @Post('chargers/claim')
  @ApiOperation({ summary: 'Agregar a mi cuenta un cargador ya conectado (ID OCPP + número de serie)' })
  claim(@Req() req: any, @Body() dto: ClaimChargerDto) { return this.owner.claim(req.user.userId, dto); }

  @Get('chargers/:id')
  @ApiOperation({ summary: 'Detalle de un cargador mío' })
  charger(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.owner.getCharger(req.user.userId, id); }

  @Patch('chargers/:id/price')
  @ApiOperation({ summary: 'Cambiar mi precio (centavos por kWh y por minuto ocupado)' })
  price(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePriceDto) {
    return this.owner.updatePrice(req.user.userId, id, dto);
  }

  @Patch('chargers/:id/location')
  @ApiOperation({ summary: 'Ubicar mi cargador en el mapa' })
  location(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SetLocationDto) {
    return this.owner.setLocation(req.user.userId, id, dto);
  }

  @Get('sessions')
  @ApiOperation({ summary: 'Historial de cargas en mis cargadores' })
  @ApiQuery({ name: 'chargerId', required: false })
  sessions(@Req() req: any, @Query() q: ListQueryDto, @Query('chargerId') chargerId?: string) {
    return this.owner.mySessions(req.user.userId, q, chargerId);
  }
}

/** Mapa para conductores: público, sin ingresar. */
@ApiTags('map — Cargar mi carro')
@Controller('map')
export class MapController {
  constructor(private readonly owner: OwnerService) {}

  @Get('chargers')
  @ApiOperation({ summary: 'Puntos de carga cercanos (lat, lng, radiusKm)' })
  chargers(@Query() q: NearbyQueryDto) { return this.owner.nearby(q); }
}
