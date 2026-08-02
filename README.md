# Proyecto Eventos - Backend II

API REST para una **Plataforma de Eventos e Inscripciones**, desarrollada como proyecto final del curso Backend II.

Esta pre-entrega construye la **entidad Event y su lógica de negocio**: CRUD completo, control de permisos por rol y propiedad, listado con filtros/paginación/ordenamiento, sobre la base de las entregas anteriores (arquitectura por capas, registro/login con JWT y cookies, Passport, roles).

## Tecnologías

- Node.js
- Express
- Mongoose (MongoDB)
- Passport (estrategias local y JWT)
- bcrypt (hash de contraseñas)
- jsonwebtoken
- cookie-parser
- dotenv
- Módulos ESM (import/export)

## Instalación

```bash
git clone <url-del-repositorio>
cd proyecto-eventos
npm install
```

## Configuración de variables de entorno

```bash
cp .env.example .env
```

| Variable        | Descripción                                          |
|------------------|-------------------------------------------------------|
| PORT             | Puerto en el que corre el servidor                    |
| NODE_ENV         | Entorno de ejecución (development/production)         |
| MONGO_URL        | URL de conexión a MongoDB                              |
| JWT_SECRET       | Secreto usado para firmar los JWT                      |
| JWT_EXPIRES_IN   | Tiempo de expiración del JWT (ej: `1h`, `15m`, `7d`)   |

## Cómo ejecutar

```bash
npm run dev
```

El servidor levanta por defecto en `http://localhost:8080`.

## Estructura de carpetas

proyecto-eventos/
├── src/
│ ├── app.js
│ ├── server.js
│ ├── config/
│ │ ├── db.config.js # conexión a MongoDB
│ │ └── passport.config.js # estrategias local (register/login) y jwt (current)
│ ├── routes/
│ │ ├── events.router.js
│ │ ├── sessions.router.js
│ │ └── users.router.js
│ ├── controllers/
│ │ ├── events.controller.js
│ │ ├── sessions.controller.js
│ │ └── users.controller.js
│ ├── services/
│ │ ├── events.service.js # toda la lógica de negocio de eventos
│ │ └── sessions.service.js
│ ├── repositories/
│ │ ├── events.repository.js
│ │ └── users.repository.js
│ ├── dao/
│ │ ├── events.dao.js
│ │ └── users.dao.js
│ ├── models/
│ │ ├── User.js
│ │ └── Event.js
│ ├── middlewares/
│ │ ├── auth.middleware.js # verifica el JWT de la cookie (Passport JWT strategy)
│ │ └── authorize.middleware.js # controla el rol requerido por ruta
│ └── utils/
│ ├── hash.js
│ ├── jwt.js
│ └── validators.js # incluye validadores de User y de Event
├── .env.example
├── .gitignore
├── package.json
└── README.md

## Modelo Event

| Campo       | Tipo     | Detalle                                                   |
|-------------|----------|-------------------------------------------------------------|
| title       | String   | obligatorio                                                 |
| description | String   | obligatorio                                                 |
| category    | String   | obligatorio                                                 |
| date        | Date     | obligatorio, debe ser una fecha futura al crear              |
| location    | String   | obligatorio                                                  |
| capacity    | Number   | obligatorio, > 0                                             |
| price       | Number   | >= 0 (default 0)                                             |
| status      | String   | `draft` \| `published` \| `cancelled` \| `finished` (default `draft`) |
| organizer   | ObjectId | referencia a `User` (nunca se guarda el objeto embebido)     |

## Rutas de eventos

| Método | Ruta                     | Acceso                          | Descripción                                   |
|--------|--------------------------|----------------------------------|------------------------------------------------|
| POST   | /api/events              | `organizer`, `admin`             | Crea un evento (organizer = `req.user.id`)     |
| GET    | /api/events              | público                          | Lista eventos, con filtros/paginación/orden    |
| GET    | /api/events/:id          | público                          | Consulta un evento puntual                     |
| PUT    | /api/events/:id          | dueño del evento o `admin`       | Actualiza datos del evento (no el status)      |
| PATCH  | /api/events/:id/status   | dueño del evento o `admin`       | Cambia el status del evento                    |

### POST /api/events

Requiere la cookie de sesión (login previo) con rol `organizer` o `admin`. El campo `organizer` **nunca** se toma del body: se asigna automáticamente desde `req.user.id`.

**Body:**
```json
{
  "title": "Workshop de Node.js",
  "description": "Introducción práctica a Node y Express",
  "category": "workshop",
  "date": "2026-12-01T18:00:00.000Z",
  "location": "CABA",
  "capacity": 30,
  "price": 1500
}
```

**Response 201:**
```json
{
  "status": "success",
  "payload": {
    "id": "665f2a...",
    "title": "Workshop de Node.js",
    "category": "workshop",
    "date": "2026-12-01T18:00:00.000Z",
    "location": "CABA",
    "capacity": 30,
    "price": 1500,
    "status": "draft",
    "organizer": "665f10..."
  }
}
```

**Errores:**

| Caso                          | Status | Mensaje                                          |
|--------------------------------|--------|-----------------------------------------------------|
| Rol `user` (sin permiso)       | 403    | "No tenés permisos para realizar esta acción"       |
| Campos obligatorios faltantes | 400    | "Faltan campos obligatorios"                        |
| `capacity` <= 0                | 400    | "La capacidad debe ser un número mayor a 0"         |
| `price` negativo               | 400    | "El precio no puede ser negativo"                   |
| Fecha pasada                   | 400    | "No se puede crear un evento con fecha pasada"      |

### GET /api/events — Filtros, paginación y ordenamiento

Query params soportados:

| Param      | Ejemplo              | Descripción                                    |
|------------|----------------------|--------------------------------------------------|
| status     | `?status=published`  | Filtra por estado                                 |
| category   | `?category=workshop` | Filtra por categoría                              |
| location   | `?location=CABA`     | Filtra por ubicación                              |
| dateFrom   | `?dateFrom=2026-01-01` | Eventos desde esa fecha (inclusive)             |
| dateTo     | `?dateTo=2026-12-31`   | Eventos hasta esa fecha (inclusive)              |
| page       | `?page=2`             | Página (default 1)                                |
| limit      | `?limit=5`            | Resultados por página (default 10, máximo 50)     |
| sort       | `?sort=date` / `?sort=-date` | Orden ascendente/descendente por fecha (default: `date` ascendente) |

**Ejemplo:**
```bash
curl "http://localhost:8080/api/events?status=published&category=workshop&page=2&limit=5"
```

**Response 200:**
```json
{
  "status": "success",
  "data": [ /* array de eventos */ ],
  "page": 2,
  "limit": 5,
  "total": 12,
  "totalPages": 3
}
```

### GET /api/events/:id

**Response 200:** el evento encontrado.
**Response 404:** `{ "status": "error", "message": "El evento no existe" }` (evento inexistente o id con formato inválido).

### PUT /api/events/:id

Requiere ser el dueño del evento o `admin`. No permite cambiar `status` ni `organizer` desde acá (para eso existe el endpoint dedicado). Un evento `cancelled` no puede modificarse.

**Errores:**

| Caso                                | Status |
|--------------------------------------|--------|
| No autenticado                       | 401    |
| Rol sin permiso / no es el dueño     | 403    |
| Evento inexistente                   | 404    |
| Evento cancelado                     | 400    |
| `capacity`/`price`/`date` inválidos  | 400    |

### PATCH /api/events/:id/status

Cambia el `status` del evento (por ejemplo, para publicarlo o cancelarlo). Cancelar **nunca** elimina el evento físicamente, solo cambia su estado.

**Body:**
```json
{ "status": "cancelled" }
```

**Reglas:**
- Solo el dueño del evento o un `admin` pueden cambiar el estado.
- No se puede modificar el estado de un evento ya `cancelled`.
- No se puede pasar a `published` un evento `finished` o `cancelled`.

---

## Rutas de sesiones (de entregas anteriores)

| Método | Ruta                     | Descripción                                    |
|--------|--------------------------|--------------------------------------------------|
| POST   | /api/sessions/register   | Registro seguro de usuarios                       |
| POST   | /api/sessions/login      | Login: valida credenciales y setea cookie con JWT |
| GET    | /api/sessions/current    | Devuelve el usuario autenticado                   |
| POST   | /api/sessions/logout     | Elimina la cookie de sesión                       |
| GET    | /api/users               | Lista usuarios (solo `admin`)                     |

## Casos a probar antes de entregar

1. Crear evento con rol `user` → 403
2. Crear evento con fecha pasada → 400
3. Crear evento con `capacity: 0` → 400
4. `organizer` modifica evento propio → éxito
5. `organizer` modifica evento ajeno → 403
6. `admin` modifica evento de otro organizador → éxito
7. Cambiar estado de un evento ya cancelado → 400
8. Listar con filtros: `?status=published&category=workshop&page=2&limit=5`
9. Consultar evento inexistente → 404

## Arquitectura

Toda la validación de negocio (campos obligatorios, fecha futura, capacidad/precio válidos, permisos por rol y propiedad, transiciones de estado) vive en `services/events.service.js`. Los `controllers` solo reciben `req`/`res` y delegan; el acceso a datos vive en `repositories`/`dao`.

routes/events.router.js → define rutas + middlewares (authenticate, authorize)
controllers/events.controller.js → recibe req/res, mapea errores de negocio a status HTTP
services/events.service.js → TODA la lógica de negocio y permisos
repositories/events.repository.js → abstracción sobre el DAO
dao/events.dao.js → acceso directo a Mongoose (find, filtros, paginación)
models/Event.js → esquema de Mongoose + enum de status
middlewares/auth.middleware.js → autenticación (Passport JWT vía cookie)
middlewares/authorize.middleware.js → autorización por rol

## Próximas entregas

- Inscripciones a eventos y control de cupos
- Tickets
- Notificaciones