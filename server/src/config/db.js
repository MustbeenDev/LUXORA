import mongoose from 'mongoose';
import { env } from './env.js';

/** Connects to MongoDB (MONGODB_URI in .env). */
export async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log(`✅ MongoDB connected — database "${mongoose.connection.name}"`);
}