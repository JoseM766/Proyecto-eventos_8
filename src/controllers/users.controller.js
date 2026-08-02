import * as usersRepository from "../repositories/users.repository.js";

export const listUsers = async (req, res) => {
  try {
    const users = await usersRepository.findAllUsers();
    const payload = users.map(({ _id, first_name, last_name, email, role }) => ({
      id: _id,
      first_name,
      last_name,
      email,
      role,
    }));
    res.status(200).json({ status: "success", payload });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: "error", message: "Error al obtener los usuarios" });
  }
};