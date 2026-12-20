import React, { useState } from 'react';
import {
  Calendar,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { uid } from '../../lib/format';
import type { BusinessDatabase, Language, SocialPlatform, SocialPost } from '../../types/business';

interface SocialViewProps {
  db: BusinessDatabase;
  lang: Language;
  onUpdateDb: (updater: (prev: BusinessDatabase) => BusinessDatabase, log?: { action: string; entityType: string; details: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PLATFORMS: { id: SocialPlatform; label: string; url: string }[] = [
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/' },
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/' },
  { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/upload' },
  { id: 'youtube', label: 'YouTube', url: 'https://studio.youtube.com/' },
];

export const SocialView: React.FC<SocialViewProps> = ({ db, lang, onUpdateDb, onToast }) => {
  const isAr = lang === 'ar';
  const [platform, setPlatform] = useState<SocialPlatform>('facebook');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('#جنة_الحارث #مضخات_ماء #بغداد #ماطورات_كهرباء #منظومات_حريق');
  const [campaign, setCampaign] = useState('');
  const [scheduledFor, setScheduledFor] = useState(new Date().toISOString().slice(0, 16));
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [aiLoading, setAiLoading] = useState(false);

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaType(file.type.startsWith('video/') ? 'video' : 'image');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMediaUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const generateAiCaption = async () => {
    setAiLoading(true);
    try {
      const prompt = `اكتب منشوراً تسويقياً جذاباً لمنصة ${platform} لشركة جنة الحارث في بغداد حول: ${title || 'مضخات الماء الإيرانية والتركية وماطورات الكهرباء ومنظومات الحريق'}.
أضف دعوة للتواصل على الرقم 07713213240 واذكر خدمة التوصيل المجاني داخل بغداد، ثم أضف 6 هاشتاغات مناسبة في آخر سطر.`;
      const resp = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, provider: 'gemini' }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      const fullText = String(data.text || '').trim();
      const hashLine = fullText.split('\n').reverse().find((l) => l.includes('#'));
      setCaption(fullText);
      if (hashLine) setHashtags(hashLine.trim());
      onToast('success', isAr ? 'تم توليد نص المنشور والهاشتاغات.' : 'Caption & hashtags generated.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const savePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !caption.trim()) {
      onToast('error', isAr ? 'أدخل عنوان المنشور ونصه أولاً.' : 'Enter title and caption.');
      return;
    }
    const post: SocialPost = {
      id: uid('post'),
      platform,
      accountHandle: db.socialAccounts.find((a) => a.platform === platform)?.handle || 'شركة جنة الحارث',
      title: title.trim(),
      caption: caption.trim(),
      hashtags: hashtags.trim(),
      mediaUrl: mediaUrl || undefined,
      mediaType,
      scheduledFor,
      campaign: campaign.trim(),
      status: 'ready_manual',
      createdAt: new Date().toISOString(),
    };
    onUpdateDb(
      (prev) => ({ ...prev, socialPosts: [post, ...prev.socialPosts] }),
      { action: 'تجهيز منشور تسويقي', entityType: 'social', details: `${platform} — ${post.title}` }
    );
    setTitle('');
    setCaption('');
    setMediaUrl('');
    onToast('success', isAr ? 'تم حفظ المنشور وتجهيزه للنشر اليدوي.' : 'Post saved as ready for manual publishing.');
  };

  const copyPublishPack = async (post: SocialPost) => {
    try {
      await navigator.clipboard.writeText(`${post.caption}\n\n${post.hashtags}`);
      onToast('success', isAr ? 'تم نسخ النص والهاشتاغات للحافظة.' : 'Caption & hashtags copied.');
    } catch {
      onToast('error', isAr ? 'تعذر النسخ التلقائي.' : 'Clipboard copy failed.');
    }
  };

  return (
    <div className="space-y-5 animate-view">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          {isAr ? 'مركز النشر والتسويق' : 'Social Media Publishing Center'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isAr
            ? 'Facebook · Instagram · TikTok · YouTube — تجهيز وجدولة المنشورات وحزم النشر اليدوي'
            : 'Facebook · Instagram · TikTok · YouTube — Composer, Calendar & Manual Publish Export'}
        </p>
      </div>

      {/* Honest API status notice */}
      <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
        {isAr
          ? 'تنبيه شفافية النشر: النشر المباشر عبر API يتطلب تطبيقات OAuth رسمية موثقة لكل منصة (Meta / TikTok / YouTube). لذلك يعمل هذا القسم بنظام تجهيز وجدولة حقيقي مع حزمة نشر يدوي كاملة (نسخ الوصف والهاشتاغات + تنزيل الوسائط + فتح المنصة) دون ادعاء نشر تلقائي غير مؤكد.'
          : 'Publishing transparency: Direct auto-posting requires verified official OAuth apps per platform. This hub provides complete drafting, AI copywriting, scheduling, and one-click manual publishing packs without claiming unverified posts.'}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Composer */}
        <form onSubmit={savePost} className="lg:col-span-5 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-3">
          <h2 className="font-display text-base font-bold">{isAr ? 'تجهيز منشور جديد' : 'Compose Post'}</h2>

          <div className="grid grid-cols-4 gap-1.5">
            {PLATFORMS.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => setPlatform(pl.id)}
                className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  platform === pl.id
                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                    : 'border-[#DCE4EE] dark:border-[#23324D] text-slate-600 dark:text-slate-300'
                }`}
              >
                {pl.label}
              </button>
            ))}
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isAr ? 'عنوان المنشور أو اسم المنتج *' : 'Post title / product *'}
            className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm"
          />

          <button
            type="button"
            onClick={generateAiCaption}
            disabled={aiLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#0B4F9E] text-[#0B4F9E] dark:text-[#60A5FA] py-2 text-xs font-semibold hover:bg-[#EBF3FC] dark:hover:bg-[#132A4A] disabled:opacity-60 cursor-pointer"
          >
            {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{isAr ? 'كتابة الوصف والهاشتاغات بالذكاء الاصطناعي' : 'Generate Caption & Hashtags'}</span>
          </button>

          <textarea
            rows={5}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={isAr ? 'نص المنشور...' : 'Post caption...'}
            className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm"
          />

          <input
            value={hashtags}
            onChange={(e) => setHashtags(e.target.value)}
            placeholder="#hashtags"
            className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-2 text-xs font-num"
            />
            <input
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
              placeholder={isAr ? 'اسم الحملة' : 'Campaign name'}
              className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-2 text-xs"
            />
          </div>

          <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#DCE4EE] dark:border-[#23324D] py-2.5 text-xs font-medium cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]">
            <Upload className="w-4 h-4" />
            <span>{mediaUrl ? (isAr ? 'تم إرفاق ملف وسائط ✓' : 'Media attached ✓') : (isAr ? 'إرفاق صورة أو فيديو' : 'Attach Image or Video')}</span>
            <input type="file" accept="image/*,video/*" onChange={handleMediaUpload} className="hidden" />
          </label>

          <button type="submit" className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] py-2.5 text-sm font-semibold text-white cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'حفظ في تقويم المحتوى' : 'Save to Content Calendar'}</span>
          </button>
        </form>

        {/* Calendar / Queue */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0B4F9E]" />
              <span>{isAr ? `تقويم المحتوى والمنشورات (${db.socialPosts.length})` : `Content Calendar (${db.socialPosts.length})`}</span>
            </h2>
          </div>

          {db.socialPosts.length === 0 ? (
            <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-10 text-center text-sm text-slate-500">
              {isAr ? 'لا توجد منشورات مجهزة بعد.' : 'No scheduled posts yet.'}
            </div>
          ) : (
            <div className="space-y-3">
              {db.socialPosts.map((post) => {
                const pl = PLATFORMS.find((x) => x.id === post.platform);
                return (
                  <div key={post.id} className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          {pl?.label} · <span className="font-num">{post.scheduledFor.replace('T', ' ')}</span>
                          {post.campaign ? ` · ${post.campaign}` : ''}
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">{post.title}</h3>
                      </div>
                      <span className="text-[11px] font-semibold text-[#0F8A5F] whitespace-nowrap">
                        {post.status === 'published_manual' ? (isAr ? 'تم النشر يدوياً' : 'Posted Manually') : (isAr ? 'جاهز للنشر اليدوي' : 'Ready for Manual')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap line-clamp-4">{post.caption}</p>
                    <p className="text-[11px] text-[#0B4F9E] dark:text-[#60A5FA]">{post.hashtags}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DCE4EE] dark:border-[#23324D]">
                      <button
                        type="button"
                        onClick={() => void copyPublishPack(post)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#DCE4EE] dark:border-[#23324D] px-2.5 py-1 text-xs font-semibold cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]"
                      >
                        <Copy className="w-3.5 h-3.5" /> {isAr ? 'نسخ النص' : 'Copy'}
                      </button>
                      {pl && (
                        <a href={pl.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md bg-[#0B4F9E] text-white px-2.5 py-1 text-xs font-semibold">
                          <span>{isAr ? `فتح ${pl.label}` : `Open ${pl.label}`}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {post.status !== 'published_manual' && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDb(
                              (prev) => ({
                                ...prev,
                                socialPosts: prev.socialPosts.map((x) => (x.id === post.id ? { ...x, status: 'published_manual' } : x)),
                              }),
                              { action: 'تأكيد نشر يدوي', entityType: 'social', details: `${post.platform} — ${post.title}` }
                            );
                          }}
                          className="rounded-md bg-[#0F8A5F] text-white px-2.5 py-1 text-xs font-semibold cursor-pointer"
                        >
                          {isAr ? 'تم النشر' : 'Mark Posted'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onUpdateDb((prev) => ({ ...prev, socialPosts: prev.socialPosts.filter((x) => x.id !== post.id) }))}
                        className="ms-auto p-1 text-red-600 cursor-pointer"
                        aria-label="Delete post"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
