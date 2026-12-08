import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolService } from './rol.service';
import { Rol } from './entities/rol.entity';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';

describe('RolService', () => {
  let service: RolService;

  // Repositorio simulado: los tests no necesitan PostgreSQL
  let repo: {
    create: jest.Mock<Rol, [CreateRolDto]>;
    save: jest.Mock<Promise<Rol>, [Rol]>;
    find: jest.Mock<Promise<Rol[]>, []>;
    findOneBy: jest.Mock<Promise<Rol | null>, [{ id_rol: string }]>;
    merge: jest.Mock<Rol, [Rol, UpdateRolDto]>;
    remove: jest.Mock<Promise<Rol>, [Rol]>;
  };

  const ejemplo = (): Rol => ({
    id_rol: '672851df-7532-4041-803c-d6eba5dcb50c',
    nombre: 'Bibliotecario',
    descripcion: 'Gestiona préstamos y devoluciones',
    estado: true,
  });

  const dtoDesde = (rol: Rol): CreateRolDto => ({
    nombre: rol.nombre,
    descripcion: rol.descripcion ?? undefined,
  });

  beforeEach(async () => {
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      merge: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  // Preparar, Ejecutar, Verificar

  it('R01: crea y guarda un rol', async () => {
    // Preparar
    const rol = ejemplo();
    const dto = dtoDesde(rol);
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    // Ejecutar
    const resultado = await service.create(dto);

    // Verificar
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual(rol);
  });

  it('R02: propaga el error cuando save falla al crear', async () => {
    // Preparar
    const rol = ejemplo();
    const dto = dtoDesde(rol);
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(new Error('duplicado'));

    // Ejecutar y Verificar
    await expect(service.create(dto)).rejects.toThrow('duplicado');
    expect(repo.create).toHaveBeenCalledWith(dto);
  });

  it('R03: lista los roles registrados', async () => {
    // Preparar
    const rol = ejemplo();
    repo.find.mockResolvedValue([rol]);

    // Ejecutar
    const resultado = await service.findAll();

    // Verificar
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([rol]);
  });

  it('R04: devuelve una lista vacía cuando no hay roles', async () => {
    // Preparar
    repo.find.mockResolvedValue([]);

    // Ejecutar
    const resultado = await service.findAll();

    // Verificar
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([]);
  });

  it('R05: encuentra un rol por un id existente', async () => {
    // Preparar
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);

    // Ejecutar
    const resultado = await service.findOne(rol.id_rol);

    // Verificar
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(resultado).toEqual(rol);
  });

  it('R06: rechaza un id que no existe', async () => {
    // Preparar
    const id = ejemplo().id_rol;
    repo.findOneBy.mockResolvedValue(null);

    // Ejecutar y Verificar
    await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
  });

  it('R07: actualiza un rol existente', async () => {
    // Preparar
    const rol = ejemplo();
    const dto: UpdateRolDto = { descripcion: 'Atiende la sala de lectura' };
    repo.findOneBy.mockResolvedValue(rol);
    repo.merge.mockImplementation((entidad, cambios) =>
      Object.assign(entidad, cambios),
    );
    repo.save.mockImplementation((entidad) => Promise.resolve(entidad));

    // Ejecutar
    const resultado = await service.update(rol.id_rol, dto);

    // Verificar
    expect(repo.merge).toHaveBeenCalledWith(rol, dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(resultado.descripcion).toBe('Atiende la sala de lectura');
  });

  it('R08: rechaza actualizar un id que no existe', async () => {
    // Preparar
    const id = ejemplo().id_rol;
    const dto: UpdateRolDto = { estado: false };
    repo.findOneBy.mockResolvedValue(null);

    // Ejecutar y Verificar
    await expect(service.update(id, dto)).rejects.toThrow(NotFoundException);
    expect(repo.merge).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('R09: elimina un rol existente', async () => {
    // Preparar
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(rol);

    // Ejecutar
    const resultado = await service.remove(rol.id_rol);

    // Verificar
    expect(repo.remove).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual({
      mensaje: `Rol con id ${rol.id_rol} eliminado`,
    });
  });

  it('R10: rechaza eliminar un id que no existe', async () => {
    // Preparar
    const id = ejemplo().id_rol;
    repo.findOneBy.mockResolvedValue(null);

    // Ejecutar y Verificar
    await expect(service.remove(id)).rejects.toThrow(
      `Rol con id ${id} no encontrado`,
    );
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
