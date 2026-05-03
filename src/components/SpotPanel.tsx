import { useState, useEffect, type FormEvent } from 'react';
import {
  X, Clock, DollarSign, Car, MapPin, ChevronDown, AlertCircle, CheckCircle
} from 'lucide-react';
import type { ParkingZone } from '../types/parking';
import { getAvailabilityLevel, availabilityColor, DURATION_OPTIONS } from '../types/parking';
import { startSession } from '../api/parking';
import type { ParkingSession } from '../types/parking';

interface Props {
  zone: ParkingZone;
  onClose: () => void;
  onSessionStarted: (session: ParkingSession) => void;
}

const PLATES_KEY = 'spotfinder_plates';

function savedPlates(): string[] {
  try {
    return JSON.parse(localStorage.getItem(PLATES_KEY) || '[]');
  } catch {
    return [];
  }
}

function savePlate(plate: string) {
  const existing = savedPlates();
  if (!existing.includes(plate)) {
    localStorage.setItem(PLATES_KEY, JSON.stringify([plate, ...existing].slice(0, 5)));
  }
}

export default function SpotPanel({ zone, onClose, onSessionStarted }: Props) {
  const [selectedDuration, setSelectedDuration] = useState(60);
  const [plate, setPlate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [plates, setPlates] = useState<string[]>([]);

  useEffect(() => {
    setPlates(savedPlates());
    setError('');
    setSuccess(false);
  }, [zone.zoneId]);

  const level = getAvailabilityLevel(zone);
  const color = availabilityColor(level);
  const rate = zone.rates[0].amount;
  const duration = DURATION_OPTIONS.find((d) => d.minutes === selectedDuration)!;
  const cost = ((selectedDuration / 60) * rate).toFixed(2);

  const availabilityLabel = {
    high: 'Available',
    medium: 'Limited',
    low: 'Almost Full',
    full: 'Full',
  }[level];

  async function handleStart(e: FormEvent) {
    e.preventDefault();
    const cleaned = plate.replace(/\s/g, '').toUpperCase();
    if (!cleaned || cleaned.length < 2) {
      setError('Enter a valid license plate');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const session = await startSession(zone.zoneId, cleaned, selectedDuration);
      savePlate(cleaned);
      setPlates(savedPlates());
      setSuccess(true);
      setTimeout(() => {
        onSessionStarted(session);
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="absolute left-0 top-0 bottom-0 w-full sm:w-96 bg-white shadow-2xl z-[500] flex flex-col overflow-hidden">
      {/* Availability banner */}
      <div style={{ background: color }} className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white">
          <span className="text-2xl font-black">#{zone.zoneNumber}</span>
          <div>
            <div className="font-semibold text-sm">{availabilityLabel}</div>
            <div className="text-xs opacity-90">
              {zone.spotsAvailable === 0
                ? 'No spots open'
                : `${zone.spotsAvailable} of ${zone.spotsTotal} spots open`}
            </div>
          </div>
        </div>
        <button onClick={onClose} className="text-white opacity-80 hover:opacity-100">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Zone info */}
        <div>
          <h2 className="font-bold text-gray-900 text-lg leading-tight">{zone.name}</h2>
          <div className="flex items-center gap-1 text-gray-500 text-sm mt-1">
            <MapPin size={13} />
            <span>{zone.address}</span>
          </div>
        </div>

        {/* Availability bar */}
        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Availability</span>
            <span>{zone.spotsAvailable}/{zone.spotsTotal}</span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${(zone.spotsAvailable / zone.spotsTotal) * 100}%`,
                background: color,
              }}
            />
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <DollarSign size={16} className="mx-auto text-green-500 mb-1" />
            <div className="font-bold text-gray-900">${rate.toFixed(2)}</div>
            <div className="text-xs text-gray-500">per hour</div>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <Clock size={16} className="mx-auto text-blue-500 mb-1" />
            <div className="font-bold text-gray-900">
              {zone.timeLimit >= 60 ? `${zone.timeLimit / 60}h` : `${zone.timeLimit}m`}
            </div>
            <div className="text-xs text-gray-500">max stay</div>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <MapPin size={16} className="mx-auto text-purple-500 mb-1" />
            <div className="font-bold text-gray-900">{zone.streetSide}</div>
            <div className="text-xs text-gray-500">side</div>
          </div>
        </div>

        {/* Operating hours */}
        <div className="text-sm text-gray-600 bg-blue-50 rounded-xl px-3 py-2">
          <span className="font-medium text-blue-800">Hours: </span>
          {zone.operatingHours.days} {zone.operatingHours.start}–{zone.operatingHours.end}
          {!zone.paymentRequired && (
            <span className="ml-2 text-green-700 font-medium">· Free parking</span>
          )}
        </div>

        {/* Full zone warning */}
        {level === 'full' && (
          <div className="flex items-center gap-2 bg-red-50 text-red-700 rounded-xl px-3 py-3 text-sm">
            <AlertCircle size={16} className="shrink-0" />
            <span>This zone is currently full. Check back soon or try a nearby zone.</span>
          </div>
        )}

        {/* Start parking form */}
        {level !== 'full' && (
          <form onSubmit={handleStart} className="space-y-3">
            <h3 className="font-semibold text-gray-900">Start Parking</h3>

            {/* Duration selector */}
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Duration</label>
              <div className="grid grid-cols-4 gap-1.5">
                {DURATION_OPTIONS.filter((d) => d.minutes <= zone.timeLimit).map((d) => (
                  <button
                    key={d.minutes}
                    type="button"
                    onClick={() => setSelectedDuration(d.minutes)}
                    className={`py-2 rounded-lg text-xs font-medium border transition-all ${
                      selectedDuration === d.minutes
                        ? 'bg-green-500 border-green-500 text-white shadow-sm'
                        : 'bg-white border-gray-200 text-gray-700 hover:border-green-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* License plate */}
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">License Plate</label>
              {plates.length > 0 && (
                <div className="flex gap-1.5 mb-2 flex-wrap">
                  {plates.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlate(p)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                        plate === p
                          ? 'bg-gray-900 border-gray-900 text-white'
                          : 'bg-white border-gray-200 text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      <Car size={11} />
                      {p}
                    </button>
                  ))}
                </div>
              )}
              <div className="relative">
                <input
                  type="text"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value.toUpperCase())}
                  placeholder="e.g. ABC 1234"
                  maxLength={10}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-mono uppercase tracking-widest focus:outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100"
                />
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Cost preview */}
            <div className="bg-green-50 rounded-xl px-4 py-3 flex justify-between items-center">
              <div className="text-sm text-green-800">
                <span className="font-medium">{duration.label}</span>
                <span className="text-green-600"> @ ${rate.toFixed(2)}/hr</span>
              </div>
              <div className="text-xl font-black text-green-700">${cost}</div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl px-3 py-2">
                <AlertCircle size={14} />
                {error}
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 text-green-700 text-sm bg-green-50 rounded-xl px-3 py-2">
                <CheckCircle size={14} />
                Session started!
              </div>
            )}

            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-3 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-bold rounded-xl transition-colors text-sm"
            >
              {loading ? 'Starting…' : success ? 'Started!' : `Start Parking · $${cost}`}
            </button>

            <p className="text-center text-xs text-gray-400">
              Via ParkMobile · Cancel within 5 min for free
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
