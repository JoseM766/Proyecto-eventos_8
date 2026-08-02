import * as usersRepository from "../repositories/users.repository.js";
import { hashPassword } from "../utils/hash.js";
import {
  hasRequiredRegisterFields,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from "../utils/validators.js";

// Errores de negocio identificados por código, para que el controller
// pueda mapearlos al status HTTP correspondiente.
export class ServiceError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export const registerUser = async ({ first_name, last_name, email, password }) => {
  if (!hasRequiredRegisterFields({ first_name, last_name, email, password })) {
    throw new ServiceError("MISSING_FIELDS", "Faltan campos obligatorios");
  }

  if (!isValidEmail(email)) {
    throw new ServiceError("INVALID_EMAIL", "El formato del email no es válido");
  }

  if (!isValidPassword(password)) {
    throw new ServiceError("INVALID_PASSWORD", "La contraseña debe tener al menos 8 caracteres");
  }

  const normalizedEmail = normalizeEmail(email);

  const existingUser = await usersRepository.findUserByEmail(normalizedEmail);
  if (existingUser) {
    throw new ServiceError("EMAIL_EXISTS", "El email ya está registrado");
  }

  const hashedPassword = await hashPassword(password);

  // El rol nunca se toma del body: siempre se registra como "user".
  const newUser = await usersRepository.createUser({
    first_name,
    last_name,
    email: normalizedEmail,
    password: hashedPassword,
    role: "user",
  });

  return {
    id: newUser._id,
    first_name: newUser.first_name,
    last_name: newUser.last_name,
    email: newUser.email,
    role: newUser.role,
  };
};
