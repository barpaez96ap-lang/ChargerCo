import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(60) firstName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(60) lastName?: string;
  @ApiPropertyOptional({ example: '3001234567' }) @IsOptional() @Matches(/^[0-9+ ]{7,20}$/, { message: 'Celular no válido' }) phone?: string;
  @ApiPropertyOptional({ example: '1990-05-21' }) @IsOptional() @ValidateIf((o) => o.birthDate !== '') @IsISO8601({ strict: true }, { message: 'Fecha no válida' }) birthDate?: string;
  @ApiPropertyOptional({ enum: ['natural', 'empresa'] }) @IsOptional() @IsIn(['natural', 'empresa']) personType?: string;
  @ApiPropertyOptional({ enum: ['CC', 'CE', 'PP', 'NIT'] }) @IsOptional() @IsIn(['CC', 'CE', 'PP', 'NIT']) documentType?: string;
  @ApiPropertyOptional({ example: '1020304050' }) @IsOptional() @ValidateIf((o) => o.documentNumber !== '') @Matches(/^[0-9A-Za-z-]{4,20}$/, { message: 'Número de documento no válido' }) documentNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) companyName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160) address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) city?: string;
}

export class ChangePasswordDto {
  @ApiProperty() @IsString() currentPassword: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(72) newPassword: string;
}
