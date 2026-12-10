import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: (process.env.NODE_ENV === 'production' ? process.env.JWT_SECRET : process.env.JWT_SECRET || 'chargeco_jwt_secret_dev_2026'),
    });
  }

  async validate(payload: any) {
    if (payload.typ !== 'access') throw new UnauthorizedException();
    return { userId: payload.sub, email: payload.email, role: payload.role, isHost: !!payload.isHost };
  }
}
