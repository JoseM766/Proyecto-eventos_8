import { usersDao } from "../dao/users.dao.js";

export const findUserByEmail = async (email) => {
  return await usersDao.findByEmail(email);
};

export const createUser = async (userData) => {
  return await usersDao.create(userData);
};

export const findAllUsers = () => usersDao.findAllUsers();