import { Router } from 'express';
import { startParkingSession, stopParkingSession, extendParkingSession } from '../services/parkmobile.js';

const router = Router();

// In-memory session store (replace with a DB in production)
const sessions = new Map();

// GET /api/sessions — list all sessions (optionally filter ?status=active)
router.get('/', (req, res) => {
  let result = Array.from(sessions.values());
  if (req.query.status) {
    result = result.filter((s) => s.status === req.query.status);
  }
  // Mark expired sessions
  const now = Date.now();
  result = result.map((s) => {
    if (s.status === 'active' && new Date(s.endTime).getTime() < now) {
      const updated = { ...s, status: 'expired' };
      sessions.set(s.sessionId, updated);
      return updated;
    }
    return s;
  });
  res.json({ sessions: result });
});

// GET /api/sessions/:sessionId
router.get('/:sessionId', (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json(session);
});

// POST /api/sessions — start a new parking session
router.post('/', async (req, res) => {
  const { zoneId, licensePlate, durationMinutes } = req.body;

  if (!zoneId || !licensePlate || !durationMinutes) {
    return res.status(400).json({ error: 'zoneId, licensePlate, and durationMinutes are required' });
  }
  if (durationMinutes < 15 || durationMinutes > 1440) {
    return res.status(400).json({ error: 'durationMinutes must be between 15 and 1440' });
  }

  try {
    const session = await startParkingSession({ zoneId, licensePlate, durationMinutes });
    sessions.set(session.sessionId, session);
    res.status(201).json(session);
  } catch (err) {
    console.error('startParkingSession error:', err.message);
    res.status(err.message.includes('not found') ? 404 : 502).json({ error: err.message });
  }
});

// POST /api/sessions/:sessionId/stop — end an active session
router.post('/:sessionId/stop', async (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (session.status !== 'active') {
    return res.status(409).json({ error: `Session is already ${session.status}` });
  }

  try {
    const updated = await stopParkingSession(session.sessionId, session);
    sessions.set(session.sessionId, updated);
    res.json(updated);
  } catch (err) {
    console.error('stopParkingSession error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// POST /api/sessions/:sessionId/extend — extend an active session
router.post('/:sessionId/extend', async (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (session.status !== 'active') {
    return res.status(409).json({ error: 'Can only extend an active session' });
  }

  const { additionalMinutes } = req.body;
  if (!additionalMinutes || additionalMinutes < 15) {
    return res.status(400).json({ error: 'additionalMinutes must be at least 15' });
  }

  try {
    await extendParkingSession(session.sessionId, additionalMinutes);
    const newEndTime = new Date(
      new Date(session.endTime).getTime() + additionalMinutes * 60_000
    ).toISOString();
    const newCost = parseFloat(
      (session.estimatedCost + (additionalMinutes / 60) * session.ratePerHour).toFixed(2)
    );
    const updated = {
      ...session,
      endTime: newEndTime,
      durationMinutes: session.durationMinutes + additionalMinutes,
      estimatedCost: newCost,
    };
    sessions.set(session.sessionId, updated);
    res.json(updated);
  } catch (err) {
    console.error('extendParkingSession error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

export default router;
