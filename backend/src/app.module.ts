import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PersonaModule } from './persona/persona.module';
import { RolModule } from './rol/rol.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('POSTGRES_HOST', '127.0.0.1'),
        port: Number(configService.get('POSTGRES_PORT', 5434)),
        username: 'biblioteca',
        password: configService.getOrThrow<string>('POSTGRES_PASSWORD'),
        database: 'biblioteca_db',
        autoLoadEntities: true,
        // El esquema lo gestiona database/01_schema.sql; TypeORM no debe alterarlo
        synchronize: false,
      }),
    }),
    PersonaModule,
    RolModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
