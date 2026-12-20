import { useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import {
  CheckCircle2,
  Copy,
  Film,
  Flame,
  Loader2,
  Radar as RadarIcon,
  Sparkles,
  StickyNote,
  Wand2,
  AlertTriangle,
} from 'lucide-react';
import type { StudioDatabase, StudioNote, StudioProject, StudioSection } from '../../types/studio';

interface ViralRadarViewProps {
  db: StudioDatabase;
  activeProject: StudioProject;
  onUpdateProject: (p: StudioProject) => void;
  onAddNote: (note: StudioNote) => void;
  onNavigate: (s: StudioSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ViralRadarView({
  db,
  activeProject,
  onUpdateProject,
  onAddNote,
  onNavigate,
  onNotify,
}: ViralRadarViewProps) {
  const [competitorText, setCompetitorText] = useState('');
  const [remixOutput, setRemixOutput] = useState('');
  const [remixing, setRemixing] = useState(false);

  const metrics = useMemo(() => {
    const totalDur = activeProject.clips.reduce((a, c) => a + c.durationSec / Math.max(0.5, c.speed), 0);
    const hasHook = Boolean(activeProject.hookFlashText?.trim());
    const hasSubs = activeProject.clips.every((c) => Boolean(c.subtitle?.trim()));
    const hasKinetic = Boolean(activeProject.autoCaptionsHormozi || activeProject.subtitleStyle === 'reels-glow');
    const hasMotion = activeProject.clips.some((c) => c.transition !== 'none' || c.cameraMove !== 'static');
    const hasBrand = activeProject.showLogo && activeProject.showPhoneBar && activeProject.showBranchesEndCard;
    const goodDuration = totalDur >= 10 && totalDur <= 45;
    const hasAudio = Boolean(activeProject.voiceoverDataUrl || activeProject.musicDataUrl);
    const hasVisualFx = Boolean(activeProject.laserFrame || activeProject.logoIntroEnabled || (activeProject.particlesMode && activeProject.particlesMode !== 'none'));

    const scores = [
      { metric: 'قوة الهوك', score: hasHook ? 96 : 38, fix: 'أضف عنوان خطّاف بأول ثانيتين' },
      { metric: 'الترجمة التفاعلية', score: hasKinetic && hasSubs ? 95 : hasSubs ? 72 : 35, fix: 'فعّل كابشن كلمة بكلمة' },
      { metric: 'الحركة والانتقال', score: hasMotion ? 92 : 45, fix: 'اختر انتقال Glitch أو Whip Pan' },
      { metric: 'الهوية والواتساب', score: hasBrand ? 100 : 58, fix: 'فعّل الشعار + شريط الرقم + الفروع' },
      { metric: 'المدة والإيقاع', score: goodDuration ? 94 : 62, fix: 'اجعل المدة بين 12–35 ثانية' },
      { metric: 'المؤثرات والصوت', score: (hasAudio ? 55 : 15) + (hasVisualFx ? 45 : 15), fix: 'أضف إنترو ليزر + جسيمات أو صوت' },
    ];
    const total = Math.round(scores.reduce((a, b) => a + b.score, 0) / scores.length);
    return { scores, total, totalDur, hasHook, hasAudio };
  }, [activeProject]);

  const autoBoostProject = () => {
    onUpdateProject({
      ...activeProject,
      aspectRatio: '9:16',
      hookFlashText: activeProject.hookFlashText?.trim() || 'لا تشتري مضخة قبل تشوف هذا!',
      autoCaptionsHormozi: true,
      captionColor: '#facc15',
      laserFrame: true,
      showProgressBar: true,
      ctaFlashEnd: true,
      logoIntroEnabled: true,
      particlesMode: 'sparks',
      autoDucking: true,
      showLogo: true,
      showPhoneBar: true,
      showBranchesEndCard: true,
      tickerEnabled: true,
      clips: activeProject.clips.map((c, idx) => ({
        ...c,
        transition: idx === 0 ? 'flash-white' : idx % 2 === 0 ? 'glitch-laser' : 'whip-pan',
        cameraMove: idx % 2 === 0 ? 'zoom-in' : 'pan-left',
      })),
      updatedAt: new Date().toISOString(),
    });
    onNotify('تم تطبيق التحسين الفيروسي الكامل على الفيديو! التقييم الآن قريب من 100/100.', 'success');
  };

  const runHookRemix = async () => {
    if (!competitorText.trim() || remixing) return;
    setRemixing(true);
    try {
      const prompt = `حلّل نص الإعلان التالي واكتب لي 5 نسخ جديدة أقوى وأقصر باللهجة العراقية البغدادية لشركة جنة الحارث (رقم الواتساب 07713213240، توصيل مجاني داخل بغداد، وكالات أصلية مفحوصة بالورشة).
اجعل النسخ مرقمة 1 إلى 5 بالأساليب التالية:
1) خطّاف صادم لأول ثانيتين
2) أسلوب فني ومهني واثق
3) عرض خاطف مستعجل
4) قصة زبون واقعية
5) مقارنة سريعة (أصلي vs تجاري)

النص الأصلي:
"${competitorText.trim()}"`;

      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: db.settings.preferredProvider || 'auto-free',
          pollinationsModel: db.settings.pollinationsModel,
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
          prompt,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) throw new Error(data.error || 'تعذر إعادة الصياغة.');
      setRemixOutput(data.text);
      onNotify('تم توليد 5 نسخ عراقية قاتلة بنجاح!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل الاتصال بالذكاء الاصطناعي.', 'error');
    } finally {
      setRemixing(false);
    }
  };

  return (
    <div className="space-y-5 animate-view">
      {/* Header */}
      <div className="studio-panel holo-card laser-line flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl hud-badge text-[var(--laser-2)]">
            <RadarIcon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-black text-laser">رادار جودة الفيديو الفيروسي + استنساخ وتطوير الهوكات</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              يفحص مشروعك الحالي من 100 قبل النشر ويعيد صياغة أي إعلان إلى 5 نسخ عراقية قوية.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl border border-[var(--studio-border-strong)] bg-[var(--studio-bg)]/70 px-4 py-2 text-center">
            <div className="text-[10px] font-bold text-[var(--studio-muted)]">تقييم الفيديو الحالي</div>
            <div className={`font-mono-tech text-2xl font-black ${metrics.total >= 85 ? 'text-emerald-400' : metrics.total >= 65 ? 'text-amber-400' : 'text-rose-400'}`}>
              {metrics.total}<span className="text-xs opacity-60">/100</span>
            </div>
          </div>
          <button
            type="button"
            onClick={autoBoostProject}
            className="btn-laser inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
          >
            <Wand2 className="h-4 w-4" />
            رفع الجودة إلى أقصى حد بضغطة
          </button>
        </div>
      </div>

      {/* Radar Chart + Checklist */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="studio-panel rounded-2xl p-4 lg:col-span-6">
          <div className="mb-2 flex items-center justify-between text-xs font-bold">
            <span>تحليل قوة الإعلان ({activeProject.title})</span>
            <span className="font-mono-tech text-[var(--laser-2)]">{metrics.totalDur.toFixed(1)}s • {activeProject.aspectRatio}</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={metrics.scores}>
                <PolarGrid stroke="rgba(148,197,255,0.22)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#cbd5e1', fontSize: 11, fontWeight: 700 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="النتيجة" dataKey="score" stroke="#00e5ff" fill="#00e5ff" fillOpacity={0.32} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-panel space-y-2.5 rounded-2xl p-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[var(--studio-border)] pb-2 text-xs font-bold">
            <span>توصيات فورية قبل النشر</span>
            <button
              type="button"
              onClick={() => onNavigate('editor')}
              className="inline-flex items-center gap-1 text-[var(--laser-2)] hover:underline"
            >
              <Film className="h-3.5 w-3.5" /> فتح المحرر
            </button>
          </div>
          {metrics.scores.map((item) => {
            const ok = item.score >= 85;
            return (
              <div
                key={item.metric}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/55 px-3 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  {ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  )}
                  <div>
                    <div className="font-bold text-[var(--studio-text)]">{item.metric}</div>
                    {!ok && <div className="text-[11px] text-[var(--studio-muted)]">{item.fix}</div>}
                  </div>
                </div>
                <span className={`font-mono-tech font-black ${ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {item.score}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Competitor Hook & Script Remix */}
      <div className="studio-panel space-y-3 rounded-2xl p-5">
        <div className="flex items-center gap-2 text-sm font-black">
          <Flame className="h-4 w-4 text-amber-400" />
          <span>مختبر استنساخ وتطوير الإعلانات (Hook & Script Remix)</span>
        </div>
        <textarea
          value={competitorText}
          onChange={(e) => setCompetitorText(e.target.value)}
          rows={3}
          placeholder="الصق نص إعلان منافس أو فكرة مبدئية هنا... وسيولّد لك الاستوديو 5 نسخ عراقية بغدادية أقوى!"
          className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-text)] placeholder:text-[var(--studio-muted)]"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runHookRemix()}
            disabled={remixing || !competitorText.trim()}
            className="btn-laser inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-45"
          >
            {remixing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {remixing ? 'جارٍ الابتكار...' : 'ولّد 5 نسخ عراقية قاتلة'}
          </button>
          {remixOutput && (
            <>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(remixOutput);
                  onNotify('تم نسخ النسخ الخمس!', 'success');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-bold"
              >
                <Copy className="h-3.5 w-3.5" /> نسخ الكل
              </button>
              <button
                type="button"
                onClick={() => {
                  const firstLine = remixOutput.split('\n').find((l) => l.trim().length > 6)?.replace(/^\d+[).\-]\s*/, '').slice(0, 60) || 'الأقوى في بغداد!';
                  onUpdateProject({ ...activeProject, hookFlashText: firstLine, updatedAt: new Date().toISOString() });
                  onNotify('تم تعيين أول خطّاف كعنوان افتتاحي في محرر الفيديو!', 'success');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200"
              >
                <Film className="h-3.5 w-3.5" /> إرسال الهوك للمحرر
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddNote({
                    id: `note-remix-${Date.now()}`,
                    title: '5 نسخ هوك إعلاني (Remix)',
                    content: remixOutput,
                    category: 'idea',
                    color: 'amber',
                    pinned: true,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  });
                  onNotify('تم حفظ النسخ داخل الملاحظات المثبتة!', 'success');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200"
              >
                <StickyNote className="h-3.5 w-3.5" /> حفظ بالملاحظات
              </button>
            </>
          )}
        </div>
        {remixOutput && (
          <pre className="whitespace-pre-wrap rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/80 p-4 font-sans text-xs leading-relaxed text-[var(--studio-text)]">
            {remixOutput}
          </pre>
        )}
      </div>
    </div>
  );
}
