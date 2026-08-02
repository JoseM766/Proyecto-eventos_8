import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as JwtStrategy } from "passport-jwt";
import * as usersRepository from "../repositories/users.repository.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import {
  hasRequiredRegisterFields,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from "../utils/validators.js";

// Extrae el JWT desde la cookie "currentUser" en vez de un header Authorization,
// que es lo que pide la consigna (auth por cookie, no por Bearer token).
const cookieExtractor = (req) => {
  return req?.cookies?.currentUser || null;
};

// --- Estrategia de registro ---
// Reemplaza a la lógica que antes vivía en sessions.service.js
passport.use(
  "register",
  new LocalStrategy(
    { usernameField: "email", passwordField: "password", passReqToCallback: true },
    async (req, email, password, done) => {
      try {
        const { first_name, last_name } = req.body;

        if (!hasRequiredRegisterFields({ first_name, last_name, email, password })) {
          return done(null, false, { code: "MISSING_FIELDS", message: "Faltan campos obligatorios" });
        }

        if (!isValidEmail(email)) {
          return done(null, false, { code: "INVALID_EMAIL", message: "El formato del email no es válido" });
        }

        if (!isValidPassword(password)) {
          return done(null, false, { code: "INVALID_PASSWORD", message: "La contraseña debe tener al menos 8 caracteres" });
        }

        const normalizedEmail = normalizeEmail(email);

        const existingUser = await usersRepository.findUserByEmail(normalizedEmail);
        if (existingUser) {
          return done(null, false, { code: "EMAIL_EXISTS", message: "El email ya está registrado" });
        }

        const hashedPassword = await hashPassword(password);

        const newUser = await usersRepository.createUser({
          first_name,
          last_name,
          email: normalizedEmail,
          password: hashedPassword,
          role: "user",
        });

        return done(null, newUser);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// --- Estrategia de login ---
// Siempre responde con el mismo mensaje genérico, sin distinguir qué falló.
passport.use(
  "login",
  new LocalStrategy(
    { usernameField: "email", passwordField: "password" },
    async (email, password, done) => {
      try {
        if (!email || !password) {
          return done(null, false, { message: "Credenciales inválidas" });
        }

        const normalizedEmail = normalizeEmail(email);
        const user = await usersRepository.findUserByEmail(normalizedEmail);

        if (!user) {
          return done(null, false, { message: "Credenciales inválidas" });
        }

        const passwordMatches = await comparePassword(password, user.password);
        if (!passwordMatches) {
          return done(null, false, { message: "Credenciales inválidas" });
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// --- Estrategia current ---
// Lee y verifica el JWT desde la cookie, deja el payload en req.user.
passport.use(
  "current",
  new JwtStrategy(
    {
      jwtFromRequest: cookieExtractor,
      secretOrKey: process.env.JWT_SECRET,
    },
    async (payload, done) => {
      try {
        // El payload ya trae { id, email, role }; no hace falta ir a la DB de nuevo.
        return done(null, payload);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// Estructurado así (un passport.use por estrategia, todo centralizado acá)
// para poder sumar después estrategias de Google/GitHub sin tocar app.js:
// solo habría que agregar un nuevo passport.use("google", new GoogleStrategy(...))
// en este mismo archivo.

export default passport;