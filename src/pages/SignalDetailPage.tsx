import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSignal, updateSignalStatus } from '../api/signals';
import { getApiErrorMessage, isAborted } from '../api/client';
import { patchSignalInCache } from '../api/feedCache';
import type { Signal, UpdatableStatus, Severity, SignalStatus } from '../types/api';
import Spinner from '../components/Spinner';

const SEVERITY_BADGE: Record<Severity, string> = {
  LEVE: 'bg-emerald-500/15 text-emerald-300',
  MODERADO: 'bg-amber-500/15 text-amber-300',
  GRAVE: 'bg-orange-500/15 text-orange-300',
  CRITICO: 'bg-red-500/15 text-red-300',
};

const STATUS_BADGE: Record<SignalStatus, string> = {
  RECIBIDA: 'bg-zinc-700 text-zinc-200',
  PROCESANDO: 'bg-blue-500/15 text-blue-300',
  ATENDIDA: 'bg-emerald-500/15 text-emerald-300',
};

export default function SignalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [signal, setSignal] = useState<Signal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    getSignal(id, ac.signal)
      .then(setSignal)
      .catch((err) => {
        if (!isAborted(err)) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, [id]);

  async function handleUpdate(newStatus: UpdatableStatus) {
    if (!signal) return;
    const previous = signal.status;
    setUpdating(true);
    setUpdateError(null);
    setConfirmation(null);
    try {
      const updated = await updateSignalStatus(signal.id, newStatus);
      setSignal(updated);
      patchSignalInCache(updated); // refleja en feed al volver
      setConfirmation(`Estado actualizado a ${newStatus}`);
      setTimeout(() => setConfirmation(null), 2500);
    } catch (err) {
      // Conservar estado anterior
      setSignal({ ...signal, status: previous });
      setUpdateError(getApiErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-4">
      <button
        onClick={() => navigate(-1)}
        className="text-sm text-zinc-400 hover:text-zinc-200"
      >
        ← Volver al feed
      </button>

      {loading && <Spinner />}
      {error && !signal && (
        <div className="bg-red-500/10 border border-red-500/30 rounded p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {signal && (
        <article className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 space-y-5">
          <header className="space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-zinc-500">{signal.id}</span>
              <span className={`px-2 py-0.5 rounded ${SEVERITY_BADGE[signal.severity]}`}>
                {signal.severity}
              </span>
              <span className={`px-2 py-0.5 rounded ${STATUS_BADGE[signal.status]}`}>
                {signal.status}
              </span>
            </div>
            <h1 className="text-xl font-semibold">{signal.signalType}</h1>
            <div className="text-sm text-zinc-500">
              Tropel{' '}
              <span className="text-zinc-200">{signal.tropel.name}</span> · {signal.tropel.species}
            </div>
          </header>

          <section>
            <h2 className="text-xs uppercase text-zinc-500 mb-1">Contenido</h2>
            <p className="text-sm text-zinc-200 whitespace-pre-wrap">{signal.rawContent}</p>
          </section>

          <section className="grid grid-cols-2 gap-3 text-xs text-zinc-500">
            <div>
              <div className="uppercase">Creada</div>
              <div className="text-zinc-300">{new Date(signal.createdAt).toLocaleString()}</div>
            </div>
            <div>
              <div className="uppercase">Actualizada</div>
              <div className="text-zinc-300">{new Date(signal.updatedAt).toLocaleString()}</div>
            </div>
          </section>

          <section className="border-t border-zinc-800 pt-4 space-y-3">
            <h2 className="text-sm font-medium">Cambiar estado</h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleUpdate('PROCESANDO')}
                disabled={updating || signal.status === 'PROCESANDO'}
                className="px-3 py-1.5 rounded bg-blue-500/15 text-blue-200 border border-blue-500/30 hover:bg-blue-500/25 disabled:opacity-40 disabled:cursor-not-allowed text-sm"
              >
                Marcar PROCESANDO
              </button>
              <button
                onClick={() => handleUpdate('ATENDIDA')}
                disabled={updating || signal.status === 'ATENDIDA'}
                className="px-3 py-1.5 rounded bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 hover:bg-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed text-sm"
              >
                Marcar ATENDIDA
              </button>
              {updating && <Spinner label="Actualizando…" />}
            </div>

            {confirmation && (
              <div
                role="status"
                className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded px-3 py-2"
              >
                {confirmation}
              </div>
            )}

            {updateError && (
              <div
                role="alert"
                className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded px-3 py-2 flex items-center justify-between gap-3"
              >
                <span>{updateError}</span>
                <button
                  onClick={() => setUpdateError(null)}
                  className="text-xs underline opacity-80 hover:opacity-100"
                >
                  Cerrar
                </button>
              </div>
            )}
          </section>
        </article>
      )}
    </div>
  );
}
