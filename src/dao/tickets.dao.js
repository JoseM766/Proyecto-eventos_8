import Ticket from "../models/Ticket.js";

export const createTicket = (data) => Ticket.create(data);

export const findTicketById = (id) => Ticket.findById(id);

// "Activos" = todo lo que no esté cancelado (pending + confirmed). Los cancelados nunca ocupan cupo.
export const findActiveTicketsByEvent = (eventId) =>
  Ticket.find({ event: eventId, status: { $ne: "cancelled" } });

export const findActiveTicketByUserAndEvent = (userId, eventId) =>
  Ticket.findOne({ user: userId, event: eventId, status: { $ne: "cancelled" } });

export const findTicketsByUser = (userId) =>
  Ticket.find({ user: userId })
    .populate("event", "title date location")
    .sort({ createdAt: -1 });

export const findTicketsByEvent = (eventId) =>
  Ticket.find({ event: eventId })
    .populate("user", "first_name last_name email")
    .sort({ createdAt: -1 });

export const updateTicketById = (id, updateData) =>
  Ticket.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });