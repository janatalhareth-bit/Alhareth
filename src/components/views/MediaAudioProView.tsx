import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Play,
  Volume2,
  Download,
  Sparkles,
  Printer,
  Copy,
  Check,
  Wand2,
  Waves,
  Clapperboard,
} from 'lucide-react';
import type { StudioDatabase, StudioProject } from '../../types/studio';
import { STUDIO_ASSETS } from '../../data/studioDefaults';

interface Props {
  db: StudioDatabase;
  activeProject: StudioProject;
  onUpdateProject: (patch: Partial<StudioProject>) => void;
  onNotify: (msg: string) => void;
}

type SfxId = 'whoosh' | 'impact' | 'click' | 'shine' | 'pop' | 'pump-pulse';

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

function generateSfxSamples(id: SfxId, sampleRate = 44100): Float32Array {
  const durMap: Record<SfxId, number> = {
    whoosh: 0.7,
    impact: 0.9,
    click: 0.08,
    shine: 1.0,
    pop: 0.16,
    'pump-pulse': 1.4,
  };
  const len = Math.floor(durMap[id] * sampleRate);
  const out = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    const p = i / len;
    if (id === 'whoosh') {
      const env = Math.sin(p * Math.PI) ** 1.4;
      const noise = Math.random() * 2 - 1;
      const sweep = Math.sin(2 * Math.PI * (140 + p * 680) * t);
      out[i] = (noise * 0.45 + sweep * 0.2) * env * 0.7;
    } else if (id === 'impact') {
      const env = Math.exp(-t * 5.2);
      const freq = 140 * Math.exp(-t * 5) + 38;
      out[i] = (Math.sin(2 * Math.PI * freq * t) * 0.8 + (Math.random() * 2 - 1) * 0.25 * Math.exp(-t * 14)) * env;
    } else if (id === 'click') {
      const env = Math.exp(-t * 70);
      out[i] = (Math.sin(2 * Math.PI * 1900 * t) + Math.sin(2 * Math.PI * 950 * t) * 0.4) * env * 0.6;
    } else if (id === 'shine') {
      const env = Math.sin(p * Math.PI) * Math.exp(-t * 1.4);
      out[i] =
        (Math.sin(2 * Math.PI * 880 * t) * 0.3 +
          Math.sin(2 * Math.PI * 1318.5 * t) * 0.28 +
          Math.sin(2 * Math.PI * 1760 * t) * 0.22) *
        env;
    } else if (id === 'pop') {
      const env = Math.exp(-t * 28);
      const freq = 260 + p * 520;
      out[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.75;
    } else {
      const beat = Math.sin(2 * Math.PI * 3.5 * t) > 0 ? 1 : 0.3;
      const env = Math.sin(p * Math.PI);
      out[i] = Math.sin(2 * Math.PI * 64 * t) * 0.45 * beat * env;
    }
  }
  return out;
}

const SFX_LIST: { id: SfxId; name: string; desc: string }[] = [
  { id: 'whoosh', name: 'Whoosh سينمائي', desc: 'لانتقالات المشاهد السريعة في الريلز وتيك توك' },
  { id: 'impact', name: 'Impact ضرب قوي', desc: 'لإظهار السعر أو اسم المضخة بلحظة مفاجئة' },
  { id: 'click', name: 'Click تقني', desc: 'للمواصفات الرقمية وعرض المواصفات الفنية' },
  { id: 'shine', name: 'Shine لمعة فخمة', desc: 'للختم الأصلي وشعار شركة جنة الحارث' },
  { id: 'pop', name: 'Pop خفيف', desc: 'لظهور النصوص أو الأيقونات على الشاشة' },
  { id: 'pump-pulse', name: 'Pump Pulse صناعي', desc: 'نبض خفيف لإعلانات المضخات والمنظومات' },
];

export const MediaAudioProView: React.FC<Props> = ({ db, activeProject, onUpdateProject, onNotify }) => {
  const [tab, setTab] = useState<'mic' | 'sfx' | 'prompt' | 'shotlist'>('mic');

  // Mic Recorder
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string>(activeProject.voiceoverDataUrl || '');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Prompt Enhancer
  const [rawIdea, setRawIdea] = useState('مضخة مياه صناعية زرقاء قوية داخل ورشة حديثة مع إضاءة سينمائية');
  const [stylePreset, setStylePreset] = useState<'commercial' | 'luxury' | 'industrial' | 'reels'>('commercial');
  const [enhancedEn, setEnhancedEn] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setRecordedUrl(reader.result);
            onUpdateProject({ voiceoverDataUrl: reader.result });
            onNotify('تم حفظ التسجيل الصوتي مباشرة داخل المشروع النشط!');
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = mr;
      mr.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      onNotify('تعذر الوصول إلى الميكروفون — تأكد من منح صلاحية التسجيل للمتصفح.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const playSfx = (id: SfxId) => {
    const samples = generateSfxSamples(id);
    const wav = encodeWav(samples, 44100);
    const url = URL.createObjectURL(wav);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    audio.play().catch(() => {});
  };

  const downloadSfx = (id: SfxId) => {
    const samples = generateSfxSamples(id);
    const wav = encodeWav(samples, 44100);
    const url = URL.createObjectURL(wav);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jannah-sfx-${id}.wav`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify(`تم تنزيل المؤثر الصوتي ${id}.wav بنجاح!`);
  };

  const enhancePrompt = () => {
    const styleMap = {
      commercial:
        'ultra-sharp commercial product photography, studio three-point lighting, subtle blue and emerald rim lights, dark obsidian floor reflection, shot on Sony FX6 50mm f/1.8, crisp metallic texture, zero distortion, 8k',
      luxury:
        'luxury flagship industrial showcase, dramatic volumetric haze, warm gold and deep sapphire rim light, slow cinematic dolly push-in, glossy reflective basalt pedestal, high-contrast editorial look, ARRI Alexa Mini LF',
      industrial:
        'heavy-duty industrial engineering documentary frame, clean factory environment, authentic water droplets and steel details, natural directional skylight, realistic depth of field, documentary realism, ultra detailed',
      reels:
        'vertical 9:16 social media hero frame, punchy high-contrast lighting, dynamic motion energy, vibrant cyan and cobalt accents, clean negative space at top and bottom for Arabic typography, crisp modern ad style',
    };
    const out = `${rawIdea.trim()} — ${styleMap[stylePreset]}, brand showcase for JANAT AL-HARITH CO Baghdad, clean composition, no garbled text, no watermark`;
    setEnhancedEn(out);
    onNotify('تم تحسين البرومبت السينمائي بالذكاء المحلي!');
  };

  const copyPrompt = async () => {
    if (!enhancedEn) return;
    await navigator.clipboard.writeText(enhancedEn);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    onNotify('تم نسخ البرومبت المحسّن!');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-1">
            <Waves className="w-4 h-4" />
            <span>صوتيات ومؤثرات وبرومبت بدون مفتاح • محلي 100%</span>
          </div>
          <h2 className="text-xl font-black text-white">
            مسجل مايك مباشر • مؤثرات WAV سينمائية • مُحسّن برومبت • قائمة لقطات PDF
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'mic', label: 'مسجل المايك', icon: Mic },
              { id: 'sfx', label: 'مكتبة مؤثرات WAV', icon: Volume2 },
              { id: 'prompt', label: 'مُحسّن البرومبت', icon: Sparkles },
              { id: 'shotlist', label: 'قائمة اللقطات PDF', icon: Clapperboard },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                  tab === t.id
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: LIVE MIC */}
      {tab === 'mic' && (
        <div className="studio-panel p-6 max-w-[700px] mx-auto text-center space-y-5">
          <div
            className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center border-2 transition ${
              recording
                ? 'bg-rose-600/20 border-rose-500 animate-pulse'
                : 'bg-slate-900 border-slate-700'
            }`}
          >
            <Mic className={`w-10 h-10 ${recording ? 'text-rose-400' : 'text-blue-400'}`} />
          </div>
          <div>
            <div className="text-3xl font-black font-mono-tech text-white">
              {String(Math.floor(seconds / 60)).padStart(2, '0')}:
              {String(seconds % 60).padStart(2, '0')}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              سجّل تعليقك الصوتي مباشرة بصوتك — يُربط تلقائياً بالمشروع النشط: {activeProject.title}
            </p>
          </div>
          <div className="flex justify-center gap-3">
            {!recording ? (
              <button
                onClick={startRecording}
                className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold flex items-center gap-2"
              >
                <Mic className="w-4 h-4" />
                ابدأ التسجيل الآن
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold flex items-center gap-2 border border-rose-500"
              >
                <Square className="w-4 h-4 text-rose-400" />
                إيقاف وحفظ في المشروع
              </button>
            )}
          </div>
          {recordedUrl && (
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="text-xs font-bold text-emerald-400">التعليق الصوتي المحفوظ حالياً في المشروع:</div>
              <audio controls src={recordedUrl} className="w-full" />
              <div className="flex justify-center gap-2">
                <a
                  href={recordedUrl}
                  download={`jannah-voiceover-${activeProject.id}.webm`}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  تنزيل التسجيل
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SFX WAV PACK */}
      {tab === 'sfx' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {SFX_LIST.map((sfx) => (
            <div key={sfx.id} className="studio-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-black text-white">{sfx.name}</div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                  WAV 44.1kHz
                </span>
              </div>
              <p className="text-xs text-slate-400">{sfx.desc}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => playSfx(sfx.id)}
                  className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  تشغيل
                </button>
                <button
                  onClick={() => downloadSfx(sfx.id)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  تنزيل WAV
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: PROMPT ENHANCER */}
      {tab === 'prompt' && (
        <div className="studio-panel p-6 max-w-[820px] mx-auto space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-blue-400" />
            حوّل فكرتك البسيطة إلى برومبت سينمائي احترافي (يعمل فوراً بدون إنترنت)
          </h3>
          <textarea
            rows={3}
            value={rawIdea}
            onChange={(e) => setRawIdea(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white"
            placeholder="اكتب وصف المشهد بالعربي أو الإنجليزي..."
          />
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'commercial', label: 'إعلان تجاري' },
                { id: 'luxury', label: 'فخامة سينمائية' },
                { id: 'industrial', label: 'توثيقي صناعي' },
                { id: 'reels', label: 'ريلز وتيك توك 9:16' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => setStylePreset(s.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  stylePreset === s.id
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button
            onClick={enhancePrompt}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            تحسين البرومبت الآن
          </button>
          {enhancedEn && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-700 space-y-3">
              <div className="text-xs text-slate-200 font-mono-tech leading-relaxed dir-ltr text-left">
                {enhancedEn}
              </div>
              <button
                onClick={copyPrompt}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'تم النسخ!' : 'نسخ البرومبت'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SHOT LIST PDF */}
      {tab === 'shotlist' && (
        <div className="space-y-4">
          <div className="studio-panel p-4 flex items-center justify-between no-print">
            <div className="text-xs text-slate-300">
              قائمة لقطات التصوير للمشروع النشط: <strong className="text-white">{activeProject.title}</strong> ({activeProject.clips.length} لقطة)
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              طباعة قائمة اللقطات PDF
            </button>
          </div>
          <div className="print-sheet bg-white text-slate-900 rounded-2xl p-8 max-w-[820px] mx-auto shadow-xl">
            <div className="flex items-center justify-between border-b-2 border-blue-900 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <img src={db.settings.logoUrl || STUDIO_ASSETS.logoOfficial} alt="Logo" className="w-14 h-14 object-contain" />
                <div>
                  <h3 className="text-lg font-black text-blue-950">قائمة اللقطات (Shot List) — {activeProject.title}</h3>
                  <p className="text-xs text-slate-600">المقاس: {activeProject.aspectRatio} • {activeProject.fps}fps • {activeProject.clips.length} مشاهد</p>
                </div>
              </div>
              <span className="text-xs font-mono-tech text-slate-500">{new Date().toLocaleDateString('ar-IQ')}</span>
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-blue-950 text-white">
                  <th className="p-2 border border-blue-950 w-10">#</th>
                  <th className="p-2 border border-blue-950 text-right">اللقطة</th>
                  <th className="p-2 border border-blue-950">المدة</th>
                  <th className="p-2 border border-blue-950">حركة الكاميرا</th>
                  <th className="p-2 border border-blue-950 text-right">النص / التعليق</th>
                </tr>
              </thead>
              <tbody>
                {activeProject.clips.map((c, idx) => (
                  <tr key={c.id} className="even:bg-slate-50">
                    <td className="p-2 border border-slate-300 text-center font-bold">{idx + 1}</td>
                    <td className="p-2 border border-slate-300 font-bold">{c.title}</td>
                    <td className="p-2 border border-slate-300 text-center font-mono-tech">{c.durationSec}s</td>
                    <td className="p-2 border border-slate-300 text-center">{c.cameraMove}</td>
                    <td className="p-2 border border-slate-300">{c.subtitle || c.narration || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-6 text-[10px] text-slate-500 text-center">
              {db.settings.companyNameAr} • {db.settings.phone} • تطوير: {db.settings.developerName} {db.settings.developerHandle}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
