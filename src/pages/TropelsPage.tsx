import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listTropels } from '../api/tropels';
import { listSectors } from '../api/sectors';
import { getApiErrorMessage, isAborted } from '../api/client';
import type {
  Page,
  Tropel,
  Sector,
  Species,
  VitalState,
  SortKey,
} from '../types/api';
import {
  SPECIES_VALUES,
  VITAL_STATE_VALUES,
  SORT_VALUES,
  SIZE_VALUES,
} from '../types/api';
import Spinner from '../components/Spinner';

// Helpers para validar valores que vienen de la URL
function parseSpecies(v: string | null): Species | '' {
  return v && (SPECIES_VALUES as string[]).includes(v) ? (v as Species) : '';
}
function parseVitalState(v: string | null): VitalState | '' {
  return v && (VITAL_STATE_VALUES as string[]).includes(v) ? (v as VitalState) : '';
}
function parseSort(v: string | null): SortKey {
  return v && (SORT_VALUES as string[]).includes(v) ? (v as SortKey) : 'updatedAt,desc';
}
function parseSize(v: string | null): number {
  const n = Number(v);
  return (SIZE_VALUES as readonly number[]).includes(n) ? n : 20;
}
function parsePage(v: string | null): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export default function TropelsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Estado leido de la URL (fuente de verdad)
  const page = parsePage(searchParams.get('page'));
  const size = parseSize(searchParams.get('size'));
  const species = parseSpecies(searchParams.get('species'));
  const vitalState = parseVitalState(searchParams.get('vitalState'));
  const sectorId = searchParams.get('sectorId') ?? '';
  const q = searchParams.get('q') ?? '';
  const sort = parseSort(searchParams.get('sort'));

  // Input local de búsqueda (debounced)
  const [searchInput, setSearchInput] = useState(q);
  useEffect(() => setSearchInput(q), [q]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== q) {
        updateParams({ q: searchInput, page: 0 });
      }
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Resultados
  const [data, setData] = useState<Page<Tropel> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sectores para el filtro
  const [sectors, setSectors] = useState<Sector[]>([]);
  useEffect(() => {
    const ac = new AbortController();
    listSectors(ac.signal)
      .then((res) => setSectors(res.items))
      .catch(() => { /* sin sectores no es crítico */ });
    return () => ac.abort();
  }, []);

  // Contador de requests para descartar respuestas antiguas (race condition)
  const requestSeq = useRef(0);

  useEffect(() => {
    const ac = new AbortController();
    const mySeq = ++requestSeq.current;

    setLoading(true);
    setError(null);

    listTropels(
      { page, size, species, vitalState, sectorId, q, sort },
      ac.signal,
    )
      .then((res) => {
        // Descartar si llegó tarde
        if (mySeq !== requestSeq.current) return;
        setData(res);
      })
      .catch((err) => {
        if (mySeq !== requestSeq.current || isAborted(err)) return;
        setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (mySeq === requestSeq.current) setLoading(false);
      });

    return () => ac.abort();
  }, [page, size, species, vitalState, sectorId, q, sort]);

  function updateParams(patch: Record<string, string | number>) {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined) next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next, { replace: false });
  }

  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Atlas de Tropeles</h1>
        <p className="text-sm text-zinc-500">
          {data ? `${data.totalElements} resultados` : 'Cargando…'}
        </p>
      </header>

      {/* Filtros */}
      <section className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3">
        <div className="md:col-span-2">
          <label className="text-xs text-zinc-400">Buscar</label>
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Nombre, guardian…"
            className="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>
        <Select
          label="Especie"
          value={species}
          onChange={(v) => updateParams({ species: v, page: 0 })}
          options={SPECIES_VALUES}
        />
        <Select
          label="Estado vital"
          value={vitalState}
          onChange={(v) => updateParams({ vitalState: v, page: 0 })}
          options={VITAL_STATE_VALUES}
        />
        <Select
          label="Sector"
          value={sectorId}
          onChange={(v) => updateParams({ sectorId: v, page: 0 })}
          options={sectors.map((s) => ({ value: s.id, label: s.name }))}
        />
        <Select
          label="Ordenar"
          value={sort}
          onChange={(v) => updateParams({ sort: v })}
          options={SORT_VALUES}
          allowEmpty={false}
        />
      </section>

      {/* Resultados con altura mínima para no mover layout */}
      <section className="min-h-[400px] bg-zinc-900/30 border border-zinc-800 rounded-xl overflow-hidden">
        {loading && (
          <div className="p-4">
            <Spinner />
          </div>
        )}
        {!loading && error && (
          <div className="p-4 text-sm text-red-400">{error}</div>
        )}
        {!loading && !error && data && data.content.length === 0 && (
          <div className="p-8 text-center text-sm text-zinc-500">Sin resultados con esos filtros.</div>
        )}
        {!loading && !error && data && data.content.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-zinc-500 border-b border-zinc-800">
              <tr>
                <th className="px-4 py-2">Nombre</th>
                <th className="px-4 py-2">Especie</th>
                <th className="px-4 py-2">Estado</th>
                <th className="px-4 py-2">Caos</th>
                <th className="px-4 py-2">Energía</th>
                <th className="px-4 py-2">Sector</th>
                <th className="px-4 py-2">Guardián</th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((t) => (
                <tr key={t.id} className="border-b border-zinc-800/50 hover:bg-zinc-900/50">
                  <td className="px-4 py-2 font-medium">{t.name}</td>
                  <td className="px-4 py-2 text-zinc-400">{t.species}</td>
                  <td className="px-4 py-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      {t.vitalState}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-zinc-400">{t.chaosIndex}</td>
                  <td className="px-4 py-2 text-zinc-400">{t.energyLevel}</td>
                  <td className="px-4 py-2 text-zinc-400">{t.sector.name}</td>
                  <td className="px-4 py-2 text-zinc-400">{t.guardianName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Paginación */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">Por página:</span>
          {SIZE_VALUES.map((s) => (
            <button
              key={s}
              onClick={() => updateParams({ size: s, page: 0 })}
              className={`px-2 py-1 rounded ${
                size === s ? 'bg-violet-500/20 text-violet-200' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 0}
            onClick={() => updateParams({ page: page - 1 })}
            className="px-3 py-1.5 rounded border border-zinc-800 disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="text-zinc-400">
            {data ? `Página ${page + 1} de ${Math.max(totalPages, 1)}` : '—'}
          </span>
          <button
            disabled={!data || page + 1 >= totalPages}
            onClick={() => updateParams({ page: page + 1 })}
            className="px-3 py-1.5 rounded border border-zinc-800 disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}

type Opt = string | { value: string; label: string };

function Select({
  label,
  value,
  onChange,
  options,
  allowEmpty = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly Opt[];
  allowEmpty?: boolean;
}) {
  const items = useMemo(
    () =>
      options.map((o): { value: string; label: string } =>
        typeof o === 'string' ? { value: o, label: o } : o,
      ),
    [options],
  );
  return (
    <div>
      <label className="text-xs text-zinc-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
      >
        {allowEmpty && <option value="">Todos</option>}
        {items.map((it) => (
          <option key={it.value} value={it.value}>
            {it.label}
          </option>
        ))}
      </select>
    </div>
  );
}
