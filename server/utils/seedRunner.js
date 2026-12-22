import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { seedDatabase } from './seedData.js';

const run = async () => {
  try {
    await connectDB();
    await seedDatabase();
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed runner failed:', error);
    process.exit(1);
  }
};

run();
