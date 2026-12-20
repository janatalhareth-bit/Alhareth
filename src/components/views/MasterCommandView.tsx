import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Clapperboard,
  FileSpreadsheet,
  Film,
  Loader2,
  Mic,
  MicOff,
  MonitorPlay,
  PackagePlus,
  Send,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  DEVELOPER_CREDIT,
  OFFICIAL_BRAND_LOGOS,
  POLLINATIONS_TEXT_MODELS,
  STUDIO_ASSETS,
} from '../../data/studioDefaults';
import type {
  AiProviderId,
  CommandChatMessage,
  StudioDatabase,
  StudioProject,
  StudioSection,
} from '../../types/studio';

interface MasterCommandViewProps {
  db: StudioDatabase;
  activeProject: StudioProject;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNavigate: (section: StudioSection, payload?: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const QUICK_IRAQI_PROMPTS = [
  'أريد أسوي إعلان سينمائي لمضخات جنة الحارث باللهجة العراقية ومدته 20 ثانية',
  'سويلي خطة محتوى لـ 5 أيام عن مضخات الغاطسات ومنظومات الحريق ومضخات الزفت والدهن',
  'أريد أكتب تعليق صوتي عراقي يشرح الوكالات والتوصيل المجاني داخل بغداد',
  'شلون أسوي عرض سعر أو فاتورة للزبون مع PDF و Excel و QR Code؟',
  'افحص مشروعي الحالي وگلي شنو الناقص قبل ما أصدر الفيديو',
  'يا مزود ذكاء اصطناعي بدون مفتاح أو محلي يشتغل مضبوط على RAM 8GB؟',
];

export function MasterCommandView({
  db,
  activeProject,
  onUpdateDb,
  onNavigate,
  onNotify,
}: MasterCommandViewProps) {
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState<AiProviderId>(db.settings.preferredProvider || 'auto-free');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const toggleDictation = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      onNotify('متصفحك لا يدعم الإملاء الصوتي المباشر (جرّب Google Chrome أو Microsoft Edge).', 'info');
      return;
    }
    const rec = new SR();
    rec.lang = 'ar-IQ';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const txt = ev.results?.[0]?.[0]?.transcript || '';
      if (txt) setInput((prev) => `${prev ? `${prev} ` : ''}${txt}`);
    };
    rec.onerror = () => {
      setListening(false);
      onNotify('تعذر التقاط الصوت — تأكد من السماح بالمايكروفون.', 'error');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
    onNotify('تكلم الآن باللهجة العراقية...', 'info');
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [db.chatHistory.length, loading]);

  const sendMessage = async (textOverride?: string) => {
    const promptText = (textOverride ?? input).trim();
    if (!promptText || loading) return;

    const userMsg: CommandChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text: promptText,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...db.chatHistory, userMsg];
    onUpdateDb((prev) => ({ ...prev, chatHistory: nextHistory }));
    if (!textOverride) setInput('');
    setLoading(true);

    const totalDur = activeProject.clips.reduce((acc, c) => acc + c.durationSec, 0);
    const studioContext = `المشروع النشط: ${activeProject.title}
الأبعاد: ${activeProject.aspectRatio} | عدد المشاهد: ${activeProject.clips.length} | المدة: ${totalDur.toFixed(1)} ثانية
التعليق الصوتي WAV: ${activeProject.voiceoverDataUrl ? 'موجود' : 'غير مضاف'} | الموسيقى: ${activeProject.musicTrackName || 'غير مضافة'}
الفواتير وعروض الأسعار المحفوظة: ${db.quotations.length}
الملف الشخصي للجهاز: RAM ${db.settings.ramProfileGb}GB`;

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
          lmStudioBaseUrl: db.settings.lmStudioBaseUrl,
          lmStudioModel: db.settings.lmStudioModel,
          janBaseUrl: db.settings.janBaseUrl,
          janModel: db.settings.janModel,
          llamaCppBaseUrl: db.settings.llamaCppBaseUrl,
          koboldBaseUrl: db.settings.koboldBaseUrl,
          openRouterModel: db.settings.openRouterModel,
          pollinationsModel: db.settings.pollinationsModel,
          studioContext,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        error?: string;
        model?: string;
        actionSuggestions?: CommandChatMessage['actionSuggestions'];
      };
      if (!res.ok) throw new Error(data.error || 'تعذر الاتصال بالمساعد الذكي.');

      const assistantMsg: CommandChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        text: data.text || 'وصلتني الفكرة، خل ننفذها سوية!',
        provider: `${provider}${data.model ? ` · ${data.model}` : ''}`,
        actionSuggestions: data.actionSuggestions || [],
        timestamp: new Date().toISOString(),
      };
      onUpdateDb((prev) => ({ ...prev, chatHistory: [...prev.chatHistory, assistantMsg] }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال.';
      onNotify(msg, 'error');
      const errMsg: CommandChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: 'assistant',
        text: `صار خلل بالاتصال بالمزود (${provider}): ${msg}\nتقدر تجرب Pollinations (بدون مفتاح) أو Gemini أو تختبر المزودات المحلية من مركز الإضافات.`,
        provider: 'system',
        actionSuggestions: [{ label: 'فتح مركز المزودات والإضافات', targetSection: 'plugins' }],
        timestamp: new Date().toISOString(),
      };
      onUpdateDb((prev) => ({ ...prev, chatHistory: [...prev.chatHistory, errMsg] }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-10rem)] flex-col gap-4 lg:flex-row animate-view">
      {/* Main Command Chat */}
      <div className="studio-panel flex flex-1 flex-col overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-border)] bg-[var(--studio-elevated)]/40 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/30 to-emerald-500/25 text-blue-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[var(--studio-text)]">
                غرفة القيادة الإبداعية — Master Command
              </h2>
              <p className="text-[11px] text-[var(--studio-muted)]">
                تحكّم بكل أدوات الاستوديو باللهجة العراقية · تطوير <span className="font-mono-tech text-emerald-400">{DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={provider}
              onChange={(e) => {
                const next = e.target.value as AiProviderId;
                setProvider(next);
                onUpdateDb((p) => ({ ...p, settings: { ...p.settings, preferredProvider: next } }));
              }}
              className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--studio-text)]"
            >
              <optgroup label="مجاني ذكي بدون مفتاح (موصى به)">
                <option value="auto-free">Auto-Free ذكي تلقائي (الأكثر استقراراً)</option>
                <option value="pollinations">Pollinations AI (بدون مفتاح!)</option>
              </optgroup>
              <optgroup label="سحابي افتراضي (مع مفتاح)">
                <option value="gemini">Gemini Cloud (الأذكى للعراقية)</option>
                <option value="groq">Groq Cloud (سريع جداً)</option>
                <option value="openrouter">OpenRouter (:free)</option>
                <option value="deepseek">DeepSeek V3</option>
                <option value="mistral">Mistral AI</option>
                <option value="together">Together AI</option>
              </optgroup>
              <optgroup label="محلي أوفلاين (Local)">
                <option value="ollama">Ollama ({db.settings.ollamaModel})</option>
                <option value="lmstudio">LM Studio</option>
                <option value="jan">Jan.ai</option>
                <option value="llamacpp">llama.cpp Server</option>
                <option value="koboldcpp">KoboldCpp</option>
              </optgroup>
            </select>
            {(provider === 'pollinations' || provider === 'auto-free') && (
              <select
                value={db.settings.pollinationsModel}
                onChange={(e) =>
                  onUpdateDb((p) => ({ ...p, settings: { ...p.settings, pollinationsModel: e.target.value } }))
                }
                className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300"
                title="نموذج Pollinations المجاني"
              >
                {POLLINATIONS_TEXT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onUpdateDb((p) => ({ ...p, chatHistory: [] }))}
              disabled={db.chatHistory.length === 0}
              className="flex items-center gap-1 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-xs text-[var(--studio-muted)] hover:text-rose-400 disabled:opacity-35"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Messages / Official Showcase Hero */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {db.chatHistory.length === 0 ? (
            <div className="mx-auto max-w-3xl space-y-5">
              {/* Official Attached Showcase Banner */}
              <div className="overflow-hidden rounded-2xl border border-blue-500/25 bg-white shadow-xl">
                <img
                  src={STUDIO_ASSETS.banner}
                  alt="شركة جنة الحارث — مضخات وماطورات ومنظومات الحريق"
                  className="w-full h-auto max-h-56 object-contain"
                />
              </div>

              {/* All 6 Crisp Official Individual Partner Logos */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {OFFICIAL_BRAND_LOGOS.map((lg) => (
                  <div
                    key={lg.id}
                    className="flex h-14 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm transition hover:scale-105"
                    title={lg.name}
                  >
                    <img src={lg.url} alt={lg.name} className="max-h-full max-w-full object-contain" />
                  </div>
                ))}
              </div>

              <div className="text-center space-y-1.5">
                <h3 className="text-xl font-extrabold text-[var(--studio-text)]">
                  هلا بيك باستوديو جنة الحارث ULTRA
                </h3>
                <p className="text-xs leading-relaxed text-[var(--studio-muted)]">
                  احجي وياي بالعراقي أو الفصحى — أصمم لك إعلانات وفيديوهات ومنشورات وعروض أسعار PDF & Excel، وأربطك بمزودات مجانية بدون مفتاح ومحلية أوفلاين.
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {QUICK_IRAQI_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]/70 px-4 py-3 text-right text-xs leading-relaxed text-[var(--studio-text)] transition hover:border-blue-500/60 hover:bg-[var(--studio-elevated)]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            db.chatHistory.map((msg) => (
              <div key={msg.id} className="flex gap-3">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    msg.role === 'user' ? 'bg-emerald-600/20 text-emerald-400' : 'bg-blue-600/20 text-blue-400'
                  }`}
                >
                  {msg.role === 'user' ? <span className="text-[11px] font-bold">أنت</span> : <Bot className="h-4 w-4" />}
                </div>
                <div
                  className={`max-w-3xl space-y-3 rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'border border-emerald-500/30 bg-emerald-950/30 text-[var(--studio-text)]'
                      : 'border border-[var(--studio-border)] bg-[var(--studio-elevated)] text-[var(--studio-text)]'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                  {msg.actionSuggestions && msg.actionSuggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.actionSuggestions.map((act, idx) => (
                        <button
                          key={`${act.targetSection}-${idx}`}
                          type="button"
                          onClick={() => onNavigate(act.targetSection, act.promptPayload)}
                          className="flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-blue-600 to-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
                        >
                          <span>{act.label}</span>
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  )}
                  {msg.provider && <div className="font-mono-tech text-[10px] text-[var(--studio-muted)]">{msg.provider}</div>}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
              <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-4 py-2.5 text-xs text-[var(--studio-muted)]">
                جارٍ التفكير عبر {provider}...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="border-t border-[var(--studio-border)] bg-[var(--studio-elevated)]/40 p-4"
        >
          <div className="flex items-end gap-2.5">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              rows={2}
              placeholder="اكتب طلبك بالعراقي... مثلاً: سويلي إعلان سينمائي أو عرض سعر مع PDF و Excel"
              className="flex-1 resize-none rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-4 py-2.5 text-sm text-[var(--studio-text)] placeholder:text-[var(--studio-muted)] focus:border-blue-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={toggleDictation}
              className={`flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-xl border transition ${
                listening
                  ? 'border-rose-500 bg-rose-600 text-white animate-pulse'
                  : 'border-[var(--studio-border)] bg-[var(--studio-bg)] text-emerald-400 hover:border-emerald-500/60'
              }`}
              title="إملاء صوتي عراقي مباشر (بدون مفتاح API)"
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-[54px] items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-5 text-sm font-bold text-white shadow-lg hover:opacity-95 disabled:opacity-45"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>إرسال</span>
            </button>
          </div>
        </form>
      </div>

      {/* Right Rail: Active Project + Fast Launch */}
      <div className="flex w-full flex-col gap-4 lg:w-76 shrink-0">
        <div className="studio-panel space-y-3 rounded-2xl p-4">
          <h3 className="text-xs font-extrabold text-[var(--studio-text)]">المشروع النشط</h3>
          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 space-y-2">
            <div className="text-xs font-bold text-blue-400">{activeProject.title}</div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--studio-muted)]">
              <div>المشاهد: <strong className="font-mono-tech text-[var(--studio-text)]">{activeProject.clips.length}</strong></div>
              <div>الأبعاد: <strong className="font-mono-tech text-[var(--studio-text)]">{activeProject.aspectRatio}</strong></div>
              <div>المدة: <strong className="font-mono-tech text-[var(--studio-text)]">{activeProject.clips.reduce((a, c) => a + c.durationSec, 0).toFixed(1)}s</strong></div>
              <div>الفواتير: <strong className="font-mono-tech text-emerald-400">{db.quotations.length}</strong></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onNavigate('one-click')} className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-500">
              <Wand2 className="h-3.5 w-3.5" />
              <span>إنتاج فوري</span>
            </button>
            <button type="button" onClick={() => onNavigate('editor')} className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-bold text-[var(--studio-text)]">
              <Film className="h-3.5 w-3.5 text-emerald-400" />
              <span>المحرر</span>
            </button>
          </div>
        </div>

        <div className="studio-panel space-y-2 rounded-2xl p-4">
          <h3 className="text-xs font-extrabold text-[var(--studio-text)]">أدوات سريعة</h3>
          {[
            { label: 'مكتبة المنتجات (إضافة من صورة AI)', target: 'product-library' as StudioSection, icon: PackagePlus },
            { label: 'الفواتير وعروض الأسعار PDF/Excel/PNG', target: 'quotations' as StudioSection, icon: FileSpreadsheet },
            { label: 'وضع العرض السينمائي لشاشة المحل', target: 'presentation' as StudioSection, icon: MonitorPlay },
            { label: 'المخرج السينمائي (Storyboard)', target: 'director' as StudioSection, icon: Clapperboard },
            { label: 'مختبر الصوت العراقي', target: 'voice-lab' as StudioSection, icon: Mic },
            { label: 'المزودات (بدون مفتاح / محلي)', target: 'plugins' as StudioSection, icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => onNavigate(item.target)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]/70 px-3 py-2.5 text-xs font-semibold text-[var(--studio-text)] transition hover:border-emerald-500/50"
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-emerald-400" />
                  {item.label}
                </span>
                <ArrowLeft className="h-3.5 w-3.5 text-[var(--studio-muted)]" />
              </button>
            );
          })}
        </div>

        <div className="studio-panel rounded-2xl p-4 space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--studio-muted)]">Developer</div>
          <div className="font-mono-tech text-sm font-extrabold text-blue-400">{DEVELOPER_CREDIT.name}</div>
          <div className="font-mono-tech text-xs text-emerald-400">{DEVELOPER_CREDIT.handle}</div>
        </div>
      </div>
    </div>
  );
}
