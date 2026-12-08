import { NotFoundException } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RolModule } from '../src/rol/rol.module';
import { RolService } from '../src/rol/rol.service';

// Pruebas de integración: RolService contra una base PostgreSQL real.
// Usa las variables DB_TEST_* (en local se leen del .env de la raíz;
// en CI las define el job "integracion-postgres").
describe('RolService (integración con PostgreSQL)', () => {
  let moduleRef: TestingModule;
  let service: RolService;
  let dataSource: DataSource;

  const rolBase = {
    nombre: 'Bibliotecario',
    descripcion: 'Gestiona préstamos y devoluciones',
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
        RolModule,
      ],
    }).compile();

    service = moduleRef.get(RolService);
    dataSource = moduleRef.get(DataSource);
  });

  beforeEach(async () => {
    // Cada prueba empieza con las tablas vacías
    await dataSource.query('TRUNCATE TABLE usuario_rol, rol CASCADE');
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('crea un rol y la BD genera el uuid y el estado por defecto', async () => {
    const creado = await service.create(rolBase);

    expect(creado.id_rol).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(creado.estado).toBe(true);

    const [fila] = await dataSource.query(
      'SELECT nombre, descripcion FROM rol WHERE id_rol = $1',
      [creado.id_rol],
    );
    expect(fila).toEqual(rolBase);
  });

  it('guarda la descripción como NULL cuando no se envía', async () => {
    const creado = await service.create({ nombre: 'Lector' });

    const encontrado = await service.findOne(creado.id_rol);

    expect(encontrado.descripcion).toBeNull();
  });

  it('lista todos los roles guardados', async () => {
    await service.create(rolBase);
    await service.create({ nombre: 'Administrador' });

    const roles = await service.findAll();

    expect(roles).toHaveLength(2);
  });

  it('busca un rol por id', async () => {
    const creado = await service.create(rolBase);

    const encontrado = await service.findOne(creado.id_rol);

    expect(encontrado).toMatchObject(rolBase);
  });

  it('lanza NotFoundException si el id no existe', async () => {
    await expect(
      service.findOne('00000000-0000-0000-0000-000000000000'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('actualiza solo los campos enviados', async () => {
    const creado = await service.create(rolBase);

    await service.update(creado.id_rol, { estado: false });

    const actualizado = await service.findOne(creado.id_rol);
    expect(actualizado.estado).toBe(false);
    expect(actualizado.nombre).toBe('Bibliotecario');
  });

  it('elimina el rol de la BD', async () => {
    const creado = await service.create(rolBase);

    const respuesta = await service.remove(creado.id_rol);

    expect(respuesta.mensaje).toContain(creado.id_rol);
    const [{ total }] = await dataSource.query(
      'SELECT COUNT(*)::int AS total FROM rol',
    );
    expect(total).toBe(0);
  });

  it('la BD rechaza un nombre de rol duplicado (UNIQUE)', async () => {
    await service.create(rolBase);

    await expect(
      service.create({ nombre: rolBase.nombre, descripcion: 'Otro' }),
    ).rejects.toMatchObject({ driverError: { code: '23505' } });
  });
});
