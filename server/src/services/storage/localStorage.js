/**
 * Local-disk storage driver.
 * Files are written to <UPLOAD_DIR>/<folder>/<random-uuid>.<ext> and served by Express
 * under /api/uploads/... (see app.js). The random UUID makes URLs unguessable.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from '../../config/env.js';

const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** Absolute path of the uploads folder. */
export const UPLOAD_ROOT = path.resolve(SERVER_ROOT, env.UPLOAD_DIR);

/** Public URL prefix under which UPLOAD_ROOT is served. */
export const PUBLIC_PREFIX = '/api/uploads';

/** Only allow keys like "pets/<uuid>.jpg", which blocks path traversal ("../") in remove(). */
const SAFE_KEY = /^[a-z0-9-]+\/[a-f0-9-]{36}\.(jpg|png|webp)$/;

export const localStorage = {
  name: 'local',

  /**
   * @param {Buffer} buffer file contents
   * @param {{ folder: string, ext: string }} opts
   * @returns {Promise<{ key: string }>}
   */
  async save(buffer, { folder, ext }) {
    const key = `${folder}/${crypto.randomUUID()}.${ext}`;
    const target = path.join(UPLOAD_ROOT, key);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, buffer);
    return { key };
  },

  /** Duplicate a stored file into another folder (e.g. detection photo → pet photo). */
  async copy(key, { folder }) {
    if (!key || !SAFE_KEY.test(key)) throw new Error('Invalid storage key');
    const ext = key.split('.').pop();
    const newKey = `${folder}/${crypto.randomUUID()}.${ext}`;
    const target = path.join(UPLOAD_ROOT, newKey);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(path.join(UPLOAD_ROOT, key), target);
    return { key: newKey };
  },

  /** Delete a stored file. Missing files are ignored. */
  async remove(key) {
    if (!key || !SAFE_KEY.test(key)) return;
    await fs.rm(path.join(UPLOAD_ROOT, key), { force: true });
  },

  /** URL the browser uses to load the file (relative to the API host). */
  urlFor(key) {
    return key ? `${PUBLIC_PREFIX}/${key}` : null;
  },
};
