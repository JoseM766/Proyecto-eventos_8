import * as usersRepository from "../repositories/users.repository.js";
import { toUserDTO } from "../dto/user.dto.js";

export const listUsers = async (req, res, next) => {
  try {
    const users = await usersRepository.findAllUsers();
    res.status(200).json({ status: "success", payload: users.map(toUserDTO) });
  } catch (error) {
    next(error);
  }
};