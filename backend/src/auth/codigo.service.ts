import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';

@Injectable()
export class CodigoService {
  constructor(private readonly config: ConfigService) {}

  generar(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  resumen(codigo: string): string {
    return createHmac('sha256', this.config.getOrThrow<string>('OTP_PEPPER'))
      .update(codigo)
      .digest('hex');
  }

  coincide(codigo: string, resumenGuardado: string): boolean {
    const calculado = Buffer.from(this.resumen(codigo), 'hex');
    const guardado = Buffer.from(resumenGuardado, 'hex');
    if (calculado.length !== guardado.length) return false;
    return timingSafeEqual(calculado, guardado);
  }
}
