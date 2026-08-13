import { toEventSummaryDTO } from "./event.dto.js";
import { toUserSummaryDTO } from "./user.dto.js";

export const toTicketDTO = (ticket) => {
  if (!ticket) return null;

  // Si "event" vino populado (es un objeto con .title), lo filtramos con su DTO.
  // Si no vino populado, es solo el ObjectId de referencia: se deja tal cual.
  const isEventPopulated = ticket.event && typeof ticket.event === "object" && "title" in ticket.event;
  const isUserPopulated = ticket.user && typeof ticket.user === "object" && "email" in ticket.user;

  return {
    id: ticket._id ?? ticket.id,
    status: ticket.status,
    quantity: ticket.quantity,
    reservationCode: ticket.reservationCode,
    createdAt: ticket.createdAt,
    cancelledAt: ticket.cancelledAt,
    event: isEventPopulated ? toEventSummaryDTO(ticket.event) : ticket.event,
    user: isUserPopulated ? toUserSummaryDTO(ticket.user) : ticket.user,
  };
};