import { useRef, useState } from 'react';
import { AudioLines, Download, FileAudio, Loader2, Mic, Sparkles, Upload, Volume2 } from 'lucide-react';
import type { StudioProject } from '../../types/studio';

interface VoiceSoundLabViewProps {
  activeProject: StudioProject;
  onUpdateProject: (project: StudioProject) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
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
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

function synthSfx(kind: 'whoosh' | 'impact' | 'chime' | 'click' | 'hum'): Blob {
  const sr = 24000;
  const dur = kind === 'click' ? 0.14 : kind === 'hum' ? 1.8 : 0.85;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const p = i / len;
    if (kind === 'whoosh') {
      const env = Math.sin(p * Math.PI);
      out[i] = (Math.random() * 2 - 1) * env * Math.sin(t * 240 + p * 800) * 0.45;
    } else if (kind === 'impact') {
      const freq = 130 * Math.exp(-t * 5.2);
      out[i] = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 4.2) * 0.8;
    } else if (kind === 'chime') {
      out[i] =
        (Math.sin(2 * Math.PI * 523.25 * t) + 0.6 * Math.sin(2 * Math.PI * 783.99 * t) + 0.4 * Math.sin(2 * Math.PI * 1046.5 * t)) *
        Math.exp(-t * 3.5) *
        0.3;
    } else if (kind === 'click') {
      out[i] = Math.sin(2 * Math.PI * 1400 * t) * Math.exp(-t * 45) * 0.6;
    } else {
      out[i] = (Math.sin(2 * Math.PI * 62 * t) + 0.35 * Math.sin(2 * Math.PI * 124 * t)) * Math.sin(p * Math.PI) * 0.32;
    }
  }
  return encodeWav(out, sr);
}

export function VoiceSoundLabView({ activeProject, onUpdateProject, onNotify }: VoiceSoundLabViewProps) {
  const [script, setScript] = useState(
    activeProject.clips.map((c) => c.narration).filter(Boolean).join(' ') ||
      'إذا تدور على مضخة ماء أصلية وتتحمّل الشغل الثقيل، الحل يم شركة جنة الحارث في بغداد. توصيل مجاني داخل بغداد... خابرنا هسه على 07713213240.'
  );
  const [voice, setVoice] = useState('Kore');
  const [dialect, setDialect] = useState<'iraqi' | 'msa'>('iraqi');
  const [mood, setMood] = useState<'commercial' | 'luxury' | 'documentary' | 'friendly'>('commercial');
  const [generating, setGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string>(activeProject.voiceoverDataUrl || '');

  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [cues, setCues] = useState<Array<{ index: number; startSec: number; endSec: number; text: string }>>([]);
  const [rmsReport, setRmsReport] = useState<string>('');
  const sfxAudioRef = useRef<HTMLAudioElement>(null);

  const generateTts = async () => {
    if (!script.trim() || generating) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: script, voice, dialect, mood }),
      });
      const data = (await res.json()) as { audioDataUrl?: string; error?: string };
      if (!res.ok || !data.audioDataUrl) throw new Error(data.error || 'تعذر توليد التعليق الصوتي.');
      setAudioUrl(data.audioDataUrl);
      onNotify('تم توليد التعليق الصوتي العراقي WAV بنجاح!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل توليد الصوت.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const speakBrowserOffline = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('متصفحك لا يدعم Web Speech API.', 'error');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(script);
    utter.lang = dialect === 'iraqi' ? 'ar-IQ' : 'ar-SA';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
    onNotify('تم التشغيل عبر صوت المتصفح المجاني (بدون مفتاح / أوفلاين).', 'info');
  };

  const attachToProject = () => {
    if (!audioUrl) return;
    onUpdateProject({ ...activeProject, voiceoverDataUrl: audioUrl, updatedAt: new Date().toISOString() });
    onNotify('تم ربط التعليق الصوتي بالمشروع النشط في محرر هوليوود.', 'success');
  };

  const playOrDownloadSfx = (kind: 'whoosh' | 'impact' | 'chime' | 'click' | 'hum', dl = false) => {
    const blob = synthSfx(kind);
    const url = URL.createObjectURL(blob);
    if (dl) {
      const a = document.createElement('a');
      a.href = url;
      a.download = `sfx_${kind}.wav`;
      a.click();
      onNotify(`تم تنزيل مؤثر ${kind}.wav`, 'success');
    } else if (sfxAudioRef.current) {
      sfxAudioRef.current.src = url;
      void sfxAudioRef.current.play();
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTranscribing(true);
    try {
      const arr = await file.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(arr.slice(0));
      const ch = decoded.getChannelData(0);
      let sumSq = 0;
      let silentSamples = 0;
      for (let i = 0; i < ch.length; i++) {
        sumSq += ch[i] * ch[i];
        if (Math.abs(ch[i]) < 0.015) silentSamples++;
      }
      const rms = Math.sqrt(sumSq / ch.length);
      const silencePct = Math.round((silentSamples / ch.length) * 100);
      setRmsReport(`المدة: ${decoded.duration.toFixed(1)}s · RMS: ${rms.toFixed(3)} · نسبة الصمت: ${silencePct}%`);
      void ctx.close();

      const base64 = await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.readAsDataURL(file);
      });
      const res = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64, mimeType: file.type || 'audio/wav' }),
      });
      const data = (await res.json()) as {
        text?: string;
        cues?: Array<{ index: number; startSec: number; endSec: number; text: string }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'تعذر تفريغ الملف الصوتي.');
      setTranscript(data.text || '');
      setCues(data.cues || []);
      onNotify('تم تفريغ الصوت وتحليل الصمت بنجاح!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تحليل أو تفريغ الصوت.', 'error');
    } finally {
      setTranscribing(false);
      e.target.value = '';
    }
  };

  const applyCuesAsSubtitles = () => {
    if (!cues.length) return;
    const nextClips = activeProject.clips.map((c, idx) => ({ ...c, subtitle: cues[idx]?.text || c.subtitle }));
    onUpdateProject({ ...activeProject, clips: nextClips, updatedAt: new Date().toISOString() });
    onNotify('تم تطبيق الترجمة التلقائية على مشاهد المشروع.', 'success');
  };

  return (
    <div className="space-y-6 animate-view">
      <audio ref={sfxAudioRef} className="hidden" />

      <div className="studio-panel space-y-4 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--studio-text)]">مختبر الصوت العراقي — AI Voice & Sound Lab</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                توليد تعليق صوتي WAV عبر Gemini TTS + نطق مجاني أوفلاين (Web Speech) + مولد مؤثرات + تفريغ تلقائي لترجمة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={speakBrowserOffline}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-semibold text-emerald-400 hover:border-emerald-500/40"
          >
            <Volume2 className="h-4 w-4" />
            <span>معاينة أوفلاين (بدون مفتاح)</span>
          </button>
        </div>

        <textarea
          rows={4}
          value={script}
          onChange={(e) => setScript(e.target.value)}
          className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-4 py-3 text-sm text-[var(--studio-text)]"
          placeholder="اكتب نص التعليق الصوتي بالعراقي أو الفصحى..."
        />

        <div className="grid gap-3 sm:grid-cols-4">
          <select value={dialect} onChange={(e) => setDialect(e.target.value as 'iraqi' | 'msa')} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs text-[var(--studio-text)]">
            <option value="iraqi">لهجة عراقية بغدادية</option>
            <option value="msa">عربية فصحى</option>
          </select>
          <select value={voice} onChange={(e) => setVoice(e.target.value)} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs text-[var(--studio-text)]">
            <option value="Kore">Kore (تجاري متوازن)</option>
            <option value="Charon">Charon (فخم عميق)</option>
            <option value="Puck">Puck (سريع وحيوي)</option>
            <option value="Fenrir">Fenrir (قوي صناعي)</option>
            <option value="Zephyr">Zephyr (هادئ ودافئ)</option>
          </select>
          <select value={mood} onChange={(e) => setMood(e.target.value as typeof mood)} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs text-[var(--studio-text)]">
            <option value="commercial">أسلوب إعلاني تجاري</option>
            <option value="luxury">أسلوب فاخر وسينمائي</option>
            <option value="documentary">أسلوب وثائقي رصين</option>
            <option value="friendly">أسلوب بغدادي قريب</option>
          </select>
          <button
            type="button"
            onClick={() => void generateTts()}
            disabled={generating || !script.trim()}
            className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-45"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{generating ? 'جارٍ التوليد...' : 'توليد الصوت WAV'}</span>
          </button>
        </div>

        {audioUrl && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
            <audio controls src={audioUrl} className="h-9 flex-1 min-w-[220px]" />
            <button type="button" onClick={attachToProject} className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500">
              ربط بالمشروع النشط
            </button>
            <a href={audioUrl} download="jannah_voiceover.wav" className="flex items-center gap-1 rounded-lg border border-[var(--studio-border)] px-3 py-2 text-xs text-[var(--studio-text)]">
              <Download className="h-3.5 w-3.5" />
              <span>تنزيل WAV</span>
            </a>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="studio-panel space-y-4 rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-blue-400" />
            <h3 className="text-sm font-bold text-[var(--studio-text)]">مولد المؤثرات الصوتية المحلي (WebAudio SFX — بدون مفتاح)</h3>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[
              { id: 'whoosh' as const, label: 'Whoosh (انتقال سينمائي)' },
              { id: 'impact' as const, label: 'Impact (ضربة افتتاحية)' },
              { id: 'chime' as const, label: 'Reveal Chime (ظهور الشعار)' },
              { id: 'click' as const, label: 'UI Click (نقرة رقمية)' },
              { id: 'hum' as const, label: 'Industrial Hum (خلفية مصنع)' },
            ].map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2.5">
                <button type="button" onClick={() => playOrDownloadSfx(s.id, false)} className="text-xs font-medium text-[var(--studio-text)] hover:text-blue-400">
                  ▶ {s.label}
                </button>
                <button type="button" onClick={() => playOrDownloadSfx(s.id, true)} className="text-emerald-400 hover:text-emerald-300" title="تنزيل WAV">
                  <Download className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="studio-panel space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileAudio className="h-5 w-5 text-emerald-400" />
              <h3 className="text-sm font-bold text-[var(--studio-text)]">تفريغ الصوت لترجمة تلقائية وتحليل الصمت</h3>
            </div>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500">
              {transcribing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              <span>{transcribing ? 'جارٍ التحليل...' : 'رفع صوت'}</span>
              <input type="file" accept="audio/*" className="hidden" onChange={(e) => void handleAudioUpload(e)} />
            </label>
          </div>
          {rmsReport && (
            <div className="rounded-lg border border-blue-500/25 bg-blue-950/20 px-3 py-2 text-xs font-mono-tech text-blue-300">
              <AudioLines className="ml-1 inline h-3.5 w-3.5" />
              {rmsReport}
            </div>
          )}
          {transcript ? (
            <div className="space-y-2.5">
              <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs leading-relaxed text-[var(--studio-text)]">
                {transcript}
              </div>
              <button type="button" onClick={applyCuesAsSubtitles} className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500">
                تطبيق الجمل كترجمة (Subtitles) على المشروع
              </button>
            </div>
          ) : (
            <p className="text-xs text-[var(--studio-muted)]">
              ارفع أي ملف MP3 أو WAV لتحليل نسبة الصمت وشدة الصوت RMS، وتفريغ الكلام تلقائياً إلى ترجمات جاهزة عبر Gemini Transcribe.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
