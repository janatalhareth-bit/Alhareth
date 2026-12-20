import { useState } from 'react';
import { Copy, Flame, Loader2, Mic, Share2, Sparkles, Wand2 } from 'lucide-react';
import { IRAQI_VIRAL_HOOKS } from '../../data/studioDefaults';
import type { SocialScheduledPost, StudioDatabase, StudioSection } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNavigate: (section: StudioSection, payload?: string) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function HooksStudioView({ db, onUpdateDb, onNavigate, onNotify }: Props) {
  const [category, setCategory] = useState('ALL');
  const [topic, setTopic] = useState('');
  const [aiHooks, setAiHooks] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const categories = ['ALL', ...Array.from(new Set(IRAQI_VIRAL_HOOKS.map((h) => h.category)))];
  const visible = IRAQI_VIRAL_HOOKS.filter((h) => category === 'ALL' || h.category === category);

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    onNotify('تم نسخ الخطّاف — جاهز لأول 3 ثوانٍ بالفيديو!', 'success');
  };

  const generateHooks = async () => {
    if (!topic.trim()) {
      onNotify('اكتب اسم المنتج أو الفكرة أولاً.', 'info');
      return;
    }
    setLoading(true);
    try {
      const prompt = `اكتب 6 خطّافات (Hooks) قصيرة وجذابة جداً لأول 3 ثوانٍ في فيديو TikTok/Reels باللهجة العراقية البغدادية لشركة جنة الحارث (${db.settings.phone}) عن: "${topic.trim()}".
أرجع كل خطّاف في سطر مستقل فقط بدون ترقيم أو مقدمات.`;
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          provider: db.settings.preferredProvider || 'auto-free',
          pollinationsModel: db.settings.pollinationsModel || 'openai',
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'تعذر توليد الخطّافات');
      const lines = (data.text || '')
        .split('\n')
        .map((l) => l.replace(/^[\d\-•*.\s]+/, '').trim())
        .filter((l) => l.length > 6)
        .slice(0, 8);
      setAiHooks(lines);
      onNotify(`تم توليد ${lines.length} خطّاف عراقي ذكي!`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل التوليد', 'error');
    } finally {
      setLoading(false);
    }
  };

  const saveAsSocialDraft = (hookText: string, platform: string) => {
    const plat = (['facebook', 'instagram', 'tiktok', 'youtube', 'telegram'].includes(platform) ? platform : 'tiktok') as SocialScheduledPost['platform'];
    const post: SocialScheduledPost = {
      id: `soc-hook-${Date.now()}`,
      platform: plat,
      title: hookText.slice(0, 48),
      caption: `${hookText}\n\n📞 ${db.settings.phone} | توصيل مجاني داخل بغداد`,
      hashtags: '#جنة_الحارث #بغداد #ريلز #مضخات',
      scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      status: 'draft',
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((p) => ({ ...p, socialPosts: [post, ...p.socialPosts] }));
    onNotify('تم حفظ الخطّاف كمسودة في تقويم النشر!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 text-white shadow-lg">
          <Flame className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-black text-[var(--studio-text)]">مولّد خطّافات الريلز وتيك توك العراقية (Viral Hooks)</h2>
          <p className="text-xs text-[var(--studio-muted)]">
            جمل افتتاحية قوية لأول 3 ثوانٍ ترفع المشاهدات وتدفع الزبون للمراسلة — مع إرسال مباشر للإنتاج الصوتي والفيديو.
          </p>
        </div>
      </div>

      {/* AI Hook Generator */}
      <div className="studio-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void generateHooks(); }}
            placeholder="مثال: مضخة غاطسة 3 انش تركية · منظومة حريق للعمارات · توصيل مجاني..."
            className="flex-1 min-w-[220px] rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2.5 text-xs text-[var(--studio-text)]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void generateHooks()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-rose-600 to-amber-500 px-5 py-2.5 text-xs font-black text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            توليد خطّافات AI
          </button>
        </div>

        {aiHooks.length > 0 && (
          <div className="grid gap-2.5 md:grid-cols-2 pt-2">
            {aiHooks.map((hk, i) => (
              <div key={i} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-col gap-2">
                <p className="text-xs font-bold text-[var(--studio-text)]">{hk}</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => void copyText(hk)} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10.5px] font-bold text-[var(--studio-text)]"><Copy className="h-3 w-3" /> نسخ</button>
                  <button type="button" onClick={() => onNavigate('one-click', hk)} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2 py-1 text-[10.5px] font-bold text-white"><Wand2 className="h-3 w-3" /> إنتاج فيديو</button>
                  <button type="button" onClick={() => onNavigate('voice-lab', hk)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10.5px] font-bold text-white"><Mic className="h-3 w-3" /> صوت</button>
                  <button type="button" onClick={() => saveAsSocialDraft(hk, 'tiktok')} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 px-2 py-1 text-[10.5px] font-bold text-emerald-400"><Share2 className="h-3 w-3" /> للنشر</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Categories */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${category === c ? 'bg-rose-600 text-white' : 'border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-muted)]'}`}
          >
            {c === 'ALL' ? `الكل (${IRAQI_VIRAL_HOOKS.length})` : c}
          </button>
        ))}
      </div>

      {/* Ready Iraqi Hooks Grid */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((h) => (
          <div key={h.id} className="studio-panel rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-rose-400">{h.category}</span>
              <span className="font-mono-tech uppercase text-blue-400">{h.platform}</span>
            </div>
            <p className="text-xs font-bold leading-relaxed text-[var(--studio-text)] flex-1">“{h.hook}”</p>
            <div className="flex flex-wrap gap-1.5 border-t border-[var(--studio-border)] pt-2">
              <button type="button" onClick={() => void copyText(h.hook)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--studio-border)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--studio-text)]"><Copy className="h-3 w-3" /> نسخ</button>
              <button type="button" onClick={() => onNavigate('one-click', h.hook)} className="inline-flex items-center gap-1 rounded-lg bg-blue-600/20 px-2.5 py-1 text-[10.5px] font-bold text-blue-400"><Wand2 className="h-3 w-3" /> فيديو</button>
              <button type="button" onClick={() => saveAsSocialDraft(h.hook, h.platform)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1 text-[10.5px] font-bold text-emerald-400"><Share2 className="h-3 w-3" /> جدولة</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
