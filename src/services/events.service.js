import mongoose from "mongoose";
import * as eventsRepository from "../repositories/events.repository.js";
import { EVENT_STATUSES } from "../constants/event-statuses.js";
import {
  hasRequiredEventFields,
  isValidCapacity,
  isValidPrice,
  isFutureDate,
} from "../utils/validators.js";

export class ServiceError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const findEventOrFail = async (eventId) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new ServiceError("EVENT_NOT_FOUND", "El evento no existe");
  }

  const event = await eventsRepository.findEventById(eventId);

  if (!event) {
    throw new ServiceError("EVENT_NOT_FOUND", "El evento no existe");
  }

  return event;
};

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// --- Crear evento ---
export const createEvent = async ({
  title,
  description,
  category,
  date,
  location,
  capacity,
  price,
  organizerId,
}) => {
  if (!hasRequiredEventFields({ title, description, category, location })) {
    throw new ServiceError("MISSING_FIELDS", "Faltan campos obligatorios");
  }

  if (!isValidCapacity(capacity)) {
    throw new ServiceError("INVALID_CAPACITY", "La capacidad debe ser un número mayor a 0");
  }

  const finalPrice = price === undefined ? 0 : price;
  if (!isValidPrice(finalPrice)) {
    throw new ServiceError("INVALID_PRICE", "El precio no puede ser negativo");
  }

  if (!date || !isFutureDate(date)) {
    throw new ServiceError("PAST_DATE", "No se puede crear un evento con fecha pasada");
  }

  const newEvent = await eventsRepository.createEvent({
    title,
    description,
    category,
    date,
    location,
    capacity,
    price: finalPrice,
    status: "draft",
    organizer: organizerId,
  });

  return newEvent;
};

// --- Listar eventos con filtros, paginación y ordenamiento ---
export const listEvents = async ({ status, category, location, dateFrom, dateTo, page, limit, sort }) => {
  const filter = {};

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (location) filter.location = location;

  if (dateFrom || dateTo) {
    filter.date = {};
    if (dateFrom) filter.date.$gte = new Date(dateFrom);
    if (dateTo) filter.date.$lte = new Date(dateTo);
  }

  const currentPage = Math.max(parseInt(page, 10) || DEFAULT_PAGE, 1);
  const pageLimit = Math.min(parseInt(limit, 10) || DEFAULT_LIMIT, MAX_LIMIT);
  const skip = (currentPage - 1) * pageLimit;

  // sort=date o sort=-date (el "-" indica descendente); default: por fecha ascendente
  const sortOption = sort ? sort.split(",").join(" ") : "date";

  const { data, total } = await eventsRepository.findEvents({
    filter,
    sort: sortOption,
    skip,
    limit: pageLimit,
  });

  return {
    data,
    page: currentPage,
    limit: pageLimit,
    total,
    totalPages: Math.ceil(total / pageLimit) || 0,
  };
};

// --- Consultar un evento por id ---
export const getEventById = async (eventId) => {
  return findEventOrFail(eventId);
};

const assertCanModify = (event, currentUser) => {
  const isOwner = event.organizer.toString() === currentUser.id;
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new ServiceError("FORBIDDEN", "No podés modificar un evento que no te pertenece");
  }
};

// --- Actualizar datos del evento (no el status) ---
export const updateEvent = async ({ eventId, updateData, currentUser }) => {
  const event = await findEventOrFail(eventId);

  assertCanModify(event, currentUser);

  if (event.status === "cancelled") {
    throw new ServiceError("EVENT_CANCELLED", "No se puede modificar un evento cancelado");
  }

  // El status no se cambia por esta vía: existe el endpoint dedicado PATCH /:id/status
  const { status, organizer, ...safeUpdateData } = updateData;

  if (safeUpdateData.capacity !== undefined && !isValidCapacity(safeUpdateData.capacity)) {
    throw new ServiceError("INVALID_CAPACITY", "La capacidad debe ser un número mayor a 0");
  }

  if (safeUpdateData.price !== undefined && !isValidPrice(safeUpdateData.price)) {
    throw new ServiceError("INVALID_PRICE", "El precio no puede ser negativo");
  }

  if (safeUpdateData.date !== undefined && !isFutureDate(safeUpdateData.date)) {
    throw new ServiceError("PAST_DATE", "No se puede fijar una fecha pasada");
  }

  return eventsRepository.updateEventById(eventId, safeUpdateData);
};

// --- Cambiar el status del evento (publicar, cancelar, finalizar) ---
export const updateEventStatus = async ({ eventId, newStatus, currentUser }) => {
  if (!EVENT_STATUSES.includes(newStatus)) {
    throw new ServiceError("INVALID_STATUS", "El estado indicado no es válido");
  }

  const event = await findEventOrFail(eventId);

  assertCanModify(event, currentUser);

  if (event.status === "cancelled") {
    throw new ServiceError("EVENT_CANCELLED", "No se puede modificar un evento cancelado");
  }

  if (newStatus === "published" && (event.status === "finished" || event.status === "cancelled")) {
    throw new ServiceError(
      "INVALID_STATUS_TRANSITION",
      "No se puede publicar un evento finalizado o cancelado"
    );
  }

  return eventsRepository.updateEventById(eventId, { status: newStatus });
};
