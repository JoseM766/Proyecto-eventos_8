import * as ticketsDao from "../dao/tickets.dao.js";

export const createTicket = (data) => ticketsDao.createTicket(data);
export const findTicketById = (id) => ticketsDao.findTicketById(id);
export const findActiveTicketsByEvent = (eventId) => ticketsDao.findActiveTicketsByEvent(eventId);
export const findActiveTicketByUserAndEvent = (userId, eventId) =>
  ticketsDao.findActiveTicketByUserAndEvent(userId, eventId);
export const findTicketsByUser = (userId) => ticketsDao.findTicketsByUser(userId);
export const findTicketsByEvent = (eventId) => ticketsDao.findTicketsByEvent(eventId);
export const updateTicketById = (id, updateData) => ticketsDao.updateTicketById(id, updateData);