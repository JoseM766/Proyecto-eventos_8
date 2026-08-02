export const hasRequiredRegisterFields = ({ first_name, last_name, email, password }) => {
  return Boolean(first_name && last_name && email && password);
};

export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

export const isValidPassword = (password) => {
  return typeof password === "string" && password.length >= 8;
};

export const normalizeEmail = (email) => {
  return email.trim().toLowerCase();
};

// --- Validadores de Event ---

export const hasRequiredEventFields = ({ title, description, category, location }) => {
  return Boolean(title && description && category && location);
};

export const isValidCapacity = (capacity) => {
  return typeof capacity === "number" && capacity > 0;
};

export const isValidPrice = (price) => {
  return typeof price === "number" && price >= 0;
};

export const isFutureDate = (date) => {
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return false;
  return parsedDate.getTime() > Date.now();
};