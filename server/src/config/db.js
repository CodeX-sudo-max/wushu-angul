import mongoose from 'mongoose';

let dbConnected = false;

export async function connectDB(uri, { isProduction = false } = {}) {
  if (!uri) {
    dbConnected = false;
    if (isProduction) {
      throw new Error(
        'MongoDB is unavailable: MONGODB_URI is not configured. JSON fallback is disabled in production; production startup has been aborted.',
      );
    }
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbConnected = mongoose.connection.readyState === 1;
    if (!dbConnected && isProduction) {
      throw new Error(
        'MongoDB connection failed to reach ready state. Production startup has been aborted.',
      );
    }
    if (dbConnected) {
      console.log(`Database connected: ${mongoose.connection.name}`);
    }
    return dbConnected;
  } catch (error) {
    dbConnected = false;
    if (isProduction) {
      throw new Error(
        `MongoDB is unavailable (${error.message}). JSON fallback is disabled in production; production startup has been aborted.`,
        { cause: error },
      );
    }
    console.warn(`MongoDB unavailable (${error.message}). Falling back to local file repository.`);
    return false;
  }
}

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}
