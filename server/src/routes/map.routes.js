/**
 * Map tiles and fonts for the Vet Locator, served from this server's disk cache
 * (see services/mapCache.js). Public (no login): it is map data only, limited to Pakistan.
 *   GET /api/map/tiles/:z/:x/:y.pbf
 *   GET /api/map/fonts/:fontstack/:range.pbf
 */
import { Router } from 'express';
import helmet from 'helmet';
import { getTile, getFont, isAllowedTile, FONTSTACKS } from '../services/mapCache.js';

const router = Router();

// The client may be on another origin in production; tiles are fetched with CORS.
router.use(helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }));

const send = (res, { data, cached }, maxAge) => {
  res.set({
    'Content-Type': 'application/x-protobuf',
    'Cache-Control': `public, max-age=${maxAge}`,
    'X-Map-Cache': cached ? 'HIT' : 'MISS',
  });
  res.send(data);
};

router.get('/tiles/:z/:x/:y.pbf', async (req, res) => {
  const [z, x, y] = [req.params.z, req.params.x, req.params.y].map(Number);
  if (!isAllowedTile(z, x, y)) return res.status(204).end(); // empty tile outside the map area
  try {
    send(res, await getTile(z, x, y), 7 * 24 * 3600);
  } catch (err) {
    res.status(err.status === 404 ? 204 : 502).json({ message: 'Map tile could not be loaded.' });
  }
});

router.get('/fonts/:fontstack/:range.pbf', async (req, res) => {
  const { fontstack, range } = req.params;
  const m = /^(\d+)-(\d+)$/.exec(range);
  if (!FONTSTACKS.includes(fontstack) || !m || Number(m[2]) - Number(m[1]) !== 255 || Number(m[1]) % 256 !== 0) {
    return res.status(404).json({ message: 'Unknown font.' });
  }
  try {
    send(res, await getFont(fontstack, range), 30 * 24 * 3600);
  } catch {
    res.status(502).json({ message: 'Map font could not be loaded.' });
  }
});

export default router;
