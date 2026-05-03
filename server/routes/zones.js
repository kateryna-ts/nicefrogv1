import { Router } from 'express';
import { getZonesByLocation, getZoneById } from '../services/parkmobile.js';

const router = Router();

// GET /api/zones/nearby?lat=&lng=&radius=
router.get('/nearby', async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const radius = parseFloat(req.query.radius) || 800;

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: 'lat and lng query params are required' });
  }

  try {
    const zones = await getZonesByLocation(lat, lng, radius);
    res.json({ zones, total: zones.length });
  } catch (err) {
    console.error('getZonesByLocation error:', err.message);
    res.status(502).json({ error: 'Failed to fetch zones from ParkMobile' });
  }
});

// GET /api/zones/:zoneId
router.get('/:zoneId', async (req, res) => {
  try {
    const zone = await getZoneById(req.params.zoneId);
    if (!zone) return res.status(404).json({ error: 'Zone not found' });
    res.json(zone);
  } catch (err) {
    console.error('getZoneById error:', err.message);
    res.status(502).json({ error: 'Failed to fetch zone from ParkMobile' });
  }
});

export default router;
