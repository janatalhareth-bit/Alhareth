import { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Film,
  Loader2,
  Sparkles,
  StickyNote,
  Swords,
  Zap,
  XCircle,
} from 'lucide-react';
import type { StudioNote, StudioProject } from '../../types/studio';

interface MatrixResult {
  modelId: string;
  label: string;
  ok: boolean;
  text: string;
  error?: string;
  latencyMs: number;
}

interface MultiArenaViewProps {
  activeProject: StudioProject;
  onUpdateProject: (p: StudioProject) => void;
  onAddNote: (note: StudioNote) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function MultiArenaView({
  activeProject,
  onUpdateProject,
  onAddNote,
  onNotify,
}: MultiArenaViewProps) {
  const [prompt, setPrompt] = useState(
    'اكتب إعلان ريلز خاطف (3 أسطر فقط) باللهجة العراقية لمضخة غاطسة أصلية من شركة جنة الحارث مع التوصيل المجاني داخل بغداد.'
  );
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<MatrixResult[]>([]);

  const runMatrix = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch('/api/ai/keyless-multi-arena', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = (await res.json()) as { results?: MatrixResult[]; error?: string };
      if (!res.ok || !data.results) throw new Error(data.error || 'تعذر تشغيل المصفوفة.');
      setResults(data.results);
      const okCount = data.results.filter((r) => r.ok).length;
      onNotify(`رد ${okCount} من أصل 5 محركات مجانية بدون مفتاح!`, okCount > 0 ? 'success' : 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل الاتصال.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-view">
      <div className="studio-panel holo-card laser-line rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl hud-badge text-[var(--laser-2)]">
              <Swords className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-black text-laser">مصفوفة مقارنة 5 محركات مجانية دفعة واحدة (بدون مفتاح)</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                يرسل فكرتك إلى OpenAI Mini • Mistral • Llama 3.3 • DeepSeek V3 • Qwen بالتوازي ويعرض الأسرع والأقوى!
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
            5 × بدون مفتاح API
          </span>
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="اكتب طلبك الإعلاني أو السيناريو ليُقارن بين 5 محركات..."
          className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-text)]"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runMatrix()}
            disabled={loading || !prompt.trim()}
            className="btn-laser inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs disabled:opacity-45"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            {loading ? 'جارٍ سؤال 5 محركات بالتوازي...' : 'أطلق المقارنة الخماسية'}
          </button>
          <span className="text-[11px] text-[var(--studio-muted)]">
            اختر أفضل رد واحفظه بالملاحظات أو أرسله مباشرة كـ «هوك» لمحرر الفيديو.
          </span>
        </div>
      </div>

      {results.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.map((r) => (
            <div
              key={r.modelId}
              className="studio-panel studio-panel-interactive flex flex-col justify-between gap-3 rounded-2xl p-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--studio-border)] pb-2">
                  <div className="flex items-center gap-1.5 text-xs font-black">
                    {r.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-400" />
                    )}
                    <span>{r.label}</span>
                  </div>
                  <span className="rounded bg-[var(--studio-elevated)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--laser-2)]" dir="ltr">
                    {(r.latencyMs / 1000).toFixed(1)}s
                  </span>
                </div>
                {r.ok ? (
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--studio-text)] max-h-60 overflow-y-auto">
                    {r.text}
                  </p>
                ) : (
                  <p className="text-xs text-rose-300">{r.error || 'لم يستجب هذا المحرك حالياً.'}</p>
                )}
              </div>

              {r.ok && (
                <div className="flex flex-wrap gap-1.5 border-t border-[var(--studio-border)] pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(r.text);
                      onNotify(`تم نسخ رد ${r.label}!`, 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2.5 py-1 text-[11px] font-bold"
                  >
                    <Copy className="h-3 w-3" /> نسخ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddNote({
                        id: `note-m5-${Date.now()}-${r.modelId}`,
                        title: `أفضل رد من ${r.label}`,
                        content: r.text,
                        category: 'idea',
                        color: 'emerald',
                        pinned: false,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      });
                      onNotify('تم حفظ الرد في الملاحظات!', 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200"
                  >
                    <StickyNote className="h-3 w-3" /> حفظ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const hook = r.text.split('\n')[0]?.slice(0, 62) || r.text.slice(0, 62);
                      onUpdateProject({ ...activeProject, hookFlashText: hook, updatedAt: new Date().toISOString() });
                      onNotify(`تم إرسال هوك ${r.label} إلى محرر الفيديو!`, 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200"
                  >
                    <Film className="h-3 w-3" /> للمحرر
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && results.length === 0 && (
        <div className="studio-panel flex flex-col items-center justify-center rounded-2xl p-10 text-center text-xs text-[var(--studio-muted)] gap-2">
          <Sparkles className="h-7 w-7 text-[var(--laser-2)] opacity-70" />
          اضغط «أطلق المقارنة الخماسية» لمشاهدة 5 نماذج مجانية تجيب بنفس اللحظة!
        </div>
      )}
    </div>
  );
}
