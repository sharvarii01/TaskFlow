require('dotenv').config();
const fs = require('fs');
const net = require('net');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const checkLocalMongo = (host = '127.0.0.1', port = 27017, timeout = 1000) =>
  new Promise((resolve) => {
    const socket = net.createConnection({ host, port, timeout });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
  });

const startDevServer = async () => {
  let memoryServer = null;

  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing. Please configure backend/.env.');
    }

    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/taskflow';
    const isRemote = !uri.includes('127.0.0.1') && !uri.includes('localhost');
    const localUp = isRemote ? true : await checkLocalMongo();

    if (localUp) {
      await connectDB(uri);
    } else {
      const dbPath = path.join(__dirname, '..', '.mongo-data');
      fs.mkdirSync(dbPath, { recursive: true });

      console.log('No local MongoDB detected on port 27017. Starting embedded local MongoDB...');
      try {
        memoryServer = await MongoMemoryServer.create({
          instance: {
            dbName: 'taskflow',
            dbPath,
            storageEngine: 'wiredTiger',
          },
        });
        console.log(`Embedded MongoDB persisted at ${dbPath}`);
      } catch (persistErr) {
        console.warn(`Could not initialize persistent dbPath (${persistErr.message}); falling back to ephemeral in-memory MongoDB.`);
        memoryServer = await MongoMemoryServer.create({
          instance: { dbName: 'taskflow' },
        });
      }

      await connectDB(memoryServer.getUri());
    }

    const server = app.listen(PORT, () => {
      console.log(`TaskFlow API server running on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        if (memoryServer) {
          await memoryServer.stop();
        }
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error(`Failed to start TaskFlow dev server: ${error.message}`);
    if (memoryServer) await memoryServer.stop();
    process.exit(1);
  }
};

startDevServer();
