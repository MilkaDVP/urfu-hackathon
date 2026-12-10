import { DemoBadge, RealBadge, Reveal, SectionFrame } from "../components/ui";
import { LabWorkspace } from "../lab/LabWorkspace";
import { PredictStrip } from "../lab/Predict";
import { useUi } from "../store/store";

export function S05Lab() {
  const mode = useUi((s) => s.labData);
  const real = mode === "real";

  return (
    <SectionFrame id="s05" num="05" en="The Lab" title="Вы управляете экспериментом." className="bg-ink">
      <div className="mb-8 grid gap-6 lg:grid-cols-12">
        <p className="lead max-w-[40ch] lg:col-span-6">Измените структуру данных и посмотрите, как меняется интерпретация модели.</p>
        <div className="lg:col-span-6">{real ? <RealBadge>Только сохранённые результаты исследования. Если для комбинации нет файла — панель покажет отсутствие данных, а не придуманные числа.</RealBadge> : <DemoBadge />}</div>
      </div>

      {!real && (
        <Reveal className="mb-8">
          <PredictStrip />
        </Reveal>
      )}

      <div id="s05-lab" className="scroll-mt-20">
        <LabWorkspace variant="inline" />
      </div>
      <p className="mt-8 max-w-[80ch] text-[13.5px] leading-snug text-mute">
        Браузер не обучает Random Forest из основного эксперимента при движении ползунка. Симулятор — отдельная мини-модель (60 деревьев, 300 синтетических пациентов), рассчитанная на клиенте; реальные результаты берутся только из сохранённых таблиц.
      </p>
    </SectionFrame>
  );
}
