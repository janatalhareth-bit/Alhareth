import { useState } from 'react';
import { ArrowDown, ArrowUp, Film, Music, Sparkles, Trash2, Upload, Wand2 } from 'lucide-react';
import { STUDIO_ASSETS } from '../../data/studioDefaults';
import type { LutPreset, MotionPreset, StudioProject, StudioSection, TimelineClip } from '../../types/studio';

interface AutoMontageViewProps {
  activeProject: StudioProject;
  onUpdateProject: (project: StudioProject) => void;
  onNavigate: (section: StudioSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

interface AssetSlot {
  id: string;
  name: string;
  url: string;
  mediaType: 'image' | 'video';
}

export function AutoMontageView({
  activeProject,
  onUpdateProject,
  onNavigate,
  onNotify,
}: AutoMontageViewProps) {
  const [assets, setAssets] = useState<AssetSlot[]>([
    { id: 'def-banner', name: 'البانر الرسمي — جنة الحارث', url: STUDIO_ASSETS.banner, mediaType: 'image' },
    { id: 'def-1', name: 'مضخة طرد مركزي', url: STUDIO_ASSETS.centrifugal, mediaType: 'image' },
    { id: 'def-2', name: 'غاطسة ستانلس', url: STUDIO_ASSETS.submersible, mediaType: 'image' },
    { id: 'def-3', name: 'منظومة حريق', url: STUDIO_ASSETS.fireSystem, mediaType: 'image' },
    { id: 'def-4', name: 'ماطور كهرباء', url: STUDIO_ASSETS.electricMotor, mediaType: 'image' },
  ]);
  const [bpm, setBpm] = useState(118);
  const [hookText, setHookText] = useState('قوة حقيقية... من شركة جنة الحارث في بغداد!');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '4:5'>('16:9');
  const [stylePreset, setStylePreset] = useState<'energetic' | 'luxury' | 'industrial'>('industrial');

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file) => {
      const isVideo = file.type.startsWith('video/');
      if (isVideo) {
        setAssets((prev) => [
          ...prev,
          {
            id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name.replace(/\.[^/.]+$/, ''),
            url: URL.createObjectURL(file),
            mediaType: 'video',
          },
        ]);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          setAssets((prev) => [
            ...prev,
            {
              id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name.replace(/\.[^/.]+$/, ''),
              url: String(reader.result || ''),
              mediaType: 'image',
            },
          ]);
        };
        reader.readAsDataURL(file);
      }
    });
    e.target.value = '';
    onNotify(`تمت إضافة ${files.length} ملف (صور/فيديو) للمونتاج التلقائي.`, 'success');
  };

  const reorder = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= assets.length) return;
    setAssets((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const buildAutoMontage = () => {
    if (assets.length === 0) {
      onNotify('ارفع ملفاً واحداً على الأقل أولاً.', 'info');
      return;
    }

    const beatSec = 60 / Math.max(70, Math.min(180, bpm));
    const beatsPerClip = stylePreset === 'energetic' ? 4 : stylePreset === 'luxury' ? 8 : 6;
    const clipDur = Number((beatSec * beatsPerClip).toFixed(2));
    const moves: MotionPreset[] = ['zoom-in', 'pan-left', 'zoom-out', 'pan-right', 'tilt-up'];
    const lut: LutPreset =
      stylePreset === 'luxury'
        ? 'warm-gold'
        : stylePreset === 'energetic'
          ? 'emerald-brand'
          : 'industrial-blue';

    let cursor = 0;
    const clips: TimelineClip[] = assets.map((a, idx) => {
      const isFirst = idx === 0;
      const isLast = idx === assets.length - 1;
      const isBanner = a.url === STUDIO_ASSETS.banner;
      const clip: TimelineClip = {
        id: `auto-${Date.now()}-${idx}`,
        track: 'video',
        title: a.name,
        startSec: cursor,
        durationSec: clipDur,
        speed: stylePreset === 'energetic' ? 1.1 : 1,
        sourceUrl: a.url,
        mediaType: a.mediaType,
        cameraMove: a.mediaType === 'video' ? 'static' : moves[idx % moves.length],
        transition: idx % 2 === 0 ? 'fade' : 'slide-left',
        opacity: 1,
        scaleStart: isBanner ? 1.0 : idx % 2 === 0 ? 1.0 : 1.08,
        scaleEnd: isBanner ? 1.05 : idx % 2 === 0 ? 1.12 : 1.0,
        brightness: 104,
        contrast: isBanner ? 104 : stylePreset === 'industrial' ? 110 : 106,
        saturation: stylePreset === 'energetic' ? 114 : 106,
        chromaKeyEnabled: false,
        chromaKeyColor: '#00ff00',
        chromaKeyTolerance: 35,
        lut: isBanner ? 'none' : lut,
        mask: isBanner ? 'none' : stylePreset === 'luxury' ? 'cinematic-bars' : 'vignette',
        textAnim: isFirst ? 'pop' : 'fade-up',
        subtitle: isFirst ? hookText : isLast ? 'خابرنا هسه · 07713213240' : a.name,
        narration: isFirst ? hookText : isLast ? 'التوصيل مجاني داخل بغداد · 07713213240' : a.name,
        volume: 1,
      };
      cursor += clipDur;
      return clip;
    });

    onUpdateProject({
      ...activeProject,
      title: `مونتاج تلقائي (${stylePreset}) — ${bpm} BPM`,
      aspectRatio,
      bpm,
      clips,
      showLogo: true,
      showPhoneBar: true,
      showBrandsStrip: true,
      showBranchesEndCard: true,
      updatedAt: new Date().toISOString(),
    });
    onNotify(`تم إنشاء مونتاج متزامن مع الإيقاع (${clips.length} مشاهد · ${cursor.toFixed(1)}ث).`, 'success');
    onNavigate('editor');
  };

  return (
    <div className="space-y-6 animate-view">
      <div className="studio-panel space-y-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--studio-text)]">المونتاج التلقائي الذكي — AI Auto Montage</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                ارفع صور أو فيديوهات حقيقية، رتبها، اختر BPM، والنظام يركب المشاهد والبانر الرسمي ويفتحها في محرر هوليوود
              </p>
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2 text-xs font-bold text-white hover:opacity-95">
            <Upload className="h-4 w-4" />
            <span>رفع صور / فيديوهات</span>
            <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleFiles} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--studio-muted)]">النص الافتتاحي (Hook)</label>
            <input
              value={hookText}
              onChange={(e) => setHookText(e.target.value)}
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="flex items-center gap-1 text-xs font-medium text-[var(--studio-muted)]">
              <Music className="h-3.5 w-3.5" /> إيقاع الموسيقى ({bpm} BPM)
            </label>
            <input type="range" min={80} max={150} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="mt-2 w-full accent-emerald-500" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--studio-muted)]">أسلوب المونتاج</label>
            <select
              value={stylePreset}
              onChange={(e) => setStylePreset(e.target.value as typeof stylePreset)}
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            >
              <option value="industrial">صناعي احترافي (Industrial Blue)</option>
              <option value="energetic">سريع وحماسي (Reels / TikTok)</option>
              <option value="luxury">فاخر وهادئ (Luxury Gold)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--studio-muted)]">الأبعاد</label>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as typeof aspectRatio)}
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            >
              <option value="16:9">16:9 أفقي (YouTube / بانر)</option>
              <option value="9:16">9:16 عمودي (Reels / TikTok)</option>
              <option value="4:5">4:5 منشور (IG / FB)</option>
              <option value="1:1">1:1 مربع</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {assets.map((a, idx) => (
            <div key={a.id} className="overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]">
              {a.mediaType === 'video' ? (
                <div className="flex aspect-video w-full items-center justify-center bg-blue-950/60 text-blue-300">
                  <Film className="h-8 w-8" />
                </div>
              ) : (
                <img src={a.url} alt={a.name} className="aspect-video w-full object-cover bg-white" />
              )}
              <div className="space-y-2 p-2.5 text-xs">
                <div className="truncate font-semibold text-[var(--studio-text)]">
                  #{idx + 1} · {a.name}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => reorder(idx, -1)} className="rounded p-1 hover:bg-white/10" title="تقديم">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => reorder(idx, 1)} className="rounded p-1 hover:bg-white/10" title="تأخير">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssets((prev) => prev.filter((item) => item.id !== a.id))}
                    className="rounded p-1 text-[var(--studio-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={buildAutoMontage}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg hover:opacity-95"
        >
          <Wand2 className="h-4 w-4" />
          <span>توليد المونتاج التلقائي وتحميله في محرر هوليوود</span>
          <Film className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
