import { Router } from "express";
import {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  updateEventStatus,
} from "../controllers/events.controller.js";
import { createTicket, getEventTickets } from "../controllers/tickets.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/authorize.middleware.js";

const router = Router();

// Públicas
router.get("/", getEvents);
router.get("/:id", getEventById);

// Protegidas: solo organizer o admin
router.post("/", authenticate, authorize(["organizer", "admin"]), createEvent);
router.put("/:id", authenticate, authorize(["organizer", "admin"]), updateEvent);
router.patch("/:id/status", authenticate, authorize(["organizer", "admin"]), updateEventStatus);

// Tickets del evento (Pre-entrega 7)
router.post("/:eid/tickets", authenticate, createTicket);
router.get("/:eid/tickets", authenticate, authorize(["organizer", "admin"]), getEventTickets);

export default router;