import * as eventsService from "../services/events.service.js";

const ERROR_STATUS_MAP = {
  MISSING_FIELDS: 400,
  INVALID_CAPACITY: 400,
  INVALID_PRICE: 400,
  PAST_DATE: 400,
  INVALID_STATUS: 400,
  INVALID_STATUS_TRANSITION: 400,
  EVENT_CANCELLED: 400,
  EVENT_NOT_FOUND: 404,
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

export const createEvent = async (req, res) => {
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

    res.status(201).json({ status: "success", payload: newEvent });
  } catch (error) {
    handleServiceError(error, res);
  }
};

export const getEvents = async (req, res) => {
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

    res.status(200).json({ status: "success", ...result });
  } catch (error) {
    handleServiceError(error, res);
  }
};

export const getEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const event = await eventsService.getEventById(id);
    res.status(200).json({ status: "success", payload: event });
  } catch (error) {
    handleServiceError(error, res);
  }
};

export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const updatedEvent = await eventsService.updateEvent({
      eventId: id,
      updateData: req.body,
      currentUser: req.user,
    });

    res.status(200).json({ status: "success", payload: updatedEvent });
  } catch (error) {
    handleServiceError(error, res);
  }
};

export const updateEventStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updatedEvent = await eventsService.updateEventStatus({
      eventId: id,
      newStatus: status,
      currentUser: req.user,
    });

    res.status(200).json({ status: "success", payload: updatedEvent });
  } catch (error) {
    handleServiceError(error, res);
  }
};
