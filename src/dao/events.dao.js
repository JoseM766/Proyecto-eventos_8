import Event from "../models/Event.js";

export const createEvent = (eventData) => Event.create(eventData);

export const findEventById = (id) => Event.findById(id);

export const findEvents = async ({ filter, sort, skip, limit }) => {
  const [data, total] = await Promise.all([
    Event.find(filter).sort(sort).skip(skip).limit(limit),
    Event.countDocuments(filter),
  ]);

  return { data, total };
};

export const updateEventById = (id, updateData) =>
  Event.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
