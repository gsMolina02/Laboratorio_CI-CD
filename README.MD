# Sistema Bibliotecario

Laboratorio 01 de Construcción y Evolución del Software: del modelo de datos al primer CRUD REST.

## Tecnologías

- NestJS + TypeScript (backend)
- TypeORM + pg (acceso a datos)
- PostgreSQL 17 en Docker
- class-validator / class-transformer (validación de DTO)

## Ramas

- `main`: versión estable
- `pruebas`: integración y pruebas
- `desarrollo`: trabajo en curso

## Estructura

```
backend/            API REST con NestJS
  src/persona/      CRUD de persona
  src/rol/          CRUD de rol
database/
  01_schema.sql     esquema exportado con pg_dump
docker-compose.yml  contenedor PostgreSQL (puerto 5434)
.env                contraseña local (no se versiona)
```

## Puesta en marcha

1. Crear `.env` en la raíz:

   ```
   POSTGRES_PASSWORD=tu_contraseña
   ```

2. Levantar PostgreSQL:

   ```
   docker compose up -d
   docker compose ps
   ```

3. Si la base está vacía, crear las tablas con `database/01_schema.sql`.

4. Ejecutar el backend:

   ```
   cd backend
   npm install
   npm run start:dev
   ```

La API queda disponible en `http://localhost:3000`.

## Endpoints

| Método | Ruta           | Descripción          |
|--------|----------------|----------------------|
| POST   | `/persona`     | Crear persona        |
| GET    | `/persona`     | Listar personas      |
| GET    | `/persona/:id` | Obtener por UUID     |
| PATCH  | `/persona/:id` | Actualizar persona   |
| DELETE | `/persona/:id` | Eliminar persona     |
| POST   | `/rol`         | Crear rol            |
| GET    | `/rol`         | Listar roles         |
| GET    | `/rol/:id`     | Obtener por UUID     |
| PATCH  | `/rol/:id`     | Actualizar rol       |
| DELETE | `/rol/:id`     | Eliminar rol         |

Respuestas de error: `400` si el UUID o los datos del body no son válidos, `404` si el registro no existe.
