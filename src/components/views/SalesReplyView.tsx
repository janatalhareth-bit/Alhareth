import { useState } from 'react';
import {
  BookOpen,
  Copy,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { IRAQI_SALES_REPLIES } from '../../data/studioDefaults';
import type { StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function SalesReplyView({ db, onNotify }: Props) {
  const [category, setCategory] = useState<string>('ALL');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerMsg, setCustomerMsg] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiProviderUsed, setAiProviderUsed] = useState('');
  const [generating, setGenerating] = useState(false);

  // Keyless Wikipedia AR lookup state
  const [wikiQuery, setWikiQuery] = useState('مضخة طرد مركزي');
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiResult, setWikiResult] = useState<{ title: string; extract: string; url?: string } | null>(null);

  const categories = ['ALL', ...Array.from(new Set(IRAQI_SALES_REPLIES.map((r) => r.category)))];
  const visibleReplies = IRAQI_SALES_REPLIES.filter((r) => category === 'ALL' || r.category === category);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('تم نسخ الرد — جاهز للصق في واتساب أو فيسبوك!', 'success');
    } catch {
      onNotify('تعذر النسخ التلقائي، حدد النص وانسخه يدوياً.', 'error');
    }
  };

  const openWhatsApp = (text: string) => {
    const cleanPhone = customerPhone.replace(/\D/g, '').replace(/^0/, '964') || db.settings.whatsapp;
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleGenerateReply = async () => {
    if (!customerMsg.trim()) {
      onNotify('اكتب رسالة أو سؤال الزبون أولاً!', 'info');
      return;
    }
    setGenerating(true);
    setAiReply('');
    try {
      const prompt = `أنت موظف مبيعات خبير ولطيف في "شركة جنة الحارث" ببغداد (${db.settings.phone}).
رسالة الزبون: "${customerMsg.trim()}"
اكتب رداً احترافياً قصيراً ومقنعاً باللهجة العراقية المهذبة (مع ترحيب وذكر التوصيل المجاني داخل بغداد والفحص بالورشة أو دعوة لرقم الواتساب 07713213240 إن لزم، وبدون اختلاق أسعار نهائية!).`;
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          provider: db.settings.preferredProvider || 'auto-free',
          pollinationsModel: db.settings.pollinationsModel || 'openai',
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
          lmStudioBaseUrl: db.settings.lmStudioBaseUrl,
          lmStudioModel: db.settings.lmStudioModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر توليد الرد');
      setAiReply(data.text || '');
      setAiProviderUsed(data.provider || db.settings.preferredProvider);
      onNotify('تم تجهيز الرد الذكي!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'حدث خطأ أثناء توليد الرد', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleWikiLookup = async () => {
    if (!wikiQuery.trim()) return;
    setWikiLoading(true);
    try {
      const res = await fetch('/api/ai/wiki-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: wikiQuery.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'لم يتم العثور على نتيجة');
      setWikiResult(data);
    } catch (err) {
      setWikiResult(null);
      onNotify(err instanceof Error ? err.message : 'تعذر البحث في ويكيبيديا العربية', 'error');
    } finally {
      setWikiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Customer Phone */}
      <div className="studio-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-blue-600 text-white shadow-lg">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[var(--studio-text)]">استوديو ردود المبيعات العراقية (واتساب وتعليقات)</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              ردود جاهزة + مولّد ردود ذكي باللهجة العراقية + بحث تقني فوري بدون مفتاح API.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-[var(--studio-muted)]">رقم الزبون (اختياري):</label>
          <input
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="0770xxxxxxx"
            dir="ltr"
            className="w-40 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)] font-mono-tech"
          />
        </div>
      </div>

      {/* Top Grid: AI Custom Reply + Keyless Wikipedia Lookup */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              مولّد رد مخصص بالذكاء الاصطناعي
            </h3>
            {aiProviderUsed && (
              <span className="rounded-md bg-blue-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-blue-400">
                {aiProviderUsed}
              </span>
            )}
          </div>
          <textarea
            value={customerMsg}
            onChange={(e) => setCustomerMsg(e.target.value)}
            rows={3}
            placeholder="مثال: عندكم مضخة غاطسة 2 انش للبئر؟ وبكم التوصيل للكرادة؟"
            className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-text)]"
          />
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateReply()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2.5 text-xs font-black text-white disabled:opacity-60"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            اكتب رد عراقي احترافي للزبون
          </button>

          {aiReply && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-2.5">
              <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--studio-text)]">{aiReply}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void copyText(aiReply)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-1.5 text-[11px] font-bold text-[var(--studio-text)]"
                >
                  <Copy className="h-3.5 w-3.5" /> نسخ
                </button>
                <button
                  type="button"
                  onClick={() => openWhatsApp(aiReply)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> إرسال واتساب
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Keyless Wikipedia AR Lookup */}
        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]">
              <BookOpen className="h-4 w-4 text-blue-400" />
              موسوعة ويكيبيديا العربية (بحث تقني بدون مفتاح)
            </h3>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              مجاني بدون API Key
            </span>
          </div>
          <p className="text-[11px] text-[var(--studio-muted)]">
            ابحث بسرعة عن أي مصطلح هندسي (مضخة طرد مركزي، غاطسة، محرك كهربائي...) للاستعانة به في الشرح أو المحتوى.
          </p>
          <div className="flex gap-2">
            <input
              value={wikiQuery}
              onChange={(e) => setWikiQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleWikiLookup(); }}
              placeholder="ابحث عن مصطلح..."
              className="flex-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
            <button
              type="button"
              disabled={wikiLoading}
              onClick={() => void handleWikiLookup()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {wikiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              بحث
            </button>
          </div>
          {wikiResult ? (
            <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/80 p-3.5 space-y-2">
              <div className="text-sm font-black text-blue-400">{wikiResult.title}</div>
              <p className="text-xs leading-relaxed text-[var(--studio-text)]">{wikiResult.extract}</p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void copyText(`${wikiResult.title}: ${wikiResult.extract}`)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--studio-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--studio-text)]"
                >
                  <Copy className="h-3 w-3" /> نسخ الملخص
                </button>
                {wikiResult.url && (
                  <a
                    href={wikiResult.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-emerald-400 hover:underline"
                  >
                    المصدر الكامل ←
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--studio-border)] p-6 text-center text-xs text-[var(--studio-muted)]">
              جرّب البحث عن: "مضخة"، "محرك كهربائي"، أو "مكافحة الحرائق".
            </div>
          )}
        </div>
      </div>

      {/* Ready Iraqi Templates */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[var(--studio-text)]">مكتبة الردود العراقية الجاهزة</h3>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  category === c
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-muted)]'
                }`}
              >
                {c === 'ALL' ? 'الكل' : c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleReplies.map((tpl) => (
            <div key={tpl.id} className="studio-panel rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-black text-[var(--studio-text)]">{tpl.title}</h4>
                <span className="shrink-0 rounded-md bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-400">
                  {tpl.category}
                </span>
              </div>
              <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--studio-muted)] flex-1">
                {tpl.text}
              </p>
              <div className="flex gap-2 pt-2 border-t border-[var(--studio-border)]">
                <button
                  type="button"
                  onClick={() => void copyText(tpl.text)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] py-2 text-xs font-bold text-[var(--studio-text)] hover:border-blue-500/40"
                >
                  <Copy className="h-3.5 w-3.5" /> نسخ الرد
                </button>
                <button
                  type="button"
                  onClick={() => openWhatsApp(tpl.text)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Send className="h-3.5 w-3.5" /> واتساب
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
