export default function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-zinc-400 text-sm" role="status" aria-live="polite">
      <span className="inline-block w-3 h-3 border-2 border-zinc-500 border-t-violet-400 rounded-full animate-spin" />
      {label ?? 'Cargando…'}
    </div>
  );
}
