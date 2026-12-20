import { useState } from 'react';
import { Clapperboard, Film, Loader2, Sparkles } from 'lucide-react';
import { AD_TYPES, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioProject, StudioSection, TimelineClip } from '../../types/studio';

interface AdLabViewProps {
  activeProject: StudioProject;
  onSaveProject: (project: StudioProject) => void;
  onNavigate: (section: StudioSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const AD_DESCRIPTIONS: Record<string, string> = {
  cinematic: 'إضاءة درامية، لقطات بطيئة، وموسيقى ملحمية تناسب إطلاق منتجات جديدة.',
  showcase: 'تركيز واضح ونقي على تفاصيل المضخة أو الماطور ومزاياه الفنية.',
  luxury: 'أسلوب ذهبي وداكن فخم للمشاريع الكبرى والشركات والمقاولين.',
  industrial: 'قوة ومتانة، مناسب لمضخات الطرد المركزي ومنظومات الحريق والورش.',
  documentary: 'سرد موثوق يبرز خبرة جنة الحارث وورشة الربط والفحص الحقيقية.',
  'product-3d': 'عرض دوراني متوازن يبرز الهيكل المعدني والستانلس ستيل.',
  explainer: 'شرح مبسط باللهجة العراقية لاختيار المضخة المناسبة للمنزل أو المشروع.',
  'before-after': 'مقارنة مشكلة ضعف ضغط الماء قبل التركيب والنتيجة بعد الحل.',
  social: 'إيقاع سريع ومكثف ومصمم لخطف الانتباه في أول ثانيتين على Reels وTikTok.',
};

export function AdLabView({ activeProject, onSaveProject, onNavigate, onNotify }: AdLabViewProps) {
  const [selectedType, setSelectedType] = useState('cinematic');
  const [productName, setProductName] = useState('مضخة طرد مركزي 100-315');
  const [notes, setNotes] = useState('ضمان الفحص في ورشة جنة الحارث + توصيل مجاني داخل بغداد');
  const [dialect, setDialect] = useState<'iraqi' | 'msa'>('iraqi');
  const [loading, setLoading] = useState(false);

  const generateAd = async () => {
    setLoading(true);
    try {
      const adObj = AD_TYPES.find((a) => a.id === selectedType);
      const res = await fetch('/api/ai/director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: `نمط الإعلان: ${adObj?.labelAr || selectedType}. المنتج: ${productName}. نقاط القوة: ${notes}`,
          productFocus: productName,
          adType: selectedType,
          dialect,
          aspectRatio: selectedType === 'social' ? '9:16' : activeProject.aspectRatio,
          sceneCount: 4,
          durationSec: 20,
        }),
      });
      const data = (await res.json()) as {
        projectTitle?: string;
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
      if (!res.ok || !data.scenes?.length) {
        throw new Error(data.error || 'تعذر توليد الإعلان.');
      }

      const pool = [
        STUDIO_ASSETS.centrifugal,
        STUDIO_ASSETS.submersible,
        STUDIO_ASSETS.fireSystem,
        STUDIO_ASSETS.electricMotor,
      ];
      let cursor = 0;
      const clips: TimelineClip[] = data.scenes.map((sc, idx) => {
        const dur = Math.max(2.5, Number(sc.durationSec) || 5);
        const clip: TimelineClip = {
          id: `adlab-${Date.now()}-${idx}`,
          track: 'video',
          title: sc.title,
          startSec: cursor,
          durationSec: dur,
          speed: 1,
          sourceUrl: pool[idx % pool.length],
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
          scaleStart: 1,
          scaleEnd: 1.12,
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
      onSaveProject({
        ...activeProject,
        id: `proj-ad-${Date.now()}`,
        title: data.projectTitle || `${adObj?.labelAr || selectedType} — ${productName}`,
        adType: selectedType,
        dialect,
        characterConsistencyNotes: data.characterConsistencyNotes || '',
        productConsistencyNotes: data.productConsistencyNotes || '',
        clips,
        createdAt: now,
        updatedAt: now,
      });
      onNotify('تم إنشاء الإعلان بنجاح وفتحه في محرر هوليوود!', 'success');
      onNavigate('editor');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل توليد الإعلان.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel space-y-5 rounded-2xl p-6">
        <div className="flex items-center gap-3 border-b border-[var(--studio-border)] pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
            <Clapperboard className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--studio-text)]">مختبر الإعلانات الذكي — AI Advertising Lab</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              اختر واحداً من 9 أنماط إعلانية مخصصة لشركة جنة الحارث وسيتم بناء المشروع جاهزاً للتعديل والتصدير
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AD_TYPES.map((t) => {
            const active = selectedType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedType(t.id)}
                className={`rounded-xl border p-4 text-right transition ${
                  active
                    ? 'border-blue-500 bg-blue-600/15'
                    : 'border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-blue-500/40'
                }`}
              >
                <div className={`text-sm font-bold ${active ? 'text-blue-400' : 'text-[var(--studio-text)]'}`}>
                  {t.labelAr}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--studio-muted)]">
                  {AD_DESCRIPTIONS[t.id]}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <input
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="اسم المنتج أو الخدمة..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2.5 text-sm text-[var(--studio-text)]"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="نقاط القوة أو العرض الخاص..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2.5 text-sm text-[var(--studio-text)]"
          />
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as 'iraqi' | 'msa')}
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2.5 text-sm text-[var(--studio-text)]"
          >
            <option value="iraqi">لهجة عراقية بغدادية</option>
            <option value="msa">عربية فصحى</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void generateAd()}
          disabled={loading || !productName.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 py-3.5 text-sm font-bold text-white hover:opacity-95 disabled:opacity-45"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{loading ? 'جارٍ إنتاج الإعلان...' : 'إنتاج الإعلان وفتحه في محرر هوليوود'}</span>
          <Film className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
