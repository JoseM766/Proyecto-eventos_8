import * as ticketsService from "../services/tickets.service.js";

const ERROR_STATUS_MAP = {
  EVENT_NOT_FOUND: 404,
  TICKET_NOT_FOUND: 404,
  EVENT_NOT_AVAILABLE: 400,
  INVALID_QUANTITY: 400,
  NO_CAPACITY: 400,
  DUPLICATE_TICKET: 409,
  ALREADY_CANCELLED: 400,
  FORBIDDEN: 403,
};

const handleServiceError = (error, res) => {
  const statusCode = ERROR_STATUS_MAP[error.code];
  if (statusCode) {
    return res.status(statusCode).json({ status: "error", message: error.message });
  }
  console.error(error);
  return res.status(500).json({ status: "error", message: "Error interno del servidor" });
};

// POST /api/events/:eid/tickets
export const createTicket = async (req, res) => {
  try {
    const { eid } = req.params;
    const { quantity } = req.body;

    const newTicket = await ticketsService.createTicket({
      eventId: eid,
      quantity: quantity ?? 1,
      currentUser: req.user,
    });

    res.status(201).json({
      status: "success",
      payload: {
        id: newTicket._id,
        event: newTicket.event,
        quantity: newTicket.quantity,
        status: newTicket.status,
        reservationCode: newTicket.reservationCode,
        createdAt: newTicket.createdAt,
      },
    });
  } catch (error) {
    handleServiceError(error, res);
  }
};

// GET /api/tickets/my-tickets
export const getMyTickets = async (req, res) => {
  try {
    const tickets = await ticketsService.getMyTickets(req.user.id);

    const payload = tickets.map((ticket) => ({
      id: ticket._id,
      status: ticket.status,
      quantity: ticket.quantity,
      reservationCode: ticket.reservationCode,
      createdAt: ticket.createdAt,
      cancelledAt: ticket.cancelledAt,
      event: ticket.event
        ? {
            id: ticket.event._id,
            title: ticket.event.title,
            date: ticket.event.date,
            location: ticket.event.location,
          }
        : null,
    }));

    res.status(200).json({ status: "success", payload });
  } catch (error) {
    handleServiceError(error, res);
  }
};

// GET /api/events/:eid/tickets
export const getEventTickets = async (req, res) => {
  try {
    const { eid } = req.params;

    const tickets = await ticketsService.getEventTickets({
      eventId: eid,
      currentUser: req.user,
    });

    const payload = tickets.map((ticket) => ({
      id: ticket._id,
      status: ticket.status,
      quantity: ticket.quantity,
      reservationCode: ticket.reservationCode,
      createdAt: ticket.createdAt,
      cancelledAt: ticket.cancelledAt,
      user: ticket.user
        ? {
            id: ticket.user._id,
            first_name: ticket.user.first_name,
            last_name: ticket.user.last_name,
            email: ticket.user.email,
          }
        : null,
    }));

    res.status(200).json({ status: "success", payload });
  } catch (error) {
    handleServiceError(error, res);
  }
};

// PATCH /api/tickets/:tid/cancel
export const cancelTicket = async (req, res) => {
  try {
    const { tid } = req.params;

    const cancelledTicket = await ticketsService.cancelTicket({
      ticketId: tid,
      currentUser: req.user,
    });

    res.status(200).json({
      status: "success",
      payload: {
        id: cancelledTicket._id,
        status: cancelledTicket.status,
        cancelledAt: cancelledTicket.cancelledAt,
      },
    });
  } catch (error) {
    handleServiceError(error, res);
  }
};