const dns = require('dns');
const mongoose = require('mongoose');

let memoryServer = null;
let connectPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (connectPromise) {
    return connectPromise;
  }

  let uri = process.env.MONGODB_URI;

  if (process.env.USE_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[DB] Using in-memory MongoDB server (development mode)');
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not defined. Set MONGODB_URI in server/.env or set USE_MEMORY_DB=true for local in-memory development.'
    );
  }

  // On some Windows setups Node c-ares defaults to 127.0.0.1, causing querySrv ECONNREFUSED for mongodb+srv://
  if (uri.startsWith('mongodb+srv://')) {
    const servers = dns.getServers();
    if (!servers.length || servers.every((s) => s === '127.0.0.1' || s === '::1')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
  }

  mongoose.set('strictQuery', true);
  connectPromise = mongoose
    .connect(uri)
    .then(() => {
      console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
    })
    .catch((err) => {
      connectPromise = null;
      throw err;
    });

  return connectPromise;
}

async function disconnectDB() {
  connectPromise = null;
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
