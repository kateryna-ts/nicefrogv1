import { MapPin, Navigation } from 'lucide-react';

interface Props {
  activeCount: number;
  onShowSessions: () => void;
  onLocate: () => void;
}

export default function Header({ activeCount, onShowSessions, onLocate }: Props) {
  return (
    <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 shadow-sm z-50 relative">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
          <MapPin size={18} className="text-white" />
        </div>
        <div>
          <h1 className="font-bold text-gray-900 leading-none text-lg">SpotFinder</h1>
          <p className="text-xs text-gray-500 leading-none">Powered by ParkMobile</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onLocate}
          title="Use my location"
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
        >
          <Navigation size={18} />
        </button>

        <button
          onClick={onShowSessions}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-500 hover:bg-green-600 text-white text-sm font-medium transition-colors"
        >
          My Sessions
          {activeCount > 0 && (
            <span className="bg-white text-green-600 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
