import { useEffect, useState } from 'react';
import { getDashboardSummary } from '../api/dashboard';
import { getApiErrorMessage, isAborted } from '../api/client';
import type { DashboardSummary, Severity } from '../types/api';
import Spinner from '../components/Spinner';

const SEVERITY_ORDER: Severity[] = ['LEVE', 'MODERADO', 'GRAVE', 'CRITICO'];
const SEVERITY_COLORS: Record<Severity, string> = {
  LEVE: 'bg-emerald-500/20 text-emerald-300',
  MODERADO: 'bg-amber-500/20 text-amber-300',
  GRAVE: 'bg-orange-500/20 text-orange-300',
  CRITICO: 'bg-red-500/20 text-red-300',
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    getDashboardSummary(ac.signal)
      .then((d) => setData(d))
      .catch((err) => {
        if (!isAborted(err)) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-zinc-500">Indicadores globales del workspace</p>
      </header>

      {loading && <Spinner />}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && data && (
        <>
          <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Kpi label="Tropeles totales" value={data.totalTropels} />
            <Kpi label="Tropeles críticos" value={data.criticalTropels} accent="red" />
            <Kpi label="Señales abiertas" value={data.openSignals} accent="amber" />
            <Kpi label="Estabilidad media" value={`${data.sectorStabilityAvg}%`} accent="emerald" />
          </section>

          <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-medium text-zinc-300">Señales por severidad</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {SEVERITY_ORDER.map((sev) => (
                <div key={sev} className={`rounded-lg px-3 py-2 ${SEVERITY_COLORS[sev]}`}>
                  <div className="text-xs uppercase tracking-wide opacity-80">{sev}</div>
                  <div className="text-xl font-semibold">{data.signalsBySeverity?.[sev] ?? 0}</div>
                </div>
              ))}
            </div>
          </section>

          <p className="text-xs text-zinc-600">
            Actualizado: {new Date(data.generatedAt).toLocaleString()}
          </p>
        </>
      )}

      {!loading && !error && !data && (
        <div className="text-sm text-zinc-500">Sin datos disponibles.</div>
      )}
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: number | string; accent?: 'red' | 'amber' | 'emerald' }) {
  const accentClasses =
    accent === 'red'
      ? 'border-red-500/30'
      : accent === 'amber'
      ? 'border-amber-500/30'
      : accent === 'emerald'
      ? 'border-emerald-500/30'
      : 'border-zinc-800';
  return (
    <div className={`bg-zinc-900/50 border ${accentClasses} rounded-xl p-4`}>
      <div className="text-xs text-zinc-500 uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}
