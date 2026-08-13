export const toEventDTO = (event) => {
  if (!event) return null;

  return {
    id: event._id ?? event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    date: event.date,
    location: event.location,
    capacity: event.capacity,
    price: event.price,
    status: event.status,
    organizer: event.organizer?._id ?? event.organizer,
  };
};

// Versión reducida para cuando el evento viene de un populate dentro de un ticket.
export const toEventSummaryDTO = (event) => {
  if (!event) return null;

  return {
    id: event._id ?? event.id,
    title: event.title,
    date: event.date,
    location: event.location,
  };
};