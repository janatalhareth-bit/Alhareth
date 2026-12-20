import { useEffect, useState } from 'react';
import { Calendar, Clapperboard, Factory, Loader2, Share2, Sparkles } from 'lucide-react';
import type {
  ContentFactoryPack,
  SocialScheduledPost,
  StudioDatabase,
  StudioSection,
} from '../../types/studio';

interface ContentFactoryViewProps {
  db: StudioDatabase;
  initialPrompt?: string;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNavigate: (section: StudioSection, payload?: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ContentFactoryView({
  db,
  initialPrompt,
  onUpdateDb,
  onNavigate,
  onNotify,
}: ContentFactoryViewProps) {
  const [topic, setTopic] = useState(
    initialPrompt || 'مضخات الماء الإيرانية والتركية ومنظومات الحريق مع التوصيل المجاني داخل بغداد'
  );
  const [dialect, setDialect] = useState<'iraqi' | 'msa'>('iraqi');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialPrompt?.trim()) setTopic(initialPrompt);
  }, [initialPrompt]);

  const activePack = db.contentPacks[0];

  const generateFactoryPack = async () => {
    if (!topic.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai/content-factory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, dialect }),
      });
      const data = (await res.json()) as {
        items?: ContentFactoryPack['items'];
        error?: string;
      };
      if (!res.ok || !data.items?.length) {
        throw new Error(data.error || 'تعذر توليد حزمة مصنع المحتوى.');
      }

      const pack: ContentFactoryPack = {
        id: `pack-${Date.now()}`,
        topic,
        dialect,
        createdAt: new Date().toISOString(),
        items: data.items,
      };
      onUpdateDb((prev) => ({
        ...prev,
        contentPacks: [pack, ...prev.contentPacks.slice(0, 9)],
      }));
      onNotify(`تم توليد ${data.items.length} حزم إعلانية كاملة وتخزينها محلياً!`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل مصنع المحتوى.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const pushToSocial = (item: ContentFactoryPack['items'][number]) => {
    const post: SocialScheduledPost = {
      id: `soc-${Date.now()}-${item.index}`,
      platform: item.platform,
      title: item.adIdea,
      caption: item.socialCaption,
      hashtags: '#جنة_الحارث #بغداد #مضخات #العراق',
      scheduledAt: new Date(Date.now() + item.index * 86400000).toISOString().slice(0, 16),
      bestTimeReason: `${item.suggestedDay} · ${item.bestTime}`,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, socialPosts: [post, ...prev.socialPosts] }));
    onNotify(`تمت جدولة المنشور على ${item.platform}.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-3 border-b border-[var(--studio-border)] pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
            <Factory className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--studio-text)]">مصنع المحتوى الذكي — AI Content Factory</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              موضوع واحد ← 5 أفكار إعلانات + 5 سكربتات + 5 وصفات تصميم + 5 خطط فيديو + 5 كابشنات + جدول نشر مقترح
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="أدخل موضوع الحملة..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-4 py-2.5 text-sm text-[var(--studio-text)] md:col-span-2"
          />
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as 'iraqi' | 'msa')}
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2.5 text-sm text-[var(--studio-text)]"
          >
            <option value="iraqi">عراقية بغدادية</option>
            <option value="msa">عربية فصحى</option>
          </select>
          <button
            type="button"
            onClick={() => void generateFactoryPack()}
            disabled={loading || !topic.trim()}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-45"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loading ? 'جارٍ التوليد...' : 'توليد 5 حزم كاملة'}</span>
          </button>
        </div>
      </div>

      {activePack && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--studio-text)]">أحدث حزمة: {activePack.topic}</h3>
            <span className="font-mono-tech text-xs text-emerald-400">{activePack.items.length} عناصر</span>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {activePack.items.map((item) => (
              <div key={item.index} className="studio-panel space-y-3 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-blue-400">
                    #{item.index} · {item.adIdea}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-emerald-400">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{item.platform} · {item.suggestedDay} {item.bestTime}</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs leading-relaxed">
                  <div><strong className="text-[var(--studio-muted)]">السكربت:</strong> <span className="text-[var(--studio-text)]">{item.script}</span></div>
                  <div><strong className="text-[var(--studio-muted)]">وصف التصميم:</strong> <span className="text-[var(--studio-text)]">{item.designBrief}</span></div>
                  <div><strong className="text-[var(--studio-muted)]">خطة الفيديو:</strong> <span className="text-[var(--studio-text)]">{item.videoPlan}</span></div>
                  <div className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5 text-[var(--studio-text)] whitespace-pre-wrap">
                    {item.socialCaption}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => pushToSocial(item)}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>جدولة على {item.platform}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('director', `${item.adIdea} — ${item.script}`)}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] px-3 py-1.5 text-xs text-[var(--studio-text)] hover:border-blue-500/40"
                  >
                    <Clapperboard className="h-3.5 w-3.5 text-blue-400" />
                    <span>إخراجها كفيديو</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
