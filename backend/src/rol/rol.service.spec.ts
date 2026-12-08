import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolService } from './rol.service';
import { Rol } from './entities/rol.entity';

const ID = '672851df-7532-4041-803c-d6eba5dcb50c';

const rolEjemplo: Rol = {
  id_rol: ID,
  nombre: 'Operador',
  descripcion: 'Administra el sistema',
  estado: true,
};

// Repositorio simulado: los tests no necesitan PostgreSQL
const repositorioMock = {
  create: jest.fn((dto) => ({ ...dto })),
  save: jest.fn((entidad) =>
    Promise.resolve({ id_rol: ID, estado: true, ...entidad }),
  ),
  find: jest.fn(() => Promise.resolve([rolEjemplo])),
  findOneBy: jest.fn(),
  merge: jest.fn((entidad, cambios) => Object.assign(entidad, cambios)),
  remove: jest.fn((entidad) => Promise.resolve(entidad)),
};

describe('RolService', () => {
  let service: RolService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repositorioMock },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  it('create: guarda y devuelve el rol con id', async () => {
    const dto = { nombre: 'Operador', descripcion: 'Administra el sistema' };
    const resultado = await service.create(dto);
    expect(repositorioMock.create).toHaveBeenCalledWith(dto);
    expect(resultado.id_rol).toBe(ID);
  });

  it('findAll: devuelve la lista de roles', async () => {
    await expect(service.findAll()).resolves.toEqual([rolEjemplo]);
  });

  it('findOne: devuelve el rol si existe', async () => {
    repositorioMock.findOneBy.mockResolvedValue({ ...rolEjemplo });
    await expect(service.findOne(ID)).resolves.toEqual(rolEjemplo);
    expect(repositorioMock.findOneBy).toHaveBeenCalledWith({ id_rol: ID });
  });

  it('findOne: lanza NotFoundException si no existe', async () => {
    repositorioMock.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(ID)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('update: aplica los cambios y guarda', async () => {
    repositorioMock.findOneBy.mockResolvedValue({ ...rolEjemplo });
    const resultado = await service.update(ID, { descripcion: 'Editado' });
    expect(resultado.descripcion).toBe('Editado');
    expect(repositorioMock.save).toHaveBeenCalled();
  });

  it('remove: elimina el rol', async () => {
    repositorioMock.findOneBy.mockResolvedValue({ ...rolEjemplo });
    const resultado = await service.remove(ID);
    expect(repositorioMock.remove).toHaveBeenCalled();
    expect(resultado.mensaje).toContain(ID);
  });

  it('remove: lanza NotFoundException si no existe', async () => {
    repositorioMock.findOneBy.mockResolvedValue(null);
    await expect(service.remove(ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(repositorioMock.remove).not.toHaveBeenCalled();
  });
});
