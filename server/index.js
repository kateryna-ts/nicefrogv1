import express from 'express';
import cors from 'cors';
import { USE_MOCK } from './services/parkmobile.js';
import zonesRouter from './routes/zones.js';
import sessionsRouter from './routes/sessions.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: ['http://localhost:3000', 'http://0.0.0.0:3000'] }));
app.use(express.json());

app.use('/api/zones', zonesRouter);
app.use('/api/sessions', sessionsRouter);

app.get('/api/status', (req, res) => {
  res.json({
    status: 'ok',
    mode: USE_MOCK ? 'mock' : 'live',
    message: USE_MOCK
      ? 'Running with mock ParkMobile data. Set PARKMOBILE_CLIENT_ID and PARKMOBILE_CLIENT_SECRET for live data.'
      : 'Connected to ParkMobile API.',
  });
});

app.listen(PORT, () => {
  console.log(`SpotFinder API running on port ${PORT} [${USE_MOCK ? 'MOCK' : 'LIVE'} mode]`);
});
