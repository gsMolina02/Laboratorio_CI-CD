import { PartialType } from '@nestjs/mapped-types';
import { CreateRolDto } from './create-rol.dto';

// Hereda los campos y las reglas del DTO de registro; todos pasan a ser opcionales
export class UpdateRolDto extends PartialType(CreateRolDto) {}
