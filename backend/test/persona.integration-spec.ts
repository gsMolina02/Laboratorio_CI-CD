import { NotFoundException } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { PersonaModule } from '../src/persona/persona.module';
import { PersonaService } from '../src/persona/persona.service';

// Pruebas de integración: PersonaService contra una base PostgreSQL real.
// Usa las variables DB_TEST_* (en local se leen del .env de la raíz;
// en CI las define el job "integracion-postgres").
describe('PersonaService (integración con PostgreSQL)', () => {
  let moduleRef: TestingModule;
  let service: PersonaService;
  let dataSource: DataSource;

  const personaBase = {
    nombres: 'Ana',
    apellidos: 'Pérez',
    identificacion: '0102030405',
    correo: 'ana.perez@example.com',
    telefono: '0999999999',
  };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' }),
        TypeOrmModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (config: ConfigService) => {
            const database = config.get<string>(
              'DB_TEST_NAME',
              'biblioteca_test_db',
            );
            // Protección: estas pruebas borran datos, nunca contra la BD de desarrollo
            if (!database.includes('test')) {
              throw new Error(
                `DB_TEST_NAME="${database}" no parece una base de pruebas`,
              );
            }
            return {
              type: 'postgres',
              host: config.get<string>('DB_TEST_HOST', '127.0.0.1'),
              port: Number(config.get('DB_TEST_PORT', 5435)),
              username: config.get<string>('DB_TEST_USER', 'biblioteca_test'),
              password: config.getOrThrow<string>('DB_TEST_PASSWORD'),
              database,
              autoLoadEntities: true,
              synchronize: false, // el esquema viene de database/01_schema.sql
            };
          },
        }),
        PersonaModule,
      ],
    }).compile();

    service = moduleRef.get(PersonaService);
    dataSource = moduleRef.get(DataSource);
  });

  beforeEach(async () => {
    // Cada prueba empieza con las tablas vacías
    await dataSource.query(
      'TRUNCATE TABLE usuario_rol, usuario, persona RESTART IDENTITY CASCADE',
    );
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('crea una persona y la BD genera el uuid y el estado por defecto', async () => {
    const creada = await service.create(personaBase);

    expect(creada.id_persona).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(creada.estado).toBe(true);

    const [fila] = await dataSource.query(
      'SELECT nombres, identificacion FROM persona WHERE id_persona = $1',
      [creada.id_persona],
    );
    expect(fila).toEqual({ nombres: 'Ana', identificacion: '0102030405' });
  });

  it('lista todas las personas guardadas', async () => {
    await service.create(personaBase);
    await service.create({
      ...personaBase,
      identificacion: '1112223334',
      correo: 'otra@example.com',
    });

    const personas = await service.findAll();

    expect(personas).toHaveLength(2);
  });

  it('busca una persona por id', async () => {
    const creada = await service.create(personaBase);

    const encontrada = await service.findOne(creada.id_persona);

    expect(encontrada).toMatchObject(personaBase);
  });

  it('lanza NotFoundException si el id no existe', async () => {
    await expect(
      service.findOne('00000000-0000-0000-0000-000000000000'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('actualiza solo los campos enviados', async () => {
    const creada = await service.create(personaBase);

    await service.update(creada.id_persona, { telefono: '0888888888' });

    const actualizada = await service.findOne(creada.id_persona);
    expect(actualizada.telefono).toBe('0888888888');
    expect(actualizada.nombres).toBe('Ana');
  });

  it('elimina la persona de la BD', async () => {
    const creada = await service.create(personaBase);

    const respuesta = await service.remove(creada.id_persona);

    expect(respuesta.mensaje).toContain(creada.id_persona);
    const [{ total }] = await dataSource.query(
      'SELECT COUNT(*)::int AS total FROM persona',
    );
    expect(total).toBe(0);
  });

  it('la BD rechaza una identificación duplicada (UNIQUE)', async () => {
    await service.create(personaBase);

    await expect(
      service.create({ ...personaBase, correo: 'duplicado@example.com' }),
    ).rejects.toMatchObject({ driverError: { code: '23505' } });
  });
});
