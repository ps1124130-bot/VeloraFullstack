import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async (uri = env.mongoUri) => {
  if (!uri) {
    throw new Error('MONGO_URI is required. Set your MongoDB Atlas connection string in server/.env.');
  }

  try {
    if (env.mongoDnsServers.length > 0 && env.nodeEnv !== 'test') {
      dns.setServers(env.mongoDnsServers);
    }
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(uri, {
      autoIndex: true,
    });
    if (env.nodeEnv !== 'test') {
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    }
    return conn;
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
};
