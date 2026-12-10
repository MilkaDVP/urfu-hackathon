// Единое рабочее пространство лаборатории: используется в разделе Explore и в оверлее презентации.
import { DemoBadge, RealBadge, Segmented } from "../components/ui";
import { setState, useUi, type LabTab } from "../store/store";
import { LabControls } from "./Controls";
import { RealBeforeAfter, RealMethods, RealOverview, RealRepeats } from "./RealViews";
import { SimBeforeAfter, SimMethods, SimOverview, SimRepeats } from "./SimViews";
import { cn } from "../utils/cn";
import { useStage } from "../slides/pres";

const TABS: { value: LabTab; label: string }[] = [
  { value: "overview", label: "Обзор" },
  { value: "beforeafter", label: "Before / After" },
  { value: "methods", label: "Методы" },
  { value: "repeats", label: "Повторы" },
];

export function LabWorkspace({ variant = "inline" }: { variant?: "inline" | "overlay" }) {
  const mode = useUi((s) => s.labData);
  const tab = useUi((s) => s.labTab);
  const real = mode === "real";
  const st = useStage();
  const dense = variant === "overlay";
  const compact = st.compact;

  return (
    <div className={cn("min-h-0", dense ? "grid gap-4 lg:grid-cols-[18.5rem_1fr] xl:grid-cols-[20rem_1fr]" : "grid gap-5 lg:grid-cols-[19.5rem_1fr] xl:grid-cols-[21rem_1fr]")}>
      <div className={cn(dense ? "" : "lg:sticky lg:top-20 lg:self-start")}>
        {dense && <div className="mb-3">{real ? <RealBadge compact>Только сохранённые результаты исследования.</RealBadge> : <DemoBadge compact />}</div>}
        <LabControls dense={compact} />
      </div>
      <div className="min-w-0">
        <div className={cn("flex flex-wrap items-center justify-between gap-3", dense ? "mb-3" : "mb-4")}>
          <Segmented label="Вид лаборатории" size={dense ? "sm" : "md"} value={tab} onChange={(v) => setState({ labTab: v })} options={TABS.map((t) => ({ value: t.value, label: t.label }))} />
          <p className="mono text-[12px] text-mute">{real ? "REAL EXPERIMENT · файлы исследования" : "DEMONSTRATION DATA · синтетика"}</p>
        </div>
        <div key={`${mode}-${tab}`} className="anim-fade-in">
          {real ? (
            tab === "overview" ? (
              <RealOverview />
            ) : tab === "beforeafter" ? (
              <RealBeforeAfter />
            ) : tab === "methods" ? (
              <RealMethods />
            ) : (
              <RealRepeats />
            )
          ) : tab === "overview" ? (
            <SimOverview />
          ) : tab === "beforeafter" ? (
            <SimBeforeAfter />
          ) : tab === "methods" ? (
            <SimMethods />
          ) : (
            <SimRepeats />
          )}
        </div>
      </div>
    </div>
  );
}
