import React, { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { FREE_AI_PROVIDERS, type FreeAiProviderItem } from '../../data/defaults';
import type { BusinessDatabase, Language } from '../../types/business';

export const FreeAiProvidersView: React.FC<{ db: BusinessDatabase; lang: Language }> = ({ db, lang }) => {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<string>('all');
  const [status, setStatus] = useState<{ geminiConfigured: boolean; huggingfaceConfigured: boolean } | null>(null);
  const [ollamaOk, setOllamaOk] = useState<boolean | null>(null);

  const checkLive = async () => {
    try {
      const r = await fetch('/api/ai/status');
      setStatus(await r.json());
    } catch {
      setStatus(null);
    }
    try {
      const r2 = await fetch('/api/ai/test-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'ollama', ollamaBaseUrl: db.settings.ollamaBaseUrl }),
      });
      const d2 = await r2.json();
      setOllamaOk(Boolean(d2.ok));
    } catch {
      setOllamaOk(false);
    }
  };

  useEffect(() => {
    void checkLive();
  }, []);

  const categories = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All' },
    { id: 'local', labelAr: 'محلي', labelEn: 'Local' },
    { id: 'chat', labelAr: 'محادثة', labelEn: 'Chat' },
    { id: 'image', labelAr: 'صور', labelEn: 'Image' },
    { id: 'audio', labelAr: 'صوت', labelEn: 'Audio' },
    { id: 'video', labelAr: 'فيديو', labelEn: 'Video' },
    { id: 'coding', labelAr: 'برمجة', labelEn: 'Coding' },
  ];

  const items = FREE_AI_PROVIDERS.filter((p) => filter === 'all' || p.category === filter);

  const getConnectionLabel = (item: FreeAiProviderItem) => {
    if (item.connectionType === 'gemini') {
      return status?.geminiConfigured
        ? { text: isAr ? 'متصل بالخادم' : 'Configured', cls: 'text-[#0F8A5F]' }
        : { text: isAr ? 'مفتاح غير مضبوط' : 'Not configured', cls: 'text-amber-600' };
    }
    if (item.connectionType === 'huggingface') {
      return status?.huggingfaceConfigured
        ? { text: isAr ? 'متصل (HF_TOKEN)' : 'Configured', cls: 'text-[#0F8A5F]' }
        : { text: isAr ? 'اختياري (غير مضبوط)' : 'Optional (Unset)', cls: 'text-slate-500' };
    }
    if (item.connectionType === 'ollama') {
      if (ollamaOk === null) return { text: isAr ? 'جاري الفحص...' : 'Checking...', cls: 'text-slate-500' };
      return ollamaOk
        ? { text: isAr ? 'Ollama يعمل محلياً' : 'Running locally', cls: 'text-[#0F8A5F]' }
        : { text: isAr ? 'غير متصل محلياً' : 'Offline locally', cls: 'text-slate-500' };
    }
    return { text: isAr ? 'تثبيت خارجي / رابط' : 'External Setup', cls: 'text-[#0B4F9E] dark:text-[#60A5FA]' };
  };

  return (
    <div className="space-y-5 animate-view">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            FREE AI PROVIDERS
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? 'دليل المزودات المحلية ومفتوحة المصدر وخطط API المجانية مع حدود الاستخدام الحقيقية'
              : 'Local, open-source & free-tier AI providers with honest usage limits and setup guides'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void checkLive()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3.5 py-2 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{isAr ? 'تحديث حالة الاتصال' : 'Refresh Status'}</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilter(c.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
              filter === c.id
                ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                : 'bg-white dark:bg-[#111B2E] border-[#DCE4EE] dark:border-[#23324D] text-slate-700 dark:text-slate-300'
            }`}
          >
            {isAr ? c.labelAr : c.labelEn}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const st = getConnectionLabel(item);
          return (
            <div key={item.id} className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">{item.name}</h3>
                  <span className={`text-[11px] font-semibold whitespace-nowrap ${st.cls}`}>{st.text}</span>
                </div>
                <p className="text-xs text-slate-500">
                  {item.category.toUpperCase()} · {item.runtimeMode}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong>{isAr ? 'حدود الاستخدام والشروط:' : 'Limits & Terms:'}</strong>{' '}
                  {isAr ? item.limitsNoteAr : item.limitsNoteEn}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <strong>{isAr ? 'طريقة الإعداد:' : 'Setup:'}</strong>{' '}
                  {isAr ? item.setupAr : item.setupEn}
                </p>
              </div>
              <div className="pt-2 border-t border-[#DCE4EE] dark:border-[#23324D] flex justify-end">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4F9E] dark:text-[#60A5FA] hover:underline"
                >
                  <span>{isAr ? 'المصدر الرسمي' : 'Official Source'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
