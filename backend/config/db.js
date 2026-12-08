// MongoDB connection. When MONGODB_CONNECTION_STRING is empty in development, an in-memory
// MongoDB is started so the app runs without any setup (data resets on restart).
import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export async function connectDB() {
  let uri = env.mongoUri;

  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('notemate');
    console.warn('[db] MONGODB_URI is not set. Using a temporary in-memory MongoDB.');
  }

  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    console.error(`[db] Could not connect to MongoDB: ${err.message}`);
    throw err;
  }
  console.log('[db] Connected to MongoDB');
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
