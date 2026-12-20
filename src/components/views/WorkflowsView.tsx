import { useState } from 'react';
import { Play, Plus, Trash2, Workflow } from 'lucide-react';
import type { StudioDatabase, StudioSection, WorkflowRule } from '../../types/studio';

interface WorkflowsViewProps {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNavigate: (section: StudioSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function WorkflowsView({ db, onUpdateDb, onNavigate, onNotify }: WorkflowsViewProps) {
  const [name, setName] = useState('');
  const [triggerLabel, setTriggerLabel] = useState('أسبوعياً / يدوي');
  const [stepsSummary, setStepsSummary] = useState('المخرج السينمائي ← الصوت العراقي ← التصدير');
  const [targetSection, setTargetSection] = useState<StudioSection>('one-click');

  const addRule = () => {
    if (!name.trim()) return;
    const rule: WorkflowRule = {
      id: `wf-${Date.now()}`,
      name: name.trim(),
      triggerLabel,
      stepsSummary,
      targetSection,
      enabled: true,
      runCount: 0,
    };
    onUpdateDb((prev) => ({ ...prev, workflows: [rule, ...prev.workflows] }));
    setName('');
    onNotify('تمت إضافة خط الأتمتة بنجاح.', 'success');
  };

  const runRule = (rule: WorkflowRule) => {
    onUpdateDb((prev) => ({
      ...prev,
      workflows: prev.workflows.map((w) =>
        w.id === rule.id ? { ...w, runCount: w.runCount + 1, lastRunAt: new Date().toISOString() } : w
      ),
    }));
    onNotify(`تم تشغيل: ${rule.name}`, 'info');
    onNavigate(rule.targetSection);
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-3 border-b border-[var(--studio-border)] pb-4">
          <Workflow className="h-5 w-5 text-blue-400" />
          <div>
            <h2 className="text-base font-bold text-[var(--studio-text)]">أتمتة سير العمل — Smart Workflow Automation</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              أنشئ وصفات إنتاج مخصصة لشركة جنة الحارث وشغّل أي مسار إبداعي بنقرة واحدة
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسم مسار الأتمتة الجديد..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          />
          <input
            value={stepsSummary}
            onChange={(e) => setStepsSummary(e.target.value)}
            placeholder="وصف الخطوات..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          />
          <select
            value={targetSection}
            onChange={(e) => setTargetSection(e.target.value as StudioSection)}
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            <option value="one-click">الإنتاج بضغطة واحدة</option>
            <option value="content-factory">مصنع المحتوى</option>
            <option value="director">المخرج السينمائي</option>
            <option value="visualizer">مصور المنتجات 360°</option>
            <option value="social">تقويم السوشيال</option>
            <option value="qc">فحص الجودة</option>
          </select>
          <button
            type="button"
            onClick={addRule}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة مسار</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {db.workflows.map((wf) => (
          <div key={wf.id} className="studio-panel space-y-3 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--studio-text)]">{wf.name}</h3>
                <div className="text-[11px] text-blue-400">{wf.triggerLabel}</div>
              </div>
              <input
                type="checkbox"
                checked={wf.enabled}
                onChange={(e) =>
                  onUpdateDb((prev) => ({
                    ...prev,
                    workflows: prev.workflows.map((w) => (w.id === wf.id ? { ...w, enabled: e.target.checked } : w)),
                  }))
                }
                className="h-4 w-4 accent-emerald-500"
              />
            </div>
            <p className="text-xs text-[var(--studio-muted)]">{wf.stepsSummary}</p>
            <div className="flex items-center justify-between pt-1 text-[11px]">
              <span className="font-mono-tech text-[var(--studio-muted)]">
                عدد التشغيلات: {wf.runCount}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => runRule(wf)}
                  disabled={!wf.enabled}
                  className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
                >
                  <Play className="h-3 w-3" />
                  <span>تشغيل الآن</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDb((prev) => ({ ...prev, workflows: prev.workflows.filter((w) => w.id !== wf.id) }))
                  }
                  className="rounded-lg p-1.5 text-[var(--studio-muted)] hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
