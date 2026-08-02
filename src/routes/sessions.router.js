import { Router } from "express";
import passport from "passport";
import { register, login, current, logout } from "../controllers/sessions.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

const ERROR_STATUS_MAP = {
  MISSING_FIELDS: 400,
  INVALID_EMAIL: 400,
  INVALID_PASSWORD: 400,
  EMAIL_EXISTS: 409,
};

const authenticateStrategy = (strategyName, defaultErrorStatus, fixedMessage) => {
  return (req, res, next) => {
    passport.authenticate(strategyName, { session: false }, (err, user, info) => {
      if (err) return next(err);

      if (!user) {
        const statusCode = ERROR_STATUS_MAP[info?.code] || defaultErrorStatus;
        const message = fixedMessage || info?.message || "Error de autenticación";
        return res.status(statusCode).json({ status: "error", message });
      }

      req.user = user;
      next();
    })(req, res, next);
  };
};

router.post("/register", authenticateStrategy("register", 400), register);
router.post("/login", authenticateStrategy("login", 401, "Credenciales inválidas"), login);
router.get("/current", authenticate, current);
router.post("/logout", logout);

export default router;