/**
 * Storage facade: the rest of the app only uses `storage.save / copy / remove / urlFor`.
 * To move to cloud storage later, add e.g. cloudinaryStorage.js with the same three
 * methods, register it below and set STORAGE_DRIVER in .env.
 */
import { env } from '../../config/env.js';
import { localStorage } from './localStorage.js';

const drivers = {
  local: localStorage,
};

export const storage = drivers[env.STORAGE_DRIVER];

/** Best-effort delete that never throws (used for cleanup paths). */
export async function safeRemove(key) {
  try {
    await storage.remove(key);
  } catch (err) {
    console.warn(`[storage] Could not delete "${key}": ${err.message}`);
  }
}
