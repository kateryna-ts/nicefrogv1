import { useState, useEffect, type FC } from 'react';
import { X, Clock, Car, Square, Plus, AlertCircle } from 'lucide-react';
import type { ParkingSession } from '../types/parking';
import { stopSession, extendSession } from '../api/parking';

interface Props {
  sessions: ParkingSession[];
  onClose: () => void;
  onSessionUpdated: (session: ParkingSession) => void;
}

function formatTime(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface SessionCardProps {
  session: ParkingSession;
  onUpdate: (s: ParkingSession) => void;
}

const SessionCard: FC<SessionCardProps> = ({ session, onUpdate }) => {
  const [remaining, setRemaining] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [stopping, setStopping] = useState(false);
  const [extending, setExtending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const end = new Date(session.endTime).getTime();
      const start = new Date(session.startTime).getTime();
      setRemaining(Math.max(0, end - now));
      setElapsed(now - start);
    };
    tick();
    if (session.status !== 'active') return;
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [session]);

  const elapsedCost = ((elapsed / 3_600_000) * session.ratePerHour).toFixed(2);
  const isExpired = remaining === 0;

  async function handleStop() {
    setStopping(true);
    setError('');
    try {
      const updated = await stopSession(session.sessionId);
      onUpdate(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStopping(false);
    }
  }

  async function handleExtend() {
    setExtending(true);
    setError('');
    try {
      const updated = await extendSession(session.sessionId, 60);
      onUpdate(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setExtending(false);
    }
  }

  const statusColor = {
    active: isExpired ? '#ef4444' : '#22c55e',
    completed: '#6b7280',
    expired: '#ef4444',
  }[session.status];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header stripe */}
      <div style={{ background: statusColor }} className="px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white">
          <Car size={14} />
          <span className="font-mono font-bold tracking-widest text-sm">{session.licensePlate}</span>
        </div>
        <span className="text-white text-xs font-medium capitalize opacity-90">
          {session.status === 'active' && isExpired ? 'Expired' : session.status}
        </span>
      </div>

      <div className="px-4 py-3 space-y-3">
        <div>
          <div className="font-semibold text-gray-900 text-sm">{session.zoneName}</div>
          <div className="text-xs text-gray-500">Zone #{session.zoneNumber}</div>
        </div>

        {session.status === 'active' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-xl p-2.5 text-center">
              <div className="text-xs text-gray-500 mb-0.5 flex items-center justify-center gap-1">
                <Clock size={10} /> Remaining
              </div>
              <div
                className="font-mono font-bold text-lg"
                style={{ color: isExpired ? '#ef4444' : remaining < 300_000 ? '#f59e0b' : '#22c55e' }}
              >
                {formatTime(remaining)}
              </div>
            </div>
            <div className="bg-gray-50 rounded-xl p-2.5 text-center">
              <div className="text-xs text-gray-500 mb-0.5">Running Cost</div>
              <div className="font-bold text-lg text-gray-900">${elapsedCost}</div>
            </div>
          </div>
        )}

        {session.status !== 'active' && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Total cost</span>
            <span className="font-bold text-gray-900">
              ${(session.actualCost ?? session.estimatedCost).toFixed(2)}
            </span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-1.5 text-red-600 text-xs bg-red-50 rounded-lg px-2.5 py-2">
            <AlertCircle size={12} />
            {error}
          </div>
        )}

        {session.status === 'active' && (
          <div className="flex gap-2">
            <button
              onClick={handleExtend}
              disabled={extending}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <Plus size={14} />
              {extending ? 'Extending…' : '+1 hr'}
            </button>
            <button
              onClick={handleStop}
              disabled={stopping}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              <Square size={14} />
              {stopping ? 'Stopping…' : 'Stop'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ActiveSessions({ sessions, onClose, onSessionUpdated }: Props) {
  const active = sessions.filter((s) => s.status === 'active');
  const past = sessions.filter((s) => s.status !== 'active');

  return (
    <div className="absolute right-0 top-0 bottom-0 w-full sm:w-96 bg-gray-50 shadow-2xl z-[500] flex flex-col">
      <div className="flex items-center justify-between px-4 py-4 bg-white border-b border-gray-200">
        <div>
          <h2 className="font-bold text-gray-900">My Sessions</h2>
          <p className="text-xs text-gray-500">{active.length} active</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {sessions.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <Car size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium text-gray-500">No sessions yet</p>
            <p className="text-sm mt-1">Start parking from the map.</p>
          </div>
        )}

        {active.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Active</h3>
            <div className="space-y-3">
              {active.map((s) => (
                <SessionCard key={s.sessionId} session={s} onUpdate={onSessionUpdated} />
              ))}
            </div>
          </div>
        )}

        {past.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">History</h3>
            <div className="space-y-3">
              {past.map((s) => (
                <SessionCard key={s.sessionId} session={s} onUpdate={onSessionUpdated} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
