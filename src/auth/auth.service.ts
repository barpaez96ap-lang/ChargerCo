import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { ChangePasswordDto, UpdateProfileDto } from './dto/profile.dto';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  /** Perfil público: nunca devuelve contraseña ni tokens guardados. */
  private profile(u: any) {
    return {
      id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, phone: u.phone,
      role: u.role, isHost: u.isHost, countryCode: u.countryCode,
      birthDate: u.birthDate, personType: u.personType, documentType: u.documentType, documentNumber: u.documentNumber,
      companyName: u.companyName, address: u.address, city: u.city, avatarUrl: u.avatarUrl,
      // A dónde puede entrar con su única cuenta
      access: { driver: true, owner: !!u.isHost },
    };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.usersService.findByEmail(email)) throw new ConflictException('Ya existe una cuenta con ese correo');
    const user = await this.usersService.create({
      email, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(), phone: dto.phone,
      isHost: !!dto.isHost, password: await bcrypt.hash(dto.password, 10),
    });
    return { user: this.profile(user), ...(await this.issue(user)) };
  }

  async login(email: string, password: string) {
    const user = await this.usersService.findWithSecrets({ email });
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    return { user: this.profile(user), ...(await this.issue(user)) };
  }

  async refresh(refreshToken: string) {
    let payload: any;
    try { payload = await this.jwtService.verifyAsync(refreshToken); } catch { throw new UnauthorizedException('Sesión vencida'); }
    if (payload.typ !== 'refresh') throw new UnauthorizedException('Sesión vencida');
    const user = await this.usersService.findWithSecrets({ id: payload.sub });
    if (!user?.refreshToken || !(await bcrypt.compare(refreshToken, user.refreshToken))) {
      throw new UnauthorizedException('Sesión vencida');
    }
    return { user: this.profile(user), ...(await this.issue(user)) };
  }

  async me(userId: string) {
    const user = await this.usersService.findOne(userId);
    if (!user) throw new UnauthorizedException();
    return this.profile(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: any = {};
    for (const [k, v] of Object.entries(dto)) {
      if (v === undefined) continue;
      data[k] = typeof v === 'string' ? (v.trim() === '' ? null : v.trim()) : v;
    }
    if (data.firstName === null || data.lastName === null) throw new BadRequestException('Nombre y apellido son obligatorios');
    if (data.documentType === 'NIT' && dto.personType === 'natural') throw new BadRequestException('El NIT es para empresas');
    return this.profile(await this.usersService.update(userId, data));
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersService.findWithSecrets({ id: userId });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.password))) throw new BadRequestException('La contraseña actual no es correcta');
    await this.usersService.update(userId, { password: await bcrypt.hash(dto.newPassword, 10) } as any);
    return { user: this.profile(user), ...(await this.issue(user)) }; // cierra otras sesiones
  }

  /** Guarda la foto en public/uploads/avatars y borra la anterior. */
  async setAvatar(userId: string, file: { buffer: Buffer; mimetype: string; size: number }) {
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file?.mimetype];
    if (!ext) throw new BadRequestException('Sube una imagen JPG, PNG o WEBP');
    if (file.size > 2 * 1024 * 1024) throw new BadRequestException('La foto debe pesar menos de 2 MB');
    const head = file.buffer.subarray(0, 12).toString('hex');
    const real = head.startsWith('ffd8ff') || head.startsWith('89504e47') || (head.startsWith('52494646') && file.buffer.subarray(8, 12).toString() === 'WEBP');
    if (!real) throw new BadRequestException('El archivo no es una imagen válida');
    const dir = join(__dirname, '..', '..', 'public', 'uploads', 'avatars');
    await fs.mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    await fs.writeFile(join(dir, name), file.buffer);
    const prev = (await this.usersService.findOne(userId))?.avatarUrl;
    if (prev?.startsWith('/uploads/avatars/')) await fs.unlink(join(dir, prev.split('/').pop())).catch(() => {});
    return this.profile(await this.usersService.update(userId, { avatarUrl: `/uploads/avatars/${name}` }));
  }

  /** Activa el panel de dueño en la misma cuenta. */
  async becomeHost(userId: string) {
    const user = await this.usersService.update(userId, { isHost: true });
    return { user: this.profile(user), ...(await this.issue(user)) };
  }

  async logout(userId: string) {
    await this.usersService.updateRefreshToken(userId, null);
    return { ok: true };
  }

  private async issue(user: { id: string; email: string; role: string; isHost: boolean }) {
    const base = { sub: user.id, email: user.email, role: user.role, isHost: user.isHost };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync({ ...base, typ: 'access' }, { expiresIn: '15m' }),
      this.jwtService.signAsync({ sub: user.id, typ: 'refresh' }, { expiresIn: '30d' }),
    ]);
    // Se guarda solo el hash del refresh token
    await this.usersService.updateRefreshToken(user.id, await bcrypt.hash(refreshToken, 10));
    return { accessToken, refreshToken };
  }
}
