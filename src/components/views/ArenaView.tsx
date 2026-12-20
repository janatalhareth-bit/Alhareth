import React, { useState } from 'react';
import {
  Swords,
  Sparkles,
  Trophy,
  Copy,
  Check,
  Loader2,
  Send,
  StickyNote,
  RefreshCw,
} from 'lucide-react';
import type { StudioDatabase, StudioNote } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onAddNote: (note: StudioNote) => void;
  onNavigate: (section: StudioDatabase['settings']['favoriteSections'] extends (infer T)[] | undefined ? T : never) => void;
  onNotify: (msg: string) => void;
}

interface ArenaSlot {
  id: string;
  label: string;
  model: string;
  provider: 'pollinations';
  accent: string;
  status: 'idle' | 'loading' | 'done' | 'error';
  text: string;
  ms?: number;
}

const INITIAL_SLOTS: ArenaSlot[] = [
  {
    id: 'openai',
    label: 'OpenAI (Pollinations — مجاني)',
    model: 'openai',
    provider: 'pollinations',
    accent: 'border-blue-500/40',
    status: 'idle',
    text: '',
  },
  {
    id: 'mistral',
    label: 'Mistral (Pollinations — مجاني)',
    model: 'mistral',
    provider: 'pollinations',
    accent: 'border-emerald-500/40',
    status: 'idle',
    text: '',
  },
  {
    id: 'llama',
    label: 'Llama (Pollinations — مجاني)',
    model: 'llama',
    provider: 'pollinations',
    accent: 'border-amber-500/40',
    status: 'idle',
    text: '',
  },
];

const QUICK_PROMPTS = [
  'اكتب إعلان فيسبوك قصير ومقنع بلهجة عراقية بغدادية لمضخة حريق HLEM الأصلية مع توصيل مجاني داخل بغداد.',
  'أعطني 3 أفكار فيديو ريلز (15 ثانية) لعرض غطاسات Turksan Pompa التركية للمشاريع والمنازل.',
  'رد احترافي ولطيف باللهجة العراقية على زبون يقول: السعر غالي شوية، أريد خصم للكمية.',
];

export const ArenaView: React.FC<Props> = ({ db, onAddNote, onNavigate, onNotify }) => {
  const [prompt, setPrompt] = useState(QUICK_PROMPTS[0]);
  const [slots, setSlots] = useState<ArenaSlot[]>(INITIAL_SLOTS);
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const runArena = async () => {
    if (!prompt.trim()) {
      onNotify('اكتب السؤال أو الفكرة أولاً.');
      return;
    }
    setWinnerId(null);
    setSlots((prev) => prev.map((s) => ({ ...s, status: 'loading', text: '', ms: undefined })));

    await Promise.all(
      INITIAL_SLOTS.map(async (slot) => {
        const started = performance.now();
        try {
          const res = await fetch('/api/ai/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              provider: slot.provider,
              pollinationsModel: slot.model,
              prompt: prompt.trim(),
            }),
          });
          const data = (await res.json()) as { text?: string; error?: string };
          const ms = Math.round(performance.now() - started);
          if (!res.ok || !data.text) {
            setSlots((prev) =>
              prev.map((s) =>
                s.id === slot.id
                  ? { ...s, status: 'error', text: data.error || 'تعذر الحصول على رد من هذا النموذج.', ms }
                  : s
              )
            );
            return;
          }
          setSlots((prev) =>
            prev.map((s) => (s.id === slot.id ? { ...s, status: 'done', text: data.text ?? '', ms } : s))
          );
        } catch {
          setSlots((prev) =>
            prev.map((s) =>
              s.id === slot.id ? { ...s, status: 'error', text: 'تعذر الاتصال بالخادم.' } : s
            )
          );
        }
      })
    );
    onNotify('انتهت جولة المقارنة! اختر أفضل إجابة.');
  };

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
    onNotify('تم نسخ الرد!');
  };

  const saveAsNote = (slot: ArenaSlot) => {
    const note: StudioNote = {
      id: `note-arena-${Date.now()}`,
      title: `فائز المقارنة (${slot.model})`,
      content: `السؤال:\n${prompt}\n\nالرد:\n${slot.text}`,
      category: 'idea',
      color: 'emerald',
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onAddNote(note);
    onNotify('تم حفظ الإجابة داخل تبويب الملاحظات!');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-1">
              <Swords className="w-4 h-4" />
              <span>حلبة الذكاء الاصطناعي — 3 نماذج مجانية بدون مفتاح جنباً إلى جنب</span>
            </div>
            <h2 className="text-xl font-black text-white">قارن الإجابات واختر الأقوى لشركة {db.settings.companyNameAr}</h2>
          </div>
          <button
            onClick={runArena}
            disabled={slots.some((s) => s.status === 'loading')}
            className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shrink-0"
          >
            {slots.some((s) => s.status === 'loading') ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            شغّل الـ 3 نماذج معاً
          </button>
        </div>

        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="اكتب فكرتك أو سؤالك هنا لمقارنة 3 نماذج بنفس اللحظة..."
          className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white"
        />

        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((qp, idx) => (
            <button
              key={idx}
              onClick={() => setPrompt(qp)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-300 transition"
            >
              قالب {idx + 1}: {qp.slice(0, 42)}...
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {slots.map((slot) => {
          const isWinner = winnerId === slot.id;
          return (
            <div
              key={slot.id}
              className={`studio-panel p-5 flex flex-col gap-3 border transition ${
                isWinner ? 'border-emerald-500 ring-1 ring-emerald-500/40' : slot.accent
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  {isWinner && <Trophy className="w-4 h-4 text-amber-400" />}
                  {slot.label}
                </div>
                {slot.ms !== undefined && (
                  <span className="text-[10px] font-mono-tech text-slate-400">{(slot.ms / 1000).toFixed(1)}s</span>
                )}
              </div>

              <div className="min-h-[260px] flex-1 rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                {slot.status === 'idle' && (
                  <span className="text-slate-500">اضغط «شغّل الـ 3 نماذج معاً» لبدء المقارنة...</span>
                )}
                {slot.status === 'loading' && (
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-blue-400">
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>جاري التوليد...</span>
                  </div>
                )}
                {(slot.status === 'done' || slot.status === 'error') && (
                  <span className={slot.status === 'error' ? 'text-rose-400' : ''}>{slot.text}</span>
                )}
              </div>

              {slot.status === 'done' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setWinnerId(slot.id);
                      onNotify(`تم اختيار ${slot.model} كأفضل إجابة!`);
                    }}
                    className={`flex-1 py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 ${
                      isWinner
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 hover:bg-emerald-600/20 text-slate-200 border border-slate-700'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    {isWinner ? 'الفائز!' : 'اختيار كفائز'}
                  </button>
                  <button
                    onClick={() => copyText(slot.id, slot.text)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1"
                  >
                    {copiedId === slot.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    نسخ
                  </button>
                  <button
                    onClick={() => saveAsNote(slot)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1"
                    title="حفظ كملاحظة"
                  >
                    <StickyNote className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      void copyText(slot.id, slot.text);
                      onNavigate('social');
                    }}
                    className="px-3 py-2 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 text-[11px] font-bold flex items-center gap-1"
                    title="نسخ والانتقال للنشر"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          onClick={() => {
            setSlots(INITIAL_SLOTS);
            setWinnerId(null);
          }}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-400 hover:text-white flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          تصفير الحلبة
        </button>
      </div>
    </div>
  );
};
