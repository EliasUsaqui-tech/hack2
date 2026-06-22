import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listSectors } from '../api/sectors';
import { getApiErrorMessage, isAborted } from '../api/client';
import type { Sector } from '../types/api';
import Spinner from '../components/Spinner';

// View Transition helper con fallback
function navigateWithTransition(navigate: (to: string) => void, to: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vt = (document as Document & {
    startViewTransition?: (cb: () => void) => void;
  }).startViewTransition;
  if (vt && !reduce) {
    vt.call(document, () => navigate(to));
  } else {
    navigate(to);
  }
}

export default function SectorsPage() {
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    listSectors(ac.signal)
      .then((r) => setSectors(r.items))
      .catch((err) => {
        if (!isAborted(err)) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Sectores</h1>
        <p className="text-sm text-zinc-500">Elige un sector para ver su historia.</p>
      </header>

      {loading && <Spinner />}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {sectors.map((s) => (
            <button
              key={s.id}
              onClick={() => navigateWithTransition((to) => navigate(to), `/sectors/${s.id}/story`)}
              className="text-left bg-zinc-900/50 border border-zinc-800 hover:border-violet-500/50 rounded-xl p-4 transition-colors"
            >
              <div className="text-xs text-zinc-500 font-mono">{s.sectorCode}</div>
              <div className="text-lg font-semibold mt-1">{s.name}</div>
              <div className="text-xs text-zinc-500 mt-1">{s.climate}</div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <Stat label="Capacidad" value={s.capacity} />
                <Stat label="Carga" value={s.currentLoad} />
                <Stat label="Estabilidad" value={`${s.stabilityLevel}%`} />
              </div>
              <div className="text-xs text-violet-300 mt-3">Ver historia →</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-zinc-950/50 border border-zinc-800 rounded px-2 py-1.5">
      <div className="text-[10px] uppercase text-zinc-500">{label}</div>
      <div className="text-sm text-zinc-200">{value}</div>
    </div>
  );
}
