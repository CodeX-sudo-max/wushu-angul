import mongoose from 'mongoose';

let dbConnected = false;

export async function connectDB(uri) {
  if (!uri) {
    dbConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbConnected = mongoose.connection.readyState === 1;
    if (dbConnected) {
      console.log(`Database connected: ${mongoose.connection.name}`);
    }
    return dbConnected;
  } catch (error) {
    dbConnected = false;
    console.warn(`MongoDB unavailable (${error.message}). Falling back to local file repository.`);
    return false;
  }
}

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}
