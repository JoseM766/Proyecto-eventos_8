import * as ticketsService from "../services/tickets.service.js";
import { toTicketDTO } from "../dto/ticket.dto.js";

// POST /api/events/:eid/tickets
export const createTicket = async (req, res, next) => {
  try {
    const { eid } = req.params;
    const { quantity } = req.body;

    const newTicket = await ticketsService.createTicket({
      eventId: eid,
      quantity: quantity ?? 1,
      currentUser: req.user,
    });

    res.status(201).json({ status: "success", payload: toTicketDTO(newTicket) });
  } catch (error) {
    next(error);
  }
};

// GET /api/tickets/my-tickets
export const getMyTickets = async (req, res, next) => {
  try {
    const tickets = await ticketsService.getMyTickets(req.user.id);
    res.status(200).json({ status: "success", payload: tickets.map(toTicketDTO) });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:eid/tickets
export const getEventTickets = async (req, res, next) => {
  try {
    const { eid } = req.params;

    const tickets = await ticketsService.getEventTickets({
      eventId: eid,
      currentUser: req.user,
    });

    res.status(200).json({ status: "success", payload: tickets.map(toTicketDTO) });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/tickets/:tid/cancel
// Respuesta minimal a propósito: es una confirmación de la acción, no una lectura
// completa del ticket (por eso no usa toTicketDTO acá).
export const cancelTicket = async (req, res, next) => {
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
    next(error);
  }
};