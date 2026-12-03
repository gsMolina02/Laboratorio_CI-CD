import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Valida los DTO antes de que los datos lleguen al servicio y a la BD
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // elimina propiedades que no están en el DTO
      forbidNonWhitelisted: true, // responde 400 si llegan propiedades no permitidas
      transform: true, // convierte el body a la instancia del DTO
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
