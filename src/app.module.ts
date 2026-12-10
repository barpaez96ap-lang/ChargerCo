import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module';
import { LocationsModule } from './locations/locations.module';
import { ChargersModule } from './chargers/chargers.module';
import { SessionsModule } from './sessions/sessions.module';
import { TransactionsModule } from './transactions/transactions.module';
import { AuthModule } from './auth/auth.module';
import { OcppModule } from './ocpp/ocpp.module';
import { OwnerModule } from './owner/owner.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      // DB_TYPE=mysql en Hostinger; postgres en desarrollo / VPS
      type: (process.env.DB_TYPE as any) || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || (process.env.DB_TYPE === 'mysql' ? '3306' : '5432')),
      username: process.env.DB_USER || 'chargeco',
      password: process.env.DB_PASS || 'chargeco_dev_2026',
      database: process.env.DB_NAME || 'chargeco',
      autoLoadEntities: true,
      synchronize: true, // crea/actualiza tablas solo; reemplazar por migraciones antes de tener datos reales
    }),
    UsersModule,
    LocationsModule,
    ChargersModule,
    SessionsModule,
    TransactionsModule,
    AuthModule,
    OcppModule,
    OwnerModule,
  ],
})
export class AppModule {}
