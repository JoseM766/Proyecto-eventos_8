import { generateToken } from "../utils/jwt.js";

export const register = (req, res) => {
  const { _id, first_name, last_name, email, role } = req.user;

  res.status(201).json({
    status: "success",
    payload: { id: _id, first_name, last_name, email, role },
  });
};

export const login = (req, res) => {
  const { _id, email, role } = req.user;

  const token = generateToken({ id: _id, email, role });

  res.cookie("currentUser", token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 3600000,
    secure: process.env.NODE_ENV === "production",
  });

  res.status(200).json({ status: "success", message: "Login correcto" });
};

export const current = (req, res) => {
  const { id, email, role } = req.user;
  res.status(200).json({ status: "success", payload: { id, email, role } });
};

export const logout = (req, res) => {
  res.clearCookie("currentUser");
  res.status(200).json({ status: "success", message: "Sesión cerrada" });
};