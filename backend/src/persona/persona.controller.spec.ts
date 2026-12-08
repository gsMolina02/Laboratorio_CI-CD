import { Test, TestingModule } from '@nestjs/testing';
import { PersonaController } from './persona.controller';
import { PersonaService } from './persona.service';

const ID = '22bc2dce-95fa-417a-8b40-8936befec8a1';

// Servicio simulado: el controlador solo debe delegar en él
const serviceMock = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('PersonaController', () => {
  let controller: PersonaController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PersonaController],
      providers: [{ provide: PersonaService, useValue: serviceMock }],
    }).compile();

    controller = module.get<PersonaController>(PersonaController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('POST /persona delega en service.create', () => {
    const dto = {
      nombres: 'Ana',
      apellidos: 'Perez',
      identificacion: 'PRUEBA-001',
      correo: 'ana.prueba@example.com',
    };
    controller.create(dto);
    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  it('GET /persona delega en service.findAll', () => {
    controller.findAll();
    expect(serviceMock.findAll).toHaveBeenCalled();
  });

  it('GET /persona/:id pasa el UUID como texto', () => {
    controller.findOne(ID);
    expect(serviceMock.findOne).toHaveBeenCalledWith(ID);
  });

  it('PATCH /persona/:id delega en service.update', () => {
    controller.update(ID, { telefono: '0987654321' });
    expect(serviceMock.update).toHaveBeenCalledWith(ID, {
      telefono: '0987654321',
    });
  });

  it('DELETE /persona/:id delega en service.remove', () => {
    controller.remove(ID);
    expect(serviceMock.remove).toHaveBeenCalledWith(ID);
  });
});
