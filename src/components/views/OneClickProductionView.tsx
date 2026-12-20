import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Film,
  Loader2,
  Mic,
  Share2,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { AD_TYPES, STUDIO_ASSETS } from '../../data/studioDefaults';
import type {
  QuotationProDoc,
  SocialScheduledPost,
  StudioDatabase,
  StudioProject,
  StudioSection,
  TimelineClip,
} from '../../types/studio';

interface OneClickProductionViewProps {
  db: StudioDatabase;
  initialPrompt?: string;
  onSaveProject: (project: StudioProject) => void;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNavigate: (section: StudioSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type StepState = 'idle' | 'running' | 'done' | 'error';

interface PipelineStep {
  id: string;
  label: string;
  status: StepState;
  detail?: string;
}

const IMAGE_POOL = [
  STUDIO_ASSETS.centrifugal,
  STUDIO_ASSETS.submersible,
  STUDIO_ASSETS.fireSystem,
  STUDIO_ASSETS.electricMotor,
];

function pickVisualForScene(title: string, idx: number): string {
  const t = title.toLowerCase();
  if (/(حريق|إطفاء|اطفاء|fire)/.test(t)) return STUDIO_ASSETS.fireSystem;
  if (/(غاطسة|غاطسات|submersible|ستانلس)/.test(t)) return STUDIO_ASSETS.submersible;
  if (/(ماطور|محرك|كهرباء|motor)/.test(t)) return STUDIO_ASSETS.electricMotor;
  if (/(طرد|مركزي|100-315|centrifugal)/.test(t)) return STUDIO_ASSETS.centrifugal;
  return IMAGE_POOL[idx % IMAGE_POOL.length];
}

export function OneClickProductionView({
  db,
  initialPrompt,
  onSaveProject,
  onUpdateDb,
  onNavigate,
  onNotify,
}: OneClickProductionViewProps) {
  const [brief, setBrief] = useState(
    initialPrompt ||
      'إعلان سينمائي احترافي باللهجة العراقية لشركة جنة الحارث يبرز قوة المضخات الإيرانية والتركية وورشة الربط والفحص ومنظومات الحريق والتوصيل المجاني داخل بغداد.'
  );
  const [adType, setAdType] = useState('cinematic');
  const [dialect, setDialect] = useState<'iraqi' | 'msa'>('iraqi');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [voice, setVoice] = useState('Kore');
  const [includeTts, setIncludeTts] = useState(true);
  const [running, setRunning] = useState(false);
  const [createdProject, setCreatedProject] = useState<StudioProject | null>(null);
  const [qcSummary, setQcSummary] = useState<{ score: number; issues: string[] } | null>(null);

  const [steps, setSteps] = useState<PipelineStep[]>([
    { id: 'analyze', label: 'تحليل الفكرة وتحديد هوية جنة الحارث', status: 'idle' },
    { id: 'director', label: 'توليد القصة والسيناريو والمشاهد (AI Director)', status: 'idle' },
    { id: 'voice', label: 'توليد التعليق الصوتي العراقي WAV', status: 'idle' },
    { id: 'timeline', label: 'تركيب التايملاين وإضافة الشعار ورقم 07713213240', status: 'idle' },
    { id: 'campaign', label: 'توليد منشور السوشيال ومسودة عرض السعر', status: 'idle' },
    { id: 'qc', label: 'تنفيذ فحص الجودة التلقائي (QC)', status: 'idle' },
  ]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setBrief(initialPrompt);
    }
  }, [initialPrompt]);

  const setStepStatus = (id: string, status: StepState, detail?: string) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status, detail } : s)));
  };

  const runOneClick = async () => {
    if (!brief.trim() || running) return;
    setRunning(true);
    setCreatedProject(null);
    setQcSummary(null);
    setSteps((prev) => prev.map((s) => ({ ...s, status: 'idle', detail: undefined })));

    try {
      // Step 1: Analyze
      setStepStatus('analyze', 'running', 'جارٍ تحليل الهدف والأبعاد واللهجة...');
      await new Promise((r) => setTimeout(r, 350));
      setStepStatus('analyze', 'done', `النمط: ${adType} · الأبعاد: ${aspectRatio} · اللهجة: ${dialect === 'iraqi' ? 'عراقية' : 'فصحى'}`);

      // Step 2: AI Director
      setStepStatus('director', 'running', 'توليد Storyboard احترافي وزوايا الكاميرا...');
      const dirRes = await fetch('/api/ai/director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: brief,
          adType,
          dialect,
          aspectRatio,
          durationSec: 22,
          sceneCount: 4,
        }),
      });
      const dirData = (await dirRes.json()) as {
        projectTitle?: string;
        logline?: string;
        characterConsistencyNotes?: string;
        productConsistencyNotes?: string;
        scenes?: Array<{
          title: string;
          cameraMove: TimelineClip['cameraMove'];
          cameraAngle: string;
          lighting: string;
          colorPalette: string;
          prompt: string;
          narration: string;
          subtitle: string;
          durationSec: number;
          transition: TimelineClip['transition'];
          lut: TimelineClip['lut'];
          mask: TimelineClip['mask'];
          textAnim: TimelineClip['textAnim'];
        }>;
        error?: string;
      };
      if (!dirRes.ok || !dirData.scenes?.length) {
        setStepStatus('director', 'error', dirData.error || 'فشل توليد المشاهد.');
        throw new Error(dirData.error || 'فشل توليد خطة المخرج.');
      }
      setStepStatus('director', 'done', `تم بناء ${dirData.scenes.length} مشاهد سينمائية بنجاح.`);

      // Step 3: Real Iraqi Voiceover TTS (optional toggle)
      let voiceoverDataUrl: string | undefined;
      if (includeTts) {
        setStepStatus('voice', 'running', 'توليد ملف صوت WAV حقيقي عبر Gemini TTS...');
        const fullScript = dirData.scenes.map((s) => s.narration).join(' ');
        const ttsRes = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: fullScript, voice, dialect, mood: adType === 'luxury' ? 'luxury' : 'commercial' }),
        });
        const ttsData = (await ttsRes.json()) as { audioDataUrl?: string; error?: string };
        if (ttsRes.ok && ttsData.audioDataUrl) {
          voiceoverDataUrl = ttsData.audioDataUrl;
          setStepStatus('voice', 'done', `تم توليد تعليق صوتي WAV بنجاح (صوت: ${voice}).`);
        } else {
          setStepStatus('voice', 'error', ttsData.error || 'تعذر توليد الصوت — يمكنك توليده لاحقاً من مختبر الصوت.');
        }
      } else {
        setStepStatus('voice', 'done', 'تم تخطي الصوت حسب اختيارك.');
      }

      // Step 4: Assemble StudioProject Timeline
      setStepStatus('timeline', 'running', 'دمج المشاهد والألوان والانتقالات والشعار والهاتف...');
      let cursor = 0;
      const clips: TimelineClip[] = dirData.scenes.map((sc, idx) => {
        const dur = Math.max(2.5, Math.min(10, Number(sc.durationSec) || 5));
        const clip: TimelineClip = {
          id: `clip-${Date.now()}-${idx}`,
          track: 'video',
          title: sc.title,
          startSec: cursor,
          durationSec: dur,
          speed: 1,
          sourceUrl: pickVisualForScene(`${sc.title} ${sc.narration}`, idx),
          mediaType: 'image',
          cameraMove: sc.cameraMove || 'zoom-in',
          cameraAngle: sc.cameraAngle,
          lighting: sc.lighting,
          colorPalette: sc.colorPalette,
          prompt: sc.prompt,
          narration: sc.narration,
          subtitle: sc.subtitle,
          transition: sc.transition || 'fade',
          opacity: 1,
          scaleStart: idx % 2 === 0 ? 1.0 : 1.08,
          scaleEnd: idx % 2 === 0 ? 1.14 : 1.0,
          brightness: 104,
          contrast: 108,
          saturation: 108,
          chromaKeyEnabled: false,
          chromaKeyColor: '#00ff00',
          chromaKeyTolerance: 35,
          lut: sc.lut || 'industrial-blue',
          mask: sc.mask || 'none',
          textAnim: sc.textAnim || 'fade-up',
          volume: 1,
        };
        cursor += dur;
        return clip;
      });

      const now = new Date().toISOString();
      const newProject: StudioProject = {
        id: `proj-${Date.now()}`,
        title: dirData.projectTitle || 'إعلان جنة الحارث الجديد',
        brief,
        adType,
        dialect,
        aspectRatio,
        fps: 30,
        showLogo: true,
        showPhoneBar: true,
        showBranchesEndCard: true,
        characterConsistencyNotes: dirData.characterConsistencyNotes || '',
        productConsistencyNotes: dirData.productConsistencyNotes || '',
        clips,
        voiceoverDataUrl,
        musicVolume: 0.25,
        voiceVolume: 1.0,
        bpm: 112,
        createdAt: now,
        updatedAt: now,
      };
      onSaveProject(newProject);
      setCreatedProject(newProject);
      setStepStatus('timeline', 'done', `جاهز على التايملاين (${cursor.toFixed(1)} ثانية).`);

      // Step 4b: Auto-generate Social Post Draft + Quotation Draft for a Full One-Click Campaign
      setStepStatus('campaign', 'running', 'تجهيز منشور السوشيال ميديا ومسودة عرض السعر...');
      const autoPost: SocialScheduledPost = {
        id: `soc-${Date.now()}`,
        platform: aspectRatio === '9:16' ? 'tiktok' : 'instagram',
        title: newProject.title,
        caption: `${newProject.clips.map((c) => c.narration).join(' ')}\n\nللطلب والاستفسار: ${db.settings.phone}\nالتوصيل مجاني داخل بغداد.`,
        hashtags: '#جنة_الحارث #بغداد #مضخات_ماء #منظومات_حريق #ماطورات_كهرباء #العراق',
        scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
        bestTimeReason: 'الساعة 8:00 مساءً — أعلى تفاعل في بغداد',
        status: 'ready_manual',
        createdAt: now,
      };
      const todayStr = now.slice(0, 10);
      const expStr = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      const autoQuote: QuotationProDoc = {
        id: `doc-${Date.now()}`,
        docType: 'quotation',
        status: 'draft',
        quoteNumber: `JH-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
        issueDate: todayStr,
        expiryDate: expStr,
        customerName: 'عميل حملة: ' + (newProject.title.slice(0, 22)),
        customerCompany: '',
        customerPhone: db.settings.phone,
        customerAddress: 'بغداد، العراق',
        paymentMethod: 'نقداً عند التسليم',
        currency: 'USD',
        exchangeRate: db.settings.exchangeRate,
        template: 'corporate-blue',
        items: newProject.clips.slice(0, 3).map((c, idx) => ({
          id: `qi-${Date.now()}-${idx}`,
          nameAr: c.title,
          nameEn: c.title,
          brand: 'JANATI PUMP',
          specs: c.subtitle || 'أصلي مع ضمان الفحص والتشغيل',
          unit: 'قطعة',
          imageUrl: c.sourceUrl,
          quantity: 1,
          unitPriceUsd: 0,
        })),
        discountUsd: 0,
        transportUsd: 0,
        taxPercent: 0,
        termsAr: 'التوصيل مجاني داخل بغداد. الفحص والتشغيل مضمونان في ورشة شركة جنة الحارث.',
        termsEn: 'Free delivery inside Baghdad. Testing guaranteed at Jannah Al-Harith workshop.',
        signatoryName: 'إدارة المبيعات الفنية — شركة جنة الحارث',
        showStamp: true,
        showQr: true,
        showBannerHeader: true,
        createdAt: now,
      };
      onUpdateDb((prev) => ({
        ...prev,
        socialPosts: [autoPost, ...prev.socialPosts],
        quotations: [autoQuote, ...prev.quotations].slice(0, 60),
      }));
      setStepStatus('campaign', 'done', 'تم حفظ مسودة المنشور ومسودة عرض السعر بنجاح!');

      // Step 5: Automated QC check
      setStepStatus('qc', 'running', 'فحص الشعار والهاتف والصوت والترجمة والأبعاد...');
      const issues: string[] = [];
      let score = 100;
      if (!newProject.voiceoverDataUrl) {
        issues.push('التعليق الصوتي غير مرفق (يمكنك إضافته من مختبر الصوت).');
        score -= 15;
      }
      if (newProject.clips.some((c) => (c.subtitle || '').length > 52)) {
        issues.push('بعض نصوص الترجمة طويلة قليلاً على شاشة الهاتف.');
        score -= 5;
      }
      if (!newProject.showLogo || !newProject.showPhoneBar) {
        issues.push('الشعار أو شريط الهاتف غير مفعّل.');
        score -= 15;
      }
      setQcSummary({ score: Math.max(0, score), issues });
      setStepStatus('qc', 'done', `نتيجة الفحص: ${score}/100 (${issues.length === 0 ? 'ممتاز وجاهز للنشر' : `${issues.length} ملاحظة`}).`);

      onNotify('تم إنتاج المشروع بالكامل وتحميله في المحرر بنجاح!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل الإنتاج التلقائي.', 'error');
    } finally {
      setRunning(false);
    }
  };

  const sendToSocialDraft = () => {
    if (!createdProject) return;
    const post: SocialScheduledPost = {
      id: `soc-${Date.now()}`,
      platform: 'instagram',
      title: createdProject.title,
      caption: `${createdProject.clips.map((c) => c.narration).join(' ')}\n\nللطلب والاستفسار: ${db.settings.phone}\nالتوصيل مجاني داخل بغداد.`,
      hashtags: '#جنة_الحارث #بغداد #مضخات_ماء #منظومات_حريق #ماطورات_كهرباء #العراق',
      scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      bestTimeReason: 'الساعة 8:00 مساءً — أعلى تفاعل في بغداد',
      status: 'ready_manual',
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, socialPosts: [post, ...prev.socialPosts] }));
    onNotify('تم تجهيز مسودة منشور في جدولة السوشيال ميديا.', 'success');
    onNavigate('social');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--studio-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/25 to-emerald-500/25 text-emerald-400">
              <Wand2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--studio-text)]">الإنتاج الكامل بضغطة واحدة</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                فكرة واحدة ← تحليل ← إخراج سينمائي ← صوت عراقي WAV ← تركيب التايملاين ← فحص جودة ← جاهز للتصدير
              </p>
            </div>
          </div>
          <span className="font-mono-tech text-xs text-emerald-400">One-Click Pipeline</span>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--studio-text)]">فكرة الإعلان أو الحملة</label>
              <textarea
                rows={4}
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="اكتب الفكرة بالعراقي أو الفصحى..."
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-4 py-3 text-sm text-[var(--studio-text)] focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--studio-muted)]">نوع الإعلان</label>
                <select
                  value={adType}
                  onChange={(e) => setAdType(e.target.value)}
                  className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
                >
                  {AD_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>{t.labelAr}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--studio-muted)]">اللهجة</label>
                <select
                  value={dialect}
                  onChange={(e) => setDialect(e.target.value as 'iraqi' | 'msa')}
                  className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
                >
                  <option value="iraqi">عراقية بغدادية احترافية</option>
                  <option value="msa">عربية فصحى</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--studio-muted)]">أبعاد الفيديو</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as '9:16' | '16:9' | '1:1')}
                  className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
                >
                  <option value="9:16">9:16 (Reels / TikTok)</option>
                  <option value="16:9">16:9 (YouTube / عرضي)</option>
                  <option value="1:1">1:1 (Facebook / Instagram)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 py-3">
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--studio-text)]">
                <input
                  type="checkbox"
                  checked={includeTts}
                  onChange={(e) => setIncludeTts(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                <span>توليد تعليق صوتي WAV تلقائياً عبر Gemini TTS</span>
              </label>
              {includeTts && (
                <select
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                  className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 text-xs text-[var(--studio-text)]"
                >
                  <option value="Kore">Kore (متوازن)</option>
                  <option value="Charon">Charon (فخم ورصين)</option>
                  <option value="Puck">Puck (حيوي)</option>
                  <option value="Fenrir">Fenrir (قوي)</option>
                  <option value="Zephyr">Zephyr (هادئ)</option>
                </select>
              )}
            </div>

            <button
              type="button"
              onClick={() => void runOneClick()}
              disabled={running || !brief.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 py-3.5 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-45"
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جارٍ تنفيذ خط الإنتاج الكامل...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>ابدأ الإنتاج الكامل الآن بضغطة واحدة</span>
                </>
              )}
            </button>
          </div>

          {/* Pipeline Live Progress */}
          <div className="space-y-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4 lg:col-span-2">
            <h3 className="text-sm font-bold text-[var(--studio-text)]">مراحل خط الإنتاج</h3>
            <div className="space-y-3">
              {steps.map((s) => (
                <div key={s.id} className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0">
                    {s.status === 'done' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                    {s.status === 'running' && <Loader2 className="h-4 w-4 animate-spin text-blue-400" />}
                    {s.status === 'error' && <Circle className="h-4 w-4 text-rose-400" />}
                    {s.status === 'idle' && <Circle className="h-4 w-4 text-[var(--studio-muted)]" />}
                  </div>
                  <div className="space-y-0.5">
                    <div
                      className={`text-xs font-semibold ${
                        s.status === 'done'
                          ? 'text-emerald-400'
                          : s.status === 'running'
                            ? 'text-blue-400'
                            : s.status === 'error'
                              ? 'text-rose-400'
                              : 'text-[var(--studio-text)]'
                      }`}
                    >
                      {s.label}
                    </div>
                    {s.detail && <div className="text-[11px] text-[var(--studio-muted)]">{s.detail}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Created Result Preview */}
      {createdProject && (
        <div className="studio-panel space-y-5 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[var(--studio-text)]">{createdProject.title}</h3>
              <p className="text-xs text-[var(--studio-muted)]">
                تم حفظ المشروع تلقائياً وتفعيله داخل محرر هوليوود · النتيجة QC: <strong className="text-emerald-400 font-mono-tech">{qcSummary?.score ?? 0}/100</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('editor')}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                <Film className="h-4 w-4" />
                <span>فتح وتصدير الفيديو</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('qc')}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] px-3 py-2 text-xs font-semibold text-[var(--studio-text)] hover:border-emerald-500/40"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>تقرير الجودة</span>
              </button>
              <button
                type="button"
                onClick={sendToSocialDraft}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Share2 className="h-4 w-4" />
                <span>تجهيز منشور سوشيال</span>
              </button>
            </div>
          </div>

          {createdProject.voiceoverDataUrl && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3">
              <Mic className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-semibold text-emerald-300">التعليق الصوتي العراقي الجاهز:</span>
              <audio controls src={createdProject.voiceoverDataUrl} className="h-9 flex-1 min-w-[220px]" />
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {createdProject.clips.map((clip, i) => (
              <div key={clip.id} className="overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
                <div className="relative aspect-video overflow-hidden bg-black">
                  <img src={clip.sourceUrl} alt={clip.title} className="h-full w-full object-cover" />
                  <span className="absolute right-2 top-2 rounded bg-black/75 px-2 py-0.5 text-[10px] font-mono-tech text-white">
                    #{i + 1} · {clip.durationSec}s
                  </span>
                </div>
                <div className="space-y-1.5 p-3">
                  <div className="text-xs font-bold text-[var(--studio-text)]">{clip.title}</div>
                  <p className="line-clamp-2 text-[11px] text-[var(--studio-muted)]">{clip.narration}</p>
                  <div className="flex items-center justify-between text-[10px] text-blue-400 font-mono-tech">
                    <span>{clip.cameraMove}</span>
                    <span>{clip.lut}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
