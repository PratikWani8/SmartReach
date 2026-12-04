import fs from 'fs';
import mongoose from 'mongoose';
import { env } from './env.js';

let memoryReplSet = null;

function findLocalMongodBinary() {
  const candidates = [
    'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
    '/usr/bin/mongod',
    '/usr/local/bin/mongod',
  ];
  return candidates.find((p) => fs.existsSync(p));
}

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = env.mongodbUri;

  if (env.useInMemoryDb) {
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    const systemBinary = findLocalMongodBinary();
    memoryReplSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
      ...(systemBinary ? { binary: { systemBinary } } : {}),
    });
    uri = memoryReplSet.getUri();
    console.log('[DB] Started in-memory MongoDB Replica Set for local development');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log('[DB] Connected to MongoDB');
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryReplSet) {
    await memoryReplSet.stop();
    memoryReplSet = null;
  }
}
