import User from "../models/User.js";

export const usersDao = {
  findByEmail: async (email) => {
    return await User.findOne({ email });
  },

  create: async (userData) => {
    return await User.create(userData);
  },
};

export const findAllUsers = () => User.find();