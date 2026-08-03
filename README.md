# Proyecto Eventos - Backend II

API REST para una Plataforma de Eventos e Inscripciones, desarrollada como proyecto final del curso Backend II.

Esta pre-entrega incorpora el flujo completo de inscripciones: los usuarios pueden inscribirse a eventos publicados, con control de cupos, prevención de duplicados, cancelación, y notificación por email al confirmar la inscripción.

## Tecnologías
- Node.js, Express, Mongoose (MongoDB)
- bcrypt, jsonwebtoken, Passport.js (passport-local, passport-jwt)
- **Nodemailer** (envío de emails)
- dotenv, cookie-parser

## Instalación
```bash
git clone <url-del-repositorio>
cd proyecto-eventos_7
npm install
```

## Variables de entorno

```bash
cp .env.example .env
```

| Variable | Descripción |
|---|---|
| PORT | Puerto del servidor |
| NODE_ENV | Entorno de ejecución |
| MONGO_URL | Conexión a MongoDB |
| JWT_SECRET | Secreto para firmar JWT |
| JWT_EXPIRES_IN | Expiración del JWT |
| MAIL_HOST | Host SMTP (ej: `smtp.gmail.com`) |
| MAIL_PORT | Puerto SMTP (ej: `587`) |
| MAIL_USER | Usuario/email de la cuenta que envía |
| MAIL_PASS | Contraseña de aplicación (nunca la contraseña normal) |
| MAIL_FROM | Remitente que ve el usuario |

## Cómo ejecutar
```bash
npm run dev
```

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

**Cancelar nunca borra el documento** — solo cambia `status` a `cancelled` y completa `cancelledAt`.

## Regla de cupos

Los cupos ocupados de un evento se calculan sumando el `quantity` de todos los tickets del evento **que no estén `cancelled`** (`pending` + `confirmed` cuentan; `cancelled` no). Por eso cancelar un ticket libera el cupo automáticamente, sin ninguna lógica extra: el cálculo simplemente deja de contarlo.

## Rutas

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/events/:eid/tickets` | Autenticado | Inscribirse a un evento |
| GET | `/api/tickets/my-tickets` | Autenticado | Ver mis propias inscripciones |
| GET | `/api/events/:eid/tickets` | organizer (dueño del evento) o admin | Ver inscripciones de un evento |
| PATCH | `/api/tickets/:tid/cancel` | Dueño del ticket o admin | Cancelar una inscripción |

### POST `/api/events/:eid/tickets`

**Request:**
```json
{ "quantity": 1 }
```

**Response 201:**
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

**Errores posibles:**
| Caso | Status | Mensaje |
|---|---|---|
| Sin sesión | 401 | "No autenticado" |
| Evento inexistente | 404 | "El evento no existe" |
| Evento no publicado/cancelado/finalizado | 400 | "El evento no está disponible para inscripciones..." |
| Cantidad inválida | 400 | "La cantidad debe ser un número entero mayor a 0" |
| Sin cupo suficiente | 400 | "No hay cupos suficientes: quedan N disponible(s)" |
| Ya tiene inscripción activa | 409 | "Ya tenés una inscripción activa para este evento" |

### GET `/api/tickets/my-tickets`

**Response 200:**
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

### GET `/api/events/:eid/tickets`

Solo el `organizer` dueño del evento o un `admin`. Cualquier otro caso → 403 "No podés ver las inscripciones de un evento que no te pertenece" (o el 403 genérico del middleware de roles si el usuario no es ni organizer ni admin).

### PATCH `/api/tickets/:tid/cancel`

**Response 200:**
```json
{ "status": "success", "payload": { "id": "6690...", "status": "cancelled", "cancelledAt": "2026-08-03T19:59:41.309Z" } }
```

**Errores:** 404 si no existe, 403 si no es el dueño ni admin, 400 si ya estaba cancelado.

## Notificaciones por email

Al confirmarse una inscripción, se envía automáticamente un email al usuario (vía Nodemailer) con el título del evento, la cantidad de entradas y el código de reserva. Las credenciales SMTP viven exclusivamente en variables de entorno (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`), nunca hardcodeadas. Si el envío de email falla, no revierte la inscripción ya confirmada — solo se registra el error en el log del servidor.

## Estructura del proyecto (lo nuevo de esta pre-entrega)

src/
├── models/
│ └── Ticket.js
├── controllers/
│ └── tickets.controller.js
├── services/
│ └── tickets.service.js # validaciones de cupo, duplicados, estado del evento
├── repositories/
│ └── tickets.repository.js
├── dao/
│ └── tickets.dao.js
├── routes/
│ └── tickets.router.js # /api/tickets/my-tickets y /api/tickets/:tid/cancel
└── utils/
└── mailer.js # Nodemailer

## Próximas entregas
- Notificaciones adicionales (recordatorios, cambios de evento)
- Panel de administración