import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength, MaxLength, IsBoolean } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'ana@correo.com' }) @IsEmail() email: string;
  @ApiProperty({ example: 'ClaveSegura123' }) @IsString() @MinLength(8) @MaxLength(72) password: string;
  @ApiProperty({ example: 'Ana' }) @IsString() @MinLength(1) @MaxLength(60) firstName: string;
  @ApiProperty({ example: 'Gómez' }) @IsString() @MinLength(1) @MaxLength(60) lastName: string;
  @ApiPropertyOptional({ example: '3001234567' }) @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @ApiPropertyOptional({ description: 'true si la persona tiene cargadores', default: false })
  @IsOptional() @IsBoolean() isHost?: boolean;
}

export class LoginDto {
  @ApiProperty({ example: 'ana@correo.com' }) @IsEmail() email: string;
  @ApiProperty({ example: 'ClaveSegura123' }) @IsString() password: string;
}

export class RefreshDto {
  @ApiProperty() @IsString() refreshToken: string;
}
