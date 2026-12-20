import { useEffect, useState } from 'react';
import {
  Camera,
  Clapperboard,
  Copy,
  Film,
  Loader2,
  Palette,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AD_TYPES, STUDIO_ASSETS } from '../../data/studioDefaults';
import type {
  LutPreset,
  MaskPreset,
  MotionPreset,
  StudioProject,
  StudioSection,
  TextAnimation,
  TimelineClip,
  TransitionPreset,
} from '../../types/studio';

interface CinematicDirectorViewProps {
  activeProject: StudioProject;
  initialPrompt?: string;
  onUpdateProject: (project: StudioProject) => void;
  onNavigate: (section: StudioSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const CAMERA_MOVES: MotionPreset[] = ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'tilt-up', 'static'];
const LUTS: LutPreset[] = ['none', 'industrial-blue', 'cinematic-teal', 'emerald-brand', 'warm-gold', 'high-contrast'];
const TRANSITIONS: TransitionPreset[] = ['fade', 'slide-left', 'wipe', 'zoom-cross', 'none'];
const MASKS: MaskPreset[] = ['none', 'cinematic-bars', 'vignette', 'rounded', 'circle'];
const TEXT_ANIMS: TextAnimation[] = ['fade-up', 'slide-in', 'pop', 'typewriter', 'none'];

export function CinematicDirectorView({
  activeProject,
  initialPrompt,
  onUpdateProject,
  onNavigate,
  onNotify,
}: CinematicDirectorViewProps) {
  const [idea, setIdea] = useState(initialPrompt || activeProject.brief);
  const [productFocus, setProductFocus] = useState('مضخات الماء الإيرانية والتركية ومنظومات الحريق');
  const [adType, setAdType] = useState(activeProject.adType || 'cinematic');
  const [dialect, setDialect] = useState<'iraqi' | 'msa'>(activeProject.dialect || 'iraqi');
  const [sceneCount, setSceneCount] = useState(4);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialPrompt?.trim()) setIdea(initialPrompt);
  }, [initialPrompt]);

  const generateStoryboard = async () => {
    if (!idea.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai/director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea,
          productFocus,
          adType,
          dialect,
          aspectRatio: activeProject.aspectRatio,
          durationSec: sceneCount * 5,
          sceneCount,
        }),
      });
      const data = (await res.json()) as {
        projectTitle?: string;
        characterConsistencyNotes?: string;
        productConsistencyNotes?: string;
        scenes?: Array<{
          title: string;
          cameraMove: MotionPreset;
          cameraAngle: string;
          lighting: string;
          colorPalette: string;
          prompt: string;
          narration: string;
          subtitle: string;
          durationSec: number;
          transition: TransitionPreset;
          lut: LutPreset;
          mask: MaskPreset;
          textAnim: TextAnimation;
        }>;
        error?: string;
      };
      if (!res.ok || !data.scenes?.length) {
        throw new Error(data.error || 'تعذر توليد Storyboard من المخرج الذكي.');
      }

      const pool = [
        STUDIO_ASSETS.centrifugal,
        STUDIO_ASSETS.submersible,
        STUDIO_ASSETS.fireSystem,
        STUDIO_ASSETS.electricMotor,
      ];
      let cursor = 0;
      const newClips: TimelineClip[] = data.scenes.map((sc, idx) => {
        const dur = Math.max(2.5, Math.min(12, Number(sc.durationSec) || 5));
        const clip: TimelineClip = {
          id: `dir-${Date.now()}-${idx}`,
          track: 'video',
          title: sc.title,
          startSec: cursor,
          durationSec: dur,
          speed: 1,
          sourceUrl: pool[idx % pool.length],
          mediaType: 'image',
          cameraMove: CAMERA_MOVES.includes(sc.cameraMove) ? sc.cameraMove : 'zoom-in',
          cameraAngle: sc.cameraAngle,
          lighting: sc.lighting,
          colorPalette: sc.colorPalette,
          prompt: sc.prompt,
          narration: sc.narration,
          subtitle: sc.subtitle,
          transition: TRANSITIONS.includes(sc.transition) ? sc.transition : 'fade',
          opacity: 1,
          scaleStart: 1.0,
          scaleEnd: 1.12,
          brightness: 104,
          contrast: 108,
          saturation: 106,
          chromaKeyEnabled: false,
          chromaKeyColor: '#00ff00',
          chromaKeyTolerance: 35,
          lut: LUTS.includes(sc.lut) ? sc.lut : 'industrial-blue',
          mask: MASKS.includes(sc.mask) ? sc.mask : 'none',
          textAnim: TEXT_ANIMS.includes(sc.textAnim) ? sc.textAnim : 'fade-up',
          volume: 1,
        };
        cursor += dur;
        return clip;
      });

      onUpdateProject({
        ...activeProject,
        title: data.projectTitle || activeProject.title,
        brief: idea,
        adType,
        dialect,
        characterConsistencyNotes: data.characterConsistencyNotes || activeProject.characterConsistencyNotes,
        productConsistencyNotes: data.productConsistencyNotes || activeProject.productConsistencyNotes,
        clips: newClips,
        updatedAt: new Date().toISOString(),
      });
      onNotify(`تم إنشاء ${newClips.length} مشاهد Storyboard وتحديث المشروع!`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'حدث خطأ أثناء الإخراج.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateClip = (id: string, patch: Partial<TimelineClip>) => {
    const nextClips = activeProject.clips.map((c) => (c.id === id ? { ...c, ...patch } : c));
    onUpdateProject({ ...activeProject, clips: nextClips, updatedAt: new Date().toISOString() });
  };

  const addManualScene = () => {
    const start = activeProject.clips.reduce((acc, c) => acc + c.durationSec, 0);
    const clip: TimelineClip = {
      id: `manual-${Date.now()}`,
      track: 'video',
      title: `مشهد جديد ${activeProject.clips.length + 1}`,
      startSec: start,
      durationSec: 4.5,
      speed: 1,
      sourceUrl: STUDIO_ASSETS.electricMotor,
      mediaType: 'image',
      cameraMove: 'zoom-in',
      cameraAngle: 'Medium Hero Shot',
      lighting: 'إضاءة استوديو احترافية',
      colorPalette: 'Royal Blue / Emerald',
      prompt: 'Industrial electric motor studio commercial shot, dramatic rim lighting, 4k',
      narration: 'جودة مضمونة وورشة فحص خاصة داخل بغداد.',
      subtitle: 'جنة الحارث · 07713213240',
      transition: 'fade',
      opacity: 1,
      scaleStart: 1.0,
      scaleEnd: 1.1,
      brightness: 102,
      contrast: 106,
      saturation: 105,
      chromaKeyEnabled: false,
      chromaKeyColor: '#00ff00',
      chromaKeyTolerance: 35,
      lut: 'industrial-blue',
      mask: 'none',
      textAnim: 'fade-up',
      volume: 1,
    };
    onUpdateProject({
      ...activeProject,
      clips: [...activeProject.clips, clip],
      updatedAt: new Date().toISOString(),
    });
  };

  const removeScene = (id: string) => {
    if (activeProject.clips.length <= 1) {
      onNotify('يجب الإبقاء على مشهد واحد على الأقل.', 'info');
      return;
    }
    const next = activeProject.clips.filter((c) => c.id !== id);
    onUpdateProject({ ...activeProject, clips: next, updatedAt: new Date().toISOString() });
  };

  const copyPrompt = async (txt: string) => {
    await navigator.clipboard.writeText(txt);
    onNotify('تم نسخ الـ Prompt الإنجليزي جاهز لأدوات الفيديو/الصور.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Brief Builder */}
      <div className="studio-panel space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
              <Clapperboard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--studio-text)]">المخرج السينمائي الذكي — AI Cinematic Director</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                يحول الفكرة إلى Storyboard مع زوايا وحركة الكاميرا، الإضاءة، لوحة الألوان، وثبات هوية المنتج
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('editor')}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Film className="h-4 w-4" />
            <span>دفع المشاهد إلى محرر هوليوود</span>
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <textarea
            rows={2}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="فكرة الإعلان أو القصة..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2.5 text-sm text-[var(--studio-text)] md:col-span-2"
          />
          <input
            value={productFocus}
            onChange={(e) => setProductFocus(e.target.value)}
            placeholder="المنتج الرئيسي..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2.5 text-sm text-[var(--studio-text)]"
          />
          <button
            type="button"
            onClick={() => void generateStoryboard()}
            disabled={loading || !idea.trim()}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-45"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loading ? 'جارٍ الإخراج...' : 'إنشاء Storyboard ذكي'}</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={adType}
            onChange={(e) => setAdType(e.target.value)}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            {AD_TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.labelAr}</option>
            ))}
          </select>
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as 'iraqi' | 'msa')}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            <option value="iraqi">اللهجة العراقية البغدادية</option>
            <option value="msa">العربية الفصحى</option>
          </select>
          <select
            value={sceneCount}
            onChange={(e) => setSceneCount(Number(e.target.value))}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            <option value={3}>3 مشاهد (سريع ~15ث)</option>
            <option value={4}>4 مشاهد (مثالي ~20ث)</option>
            <option value={5}>5 مشاهد (متكامل ~25ث)</option>
            <option value={6}>6 مشاهد (سينمائي ~30ث)</option>
          </select>
        </div>

        {/* Consistency Locks */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-blue-400">ملاحظات ثبات هوية الشخصية (Character Consistency)</label>
            <input
              value={activeProject.characterConsistencyNotes}
              onChange={(e) =>
                onUpdateProject({ ...activeProject, characterConsistencyNotes: e.target.value })
              }
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-emerald-400">ملاحظات ثبات شكل المنتج (Product Consistency)</label>
            <input
              value={activeProject.productConsistencyNotes}
              onChange={(e) =>
                onUpdateProject({ ...activeProject, productConsistencyNotes: e.target.value })
              }
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
        </div>
      </div>

      {/* Storyboard Cards */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[var(--studio-text)]">
          لوحة المشاهد ({activeProject.clips.length})
        </h3>
        <button
          type="button"
          onClick={addManualScene}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-1.5 text-xs font-medium text-[var(--studio-text)] hover:border-blue-500/50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>إضافة مشهد يدوي</span>
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {activeProject.clips.map((clip, idx) => (
          <div key={clip.id} className="studio-panel overflow-hidden rounded-2xl">
            <div className="grid sm:grid-cols-5">
              <div className="relative bg-black sm:col-span-2">
                <img src={clip.sourceUrl} alt={clip.title} className="h-full min-h-[180px] w-full object-cover" />
                <div className="absolute right-2 top-2 rounded bg-black/80 px-2 py-0.5 text-[11px] font-mono-tech text-white">
                  Scene {idx + 1} · {clip.durationSec}s
                </div>
                <select
                  value={clip.sourceUrl}
                  onChange={(e) => updateClip(clip.id, { sourceUrl: e.target.value })}
                  className="absolute bottom-2 left-2 right-2 rounded bg-black/80 px-2 py-1 text-[10px] text-white border border-white/20"
                >
                  <option value={STUDIO_ASSETS.centrifugal}>مضخة طرد مركزي</option>
                  <option value={STUDIO_ASSETS.submersible}>غاطسة ستانلس</option>
                  <option value={STUDIO_ASSETS.fireSystem}>منظومة حريق</option>
                  <option value={STUDIO_ASSETS.electricMotor}>ماطور كهرباء</option>
                </select>
              </div>
              <div className="space-y-3 p-4 sm:col-span-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    value={clip.title}
                    onChange={(e) => updateClip(clip.id, { title: e.target.value })}
                    className="flex-1 rounded-lg border border-transparent bg-transparent px-1 text-sm font-bold text-[var(--studio-text)] focus:border-blue-500 focus:bg-[var(--studio-bg)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeScene(clip.id)}
                    className="rounded-lg p-1.5 text-[var(--studio-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                    title="حذف المشهد"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={clip.narration || ''}
                  onChange={(e) => updateClip(clip.id, { narration: e.target.value })}
                  placeholder="نص التعليق الصوتي للمشهد..."
                  className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-xs text-[var(--studio-text)]"
                />

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <label className="space-y-1 text-[var(--studio-muted)]">
                    <span className="flex items-center gap-1"><Camera className="h-3 w-3" /> حركة الكاميرا</span>
                    <select
                      value={clip.cameraMove}
                      onChange={(e) => updateClip(clip.id, { cameraMove: e.target.value as MotionPreset })}
                      className="w-full rounded border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 py-1 text-[var(--studio-text)]"
                    >
                      {CAMERA_MOVES.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-[var(--studio-muted)]">
                    <span className="flex items-center gap-1"><Palette className="h-3 w-3" /> LUT اللوني</span>
                    <select
                      value={clip.lut}
                      onChange={(e) => updateClip(clip.id, { lut: e.target.value as LutPreset })}
                      className="w-full rounded border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 py-1 text-[var(--studio-text)]"
                    >
                      {LUTS.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {(clip.lighting || clip.cameraAngle) && (
                  <div className="text-[11px] text-[var(--studio-muted)]">
                    <span className="text-blue-400">الزاوية:</span> {clip.cameraAngle || 'Hero'} ·{' '}
                    <span className="text-emerald-400">الإضاءة:</span> {clip.lighting || 'استوديو'}
                  </div>
                )}

                {clip.prompt && (
                  <div className="flex items-start justify-between gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2">
                    <p className="font-mono-tech text-[10px] leading-relaxed text-[var(--studio-muted)]" dir="ltr">
                      {clip.prompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => void copyPrompt(clip.prompt || '')}
                      className="shrink-0 rounded p-1 text-blue-400 hover:bg-blue-500/15"
                      title="نسخ Prompt"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
