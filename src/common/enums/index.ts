export enum UserRole {
  USER = 'user',
  HOST = 'host',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

export enum ChargerStatus {
  AVAILABLE = 'available',
  PREPARING = 'preparing',
  CHARGING = 'charging',
  SUSPENDED_EV = 'suspended_ev',
  SUSPENDED_EVSE = 'suspended_evse',
  FINISHING = 'finishing',
  RESERVED = 'reserved',
  UNAVAILABLE = 'unavailable',
  FAULTED = 'faulted',
  OFFLINE = 'offline',
}

export enum ConnectorType {
  TYPE_1 = 'type_1',
  TYPE_2 = 'type_2',
  CCS1 = 'ccs1',
  CCS2 = 'ccs2',
  CHADEMO = 'chademo',
  TESLA = 'tesla',
  GB_T = 'gb_t',
}

export enum ChargingSessionStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum TransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

export enum PaymentMethod {
  PSE = 'pse',
  NEQUI = 'nequi',
  DAVIPLATA = 'daviplata',
  CREDIT_CARD = 'credit_card',
  WALLET = 'wallet',
  SPEI = 'spei',
  PIX = 'pix',
  CRYPTO = 'crypto',
}

export enum Country {
  CO = 'CO',
  MX = 'MX',
  BR = 'BR',
  CL = 'CL',
  AR = 'AR',
  PE = 'PE',
}

export enum Currency {
  COP = 'COP',
  MXN = 'MXN',
  BRL = 'BRL',
  CLP = 'CLP',
  ARS = 'ARS',
  PEN = 'PEN',
  USD = 'USD',
}

export enum PowerType {
  AC = 'ac',
  DC = 'dc',
}

export enum OcppVersion {
  V16 = '1.6',
  V201 = '2.0.1',
}
