import { useState } from 'react';
import { Bot, Copy, Globe, Languages, Loader2, Search, Send, Sparkles } from 'lucide-react';
import { AI_ASSISTANTS_LIST } from '../../data/studioDefaults';
import type { StudioDatabase, StudioSection } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onNavigate: (section: StudioSection, payload?: string) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function AiAssistantsView({ db, onNavigate, onNotify }: Props) {
  const [selectedId, setSelectedId] = useState<string>(AI_ASSISTANTS_LIST[0].id);
  const [input, setInput] = useState<string>(AI_ASSISTANTS_LIST[0].starter);
  const [output, setOutput] = useState('');
  const [usedProvider, setUsedProvider] = useState('');
  const [loading, setLoading] = useState(false);

  // Keyless Translator (MyMemory)
  const [transText, setTransText] = useState('');
  const [transDir, setTransDir] = useState<'ar-en' | 'en-ar'>('ar-en');
  const [transOut, setTransOut] = useState('');
  const [transLoading, setTransLoading] = useState(false);

  // Keyless DuckDuckGo Instant Answer
  const [ddgQuery, setDdgQuery] = useState('centrifugal pump');
  const [ddgResult, setDdgResult] = useState<{ title: string; extract: string; url?: string } | null>(null);
  const [ddgLoading, setDdgLoading] = useState(false);

  const active = AI_ASSISTANTS_LIST.find((a) => a.id === selectedId) || AI_ASSISTANTS_LIST[0];

  const runAssistant = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setOutput('');
    try {
      const prompt = `${active.systemPrompt}\n\nطلب المستخدم:\n${input.trim()}`;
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
      const data = (await res.json()) as { text?: string; provider?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'تعذر تشغيل المساعد');
      setOutput(data.text || '');
      setUsedProvider(data.provider || db.settings.preferredProvider);
      onNotify(`أنجز "${active.name}" المطلوب!`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل الاتصال بالمساعد', 'error');
    } finally {
      setLoading(false);
    }
  };

  const runTranslate = async () => {
    if (!transText.trim()) return;
    setTransLoading(true);
    try {
      const [from, to] = transDir.split('-');
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: transText.trim(), from, to }),
      });
      const data = (await res.json()) as { translatedText?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'فشلت الترجمة');
      setTransOut(data.translatedText || '');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطأ في الترجمة المجانية', 'error');
    } finally {
      setTransLoading(false);
    }
  };

  const runDdg = async () => {
    if (!ddgQuery.trim()) return;
    setDdgLoading(true);
    try {
      const res = await fetch('/api/ai/ddg-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: ddgQuery.trim() }),
      });
      const data = (await res.json()) as { title: string; extract: string; url?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'تعذر البحث');
      setDdgResult(data);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل البحث في DuckDuckGo', 'error');
    } finally {
      setDdgLoading(false);
    }
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    onNotify('تم نسخ النص!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-black text-[var(--studio-text)]">فريق المساعدين الأذكياء المتخصصين (×8) + أدوات بدون مفتاح</h2>
          <p className="text-xs text-[var(--studio-muted)]">
            اختر المساعد المناسب لمهمتك — مع ترجمة MyMemory وبحث DuckDuckGo الفوري مجاناً بدون API Key.
          </p>
        </div>
      </div>

      {/* 8 Assistants Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {AI_ASSISTANTS_LIST.map((ast) => {
          const isActive = ast.id === selectedId;
          return (
            <button
              key={ast.id}
              type="button"
              onClick={() => { setSelectedId(ast.id); setInput(ast.starter); setOutput(''); }}
              className={`rounded-2xl border p-4 text-start transition ${
                isActive
                  ? 'border-blue-500 bg-blue-600/15 shadow-md'
                  : 'border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-blue-500/40'
              }`}
            >
              <div className={`inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${ast.accent} text-white mb-2`}>
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="text-xs font-black text-[var(--studio-text)]">{ast.name}</div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--studio-muted)] line-clamp-2">{ast.role}</p>
            </button>
          );
        })}
      </div>

      {/* Active Assistant Workspace */}
      <div className="studio-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-blue-400">{active.name}</h3>
            <p className="text-[11px] text-[var(--studio-muted)]">{active.role}</p>
          </div>
          {usedProvider && (
            <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-emerald-400">
              {usedProvider}
            </span>
          )}
        </div>
        <textarea
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-text)]"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void runAssistant()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-5 py-2.5 text-xs font-black text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            تنفيذ الطلب الآن
          </button>
          {output && (
            <>
              <button type="button" onClick={() => void copy(output)} className="inline-flex items-center gap-1 rounded-xl border border-[var(--studio-border)] px-3.5 py-2 text-xs font-bold text-[var(--studio-text)]"><Copy className="h-3.5 w-3.5" /> نسخ الإجابة</button>
              <button type="button" onClick={() => onNavigate('one-click', output.slice(0, 350))} className="inline-flex items-center gap-1 rounded-xl bg-blue-600/20 px-3.5 py-2 text-xs font-bold text-blue-400">إرسال لإنتاج الفيديو</button>
            </>
          )}
        </div>
        {output && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 whitespace-pre-line text-xs leading-relaxed text-[var(--studio-text)]">
            {output}
          </div>
        )}
      </div>

      {/* Extra Keyless Tools: MyMemory Translate + DuckDuckGo Instant */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]"><Languages className="h-4 w-4 text-emerald-400" /> مترجم MyMemory الفوري (بدون مفتاح)</h3>
            <select value={transDir} onChange={(e) => setTransDir(e.target.value as 'ar-en' | 'en-ar')} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1 text-[11px] text-[var(--studio-text)]">
              <option value="ar-en">عربي ← إنجليزي</option>
              <option value="en-ar">إنجليزي ← عربي</option>
            </select>
          </div>
          <textarea rows={2} value={transText} onChange={(e) => setTransText(e.target.value)} placeholder="اكتب وصف منتج أو برومبت للترجمة..." className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5 text-xs text-[var(--studio-text)]" />
          <button type="button" disabled={transLoading} onClick={() => void runTranslate()} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60">
            {transLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />} ترجمة مجانية
          </button>
          {transOut && (
            <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-text)] flex items-start justify-between gap-2">
              <span dir={transDir === 'ar-en' ? 'ltr' : 'rtl'}>{transOut}</span>
              <button type="button" onClick={() => void copy(transOut)} className="shrink-0 text-blue-400"><Copy className="h-3.5 w-3.5" /></button>
            </div>
          )}
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]"><Globe className="h-4 w-4 text-blue-400" /> بحث DuckDuckGo الفوري (بدون مفتاح)</h3>
          <div className="flex gap-2">
            <input value={ddgQuery} onChange={(e) => setDdgQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void runDdg(); }} dir="ltr" className="flex-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]" />
            <button type="button" disabled={ddgLoading} onClick={() => void runDdg()} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60">
              {ddgLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />} بحث
            </button>
          </div>
          {ddgResult && (
            <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 space-y-1.5 text-xs">
              <div className="font-black text-blue-400">{ddgResult.title}</div>
              <p className="text-[var(--studio-text)] leading-relaxed">{ddgResult.extract}</p>
              {ddgResult.url && (
                <a href={ddgResult.url} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-emerald-400 hover:underline">المصدر ←</a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
