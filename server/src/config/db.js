/**
 * MongoDB connection via Mongoose.
 * Prints a clear, actionable message when the connection fails, because the most common
 * local problem is a network/firewall blocking MongoDB Atlas (port 27017 / SRV DNS lookups).
 */
import mongoose from 'mongoose';
import { env } from './env.js';

// Fail fast instead of hanging for 30 s when the server is unreachable.
const SERVER_SELECTION_TIMEOUT_MS = 10_000;

/** Hide the password when echoing the connection string to the console. */
function redact(uri) {
  return uri.replace(/\/\/([^:@/]+):([^@/]+)@/, '//$1:****@');
}

/** Turn low-level driver errors into a human-readable hint. */
function explain(err) {
  const msg = `${err?.name ?? ''} ${err?.message ?? ''}`;
  const isAtlas = env.MONGO_URI.startsWith('mongodb+srv://') || env.MONGO_URI.includes('mongodb.net');

  if (/bad auth|authentication failed/i.test(msg)) {
    return 'Authentication failed: check the database username and password in MONGO_URI. ' +
      'If the password contains special characters (@ : / ? # %), URL-encode them.';
  }
  if (/querySrv|ENOTFOUND|EREFUSED|ESERVFAIL|getaddrinfo/i.test(msg)) {
    return 'DNS lookup for the cluster failed. Check the cluster address in MONGO_URI. ' +
      'Some networks block SRV DNS lookups: try a different network/VPN, or use the ' +
      'non-SRV "mongodb://" connection string from Atlas, or a local MongoDB.';
  }
  if (isAtlas && /timed out|Server selection|ETIMEDOUT|ECONNREFUSED|ECONNRESET/i.test(msg)) {
    return 'Could not reach MongoDB Atlas (connection timed out). Possible causes:\n' +
      '    1. Your IP address is not in Atlas > Network Access (add it, or 0.0.0.0/0 for testing).\n' +
      '    2. Your network/firewall blocks outbound port 27017. Try a VPN or a mobile hotspot.\n' +
      '    3. Fallback: install MongoDB Community Server locally and set\n' +
      '       MONGO_URI=mongodb://127.0.0.1:27017/smart_pet_care';
  }
  if (/ECONNREFUSED|timed out|Server selection/i.test(msg)) {
    return 'Could not reach MongoDB. If you use a local MongoDB, make sure the "MongoDB" ' +
      'Windows service is running (services.msc) and listening on 127.0.0.1:27017.';
  }
  return 'Unexpected MongoDB error, see details above.';
}

export async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS });
    console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
  } catch (err) {
    console.error('\n[db] Could not connect to MongoDB');
    console.error(`     URI:     ${redact(env.MONGO_URI)}`);
    console.error(`     Error:   ${err.message}`);
    console.error(`     Hint:    ${explain(err)}\n`);
    throw err;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
