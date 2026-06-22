import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSectorStory } from '../api/sectors';
import { getApiErrorMessage, isAborted } from '../api/client';
import type { SectorStoryResponse, SectorStage } from '../types/api';
import Spinner from '../components/Spinner';

type ViewMode = 'summary' | 'story';

// View Transition wrapper con fallback
function withViewTransition(cb: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vt = (document as Document & {
    startViewTransition?: (cb: () => void) => void;
  }).startViewTransition;
  if (vt && !reduce) {
    vt.call(document, cb);
  } else {
    cb();
  }
}

// Mapa de tokens de color a gradientes Tailwind-ready
const COLOR_GRADIENTS: Record<string, string> = {
  emerald: 'from-emerald-600 via-teal-700 to-zinc-950',
  violet: 'from-violet-600 via-indigo-700 to-zinc-950',
  amber: 'from-amber-500 via-orange-700 to-zinc-950',
  rose: 'from-rose-600 via-pink-700 to-zinc-950',
  sky: 'from-sky-500 via-blue-700 to-zinc-950',
  fuchsia: 'from-fuchsia-600 via-purple-700 to-zinc-950',
  lime: 'from-lime-500 via-emerald-700 to-zinc-950',
  cyan: 'from-cyan-500 via-teal-700 to-zinc-950',
};

function gradientFor(colorToken: string): string {
  return COLOR_GRADIENTS[colorToken] ?? 'from-zinc-700 via-zinc-800 to-zinc-950';
}

export default function SectorStoryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<SectorStoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>('story');
  const [activeIndex, setActiveIndex] = useState(0);

  const stageRefs = useRef<(HTMLElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Detectar soporte de prefers-reduced-motion (live)
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Cargar la historia
  useEffect(() => {
    if (!id) return;
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    getSectorStory(id, ac.signal)
      .then((res) => {
        // Asegurar orden
        const stages = [...res.stages].sort((a, b) => a.order - b.order);
        setData({ ...res, stages });
      })
      .catch((err) => {
        if (!isAborted(err)) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, [id]);

  // IntersectionObserver: cuál stage está activa
  useEffect(() => {
    if (mode !== 'story' || !data) return;
    const obs = new IntersectionObserver(
      (entries) => {
        // Tomar la más visible
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const idx = Number((visible.target as HTMLElement).dataset.index);
          if (Number.isFinite(idx)) setActiveIndex(idx);
        }
      },
      {
        // Que dispare cuando el centro de la etapa esté en el centro de la pantalla
        rootMargin: '-40% 0px -40% 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );
    stageRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [mode, data]);

  // Navegación con teclado
  const scrollToStage = useCallback(
    (idx: number) => {
      const el = stageRefs.current[idx];
      if (!el) return;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      // Asegurar foco para que el contenido sea accesible por teclado
      el.focus({ preventScroll: true });
    },
    [reduced],
  );

  useEffect(() => {
    if (mode !== 'story' || !data) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') {
        e.preventDefault();
        scrollToStage(Math.min(activeIndex + 1, data.stages.length - 1));
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') {
        e.preventDefault();
        scrollToStage(Math.max(activeIndex - 1, 0));
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToStage(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToStage(data.stages.length - 1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [mode, data, activeIndex, scrollToStage]);

  function toggleMode() {
    withViewTransition(() => {
      setMode((m) => (m === 'story' ? 'summary' : 'story'));
      setActiveIndex(0);
      // volver al inicio al cambiar de modo
      window.scrollTo(0, 0);
    });
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <Spinner label="Cargando historia…" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <button onClick={() => navigate(-1)} className="text-sm text-zinc-400 hover:text-zinc-200">
          ← Volver
        </button>
        <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded p-3 text-sm text-red-300">
          {error ?? 'Historia no disponible'}
        </div>
      </div>
    );
  }

  const activeStage: SectorStage | undefined = data.stages[activeIndex] ?? data.stages[0];
  if (!activeStage) {
    return (
      <div className="max-w-7xl mx-auto p-6 text-sm text-zinc-500">
        Este sector no tiene etapas.
      </div>
    );
  }
  const progress = data.stages.length > 1 ? activeIndex / (data.stages.length - 1) : 1;

  return (
    <div ref={containerRef} className="relative">
      {/* Header sticky con progreso */}
      <div className="sticky top-[57px] z-20 bg-zinc-950/80 backdrop-blur border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/sectors')}
              className="text-sm text-zinc-400 hover:text-zinc-200"
            >
              ← Sectores
            </button>
            <div className="text-sm">
              <span className="font-semibold">{data.sector.name}</span>
              <span className="text-zinc-500 ml-2 text-xs">{data.sector.climate}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-500 hidden sm:inline">
              {activeIndex + 1} / {data.stages.length}
            </span>
            <button
              onClick={toggleMode}
              className="text-xs px-3 py-1.5 rounded border border-zinc-700 hover:border-zinc-500"
              aria-label={`Cambiar a vista ${mode === 'story' ? 'resumen' : 'historia'}`}
            >
              {mode === 'story' ? 'Ver resumen' : 'Ver historia'}
            </button>
          </div>
        </div>
        {/* Barra de progreso */}
        <div className="h-0.5 bg-zinc-900">
          <div
            className="h-full bg-violet-400 transition-[width] duration-300"
            style={{ width: `${progress * 100}%` }}
            aria-hidden="true"
          />
        </div>
      </div>

      {mode === 'summary' ? (
        <SummaryView stages={data.stages} onPick={(idx) => {
          withViewTransition(() => {
            setMode('story');
            setActiveIndex(idx);
            requestAnimationFrame(() => scrollToStage(idx));
          });
        }} />
      ) : (
        <StoryView
          stages={data.stages}
          activeStage={activeStage}
          activeIndex={activeIndex}
          stageRefs={stageRefs}
          reduced={reduced}
        />
      )}
    </div>
  );
}

/* ---------- Vista RESUMEN ---------- */

function SummaryView({
  stages,
  onPick,
}: {
  stages: SectorStage[];
  onPick: (idx: number) => void;
}) {
  return (
    <div className="max-w-7xl mx-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      {stages.map((s, i) => (
        <button
          key={s.id}
          onClick={() => onPick(i)}
          className={`text-left rounded-xl p-4 border border-zinc-800 hover:border-violet-500/50 bg-gradient-to-br ${gradientFor(
            s.colorToken,
          )} bg-opacity-30 transition-colors`}
        >
          <div className="text-xs text-zinc-200/70 font-mono">Etapa {s.order + 1}</div>
          <div className="text-base font-semibold mt-1 text-white">{s.title}</div>
          <div className="text-xs text-zinc-100/80 mt-2 line-clamp-3">{s.narrative}</div>
          <div className="mt-3 grid grid-cols-3 gap-1 text-[10px]">
            <Metric label="Est." value={`${s.metrics.stability}%`} />
            <Metric label="Energ." value={s.metrics.energy} />
            <Metric label="Alert." value={s.metrics.alerts} />
          </div>
        </button>
      ))}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-black/30 rounded px-1.5 py-1">
      <div className="uppercase text-zinc-300/70">{label}</div>
      <div className="text-white font-medium">{value}</div>
    </div>
  );
}

/* ---------- Vista HISTORIA (scrollytelling) ---------- */

function StoryView({
  stages,
  activeStage,
  activeIndex,
  stageRefs,
  reduced,
}: {
  stages: SectorStage[];
  activeStage: SectorStage;
  activeIndex: number;
  stageRefs: React.MutableRefObject<(HTMLElement | null)[]>;
  reduced: boolean;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Visual persistente sticky */}
        <aside className="md:sticky md:top-[140px] md:self-start h-[60vh] md:h-[calc(100vh-160px)]">
          <StageVisual stage={activeStage} reduced={reduced} />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <BigMetric label="Estabilidad" value={`${activeStage.metrics.stability}%`} />
            <BigMetric label="Energía" value={activeStage.metrics.energy} />
            <BigMetric label="Alertas" value={activeStage.metrics.alerts} />
          </div>
        </aside>

        {/* Narrativa scrolleable */}
        <section className="space-y-[40vh] py-[20vh]" aria-label="Historia del sector">
          {stages.map((s, i) => (
            <article
              key={s.id}
              ref={(el) => {
                stageRefs.current[i] = el;
              }}
              data-index={i}
              tabIndex={0}
              className={`stage-reveal outline-none rounded-xl border p-5 transition-colors ${
                i === activeIndex
                  ? 'border-violet-500/50 bg-zinc-900/80'
                  : 'border-zinc-800 bg-zinc-900/30'
              }`}
              aria-current={i === activeIndex ? 'step' : undefined}
            >
              <div className="text-xs text-zinc-500 font-mono">
                Etapa {s.order + 1} de {stages.length} · {s.dominantEvent}
              </div>
              <h2 className="text-2xl font-bold mt-1">{s.title}</h2>
              <p className="text-sm text-zinc-300 leading-relaxed mt-3">{s.narrative}</p>
            </article>
          ))}
          <div className="text-center text-xs text-zinc-600 py-12">
            Usa ↑ ↓ para navegar entre etapas
          </div>
        </section>
      </div>
    </div>
  );
}

function StageVisual({ stage, reduced }: { stage: SectorStage; reduced: boolean }) {
  return (
    <div
      className={`relative h-full w-full rounded-2xl border border-zinc-800 overflow-hidden bg-gradient-to-br ${gradientFor(
        stage.colorToken,
      )}`}
      aria-hidden="true"
    >
      {/* Capas decorativas; sin movimiento si reduced */}
      <div
        className={`absolute inset-0 ${reduced ? '' : 'animate-pulse'}`}
        style={{
          background:
            'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.15), transparent 50%), radial-gradient(circle at 70% 70%, rgba(255,255,255,0.1), transparent 50%)',
        }}
      />
      <svg className="absolute inset-0 w-full h-full opacity-40" viewBox="0 0 200 200" preserveAspectRatio="none">
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
      <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-black/70 to-transparent">
        <div className="text-[10px] uppercase tracking-widest text-white/70">Asset</div>
        <div className="font-mono text-sm text-white">{stage.assetKey}</div>
        <div className="text-xs text-white/80 mt-1">Evento dominante: {stage.dominantEvent}</div>
      </div>
    </div>
  );
}

function BigMetric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2">
      <div className="text-[10px] uppercase text-zinc-500">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}
