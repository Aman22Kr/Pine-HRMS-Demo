/**
 * Blank 16:9 placeholder reproducing video tutorial / YouTube layout
 * without embedding YouTube or navigating externally.
 */
export function YouTubePlaceholder({ title, duration }: { title: string; duration: string }) {
  return (
    <div className="w-full">
      <div
        role="img"
        aria-label={`Blank video placeholder for ${title}`}
        className="w-full aspect-video rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 flex flex-col items-center justify-center p-6 text-center"
      >
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">16:9 Video Placeholder</p>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-1">{title}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          External video embed intentionally omitted · {duration}
        </p>
      </div>
    </div>
  );
}
