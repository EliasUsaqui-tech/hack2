import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getSignalsFeed } from '../api/signals';
import { getApiErrorMessage, isAborted } from '../api/client';
import { getFeedCache, setFeedCache } from '../api/feedCache';
import type {
  Signal,
  SignalType,
  Severity,
  SignalStatus,
} from '../types/api';
import {
  SIGNAL_TYPE_VALUES,
  SEVERITY_VALUES,
  STATUS_VALUES,
} from '../types/api';
import Spinner from '../components/Spinner';

function parseSignalType(v: string | null): SignalType | '' {
  return v && (SIGNAL_TYPE_VALUES as string[]).includes(v) ? (v as SignalType) : '';
}
function parseSeverity(v: string | null): Severity | '' {
  return v && (SEVERITY_VALUES as string[]).includes(v) ? (v as Severity) : '';
}
function parseStatus(v: string | null): SignalStatus | '' {
  return v && (STATUS_VALUES as string[]).includes(v) ? (v as SignalStatus) : '';
}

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

export default function SignalsFeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const signalType = parseSignalType(searchParams.get('signalType'));
  const severity = parseSeverity(searchParams.get('severity'));
  const status = parseStatus(searchParams.get('status'));
  const q = searchParams.get('q') ?? '';

  const filtersKey = useMemo(
    () => JSON.stringify({ signalType, severity, status, q }),
    [signalType, severity, status, q],
  );

  // Estado
  const [items, setItems] = useState<Signal[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalEstimate, setTotalEstimate] = useState(0);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState(q);
  useEffect(() => setSearchInput(q), [q]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== q) updateParams({ q: searchInput });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Refs para mantener una sola carga en vuelo y descartar respuestas viejas
  const inFlightRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const itemIdsRef = useRef<Set<string>>(new Set());

  // Bandera para distinguir el primer render (donde puede haber cache) de cambios de filtros
  const mountedRef = useRef(false);

  useEffect(() => {
    // Primer render: si hay cache válido, restaurar y no hacer fetch
    if (!mountedRef.current) {
      mountedRef.current = true;
      const cached = getFeedCache();
      if (cached && cached.key === filtersKey) {
        setItems(cached.items);
        setCursor(cached.cursor);
        setHasMore(cached.hasMore);
        setTotalEstimate(cached.totalEstimate);
        itemIdsRef.current = new Set(cached.items.map((i) => i.id));
        setLoadingInitial(false);
        requestAnimationFrame(() => window.scrollTo(0, cached.scrollY));
        return;
      }
    }

    // Cambio de filtros (o primer render sin cache): cancelar y resetear
    inFlightRef.current?.abort();
    setFeedCache(null);

    setItems([]);
    setCursor(null);
    setHasMore(true);
    setTotalEstimate(0);
    setError(null);
    itemIdsRef.current = new Set();
    setLoadingInitial(true);

    fetchPage(null, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  // Guardar cache al desmontar
  useEffect(() => {
    return () => {
      setFeedCache({
        key: filtersKey,
        items,
        cursor,
        hasMore,
        totalEstimate,
        scrollY: window.scrollY,
      });
    };
  }, [filtersKey, items, cursor, hasMore, totalEstimate]);

  const fetchPage = useCallback(
    (cursorArg: string | null, isInitial: boolean) => {
      // Una sola carga en vuelo
      if (inFlightRef.current) inFlightRef.current.abort();
      const ac = new AbortController();
      inFlightRef.current = ac;
      const mySeq = ++requestSeqRef.current;

      if (!isInitial) setLoadingMore(true);

      getSignalsFeed(
        { cursor: cursorArg, limit: 15, signalType, severity, status, q },
        ac.signal,
      )
        .then((res) => {
          if (mySeq !== requestSeqRef.current) return;
          // Dedup
          const fresh = res.items.filter((it) => !itemIdsRef.current.has(it.id));
          fresh.forEach((it) => itemIdsRef.current.add(it.id));
          setItems((prev) => (isInitial ? fresh : [...prev, ...fresh]));
          setCursor(res.nextCursor);
          setHasMore(res.hasMore);
          setTotalEstimate(res.totalEstimate);
          setError(null);
        })
        .catch((err) => {
          if (mySeq !== requestSeqRef.current || isAborted(err)) return;
          // Mantener páginas ya cargadas; solo mostrar error
          setError(getApiErrorMessage(err));
        })
        .finally(() => {
          if (mySeq === requestSeqRef.current) {
            if (isInitial) setLoadingInitial(false);
            setLoadingMore(false);
            inFlightRef.current = null;
          }
        });
    },
    [signalType, severity, status, q],
  );

  // IntersectionObserver para auto-load
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        if (loadingInitial || loadingMore || !hasMore || error) return;
        fetchPage(cursor, false);
      },
      { rootMargin: '300px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [cursor, hasMore, loadingInitial, loadingMore, error, fetchPage]);

  function updateParams(patch: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '') next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next, { replace: false });
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Feed de Señales</h1>
        <p className="text-sm text-zinc-500">
          {items.length} cargadas {totalEstimate ? `/ ~${totalEstimate}` : ''}
        </p>
      </header>

      <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="text-xs text-zinc-400">Buscar</label>
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Contenido…"
            className="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>
        <SelectFilter
          label="Tipo"
          value={signalType}
          onChange={(v) => updateParams({ signalType: v })}
          options={SIGNAL_TYPE_VALUES}
        />
        <SelectFilter
          label="Severidad"
          value={severity}
          onChange={(v) => updateParams({ severity: v })}
          options={SEVERITY_VALUES}
        />
        <SelectFilter
          label="Estado"
          value={status}
          onChange={(v) => updateParams({ status: v })}
          options={STATUS_VALUES}
        />
      </section>

      <section className="space-y-2">
        {loadingInitial && <Spinner />}
        {!loadingInitial && items.length === 0 && !error && (
          <div className="text-sm text-zinc-500 p-4">Sin señales con esos filtros.</div>
        )}

        {items.map((s) => (
          <Link
            key={s.id}
            to={`/signals/${s.id}`}
            className="block bg-zinc-900/50 border border-zinc-800 hover:border-zinc-600 rounded-lg p-4 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono text-zinc-500">{s.id}</span>
                <span className={`px-2 py-0.5 rounded ${SEVERITY_BADGE[s.severity]}`}>{s.severity}</span>
                <span className={`px-2 py-0.5 rounded ${STATUS_BADGE[s.status]}`}>{s.status}</span>
              </div>
              <span className="text-xs text-zinc-500">{new Date(s.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm font-medium">{s.signalType}</div>
            <div className="text-sm text-zinc-400 mt-1 line-clamp-2">{s.rawContent}</div>
            <div className="text-xs text-zinc-500 mt-2">
              Tropel: <span className="text-zinc-300">{s.tropel.name}</span> · {s.tropel.species}
            </div>
          </Link>
        ))}

        {/* Sentinel para infinite scroll */}
        <div ref={sentinelRef} className="h-12 flex items-center justify-center">
          {loadingMore && <Spinner label="Cargando más…" />}
          {!hasMore && items.length > 0 && (
            <span className="text-xs text-zinc-600">Fin del feed</span>
          )}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded p-3 text-sm text-red-300 flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={() => {
                setError(null);
                fetchPage(cursor, false);
              }}
              className="px-3 py-1 rounded border border-red-500/50 text-red-200 hover:bg-red-500/10"
            >
              Reintentar
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function SelectFilter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <div>
      <label className="text-xs text-zinc-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
      >
        <option value="">Todos</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}
