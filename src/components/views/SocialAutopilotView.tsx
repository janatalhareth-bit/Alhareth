import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Loader2,
  Plus,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import type { SocialScheduledPost, StudioDatabase } from '../../types/studio';

interface SocialAutopilotViewProps {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const PLATFORMS: {
  id: SocialScheduledPost['platform'];
  label: string;
  bestTime: string;
  openUrl: string;
}[] = [
  { id: 'facebook', label: 'Facebook', bestTime: '8:30 م (بتوقيت بغداد)', openUrl: 'https://www.facebook.com/' },
  { id: 'instagram', label: 'Instagram Reels', bestTime: '8:00 م (بتوقيت بغداد)', openUrl: 'https://www.instagram.com/' },
  { id: 'tiktok', label: 'TikTok', bestTime: '9:30 م (بتوقيت بغداد)', openUrl: 'https://www.tiktok.com/tiktokstudio/upload' },
  { id: 'telegram', label: 'Telegram (نشر حقيقي)', bestTime: '7:30 م (بتوقيت بغداد)', openUrl: 'https://web.telegram.org/' },
  { id: 'youtube', label: 'YouTube Shorts', bestTime: '6:00 م (بتوقيت بغداد)', openUrl: 'https://studio.youtube.com/' },
];

export function SocialAutopilotView({ db, onUpdateDb, onNotify }: SocialAutopilotViewProps) {
  const [platform, setPlatform] = useState<SocialScheduledPost['platform']>('instagram');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('#جنة_الحارث #بغداد #مضخات_ماء #منظومات_حريق #العراق');
  const [scheduledAt, setScheduledAt] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  const [mediaDataUrl, setMediaDataUrl] = useState<string>('');
  const [tgConfigured, setTgConfigured] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const SEASONAL_PRESETS = [
    {
      label: 'عرض صيف بغداد',
      title: 'ضغط مياه ضعيف بعز صيف بغداد؟ الحل الأصلي وصل!',
      caption: 'مضخات بوستر وغطاسات أصلية تتحمل العمل المستمر بحرارة الصيف.\n✅ ضمان وفحص قبل التسليم\n✅ توصيل مجاني داخل بغداد',
    },
    {
      label: 'تصويت تفاعلي',
      title: 'استفتاء للزبائن والمقاولين',
      caption: 'يا وكالة تفضلها بمشاريعك أكثر؟\n1️⃣ HLEM\n2️⃣ TURKSAN POMPA\n3️⃣ IRANIAN PUMP\n4️⃣ GENERAL TECH\nاكتب الرقم بالتعليقات!',
    },
    {
      label: 'تجهيز رمضان',
      title: 'عروض شهر الخير من شركة جنة الحارث',
      caption: 'نستقبل استفساراتكم وطلباتكم يومياً وعلى مدار الأسبوع عبر الواتساب مع توصيل مجاني داخل بغداد.',
    },
  ];

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMediaDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    fetch('/api/publish/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { telegramConfigured?: boolean } | null) => {
        if (data) setTgConfigured(Boolean(data.telegramConfigured));
      })
      .catch(() => setTgConfigured(false));
  }, []);

  const formatFullPost = (post: SocialScheduledPost) =>
    `${post.title}\n\n${post.caption}\n\n${post.hashtags}\n\n📞 ${db.settings.phone} | توصيل مجاني داخل بغداد`;

  const addPost = () => {
    if (!title.trim() || !caption.trim()) {
      onNotify('أدخل عنوان المنشور والنص أولاً.', 'info');
      return;
    }
    const pMeta = PLATFORMS.find((p) => p.id === platform);
    const post: SocialScheduledPost = {
      id: `soc-${Date.now()}`,
      platform,
      title: title.trim(),
      caption: caption.trim(),
      hashtags: hashtags.trim(),
      scheduledAt,
      mediaDataUrl: mediaDataUrl || undefined,
      mediaType: mediaDataUrl ? 'image' : undefined,
      bestTimeReason: pMeta?.bestTime,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({
      ...prev,
      socialPosts: [post, ...prev.socialPosts],
      publishLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          platform,
          action: 'جدولة محلية',
          details: post.title,
        },
        ...prev.publishLogs.slice(0, 40),
      ],
    }));
    setTitle('');
    setCaption('');
    setMediaDataUrl('');
    onNotify('تم حفظ المنشور في تقويم النشر المحلي.', 'success');
  };

  const copyPack = async (post: SocialScheduledPost, openPlatform = false) => {
    const full = formatFullPost(post);
    await navigator.clipboard.writeText(full);
    onUpdateDb((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.map((p) => (p.id === post.id ? { ...p, status: 'ready_manual' } : p)),
      publishLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          platform: post.platform,
          action: openPlatform ? 'نسخ + فتح المنصة' : 'نسخ حزمة النشر',
          details: post.title,
        },
        ...prev.publishLogs.slice(0, 40),
      ],
    }));
    if (openPlatform) {
      const target = PLATFORMS.find((p) => p.id === post.platform)?.openUrl || 'https://www.facebook.com/';
      window.open(target, '_blank', 'noopener,noreferrer');
      onNotify(`تم نسخ الحزمة وفتح ${post.platform} — الصق المنشور وانشره فوراً!`, 'success');
    } else {
      onNotify('تم نسخ النص والهاشتاكات ورقم الهاتف جاهز للنشر.', 'success');
    }
  };

  const publishToTelegram = async (post: SocialScheduledPost) => {
    setSendingId(post.id);
    try {
      const res = await fetch('/api/publish/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: formatFullPost(post),
          imageDataUrl: post.mediaDataUrl || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; messageId?: number };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'تعذر الإرسال إلى Telegram.', 'info');
        return;
      }
      onUpdateDb((prev) => ({
        ...prev,
        socialPosts: prev.socialPosts.map((p) => (p.id === post.id ? { ...p, status: 'published_manual' } : p)),
        publishLogs: [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            platform: 'telegram',
            action: `نشر حقيقي Telegram (#${data.messageId || 'OK'})`,
            details: post.title,
          },
          ...prev.publishLogs.slice(0, 40),
        ],
      }));
      onNotify('تم النشر الفعلي على قناة التليجرام بنجاح!', 'success');
    } catch {
      onNotify('تعذر الاتصال بخادم النشر.', 'error');
    } finally {
      setSendingId(null);
    }
  };

  const markPublished = (post: SocialScheduledPost) => {
    onUpdateDb((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.map((p) => (p.id === post.id ? { ...p, status: 'published_manual' } : p)),
      publishLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          platform: post.platform,
          action: 'تأكيد نشر يدوي',
          details: post.title,
        },
        ...prev.publishLogs.slice(0, 40),
      ],
    }));
    onNotify('تم تسجيل المنشور كمُنشر في السجل.', 'success');
  };

  const exportCalendarJson = () => {
    const blob = new Blob([JSON.stringify(db.socialPosts, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jannah_social_calendar.json';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('تم تصدير تقويم النشر كملف JSON.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Honest API Status Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-500/30 bg-blue-950/20 p-4 text-xs text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
        <div className="space-y-1">
          <div className="font-bold">حالة النشر الآلي والمنصات الخمس (شفافية كاملة)</div>
          <p className="leading-relaxed text-blue-200/85">
            • <strong>Telegram Bot API:</strong>{' '}
            {tgConfigured
              ? 'مربوط ومفعّل عبر الخادم ✓ يمكنك الإرسال المباشر للقناة بضغطة واحدة!'
              : 'غير مربوط بعد — أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في ملف .env لتفعيل النشر الحقيقي المباشر للقناة.'}
            <br />
            • <strong>Facebook / Instagram / TikTok / YouTube:</strong> تعمل بزر <strong>نسخ + فتح المنصة</strong> المباشر بدون أي نشر وهمي أو ادّعاء ربط OAuth غير موجود.
          </p>
        </div>
      </div>

      {/* Composer */}
      <div className="studio-panel space-y-4 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Share2 className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-bold text-[var(--studio-text)]">مركز الجدولة والنشر (فيسبوك · انستا · تيك توك · تليجرام · يوتيوب)</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                const now = Date.now();
                const due = db.socialPosts
                  .filter((p) => p.platform === 'telegram' && p.status === 'scheduled' && Date.parse(p.scheduledAt) <= now)
                  .map((p) => ({ id: p.id, text: formatFullPost(p) }));
                if (due.length === 0) {
                  onNotify('لا توجد منشورات Telegram مستحقة للنشر حالياً.', 'info');
                  return;
                }
                const res = await fetch('/api/publish/run-scheduled', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ posts: due }),
                });
                const data = (await res.json()) as { ok?: boolean; sentIds?: string[]; error?: string };
                if (!res.ok || !data.ok) {
                  onNotify(data.error || 'تعذر الإرسال المجدول.', 'info');
                  return;
                }
                const sent = new Set(data.sentIds ?? []);
                onUpdateDb((prev) => ({
                  ...prev,
                  socialPosts: prev.socialPosts.map((p) =>
                    sent.has(p.id) ? { ...p, status: 'published_manual' } : p
                  ),
                }));
                onNotify(`تم إرسال ${sent.size} منشور مستحق إلى Telegram بنجاح!`, 'success');
              }}
              className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-300"
            >
              <Send className="h-3.5 w-3.5" />
              <span>نشر المستحق (TG)</span>
            </button>
            <button
              type="button"
              onClick={exportCalendarJson}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] px-3 py-1.5 text-xs text-[var(--studio-text)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>تصدير التقويم</span>
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as SocialScheduledPost['platform'])}
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            {PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} — {p.bestTime}
              </option>
            ))}
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان المنشور"
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          />
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)] font-mono-tech"
          />
        </div>

        <textarea
          rows={3}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="اكتب نص المنشور..."
          className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2.5 text-xs text-[var(--studio-text)]"
        />
        <div className="flex flex-wrap items-center gap-2">
          {SEASONAL_PRESETS.map((pr) => (
            <button
              key={pr.label}
              type="button"
              onClick={() => {
                setTitle(pr.title);
                setCaption(pr.caption);
              }}
              className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
            >
              قالب: {pr.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            value={hashtags}
            onChange={(e) => setHashtags(e.target.value)}
            className="flex-1 min-w-[200px] rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 py-2 text-xs text-[var(--studio-text)]"
          />
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-300 cursor-pointer hover:bg-sky-500/20">
            <ImageIcon className="h-3.5 w-3.5" />
            <span>{mediaDataUrl ? 'صورة مرفقة ✓' : 'إرفاق صورة لـ Telegram'}</span>
            <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
          </label>
          {mediaDataUrl && (
            <button
              type="button"
              onClick={() => setMediaDataUrl('')}
              className="text-[11px] text-rose-400 hover:underline"
            >
              إزالة
            </button>
          )}
          <button
            type="button"
            onClick={addPost}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة للجدول</span>
          </button>
        </div>
      </div>

      {/* Scheduled List */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="studio-panel space-y-3 rounded-2xl p-5 lg:col-span-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--studio-text)]">
            <Calendar className="h-4 w-4 text-blue-400" />
            <span>المنشورات المجدولة ({db.socialPosts.length})</span>
          </h3>
          {db.socialPosts.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--studio-muted)]">
              لا توجد منشورات مجدولة بعد. أضف منشوراً أعلاه أو ولّد 5 منشورات من مصنع المحتوى.
            </p>
          ) : (
            <div className="space-y-3">
              {db.socialPosts.map((post) => (
                <div key={post.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[var(--studio-text)]">{post.title}</div>
                    <span className="font-mono-tech text-[11px] text-emerald-400 uppercase">
                      {post.platform} · {post.status === 'published_manual' ? 'تم النشر' : post.status === 'ready_manual' ? 'جاهز' : 'مجدول'}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--studio-muted)]">{post.caption}</p>
                  <div className="text-[11px] text-blue-400">{post.hashtags}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-mono-tech text-[10px] text-[var(--studio-muted)]">{post.scheduledAt.replace('T', ' ')}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {post.platform === 'telegram' && (
                        <button
                          type="button"
                          disabled={sendingId === post.id}
                          onClick={() => void publishToTelegram(post)}
                          className="flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-60"
                        >
                          {sendingId === post.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                          <span>نشر Telegram</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void copyPack(post, false)}
                        className="flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <Copy className="h-3 w-3" />
                        <span>نسخ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyPack(post, true)}
                        className="flex items-center gap-1 rounded border border-blue-500/40 bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-400"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>نسخ + فتح</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => markPublished(post)}
                        className="flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>تم النشر</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDb((prev) => ({ ...prev, socialPosts: prev.socialPosts.filter((p) => p.id !== post.id) }))
                        }
                        className="rounded p-1 text-[var(--studio-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="studio-panel space-y-3 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[var(--studio-text)]">سجل العمليات ({db.publishLogs.length})</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {db.publishLogs.length === 0 ? (
              <p className="text-xs text-[var(--studio-muted)]">سيظهر هنا سجل الجدولة والنسخ والإرسال.</p>
            ) : (
              db.publishLogs.map((l) => (
                <div key={l.id} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] p-2.5 text-[11px]">
                  <div className="font-semibold text-blue-400">{l.action} · {l.platform}</div>
                  <div className="text-[var(--studio-text)]">{l.details}</div>
                  <div className="font-mono-tech text-[10px] text-[var(--studio-muted)]">{new Date(l.timestamp).toLocaleString('ar-IQ')}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
