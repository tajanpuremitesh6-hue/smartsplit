import mongoose from 'mongoose';

let cachedPromise = null;

export async function connectDB(uri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!cachedPromise) {
    mongoose.set('strictQuery', true);
    cachedPromise = mongoose.connect(uri, {
      bufferCommands: false,
    }).catch((err) => {
      cachedPromise = null;
      throw err;
    });
  }
  await cachedPromise;
  return mongoose.connection;
}

export async function disconnectDB() {
  cachedPromise = null;
  await mongoose.disconnect();
}
