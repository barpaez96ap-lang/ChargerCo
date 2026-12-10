import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsLatitude, IsLongitude, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class ClaimChargerDto {
  @ApiProperty({ example: 'SIM-CHARGER-001', description: 'ID OCPP configurado en el cargador' })
  @IsString() @MaxLength(100) ocppIdentity: string;

  @ApiProperty({ example: 'SIM-SN-001', description: 'Número de serie que aparece en la etiqueta del cargador' })
  @IsString() @MaxLength(100) serialNumber: string;
}

export class UpdatePriceDto {
  @ApiPropertyOptional({ example: 140000, description: 'Centavos por kWh (140000 = $1.400 COP)' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2000000) pricePerKwh?: number;

  @ApiPropertyOptional({ example: 30000, description: 'Centavos por minuto ocupado después de cargar' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(500000) idleFeePerMinute?: number;
}

export class ListQueryDto {
  @ApiPropertyOptional({ default: 50 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) limit?: number;
  @ApiPropertyOptional({ default: 0 }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) offset?: number;
}

export class SetLocationDto {
  @ApiProperty({ example: 'Conjunto Altos de Usaquén · Visitantes' }) @IsString() @MinLength(2) @MaxLength(120) name: string;
  @ApiProperty({ example: 'Calle 140 # 12-30' }) @IsString() @MinLength(3) @MaxLength(160) address: string;
  @ApiPropertyOptional({ example: 'Bogotá' }) @IsOptional() @IsString() @MaxLength(80) city?: string;
  @ApiProperty({ example: 4.7213 }) @Type(() => Number) @IsLatitude() latitude: number;
  @ApiProperty({ example: -74.0352 }) @Type(() => Number) @IsLongitude() longitude: number;
}

export class NearbyQueryDto {
  @ApiPropertyOptional({ example: 4.711 }) @IsOptional() @Type(() => Number) @IsLatitude() lat?: number;
  @ApiPropertyOptional({ example: -74.072 }) @IsOptional() @Type(() => Number) @IsLongitude() lng?: number;
  @ApiPropertyOptional({ default: 30 }) @IsOptional() @Type(() => Number) @IsNumber() @Min(1) @Max(500) radiusKm?: number;
}
