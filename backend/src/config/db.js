const mongoose = require('mongoose');

let cachedPromise = null;

const connectDB = async (uri = process.env.MONGODB_URI) => {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!cachedPromise) {
    mongoose.set('strictQuery', true);
    const hasExplicitDb = /mongodb(?:\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri);

    cachedPromise = mongoose
      .connect(uri, hasExplicitDb ? {} : { dbName: 'taskflow' })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn.connection;
      })
      .catch((error) => {
        cachedPromise = null;
        throw error;
      });
  }

  return cachedPromise;
};

module.exports = connectDB;
