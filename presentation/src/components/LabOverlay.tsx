import { SLIDES } from "../content/slides";
import { LabWorkspace } from "../lab/LabWorkspace";
import { closeLabOverlay } from "../store/nav";
import { useUi } from "../store/store";

/**
 * Лаборатория как отдельный полноэкранный режим поверх презентации.
 * Презентация под оверлеем не размонтируется: возврат происходит ровно на тот слайд,
 * с которого лаборатория была открыта, с сохранением всех состояний.
 */
export function LabOverlay() {
  const open = useUi((s) => s.labOverlay);
  const origin = useUi((s) => s.labOrigin);
  const labData = useUi((s) => s.labData);
  if (!open) return null;
  const from = origin !== null ? SLIDES[origin] : null;

  return (
    <div className="anim-fade-in fixed inset-0 z-50 flex flex-col bg-ink" role="dialog" aria-modal="true" aria-label="Лаборатория">
      <header className="flex h-14 shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b hair px-4 sm:px-6">
        <button
          type="button"
          onClick={closeLabOverlay}
          autoFocus
          className="mono bg-teal px-4 py-2.5 text-sm font-medium text-ink hover:bg-[#7ae6d5]"
          aria-keyshortcuts="Escape"
        >
          ← ВЕРНУТЬСЯ К ПРЕЗЕНТАЦИИ
        </button>
        {from && (
          <p className="label !text-mute">
            Вы перешли из <span className="mono text-teal">{from.code}</span> · {from.title}
          </p>
        )}
        <p className="mono ml-auto hidden text-[12px] text-mute md:block">Esc — вернуться · состояние слайда сохранено</p>
        <span
          className={
            labData === "real"
              ? "mono border border-teal/70 px-2 py-1 text-[11px] uppercase tracking-wider text-teal"
              : "mono border border-dashed border-coral px-2 py-1 text-[11px] uppercase tracking-wider text-coral"
          }
        >
          {labData === "real" ? "Real experiment" : "Demonstration data"}
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1720px] px-4 py-4 sm:px-6">
          <LabWorkspace variant="overlay" />
        </div>
      </div>
    </div>
  );
}
