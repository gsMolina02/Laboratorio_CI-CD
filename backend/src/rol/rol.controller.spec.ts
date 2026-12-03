import { Test, TestingModule } from '@nestjs/testing';
import { RolController } from './rol.controller';
import { RolService } from './rol.service';

const ID = '672851df-7532-4041-803c-d6eba5dcb50c';

// Servicio simulado: el controlador solo debe delegar en él
const serviceMock = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('RolController', () => {
  let controller: RolController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RolController],
      providers: [{ provide: RolService, useValue: serviceMock }],
    }).compile();

    controller = module.get<RolController>(RolController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('POST /rol delega en service.create', () => {
    const dto = { nombre: 'Operador' };
    controller.create(dto);
    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  it('GET /rol delega en service.findAll', () => {
    controller.findAll();
    expect(serviceMock.findAll).toHaveBeenCalled();
  });

  it('GET /rol/:id pasa el UUID como texto', () => {
    controller.findOne(ID);
    expect(serviceMock.findOne).toHaveBeenCalledWith(ID);
  });

  it('PATCH /rol/:id delega en service.update', () => {
    controller.update(ID, { descripcion: 'Editado' });
    expect(serviceMock.update).toHaveBeenCalledWith(ID, {
      descripcion: 'Editado',
    });
  });

  it('DELETE /rol/:id delega en service.remove', () => {
    controller.remove(ID);
    expect(serviceMock.remove).toHaveBeenCalledWith(ID);
  });
});
