import mongoose from "mongoose";
import crypto from "crypto";
import * as ticketsRepository from "../repositories/tickets.repository.js";
import * as eventsRepository from "../repositories/events.repository.js";
import { sendTicketConfirmationEmail } from "../utils/mailer.js";

export class ServiceError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const generateReservationCode = () => {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
};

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

// --- Inscribirse a un evento ---
export const createTicket = async ({ eventId, quantity, currentUser }) => {
  const event = await findEventOrFail(eventId);

  // Cubre "no está publicado", "está cancelado" y "ya finalizó" con una sola condición:
  // solo se puede inscribir a un evento en estado "published".
  if (event.status !== "published") {
    throw new ServiceError(
      "EVENT_NOT_AVAILABLE",
      "El evento no está disponible para inscripciones (no está publicado, o ya fue cancelado/finalizado)"
    );
  }

  const parsedQuantity = Number(quantity);
  if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
    throw new ServiceError("INVALID_QUANTITY", "La cantidad debe ser un número entero mayor a 0");
  }

  // Cupos ocupados = suma de quantity de todos los tickets NO cancelados de este evento.
  const activeTickets = await ticketsRepository.findActiveTicketsByEvent(eventId);
  const occupied = activeTickets.reduce((sum, ticket) => sum + ticket.quantity, 0);
  const available = event.capacity - occupied;

  if (parsedQuantity > available) {
    throw new ServiceError(
      "NO_CAPACITY",
      `No hay cupos suficientes: quedan ${available} disponible(s)`
    );
  }

  const existingTicket = await ticketsRepository.findActiveTicketByUserAndEvent(
    currentUser.id,
    eventId
  );
  if (existingTicket) {
    throw new ServiceError("DUPLICATE_TICKET", "Ya tenés una inscripción activa para este evento");
  }

  const newTicket = await ticketsRepository.createTicket({
    user: currentUser.id,
    event: eventId,
    quantity: parsedQuantity,
    status: "confirmed",
    reservationCode: generateReservationCode(),
  });

  // El email es una notificación adicional a la inscripción, no un requisito para que exista:
  // si el envío falla, se loguea el error pero no se revierte el ticket ya confirmado.
  try {
    await sendTicketConfirmationEmail({
      to: currentUser.email,
      eventTitle: event.title,
      quantity: parsedQuantity,
      reservationCode: newTicket.reservationCode,
    });
  } catch (error) {
    console.error("No se pudo enviar el email de confirmación:", error.message);
  }

  return newTicket;
};

// --- Mis tickets (usuario autenticado) ---
export const getMyTickets = async (userId) => {
  return ticketsRepository.findTicketsByUser(userId);
};

// --- Tickets de un evento (organizer dueño o admin) ---
export const getEventTickets = async ({ eventId, currentUser }) => {
  const event = await findEventOrFail(eventId);

  const isOwner = event.organizer.toString() === currentUser.id;
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new ServiceError(
      "FORBIDDEN",
      "No podés ver las inscripciones de un evento que no te pertenece"
    );
  }

  return ticketsRepository.findTicketsByEvent(eventId);
};

// --- Cancelar un ticket ---
export const cancelTicket = async ({ ticketId, currentUser }) => {
  if (!mongoose.isValidObjectId(ticketId)) {
    throw new ServiceError("TICKET_NOT_FOUND", "El ticket no existe");
  }

  const ticket = await ticketsRepository.findTicketById(ticketId);

  if (!ticket) {
    throw new ServiceError("TICKET_NOT_FOUND", "El ticket no existe");
  }

  const isOwner = ticket.user.toString() === currentUser.id;
  const isAdmin = currentUser.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new ServiceError("FORBIDDEN", "No podés cancelar un ticket que no te pertenece");
  }

  if (ticket.status === "cancelled") {
    throw new ServiceError("ALREADY_CANCELLED", "El ticket ya está cancelado");
  }

  // No se borra el documento: se marca como cancelado y libera el cupo automáticamente,
  // porque el cálculo de cupos ocupados excluye status "cancelled".
  return ticketsRepository.updateTicketById(ticketId, {
    status: "cancelled",
    cancelledAt: new Date(),
  });
};