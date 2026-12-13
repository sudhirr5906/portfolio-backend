import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async (uri = env.MONGODB_URI) => {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  return mongoose.connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
