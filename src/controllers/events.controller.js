import * as eventsService from "../services/events.service.js";
import { toEventDTO } from "../dto/event.dto.js";

export const createEvent = async (req, res, next) => {
  try {
    const { title, description, category, date, location, capacity, price } = req.body;

    const newEvent = await eventsService.createEvent({
      title,
      description,
      category,
      date,
      location,
      capacity,
      price,
      organizerId: req.user.id,
    });

    res.status(201).json({ status: "success", payload: toEventDTO(newEvent) });
  } catch (error) {
    next(error);
  }
};

export const getEvents = async (req, res, next) => {
  try {
    const { status, category, location, dateFrom, dateTo, page, limit, sort } = req.query;

    const result = await eventsService.listEvents({
      status,
      category,
      location,
      dateFrom,
      dateTo,
      page,
      limit,
      sort,
    });

    res.status(200).json({
      status: "success",
      data: result.data.map(toEventDTO),
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  } catch (error) {
    next(error);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await eventsService.getEventById(id);
    res.status(200).json({ status: "success", payload: toEventDTO(event) });
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    const updatedEvent = await eventsService.updateEvent({
      eventId: id,
      updateData: req.body,
      currentUser: req.user,
    });

    res.status(200).json({ status: "success", payload: toEventDTO(updatedEvent) });
  } catch (error) {
    next(error);
  }
};

export const updateEventStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updatedEvent = await eventsService.updateEventStatus({
      eventId: id,
      newStatus: status,
      currentUser: req.user,
    });

    res.status(200).json({ status: "success", payload: toEventDTO(updatedEvent) });
  } catch (error) {
    next(error);
  }
};