import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { formatMoney } from '../../lib/format';
import type { BusinessDatabase, Currency, Language } from '../../types/business';

interface AiHubViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
  onUpdateDb: (updater: (prev: BusinessDatabase) => BusinessDatabase, log?: { action: string; entityType: string; details: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

type AiTaskKey =
  | 'ad_copy'
  | 'product_desc'
  | 'sales_analysis'
  | 'pricing_suggest'
  | 'marketing_ideas'
  | 'video_script'
  | 'fb_post'
  | 'ig_post'
  | 'tiktok_post';

const AI_TASKS: { key: AiTaskKey; labelAr: string; labelEn: string }[] = [
  { key: 'ad_copy', labelAr: 'إعلان تجاري', labelEn: 'Ad Copy' },
  { key: 'product_desc', labelAr: 'وصف منتج', labelEn: 'Product Desc' },
  { key: 'sales_analysis', labelAr: 'تحليل المبيعات', labelEn: 'Sales Analysis' },
  { key: 'pricing_suggest', labelAr: 'اقتراح أسعار', labelEn: 'Pricing Strategy' },
  { key: 'marketing_ideas', labelAr: 'أفكار تسويقية', labelEn: 'Marketing Ideas' },
  { key: 'video_script', labelAr: 'سيناريو فيديو', labelEn: 'Video Script' },
  { key: 'fb_post', labelAr: 'منشور Facebook', labelEn: 'Facebook Post' },
  { key: 'ig_post', labelAr: 'منشور Instagram', labelEn: 'Instagram Post' },
  { key: 'tiktok_post', labelAr: 'محتوى TikTok', labelEn: 'TikTok Content' },
];

export const AiHubView: React.FC<AiHubViewProps> = ({ db, lang, currency, onUpdateDb, onToast }) => {
  const isAr = lang === 'ar';
  const rate = db.settings.exchangeRate || 1500;
  const [provider, setProvider] = useState<'gemini' | 'ollama' | 'huggingface'>(db.settings.preferredAiProvider || 'gemini');
  const [serverStatus, setServerStatus] = useState<{
    geminiConfigured: boolean;
    huggingfaceConfigured: boolean;
    defaultOllamaUrl: string;
  } | null>(null);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; models?: string[] } | null>(null);
  const [testing, setTesting] = useState(false);

  // Task generator state
  const [task, setTask] = useState<AiTaskKey>('ad_copy');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [output, setOutput] = useState('');
  const [taskError, setTaskError] = useState('');

  // Assistant Chat state
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d) => setServerStatus(d))
      .catch(() => setServerStatus(null));
  }, []);

  const testProvider = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch('/api/ai/test-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
          hfModel: db.settings.hfModel,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setTestResult({ ok: false, message: data.error || `HTTP ${resp.status}` });
      } else {
        setTestResult({ ok: true, message: data.message, models: data.models });
      }
    } catch (err) {
      setTestResult({ ok: false, message: err instanceof Error ? err.message : 'فشل اختبار الاتصال.' });
    } finally {
      setTesting(false);
    }
  };

  const buildCompanyContext = () => {
    const productLines = db.products.slice(0, 20).map(
      (p) => `- ${p.nameAr} (${p.sku}): ${p.specsAr || 'بدون مواصفات'} | السعر: ${formatMoney(p.priceUsd, currency, rate)} | المخزون: ${p.quantity}`
    );
    const salesTotal = db.invoices.filter((i) => i.type === 'sale').reduce((s, i) => s + i.totalUsd, 0);
    const expensesTotal = db.expenses.reduce((s, e) => s + e.amountUsd, 0);
    const debtsOpen = db.debts.filter((d) => d.status === 'open').reduce((s, d) => s + Math.max(0, d.totalUsd - d.paidUsd), 0);
    return `إجمالي المبيعات: $${salesTotal.toFixed(2)} | المصروفات: $${expensesTotal.toFixed(2)} | الديون المفتوحة: $${debtsOpen.toFixed(2)} | عدد الأصناف: ${db.products.length}\nالمنتجات:\n${productLines.join('\n') || 'لا توجد منتجات مضافة بعد.'}`;
  };

  const runTask = async () => {
    setGenerating(true);
    setTaskError('');
    setOutput('');
    const prod = db.products.find((p) => p.id === selectedProductId);
    const prodDesc = prod ? `${prod.nameAr} (${prod.originCountry}, ${prod.manufacturer}) — ${prod.specsAr} — السعر: ${formatMoney(prod.priceUsd, currency, rate)}` : '';

    let prompt = '';
    switch (task) {
      case 'ad_copy':
        prompt = `اكتب إعلاناً تجارياً احترافياً مقنعاً لشركة جنة الحارث في بغداد. المنتج: ${prodDesc || customPrompt || 'مضخات الماء الإيرانية والتركية وماطورات الكهرباء'}. اذكر الهاتف 07713213240 وخدمة التوصيل المجاني داخل بغداد.`;
        break;
      case 'product_desc':
        prompt = `اكتب وصفاً فنياً وتسويقياً جذاباً لكتالوج المنتجات بالعربية والإنجليزية للمنتج: ${prodDesc || customPrompt}.`;
        break;
      case 'sales_analysis':
        prompt = `حلل الأداء المالي التالي لشركة جنة الحارث وقدّم 4 توصيات عملية مباشرة لتحسين الأرباح وتدوير المخزون:\n${buildCompanyContext()}\nملاحظات إضافية: ${customPrompt}`;
        break;
      case 'pricing_suggest':
        prompt = `اقترح استراتيجية تسعير وتخفيضات ذكية (بيع مفرد وجملة ومقاولين) بناءً على:\n${prodDesc || buildCompanyContext()}\n${customPrompt}`;
        break;
      case 'marketing_ideas':
        prompt = `اقترح 6 أفكار حملات تسويقية واقعية ومبتكرة لسوق بغداد والمحافظات العراقية لمنتجات شركة جنة الحارث (مضخات، ماطورات، منظومات حريق، ورشة ربط). ${customPrompt}`;
        break;
      case 'video_script':
        prompt = `اكتب سيناريو إعلان فيديو قصير (30 ثانية) باللهجة العراقية المهنية للمنتج: ${prodDesc || customPrompt}. قسّمه إلى مشاهد واضحة مع نص التعليق الصوتي.`;
        break;
      case 'fb_post':
        prompt = `اكتب منشور Facebook تفاعلي مع هاشتاغات لشركة جنة الحارث حول: ${prodDesc || customPrompt}. الهاتف: 07713213240.`;
        break;
      case 'ig_post':
        prompt = `اكتب كابشن Instagram قصير وجذاب مع إيموجي خفيف وهاشتاغات حول: ${prodDesc || customPrompt}.`;
        break;
      case 'tiktok_post':
        prompt = `اكتب فكرة وكلام فيديو TikTok سريع وجذاب يجذب الانتباه من أول 3 ثوانٍ حول: ${prodDesc || customPrompt}.`;
        break;
    }

    try {
      const resp = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          provider,
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
          hfModel: db.settings.hfModel,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setOutput(data.text || '');
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'فشل التوليد.');
    } finally {
      setGenerating(false);
    }
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const nextMsgs = [...chatMessages, { role: 'user' as const, text: chatInput.trim() }];
    setChatMessages(nextMsgs);
    setChatInput('');
    setChatLoading(true);
    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMsgs,
          companyContext: buildCompanyContext(),
          provider: provider === 'huggingface' ? 'gemini' : provider,
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setChatMessages([...nextMsgs, { role: 'assistant', text: data.text || '' }]);
    } catch (err) {
      setChatMessages([
        ...nextMsgs,
        { role: 'assistant', text: `خطأ: ${err instanceof Error ? err.message : 'تعذر الاتصال بالمساعد.'}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-view">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          {isAr ? 'مركز الذكاء الاصطناعي (AI HUB)' : 'AI HUB & Business Assistant'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isAr ? 'Google Gemini (مدمج) · Ollama (محلي) · Hugging Face — توليد فعلي واختبار اتصال شفاف' : 'Google Gemini · Local Ollama · Hugging Face — Live Generation & Connection Tests'}
        </p>
      </div>

      {/* Provider Selector & Connection Tester */}
      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-[#EDF2F8] dark:bg-[#18253D] p-1 rounded-lg">
            {(
              [
                { id: 'gemini', label: 'Google Gemini' },
                { id: 'ollama', label: 'Ollama (محلي)' },
                { id: 'huggingface', label: 'Hugging Face' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setProvider(p.id);
                  setTestResult(null);
                  onUpdateDb((prev) => ({ ...prev, settings: { ...prev.settings, preferredAiProvider: p.id } }));
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  provider === p.id
                    ? 'bg-white dark:bg-[#111B2E] text-[#0B4F9E] dark:text-[#60A5FA] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={testProvider}
            disabled={testing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#EBF3FC] dark:hover:bg-[#132A4A] text-[#0B4F9E] dark:text-[#60A5FA] cursor-pointer disabled:opacity-60"
          >
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>{isAr ? 'اختبار الاتصال' : 'Test Connection'}</span>
          </button>
        </div>

        {/* Provider status summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="border border-[#DCE4EE] dark:border-[#23324D] rounded-lg p-3">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Gemini API (Server):</span>{' '}
            <span className={serverStatus?.geminiConfigured ? 'text-[#0F8A5F] font-semibold' : 'text-red-600 font-semibold'}>
              {serverStatus?.geminiConfigured ? (isAr ? 'مُعدّ على الخادم' : 'Configured') : (isAr ? 'غير مضبوط' : 'Missing Key')}
            </span>
          </div>
          <div className="border border-[#DCE4EE] dark:border-[#23324D] rounded-lg p-3">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Hugging Face Proxy:</span>{' '}
            <span className={serverStatus?.huggingfaceConfigured ? 'text-[#0F8A5F] font-semibold' : 'text-amber-600 font-semibold'}>
              {serverStatus?.huggingfaceConfigured ? (isAr ? 'مُعدّ (HF_TOKEN)' : 'Configured') : (isAr ? 'اختياري (HF_TOKEN غير مضبوط)' : 'Optional (Unset)')}
            </span>
          </div>
          <div className="border border-[#DCE4EE] dark:border-[#23324D] rounded-lg p-3 font-num truncate">
            <span className="font-sans font-semibold text-slate-900 dark:text-slate-100">Ollama:</span>{' '}
            {db.settings.ollamaBaseUrl}
          </div>
        </div>

        {provider === 'ollama' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'رابط خادم Ollama المحلي' : 'Local Ollama URL'}</label>
              <input
                value={db.settings.ollamaBaseUrl}
                onChange={(e) => onUpdateDb((prev) => ({ ...prev, settings: { ...prev.settings, ollamaBaseUrl: e.target.value } }))}
                className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs font-num"
                placeholder="http://localhost:11434"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم النموذج المحلي' : 'Local Model Name'}</label>
              <input
                value={db.settings.ollamaModel}
                onChange={(e) => onUpdateDb((prev) => ({ ...prev, settings: { ...prev.settings, ollamaModel: e.target.value } }))}
                className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs font-num"
                placeholder="qwen2.5:7b"
              />
            </div>
          </div>
        )}

        {provider === 'huggingface' && (
          <div>
            <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم نموذج Hugging Face' : 'Hugging Face Model ID'}</label>
            <input
              value={db.settings.hfModel}
              onChange={(e) => onUpdateDb((prev) => ({ ...prev, settings: { ...prev.settings, hfModel: e.target.value } }))}
              className="w-full max-w-md rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs font-num"
              placeholder="Qwen/Qwen2.5-7B-Instruct"
            />
          </div>
        )}

        {testResult && (
          <div className={`flex items-start gap-2 rounded-lg p-3 text-xs border ${testResult.ok ? 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200' : 'border-red-200 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'}`}>
            {testResult.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
            <div>
              <p className="font-semibold">{testResult.message}</p>
              {testResult.models && testResult.models.length > 0 && (
                <p className="mt-1 font-num">{testResult.models.join(', ')}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Split: Content Generator + Product-Aware Assistant */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-4">
          <h2 className="font-display text-base font-bold">{isAr ? 'أدوات التوليد والتحليل التجاري' : 'Business Content & Analysis Tools'}</h2>
          <div className="flex flex-wrap gap-1.5">
            {AI_TASKS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTask(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  task === t.key
                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                    : 'border-[#DCE4EE] dark:border-[#23324D] text-slate-700 dark:text-slate-300 hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]'
                }`}
              >
                {isAr ? t.labelAr : t.labelEn}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs"
            >
              <option value="">{isAr ? 'ربط بمنتج من المخزون (اختياري)' : 'Link inventory product (optional)'}</option>
              {db.products.map((p) => (
                <option key={p.id} value={p.id}>{p.nameAr}</option>
              ))}
            </select>
            <input
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={isAr ? 'تفاصيل إضافية أو فكرة مخصصة...' : 'Additional instructions or custom topic...'}
              className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={runTask}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{isAr ? 'تنفيذ التوليد الآن' : 'Generate Now'}</span>
          </button>

          {taskError && (
            <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
              {taskError}
            </div>
          )}

          {output && (
            <div className="rounded-lg bg-[#F4F7FB] dark:bg-[#18253D] p-4 space-y-2">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(output);
                    onToast('success', isAr ? 'تم النسخ.' : 'Copied.');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4F9E] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> {isAr ? 'نسخ' : 'Copy'}
                </button>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:text-slate-100">{output}</p>
            </div>
          )}
        </div>

        {/* Product-Aware Assistant Chat */}
        <div className="lg:col-span-5 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 flex flex-col h-[520px]">
          <h2 className="font-display text-base font-bold pb-3 border-b border-[#DCE4EE] dark:border-[#23324D]">
            {isAr ? 'مساعد شركة جنة الحارث الذكي' : 'Company Smart Assistant'}
          </h2>
          <div className="flex-1 overflow-y-auto py-3 space-y-3">
            {chatMessages.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-8 leading-relaxed">
                {isAr
                  ? 'اسأل عن أي منتج في المخزون، الأسعار، الفروع الثلاثة، أو اطلب تجهيز رد سريع لزبون على WhatsApp.'
                  : 'Ask about inventory items, pricing, branches, or customer reply drafts.'}
              </div>
            ) : (
              chatMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#0B4F9E] text-white ms-8'
                      : 'bg-[#EDF2F8] dark:bg-[#18253D] text-slate-800 dark:text-slate-100 me-8'
                  }`}
                >
                  {m.text}
                </div>
              ))
            )}
            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{isAr ? 'جاري التحليل والرد...' : 'Thinking...'}</span>
              </div>
            )}
          </div>
          <form onSubmit={sendChat} className="pt-3 border-t border-[#DCE4EE] dark:border-[#23324D] flex items-center gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={isAr ? 'اكتب سؤالك هنا...' : 'Ask a question...'}
              className="flex-1 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] p-2.5 text-white cursor-pointer disabled:opacity-60"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
