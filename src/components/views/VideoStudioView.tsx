import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Film,
  Loader2,
  Mic,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { BRAND_ASSETS } from '../../data/defaults';
import { downloadDataUrl, uid } from '../../lib/format';
import type { BusinessDatabase, Language, VideoProject, VideoScene } from '../../types/business';

interface VideoStudioViewProps {
  db: BusinessDatabase;
  lang: Language;
  onUpdateDb: (updater: (prev: BusinessDatabase) => BusinessDatabase, log?: { action: string; entityType: string; details: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const VIDEO_TYPES = [
  'إعلانات سينمائية',
  'إعلانات المنتجات',
  'فيديوهات TikTok',
  'Instagram Reels',
  'YouTube Shorts',
  'فيديوهات تعريفية بالشركة',
  'فيديوهات تعليمية',
  'فيديوهات مقارنة المنتجات',
  'فيديوهات عروض الأسعار',
];

export const VideoStudioView: React.FC<VideoStudioViewProps> = ({ db, lang, onUpdateDb, onToast }) => {
  const isAr = lang === 'ar';
  const [idea, setIdea] = useState('إعلان احترافي لمضخات الماء الإيرانية والتركية الأصلية مع ضمان الفحص والتشغيل وتوصيل مجاني داخل بغداد');
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('مضخة غاطسة ستانلس ستيل');
  const [specs, setSpecs] = useState('أصلية بضمان الفحص في ورشة جنة الحارث وتوصيل مجاني داخل بغداد');
  const [durationSec, setDurationSec] = useState(24);
  const [videoType, setVideoType] = useState(VIDEO_TYPES[1]);
  const [dialect, setDialect] = useState<'iraqi' | 'msa'>('iraqi');
  const [voiceName, setVoiceName] = useState('Kore');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1'>('9:16');
  const [productImage, setProductImage] = useState<string>(BRAND_ASSETS.submersible);
  const [showLogo, setShowLogo] = useState(true);
  const [showContact, setShowContact] = useState(true);

  const [scenes, setScenes] = useState<VideoScene[]>([
    {
      id: 'sc-1',
      title: 'الافتتاحية',
      narration: 'تدور على مضخة أصلية وتتحمل شغل بغداد الصيف كله؟',
      subtitle: 'مضخات أصلية من شركة جنة الحارث',
      durationSec: 5,
      imageUrl: BRAND_ASSETS.centrifugal,
      motion: 'zoom-in',
    },
    {
      id: 'sc-2',
      title: 'مواصفات المنتج',
      narration: 'مضخات إيرانية وتركية ومنظومات حريق مفحوصة بورشتنا بأعلى دقة.',
      subtitle: 'فحص وتشغيل بضمان الورشة · 07713213240',
      durationSec: 5,
      imageUrl: BRAND_ASSETS.submersible,
      motion: 'pan-left',
    },
  ]);

  const [audioDataUrl, setAudioDataUrl] = useState<string>('');
  const [scriptLoading, setScriptLoading] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const canvasSize = aspectRatio === '16:9' ? { w: 1280, h: 720 } : aspectRatio === '1:1' ? { w: 720, h: 720 } : { w: 720, h: 1280 };

  const loadImage = (src: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  // Render single frame onto preview canvas
  const drawFrame = async (scene: VideoScene, localProgress: number, logoImg: HTMLImageElement | null, sceneImg: HTMLImageElement | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = canvasSize;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#072C5C');
    grad.addColorStop(1, '#0B1220');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Draw scene image with smooth Ken Burns motion
    if (sceneImg) {
      let scale = 1.0;
      let tx = 0;
      if (scene.motion === 'zoom-in') scale = 1.0 + localProgress * 0.14;
      else if (scene.motion === 'zoom-out') scale = 1.14 - localProgress * 0.14;
      else if (scene.motion === 'pan-left') {
        scale = 1.12;
        tx = (0.5 - localProgress) * 40;
      } else if (scene.motion === 'pan-right') {
        scale = 1.12;
        tx = (localProgress - 0.5) * 40;
      }

      const imgRatio = sceneImg.width / sceneImg.height;
      const boxW = w * 0.88;
      const boxH = h * 0.56;
      const boxRatio = boxW / boxH;
      let drawW = boxW;
      let drawH = boxH;
      if (imgRatio > boxRatio) {
        drawH = boxW / imgRatio;
      } else {
        drawW = boxH * imgRatio;
      }
      ctx.save();
      ctx.translate(w / 2 + tx, h * 0.44);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-drawW / 2 - 12, -drawH / 2 - 12, drawW + 24, drawH + 24, 18);
      ctx.fill();
      ctx.drawImage(sceneImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    // Bottom contrast scrim
    const scrim = ctx.createLinearGradient(0, h * 0.68, 0, h);
    scrim.addColorStop(0, 'rgba(7,16,32,0)');
    scrim.addColorStop(1, 'rgba(7,16,32,0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    // Company top bar logo
    if (showLogo) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.roundRect(w - 260, 28, 232, 62, 12);
      ctx.fill();
      if (logoImg) {
        ctx.drawImage(logoImg, w - 86, 36, 46, 46);
      }
      ctx.fillStyle = '#0B4F9E';
      ctx.font = 'bold 22px Cairo, Tajawal, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(db.settings.nameAr, w - 98, 66);
    }

    // Title tag
    ctx.fillStyle = '#10B981';
    ctx.font = 'bold 24px Cairo, Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(scene.title || productName, w / 2, h * 0.78);

    // Subtitle text (wrapped)
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${aspectRatio === '16:9' ? 34 : 30}px Cairo, Tajawal, sans-serif`;
    const words = (scene.subtitle || scene.narration || '').split(' ');
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > w - 100) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    lines.slice(0, 2).forEach((ln, idx) => {
      ctx.fillText(ln, w / 2, h * 0.84 + idx * 44);
    });

    // Contact bar
    if (showContact) {
      ctx.fillStyle = '#0F8A5F';
      ctx.fillRect(0, h - 54, w, 54);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px Cairo, IBM Plex Mono, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${db.settings.phone}  ·  توصيل مجاني داخل بغداد`, w / 2, h - 19);
    }
  };

  useEffect(() => {
    let active = true;
    const renderFirst = async () => {
      const logo = await loadImage(db.settings.logoUrl);
      const firstScene = scenes[0];
      if (!firstScene || !active) return;
      const scImg = await loadImage(firstScene.imageUrl || productImage);
      await drawFrame(firstScene, 0.25, logo, scImg);
    };
    void renderFirst();
    return () => {
      active = false;
    };
  }, [scenes, aspectRatio, showLogo, showContact, productImage, db.settings.logoUrl, db.settings.nameAr, db.settings.phone]);

  const generateScriptAndScenes = async () => {
    setScriptLoading(true);
    try {
      const resp = await fetch('/api/ai/video-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea,
          productName,
          specs,
          durationSec,
          videoType,
          dialect,
          style: videoType,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      const mapped: VideoScene[] = (data.scenes || []).map((s: Partial<VideoScene>, idx: number) => ({
        id: uid('sc'),
        title: s.title || `مشهد ${idx + 1}`,
        narration: s.narration || '',
        subtitle: s.subtitle || s.narration || '',
        durationSec: Math.max(3, Math.min(15, Number(s.durationSec) || 5)),
        imageUrl: idx === 0 ? productImage : [BRAND_ASSETS.centrifugal, BRAND_ASSETS.submersible, BRAND_ASSETS.fireSystem, BRAND_ASSETS.electricMotor][idx % 4],
        motion: (['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'static'].includes(String(s.motion)) ? s.motion : 'zoom-in') as VideoScene['motion'],
      }));
      if (mapped.length > 0) setScenes(mapped);
      onToast('success', isAr ? `تم توليد السيناريو وتقسيمه إلى ${mapped.length} مشاهد.` : `Generated ${mapped.length} scenes.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Script generation failed.');
    } finally {
      setScriptLoading(false);
    }
  };

  const generateVoiceover = async () => {
    const fullText = scenes.map((s) => s.narration).filter(Boolean).join('. ');
    if (!fullText.trim()) {
      onToast('error', isAr ? 'لا يوجد نص تعليق صوتي في المشاهد.' : 'No narration text.');
      return;
    }
    setTtsLoading(true);
    try {
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: fullText, voice: voiceName, dialect }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setAudioDataUrl(data.audioDataUrl);
      onToast('success', isAr ? 'تم توليد التعليق الصوتي الحقيقي (WAV).' : 'Real WAV voiceover generated.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'TTS failed.');
    } finally {
      setTtsLoading(false);
    }
  };

  const renderAndExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || scenes.length === 0) return;
    if (typeof MediaRecorder === 'undefined') {
      onToast('error', isAr ? 'المتصفح لا يدعم MediaRecorder لتصدير الفيديو.' : 'Browser does not support MediaRecorder.');
      return;
    }
    setRendering(true);
    setRenderProgress(0);
    setExportedVideoUrl('');

    try {
      const logoImg = await loadImage(db.settings.logoUrl);
      const sceneImgs = await Promise.all(scenes.map((s) => loadImage(s.imageUrl || productImage)));

      const stream = canvas.captureStream(24);
      let audioCtx: AudioContext | null = null;
      let audioEl: HTMLAudioElement | null = null;

      if (audioDataUrl) {
        try {
          audioEl = new Audio(audioDataUrl);
          audioCtx = new AudioContext();
          const source = audioCtx.createMediaElementSource(audioEl);
          const dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
          source.connect(audioCtx.destination);
          dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
          await audioEl.play();
        } catch {
          // continue silent video if autoplay restricted
        }
      }

      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime || 'video/webm' }));
      });

      recorder.start();
      const totalDurationMs = scenes.reduce((s, sc) => s + sc.durationSec * 1000, 0);
      let elapsedMs = 0;

      for (let i = 0; i < scenes.length; i++) {
        const sc = scenes[i];
        const scMs = Math.max(1500, sc.durationSec * 1000);
        const start = performance.now();
        while (true) {
          const now = performance.now();
          const localMs = now - start;
          const p = Math.min(1, localMs / scMs);
          await drawFrame(sc, p, logoImg, sceneImgs[i]);
          setRenderProgress(Math.min(99, Math.round(((elapsedMs + localMs) / totalDurationMs) * 100)));
          if (localMs >= scMs) break;
          await new Promise((r) => setTimeout(r, 40));
        }
        elapsedMs += scMs;
      }

      recorder.stop();
      if (audioEl) {
        audioEl.pause();
      }
      if (audioCtx) {
        await audioCtx.close();
      }

      const blob = await done;
      const url = URL.createObjectURL(blob);
      setExportedVideoUrl(url);
      setRenderProgress(100);

      // Save project metadata in IndexedDB
      const project: VideoProject = {
        id: uid('vid'),
        title: productName || idea.slice(0, 40),
        idea,
        productId: productId || undefined,
        productName,
        specs,
        videoType,
        dialect,
        voiceName,
        musicStyle: 'Corporate',
        aspectRatio,
        scenes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      onUpdateDb(
        (prev) => ({ ...prev, videoProjects: [project, ...prev.videoProjects.slice(0, 19)] }),
        { action: 'تصدير فيديو إعلاني', entityType: 'video', details: `${project.title} (${scenes.length} مشاهد)` }
      );
      onToast('success', isAr ? 'تم إنتاج وتجهيز الفيديو للتحميل.' : 'Video rendered and ready to download.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Render failed.');
    } finally {
      setRendering(false);
    }
  };

  const ffmpegCommand = `ffmpeg -y -i jannah-ad.webm -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart jannah-ad.mp4`;

  return (
    <div className="space-y-5 animate-view">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          {isAr ? 'استوديو صناعة الفيديوهات (AI Video Studio)' : 'AI Video Studio'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isAr
            ? 'تحويل الفكرة إلى سيناريو ومشاهد · تعليق صوتي عراقي/فصحى WAV · مونتاج وتصدير فيديو فعلي + أمر FFmpeg MP4'
            : 'Script → Storyboard → Iraqi/Arabic WAV Voiceover → Real Video Render & FFmpeg MP4 Command'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Controls & Scene Editor */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-3">
            <h2 className="font-display text-base font-bold">{isAr ? '1. مدخلات الإعلان والسيناريو' : '1. Ad Inputs'}</h2>
            <textarea
              rows={2}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder={isAr ? 'فكرة الفيديو...' : 'Video idea...'}
              className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={productId}
                onChange={(e) => {
                  const id = e.target.value;
                  setProductId(id);
                  const prod = db.products.find((p) => p.id === id);
                  if (prod) {
                    setProductName(prod.nameAr);
                    setSpecs(prod.specsAr);
                    setProductImage(prod.imageUrl);
                  }
                }}
                className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs"
              >
                <option value="">{isAr ? 'اختر منتجاً من المخزون (اختياري)' : 'Pick inventory product'}</option>
                {db.products.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}
              </select>
              <input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder={isAr ? 'اسم المنتج' : 'Product name'} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs" />
              <select value={videoType} onChange={(e) => setVideoType(e.target.value)} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs">
                {VIDEO_TYPES.map((vt) => <option key={vt} value={vt}>{vt}</option>)}
              </select>
              <select value={dialect} onChange={(e) => setDialect(e.target.value as 'iraqi' | 'msa')} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs">
                <option value="iraqi">{isAr ? 'اللهجة العراقية' : 'Iraqi Dialect'}</option>
                <option value="msa">{isAr ? 'العربية الفصحى' : 'Modern Standard Arabic'}</option>
              </select>
              <select value={voiceName} onChange={(e) => setVoiceName(e.target.value)} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs">
                {['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].map((v) => <option key={v} value={v}>Voice: {v}</option>)}
              </select>
              <div className="flex items-center gap-2">
                <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16' | '1:1')} className="flex-1 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-2 text-xs font-num">
                  <option value="9:16">9:16 (Reels/TikTok)</option>
                  <option value="16:9">16:9 (YouTube)</option>
                  <option value="1:1">1:1 (Square)</option>
                </select>
                <input type="number" min={10} max={90} value={durationSec} onChange={(e) => setDurationSec(Number(e.target.value))} className="w-20 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-2 text-xs font-num" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} />
                <span>{isAr ? 'شعار الشركة' : 'Company Logo'}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={showContact} onChange={(e) => setShowContact(e.target.checked)} />
                <span>{isAr ? 'شريط التواصل (07713213240)' : 'Contact Footer'}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={generateScriptAndScenes}
                disabled={scriptLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {scriptLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{isAr ? 'توليد السيناريو والمشاهد' : 'Generate Script & Scenes'}</span>
              </button>
              <button
                type="button"
                onClick={generateVoiceover}
                disabled={ttsLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {ttsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                <span>{isAr ? 'توليد التعليق الصوتي (WAV)' : 'Generate Voiceover (WAV)'}</span>
              </button>
            </div>

            {audioDataUrl && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <audio ref={audioRef} controls src={audioDataUrl} className="h-9 flex-1 min-w-[200px]" />
                <button
                  type="button"
                  onClick={() => downloadDataUrl(audioDataUrl, 'jannah-voiceover.wav')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> WAV
                </button>
              </div>
            )}
          </div>

          {/* Manual Scene Editor */}
          <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">{isAr ? '2. محرر المشاهد' : '2. Scene Editor'}</h2>
              <button
                type="button"
                onClick={() =>
                  setScenes((prev) => [
                    ...prev,
                    { id: uid('sc'), title: `مشهد ${prev.length + 1}`, narration: '', subtitle: '', durationSec: 4, imageUrl: productImage, motion: 'zoom-in' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4F9E] cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {isAr ? 'إضافة مشهد' : 'Add Scene'}
              </button>
            </div>
            <div className="space-y-3">
              {scenes.map((sc, idx) => (
                <div key={sc.id} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-num text-xs font-bold text-[#0B4F9E]">0{idx + 1}</span>
                    <input value={sc.title} onChange={(e) => setScenes((prev) => prev.map((x) => (x.id === sc.id ? { ...x, title: e.target.value } : x)))} className="flex-1 rounded border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1 text-xs font-semibold" />
                    <input type="number" min={2} max={15} value={sc.durationSec} onChange={(e) => setScenes((prev) => prev.map((x) => (x.id === sc.id ? { ...x, durationSec: Number(e.target.value) } : x)))} className="w-16 rounded border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1 text-xs font-num" />
                    <select value={sc.motion} onChange={(e) => setScenes((prev) => prev.map((x) => (x.id === sc.id ? { ...x, motion: e.target.value as VideoScene['motion'] } : x)))} className="rounded border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1 text-xs">
                      <option value="zoom-in">Zoom In</option>
                      <option value="zoom-out">Zoom Out</option>
                      <option value="pan-left">Pan Left</option>
                      <option value="pan-right">Pan Right</option>
                      <option value="static">Static</option>
                    </select>
                    <button type="button" onClick={() => setScenes((prev) => prev.filter((x) => x.id !== sc.id))} className="text-red-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <input placeholder={isAr ? 'التعليق الصوتي (للنطق)' : 'Narration text'} value={sc.narration} onChange={(e) => setScenes((prev) => prev.map((x) => (x.id === sc.id ? { ...x, narration: e.target.value } : x)))} className="w-full rounded border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1 text-xs" />
                  <div className="flex items-center gap-2">
                    <input placeholder={isAr ? 'الترجمة المعروضة على الشاشة' : 'On-screen subtitle'} value={sc.subtitle} onChange={(e) => setScenes((prev) => prev.map((x) => (x.id === sc.id ? { ...x, subtitle: e.target.value } : x)))} className="flex-1 rounded border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1 text-xs" />
                    <label className="inline-flex items-center gap-1 rounded border border-[#DCE4EE] dark:border-[#23324D] px-2 py-1 text-[11px] cursor-pointer whitespace-nowrap">
                      <Upload className="w-3 h-3" /> {isAr ? 'صورة' : 'Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setScenes((prev) => prev.map((x) => (x.id === sc.id ? { ...x, imageUrl: reader.result as string } : x)));
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Preview & Export */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-3">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Film className="w-4 h-4 text-[#0B4F9E]" />
              <span>{isAr ? '3. المعاينة والتصدير الفعلي' : '3. Preview & Real Export'}</span>
            </h2>
            <div className="rounded-lg overflow-hidden bg-slate-950 flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={canvasSize.w}
                height={canvasSize.h}
                className="max-h-[440px] w-auto h-auto object-contain"
              />
            </div>

            <button
              type="button"
              onClick={renderAndExportVideo}
              disabled={rendering || scenes.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] disabled:opacity-60 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              {rendering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>{rendering ? `${isAr ? 'جاري المونتاج والتصدير' : 'Rendering'} ${renderProgress}%` : (isAr ? 'إنتاج وتصدير الفيديو الآن' : 'Render & Export Video')}</span>
            </button>

            {exportedVideoUrl && (
              <div className="space-y-2 pt-2 border-t border-[#DCE4EE] dark:border-[#23324D]">
                <video controls src={exportedVideoUrl} className="w-full rounded-lg max-h-[260px]" />
                <a
                  href={exportedVideoUrl}
                  download={`jannah-ad-${Date.now()}.webm`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] py-2 text-xs font-semibold text-white"
                >
                  <Download className="w-4 h-4" />
                  <span>{isAr ? 'تحميل ملف الفيديو (.webm)' : 'Download Video (.webm)'}</span>
                </a>
              </div>
            )}

            {/* FFmpeg Local MP4 Conversion */}
            <div className="rounded-lg bg-[#F4F7FB] dark:bg-[#18253D] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200">{isAr ? 'أمر FFmpeg للتحويل المحلي إلى MP4:' : 'FFmpeg MP4 Conversion Command:'}</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(ffmpegCommand);
                    onToast('success', isAr ? 'تم نسخ أمر FFmpeg.' : 'Copied FFmpeg command.');
                  }}
                  className="inline-flex items-center gap-1 text-[#0B4F9E] font-semibold cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> {isAr ? 'نسخ' : 'Copy'}
                </button>
              </div>
              <code className="block font-num text-[10px] break-all text-slate-600 dark:text-slate-300" dir="ltr">
                {ffmpegCommand}
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
