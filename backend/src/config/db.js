import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async (uriOverride) => {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Configure your MongoDB Atlas connection string in backend/.env'
    );
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: true,
  });
  return mongoose.connection;
};
