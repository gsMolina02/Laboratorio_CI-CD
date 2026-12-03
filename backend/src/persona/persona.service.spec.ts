import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;

  // Repositorio simulado: los tests no necesitan PostgreSQL
  let repo: {
    create: jest.Mock<Persona, [CreatePersonaDto]>;
    save: jest.Mock<Promise<Persona>, [Persona]>;
    find: jest.Mock<Promise<Persona[]>, []>;
    findOneBy: jest.Mock<Promise<Persona | null>, [{ id_persona: string }]>;
    merge: jest.Mock<Persona, [Persona, UpdatePersonaDto]>;
    remove: jest.Mock<Promise<Persona>, [Persona]>;
  };

  const ejemplo = (): Persona => ({
    id_persona: '550e8400-e29b-41d4-a716-446655440000',
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1723548101',
    correo: 'ana.prueba@example.com',
    telefono: '0991234567',
    estado: true,
  });

  const dtoDesde = (persona: Persona): CreatePersonaDto => ({
    nombres: persona.nombres,
    apellidos: persona.apellidos,
    identificacion: persona.identificacion,
    correo: persona.correo,
    telefono: persona.telefono ?? undefined,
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
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  // Preparar, Ejecutar, Verificar

  it('C01: crea y guarda una persona', async () => {
    // Preparar
    const persona = ejemplo();
    const dto = dtoDesde(persona);
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // Ejecutar
    const resultado = await service.create(dto);

    // Verificar
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual(persona);
  });

  it('C02: propaga el error cuando save falla al crear', async () => {
    // Preparar
    const persona = ejemplo();
    const dto = dtoDesde(persona);
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(new Error('duplicado'));

    // Ejecutar y Verificar
    await expect(service.create(dto)).rejects.toThrow('duplicado');
    expect(repo.create).toHaveBeenCalledWith(dto);
  });

  it('C03: lista las personas registradas', async () => {
    // Preparar
    const persona = ejemplo();
    repo.find.mockResolvedValue([persona]);

    // Ejecutar
    const resultado = await service.findAll();

    // Verificar
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([persona]);
  });

  it('C04: devuelve una lista vacía cuando no hay personas', async () => {
    // Preparar
    repo.find.mockResolvedValue([]);

    // Ejecutar
    const resultado = await service.findAll();

    // Verificar
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([]);
  });

  it('C05: encuentra una persona por un id existente', async () => {
    // Preparar
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);

    // Ejecutar
    const resultado = await service.findOne(persona.id_persona);

    // Verificar
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(resultado).toEqual(persona);
  });

  it('C06: rechaza un id que no existe', async () => {
    // Preparar
    const id = ejemplo().id_persona;
    repo.findOneBy.mockResolvedValue(null);

    // Ejecutar y Verificar
    await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
  });

  it('C07: actualiza una persona existente', async () => {
    // Preparar
    const persona = ejemplo();
    const dto: UpdatePersonaDto = { correo: 'ana.nuevo@example.com' };
    repo.findOneBy.mockResolvedValue(persona);
    repo.merge.mockImplementation((entidad, cambios) =>
      Object.assign(entidad, cambios),
    );
    repo.save.mockImplementation((entidad) => Promise.resolve(entidad));

    // Ejecutar
    const resultado = await service.update(persona.id_persona, dto);

    // Verificar
    expect(repo.merge).toHaveBeenCalledWith(persona, dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado.correo).toBe('ana.nuevo@example.com');
  });

  it('C08: rechaza actualizar un id que no existe', async () => {
    // Preparar
    const id = ejemplo().id_persona;
    const dto: UpdatePersonaDto = { correo: 'ana.nuevo@example.com' };
    repo.findOneBy.mockResolvedValue(null);

    // Ejecutar y Verificar
    await expect(service.update(id, dto)).rejects.toThrow(NotFoundException);
    expect(repo.merge).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona existente', async () => {
    // Preparar
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // Ejecutar
    const resultado = await service.remove(persona.id_persona);

    // Verificar
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual({
      mensaje: `Persona con id ${persona.id_persona} eliminada`,
    });
  });

  it('C10: rechaza eliminar un id que no existe', async () => {
    // Preparar
    const id = ejemplo().id_persona;
    repo.findOneBy.mockResolvedValue(null);

    // Ejecutar y Verificar
    await expect(service.remove(id)).rejects.toThrow(
      `Persona con id ${id} no encontrada`,
    );
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
