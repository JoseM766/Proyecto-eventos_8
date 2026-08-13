# Proyecto Eventos - Backend II

API REST para una Plataforma de Eventos e Inscripciones, desarrollada como proyecto final del curso Backend II.

Esta pre-entrega (**Pre-entrega 8**) no suma funcionalidades nuevas: refactoriza la API existente hacia una **arquitectura profesional en capas** (DAO → Repository → Service → Controller, más DTOs para las respuestas), sin cambiar el comportamiento externo de ningún endpoint. Registro, login, eventos, tickets, inscripciones, cupos, permisos y notificaciones por email siguen funcionando exactamente igual que antes.

## Tecnologías

- Node.js, Express, Mongoose (MongoDB)
- bcrypt, jsonwebtoken, Passport.js (passport-local, passport-jwt)
- Nodemailer (envío de emails)
- dotenv, cookie-parser

## Instalación

```bash
git clone <url-del-repositorio>
cd proyecto-eventos_8
npm install
```

## Variables de entorno

```bash
cp .env.example .env
```

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor |
| `NODE_ENV` | Entorno de ejecución |
| `MONGO_URL` | Conexión a MongoDB |
| `JWT_SECRET` | Secreto para firmar JWT |
| `JWT_EXPIRES_IN` | Expiración del JWT |
| `MAIL_HOST` | Host SMTP (ej: smtp.gmail.com) |
| `MAIL_PORT` | Puerto SMTP (ej: 587) |
| `MAIL_USER` | Usuario/email de la cuenta que envía |
| `MAIL_PASS` | Contraseña de aplicación (nunca la contraseña normal) |
| `MAIL_FROM` | Remitente que ve el usuario |

## Cómo ejecutar

```bash
npm run dev
```

## Arquitectura en capas

Esta pre-entrega separa responsabilidades en capas formales. Cada capa solo se comunica con la inmediatamente inferior:

```
Request → Controller → Service → Repository → DAO → Modelo (Mongoose) → MongoDB
                ↑
              DTO (da forma a la respuesta final)
```

### DAO (Data Access Object)

`UserDAO`, `EventDAO`, `TicketDAO`. Son los **únicos** archivos de todo el proyecto que importan modelos de Mongoose directamente. Exponen operaciones puras de acceso a datos, sin lógica de negocio: `findById`, `findOne`, `create`, `update`, `count`, etc.

### Repository

`UserRepository`, `EventRepository`, `TicketRepository`. Usan el DAO correspondiente; no importan modelos. Exponen métodos orientados al dominio: `findByEmail`, `findPublishedEvents`, `countActiveTickets`, `cancelTicket`, etc. Pueden combinar más de una llamada al DAO, pero no contienen reglas de negocio.

### Service

`SessionService`, `EventService`, `TicketService`. Consumen repositories, nunca DAOs ni modelos directamente. Acá vive **toda la lógica de negocio**:

- Cálculo de cupos ocupados y validación de disponibilidad.
- Validación de estados del evento (publicado / cancelado / finalizado).
- Prevención de inscripciones duplicadas.
- Verificación de permisos sobre recursos propios (ej: un organizer solo edita sus propios eventos).
- Disparo de notificaciones por email.
- Decisión de qué código de error corresponde ante cada regla de negocio incumplida (400/403/404/409).

### Controller

`sessions.controller`, `events.controller`, `tickets.controller`. Solo coordinan request/response: extraen datos de `body`/`params`/`query`/`session`, llaman al Service, mapean el resultado a un DTO y devuelven la respuesta. No importan modelos de Mongoose, no calculan cupos ni resuelven reglas de negocio.

### DTO (Data Transfer Object)

`user.dto`, `event.dto`, `ticket.dto`. Controlan qué campos viajan en cada respuesta. Ninguna respuesta expone `password`, ni siquiera hasheada. Cuando una respuesta usa `populate` (por ejemplo, el organizer viendo los tickets de un evento con los datos del usuario inscripto), el DTO también filtra el documento populado, dejando pasar solo `id`, `first_name`, `last_name`, `email`.

## Manejo de errores

Middleware centralizado de errores que estandariza el formato de respuesta en toda la API, distinguiendo:

| Código | Significado |
|---|---|
| 400 | Datos inválidos |
| 401 | No autenticado |
| 403 | Sin permisos |
| 404 | No encontrado |
| 409 | Conflicto (duplicado, sin cupo) |
| 500 | Error interno |

Los Services lanzan errores de negocio tipados (`CustomError` con `statusCode` y `message`); el middleware los traduce a la respuesta HTTP final, evitando que un error de negocio termine devolviendo un 500 genérico.

## Modelo Ticket

Solo referencias, sin objetos embebidos:

| Campo | Tipo | Descripción |
|---|---|---|
| `user` | ObjectId (ref User) | Quien se inscribió |
| `event` | ObjectId (ref Event) | A qué evento |
| `status` | String enum | `pending`, `confirmed`, `cancelled` |
| `quantity` | Number | Cantidad de entradas (mín. 1) |
| `reservationCode` | String | Código único generado al confirmar |
| `createdAt` | Date | Automático (timestamps) |
| `cancelledAt` | Date | Se completa al cancelar; `null` mientras está activo |

Cancelar nunca borra el documento — solo cambia `status` a `cancelled` y completa `cancelledAt`.

### Regla de cupos

Los cupos ocupados de un evento se calculan sumando el `quantity` de todos los tickets del evento que no estén `cancelled` (`pending` + `confirmed` cuentan; `cancelled` no). Por eso cancelar un ticket libera el cupo automáticamente, sin lógica extra: el cálculo simplemente deja de contarlo. Esta regla vive en `TicketService`, apoyándose en `TicketRepository.countActiveTickets`.

## Rutas

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/sessions/register` | Público | Registro de usuario |
| POST | `/api/sessions/login` | Público | Login (crea sesión) |
| GET | `/api/sessions/current` | Autenticado | Usuario actual (vía DTO, sin `password`) |
| POST | `/api/events` | organizer o admin | Crear evento |
| PATCH | `/api/events/:eid/status` | Dueño del evento o admin | Publicar / cambiar estado |
| POST | `/api/events/:eid/tickets` | Autenticado | Inscribirse a un evento |
| GET | `/api/tickets/my-tickets` | Autenticado | Ver mis propias inscripciones |
| GET | `/api/events/:eid/tickets` | organizer (dueño del evento) o admin | Ver inscripciones de un evento |
| PATCH | `/api/tickets/:tid/cancel` | Dueño del ticket o admin | Cancelar una inscripción |

### POST /api/events/:eid/tickets

Request:

```json
{ "quantity": 1 }
```

Response 201:

```json
{
  "status": "success",
  "payload": {
    "id": "6690...",
    "event": "6690...",
    "quantity": 1,
    "status": "confirmed",
    "reservationCode": "91DC0405",
    "createdAt": "2026-08-03T19:58:51.329Z"
  }
}
```

Errores posibles:

| Caso | Status | Mensaje |
|---|---|---|
| Sin sesión | 401 | "No autenticado" |
| Evento inexistente | 404 | "El evento no existe" |
| Evento no publicado/cancelado/finalizado | 400 | "El evento no está disponible para inscripciones..." |
| Cantidad inválida | 400 | "La cantidad debe ser un número entero mayor a 0" |
| Sin cupo suficiente | 400 | "No hay cupos suficientes: quedan N disponible(s)" |
| Ya tiene inscripción activa | 409 | "Ya tenés una inscripción activa para este evento" |

### GET /api/tickets/my-tickets

Response 200:

```json
{
  "status": "success",
  "payload": [
    {
      "id": "6690...",
      "status": "confirmed",
      "quantity": 1,
      "reservationCode": "91DC0405",
      "createdAt": "...",
      "cancelledAt": null,
      "event": { "id": "6690...", "title": "Meetup Node.js", "date": "...", "location": "Buenos Aires" }
    }
  ]
}
```

### GET /api/events/:eid/tickets

Solo el organizer dueño del evento o un admin. El resultado pasa por el DTO de ticket con `populate` filtrado: cada `user` muestra únicamente `id`, `first_name`, `last_name`, `email` — nunca `password`. Cualquier otro caso → 403 "No podés ver las inscripciones de un evento que no te pertenece" (o el 403 genérico del middleware de roles si el usuario no es ni organizer ni admin).

### PATCH /api/tickets/:tid/cancel

Response 200:

```json
{ "status": "success", "payload": { "id": "6690...", "status": "cancelled", "cancelledAt": "2026-08-03T19:59:41.309Z" } }
```

Errores: 404 si no existe, 403 si no es el dueño ni admin, 400 si ya estaba cancelado.

### GET /api/sessions/current

Devuelve el usuario autenticado mapeado por `user.dto`: expone `id`, `email`, `role` — nunca `password`.

## Notificaciones por email

Al confirmarse una inscripción, se envía automáticamente un email al usuario (vía Nodemailer) con el título del evento, la cantidad de entradas y el código de reserva. Las credenciales SMTP viven exclusivamente en variables de entorno (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`), nunca hardcodeadas. Si el envío de email falla, no revierte la inscripción ya confirmada — solo se registra el error en el log del servidor.

## Estructura del proyecto

```
src/
├── models/
│   ├── User.js
│   ├── Event.js
│   └── Ticket.js
├── dao/
│   ├── user.dao.js
│   ├── event.dao.js
│   └── ticket.dao.js
├── repositories/
│   ├── user.repository.js
│   ├── event.repository.js
│   └── ticket.repository.js
├── services/
│   ├── session.service.js
│   ├── event.service.js
│   └── ticket.service.js
├── controllers/
│   ├── sessions.controller.js
│   ├── events.controller.js
│   └── tickets.controller.js
├── dto/
│   ├── user.dto.js
│   ├── event.dto.js
│   └── ticket.dto.js
├── routes/
│   ├── sessions.router.js
│   ├── events.router.js
│   └── tickets.router.js
├── middlewares/
│   └── error.middleware.js
└── utils/
    └── mailer.js
```

## Casos probados antes de la entrega

1. Flujo completo: registro → login → crear evento → publicar → inscribirse → consultar mis tickets → cancelar.
2. `GET /api/sessions/current` no expone `password`.
3. `GET /api/events/:eid/tickets` (con `populate` de usuario) no expone `password`.
4. Inscripción duplicada devuelve `409` con mensaje de negocio, no `500`.
5. Endpoint protegido sin sesión devuelve `401`; con sesión pero sin permisos suficientes devuelve `403`.

