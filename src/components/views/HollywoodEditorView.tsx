import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  CopyPlus,
  Download,
  FileText,
  Film,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  Redo2,
  Scissors,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  DEVELOPER_CREDIT,
  OFFICIAL_BRAND_LOGOS,
  POLLINATIONS_IMAGE_MODELS,
  PROMO_BADGES,
  STUDIO_ASSETS,
  STUDIO_BRANCHES,
} from '../../data/studioDefaults';
import type {
  LutPreset,
  MaskPreset,
  PromoBadgeId,
  StudioProject,
  StudioSettings,
  SubtitleStyle,
  TextAnimation,
  TimelineClip,
  TransitionPreset,
} from '../../types/studio';

interface HollywoodEditorViewProps {
  activeProject: StudioProject;
  settings: StudioSettings;
  onUpdateProject: (project: StudioProject) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const LUT_OVERLAYS: Record<LutPreset, string> = {
  none: 'rgba(0,0,0,0)',
  'industrial-blue': 'rgba(11, 79, 158, 0.22)',
  'cinematic-teal': 'rgba(13, 148, 136, 0.19)',
  'emerald-brand': 'rgba(15, 138, 95, 0.18)',
  'warm-gold': 'rgba(217, 119, 6, 0.16)',
  'high-contrast': 'rgba(5, 9, 18, 0.18)',
};

function getCanvasSize(ratio: StudioProject['aspectRatio']) {
  if (ratio === '16:9') return { w: 1280, h: 720 };
  if (ratio === '4:5') return { w: 864, h: 1080 };
  if (ratio === '1:1') return { w: 960, h: 960 };
  return { w: 720, h: 1280 };
}

function formatTimecode(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function formatSrtTime(sec: number) {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(totalMs / 3600000);
  const m = Math.floor((totalMs % 3600000) / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 0, g: 255, b: 0 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

const BRAND_TEMPLATES = [
  { label: 'البانر الرسمي والوكالات', url: STUDIO_ASSETS.banner, subtitle: 'شركة جنة الحارث · وكالات عالمية أصلية' },
  { label: 'مضخة طرد مركزي', url: STUDIO_ASSETS.centrifugal, subtitle: 'مضخات طرد مركزي · قوة وثبات' },
  { label: 'غاطسات ستانلس', url: STUDIO_ASSETS.submersible, subtitle: 'غاطسات أصلية · ورشة فحص وربط' },
  { label: 'منظومة حريق', url: STUDIO_ASSETS.fireSystem, subtitle: 'منظومات حريق معتمدة' },
  { label: 'ماطور كهرباء', url: STUDIO_ASSETS.electricMotor, subtitle: 'ماطورات كهربائية أصلية' },
  { label: 'شعارات الوكالات (الورقة)', url: STUDIO_ASSETS.brandsSheet, subtitle: 'HLEM · GM · GENERAL TECH · TURKSAN' },
];

export function HollywoodEditorView({
  activeProject,
  settings,
  onUpdateProject,
  onNotify,
}: HollywoodEditorViewProps) {
  const [selectedClipId, setSelectedClipId] = useState<string>(activeProject.clips[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [undoStack, setUndoStack] = useState<StudioProject[]>([]);
  const [redoStack, setRedoStack] = useState<StudioProject[]>([]);
  const [aiImgPrompt, setAiImgPrompt] = useState('');
  const [aiImgModel, setAiImgModel] = useState<string>('flux');
  const [generatingAiImg, setGeneratingAiImg] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [adrRecording, setAdrRecording] = useState(false);
  const [ffmpegAvailable, setFfmpegAvailable] = useState<boolean | null>(null);
  const [mp4Converting, setMp4Converting] = useState(false);
  const [batchRatioExporting, setBatchRatioExporting] = useState(false);
  const [dragClipIdx, setDragClipIdx] = useState<number | null>(null);
  const [thumbModalOpen, setThumbModalOpen] = useState(false);
  const [thumbPreviews, setThumbPreviews] = useState<{ label: string; dataUrl: string }[]>([]);
  const adrRecorderRef = useRef<MediaRecorder | null>(null);
  const adrChunksRef = useRef<Blob[]>([]);
  const storyInputRef = useRef<HTMLInputElement>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement>(null);
  const musicAudioRef = useRef<HTMLAudioElement>(null);
  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoCacheRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/video/ffmpeg-status')
      .then((r) => (r.ok ? r.json() : { available: false }))
      .then((d: { available?: boolean }) => setFfmpegAvailable(Boolean(d.available)))
      .catch(() => setFfmpegAvailable(false));
  }, []);

  const clips = activeProject.clips;
  const totalDuration = useMemo(
    () => Math.max(1, clips.reduce((acc, c) => acc + c.durationSec / Math.max(0.5, c.speed), 0)),
    [clips]
  );

  const selectedClip = clips.find((c) => c.id === selectedClipId) || clips[0];

  const commitChange = useCallback(
    (next: StudioProject) => {
      setUndoStack((prev) => [...prev.slice(-19), activeProject]);
      setRedoStack([]);
      onUpdateProject({ ...next, updatedAt: new Date().toISOString() });
    },
    [activeProject, onUpdateProject]
  );

  const undo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, activeProject]);
    onUpdateProject(prev);
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, activeProject]);
    onUpdateProject(next);
  };

  const loadImage = useCallback((url: string): HTMLImageElement | null => {
    if (!url) return null;
    const cached = imgCacheRef.current.get(url);
    if (cached) return cached;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    imgCacheRef.current.set(url, img);
    return img;
  }, []);

  const loadVideo = useCallback((url: string): HTMLVideoElement | null => {
    if (!url) return null;
    const cached = videoCacheRef.current.get(url);
    if (cached) return cached;
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.src = url;
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    videoCacheRef.current.set(url, vid);
    return vid;
  }, []);

  const renderFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { w, h } = getCanvasSize(activeProject.aspectRatio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // Background
      ctx.fillStyle = '#050912';
      ctx.fillRect(0, 0, w, h);

      // Find active clip
      let cursor = 0;
      let active: TimelineClip | null = clips[0] || null;
      let localTime = 0;
      let activeEffDur = 1;
      for (const c of clips) {
        const effDur = c.durationSec / Math.max(0.5, c.speed);
        if (timeSec >= cursor && timeSec < cursor + effDur) {
          active = c;
          localTime = timeSec - cursor;
          activeEffDur = effDur;
          break;
        }
        cursor += effDur;
      }
      if (!active) return;

      const progress = Math.max(0, Math.min(1, localTime / Math.max(0.1, activeEffDur)));

      // Determine drawable media (image OR real HTMLVideoElement)
      let drawable: HTMLImageElement | HTMLVideoElement | null = null;
      let mw = 0;
      let mh = 0;

      if (active.mediaType === 'video') {
        const vid = loadVideo(active.sourceUrl);
        if (vid && vid.readyState >= 2) {
          const targetT = Math.min(vid.duration || 10, localTime * active.speed);
          if (Math.abs(vid.currentTime - targetT) > 0.16) {
            vid.currentTime = targetT;
          }
          drawable = vid;
          mw = vid.videoWidth;
          mh = vid.videoHeight;
        }
      } else {
        const img = loadImage(active.sourceUrl);
        if (img && img.complete && img.naturalWidth > 0) {
          drawable = img;
          mw = img.naturalWidth;
          mh = img.naturalHeight;
        }
      }

      if (drawable && mw > 0 && mh > 0) {
        ctx.save();

        // Mask clipping
        if (active.mask === 'circle') {
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.44, 0, Math.PI * 2);
          ctx.clip();
        } else if (active.mask === 'rounded') {
          const pad = Math.min(w, h) * 0.05;
          ctx.beginPath();
          ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 36);
          ctx.clip();
        }

        // Compute scale & camera motion
        const kfScale = active.scaleStart + (active.scaleEnd - active.scaleStart) * progress;
        const moveScale =
          active.cameraMove === 'zoom-in'
            ? kfScale * (1 + progress * 0.06)
            : active.cameraMove === 'zoom-out'
              ? kfScale * (1.06 - progress * 0.06)
              : kfScale;
        const panX =
          active.cameraMove === 'pan-left'
            ? (0.5 - progress) * w * 0.08
            : active.cameraMove === 'pan-right'
              ? (progress - 0.5) * w * 0.08
              : 0;
        const panY = active.cameraMove === 'tilt-up' ? (0.5 - progress) * h * 0.07 : 0;

        // Smart fit: use contain-on-blur for banner so logos are never cropped
        const isBanner = active.sourceUrl === STUDIO_ASSETS.banner || active.sourceUrl === STUDIO_ASSETS.brandsSheet;
        if (isBanner) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          const fitRatio = Math.min(w / mw, h / mh);
          const dw = mw * fitRatio * moveScale;
          const dh = mh * fitRatio * moveScale;
          ctx.filter = `brightness(${active.brightness}%) contrast(${active.contrast}%) saturate(${active.saturation}%)`;
          ctx.drawImage(drawable, (w - dw) / 2 + panX, (h - dh) / 2 + panY, dw, dh);
        } else {
          const baseRatio = Math.max(w / mw, h / mh);
          const dw = mw * baseRatio * moveScale;
          const dh = mh * baseRatio * moveScale;
          const dx = (w - dw) / 2 + panX;
          const dy = (h - dh) / 2 + panY;

          ctx.globalAlpha = Math.max(0, Math.min(1, active.opacity));
          ctx.filter = `brightness(${active.brightness}%) contrast(${active.contrast}%) saturate(${active.saturation}%)`;

          if (active.chromaKeyEnabled) {
            if (!offscreenRef.current) offscreenRef.current = document.createElement('canvas');
            const off = offscreenRef.current;
            off.width = Math.min(640, mw);
            off.height = Math.round((off.width * mh) / mw);
            const octx = off.getContext('2d');
            if (octx) {
              octx.drawImage(drawable, 0, 0, off.width, off.height);
              const imgData = octx.getImageData(0, 0, off.width, off.height);
              const d = imgData.data;
              const key = hexToRgb(active.chromaKeyColor);
              const tol = active.chromaKeyTolerance * 2.4;
              for (let i = 0; i < d.length; i += 4) {
                const dist = Math.hypot(d[i] - key.r, d[i + 1] - key.g, d[i + 2] - key.b);
                if (dist < tol) d[i + 3] = 0;
              }
              octx.putImageData(imgData, 0, 0);
              ctx.drawImage(off, dx, dy, dw, dh);
            }
          } else {
            ctx.drawImage(drawable, dx, dy, dw, dh);
          }
        }
        ctx.restore();
      }

      // LUT color wash
      if (active.lut !== 'none') {
        ctx.fillStyle = LUT_OVERLAYS[active.lut];
        ctx.fillRect(0, 0, w, h);
      }

      // Optional Before & After Split Wipe Comparison
      if (activeProject.beforeAfterMode) {
        const splitX = Math.round(w * (0.25 + 0.5 * (0.5 + 0.5 * Math.sin(progress * Math.PI * 2 - Math.PI / 2))));
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, h);
        ctx.clip();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.fillRect(0, 0, splitX, h);
        ctx.restore();
        ctx.fillStyle = '#10B981';
        ctx.fillRect(splitX - 2, 0, 4, h);
        ctx.font = `700 ${Math.round(Math.min(w, h) * 0.025)}px Cairo, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'right';
        ctx.fillText('قبل', Math.max(46, splitX - 14), h * 0.5);
        ctx.textAlign = 'left';
        ctx.fillText('بعد', Math.min(w - 46, splitX + 14), h * 0.5);
      }

      // Mask overlays
      if (active.mask === 'cinematic-bars') {
        const barH = Math.round(h * 0.095);
        ctx.fillStyle = '#03060C';
        ctx.fillRect(0, 0, w, barH);
        ctx.fillRect(0, h - barH, w, barH);
      } else if (active.mask === 'vignette') {
        const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(4,7,14,0.7)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Entry Transition (9 Pro Modes)
      if (localTime < 0.5 && active.transition !== 'none') {
        const tp = localTime / 0.5;
        if (active.transition === 'fade') {
          ctx.fillStyle = `rgba(5, 9, 18, ${(1 - tp) * 0.92})`;
          ctx.fillRect(0, 0, w, h);
        } else if (active.transition === 'wipe') {
          ctx.fillStyle = '#050912';
          ctx.fillRect(0, 0, w * (1 - tp), h);
        } else if (active.transition === 'slide-left') {
          ctx.fillStyle = `rgba(11, 79, 158, ${(1 - tp) * 0.45})`;
          ctx.fillRect(w * tp, 0, w * (1 - tp), h);
        } else if (active.transition === 'zoom-cross') {
          ctx.save();
          ctx.globalAlpha = (1 - tp) * 0.55;
          ctx.fillStyle = '#00e5ff';
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        } else if (active.transition === 'glitch-laser') {
          ctx.save();
          const slices = 7;
          const sh = h / slices;
          for (let i = 0; i < slices; i++) {
            const offset = Math.sin(i * 19 + timeSec * 70) * (1 - tp) * 44;
            ctx.fillStyle = i % 2 === 0 ? `rgba(0,229,255,${(1 - tp) * 0.45})` : `rgba(255,46,99,${(1 - tp) * 0.4})`;
            ctx.fillRect(offset, i * sh, w * 0.42, sh * 0.48);
          }
          ctx.restore();
        } else if (active.transition === 'whip-pan') {
          ctx.save();
          const grad = ctx.createLinearGradient(0, 0, w, 0);
          grad.addColorStop(0, `rgba(2,6,23,${(1 - tp) * 0.9})`);
          grad.addColorStop(0.5, `rgba(0,229,255,${(1 - tp) * 0.35})`);
          grad.addColorStop(1, 'rgba(2,6,23,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(w * (tp - 0.3), 0, w * 0.85, h);
          ctx.restore();
        } else if (active.transition === 'flash-white') {
          ctx.fillStyle = `rgba(255,255,255,${Math.pow(1 - tp, 2) * 0.92})`;
          ctx.fillRect(0, 0, w, h);
        } else if (active.transition === 'zoom-blur') {
          const rg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.7);
          rg.addColorStop(0, `rgba(255,255,255,${(1 - tp) * 0.65})`);
          rg.addColorStop(0.5, `rgba(16,245,160,${(1 - tp) * 0.25})`);
          rg.addColorStop(1, `rgba(5,9,18,${(1 - tp) * 0.75})`);
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // Ambient Cinema Particles Layer (sparks / bokeh / laser-rain)
      if (activeProject.particlesMode && activeProject.particlesMode !== 'none') {
        ctx.save();
        if (activeProject.particlesMode === 'sparks') {
          for (let i = 0; i < 34; i++) {
            const px = ((i * 97 + timeSec * (45 + (i % 5) * 14)) % (w + 60)) - 30;
            const py = h - (((i * 151 + timeSec * (85 + (i % 4) * 24)) % (h + 40)) - 20);
            ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#fb923c';
            ctx.globalAlpha = 0.45 + 0.35 * Math.sin(timeSec * 8 + i);
            ctx.beginPath();
            ctx.arc(px, py, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (activeProject.particlesMode === 'bokeh') {
          for (let i = 0; i < 14; i++) {
            const bx = ((i * 173 + Math.sin(timeSec * 0.8 + i) * 40) % w + w) % w;
            const by = ((i * 131 + Math.cos(timeSec * 0.6 + i) * 35) % h + h) % h;
            const r = 18 + (i % 4) * 14;
            const bg = ctx.createRadialGradient(bx, by, 1, bx, by, r);
            bg.addColorStop(0, i % 2 === 0 ? 'rgba(0,229,255,0.22)' : 'rgba(16,245,160,0.2)');
            bg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (activeProject.particlesMode === 'laser-rain') {
          ctx.lineWidth = 2;
          for (let i = 0; i < 22; i++) {
            const rx = ((i * 89 + timeSec * 120) % (w + 120)) - 60;
            const ry = ((i * 137 + timeSec * 380) % (h + 120)) - 60;
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,229,255,0.38)' : 'rgba(16,245,160,0.32)';
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 18, ry + 56);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Top brands ribbon
      if (activeProject.showBrandsStrip && active.sourceUrl !== STUDIO_ASSETS.banner) {
        ctx.save();
        ctx.fillStyle = 'rgba(5, 9, 18, 0.78)';
        ctx.fillRect(0, 0, w, 40);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(0, 40, w, 2);
        ctx.font = `700 ${Math.round(Math.min(w, h) * 0.02)}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = '#E2E8F0';
        ctx.textAlign = 'center';
        ctx.direction = 'ltr';
        ctx.fillText('HLEM  •  GM  •  GENERAL TECH  •  JANATI PUMP  •  TURKSAN POMPA  •  D&FU ALHARETH', w / 2, 26);
        ctx.restore();
      }

      // Bottom readability gradient
      const bottomGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
      bottomGrad.addColorStop(0, 'rgba(5,9,18,0)');
      bottomGrad.addColorStop(1, 'rgba(5,9,18,0.88)');
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, h * 0.65, w, h * 0.35);

      // Logo / Official Partner Brand Watermark overlay (crisp white badge)
      const chosenLogoUrl = activeProject.brandLogoUrl || settings.logoUrl;
      if (activeProject.showLogo && active.sourceUrl !== STUDIO_ASSETS.banner && chosenLogoUrl) {
        const logoImg = loadImage(chosenLogoUrl);
        if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
          const boxH = Math.round(Math.min(w, h) * 0.105);
          const boxW = Math.round(boxH * 1.45);
          const topOff = activeProject.showBrandsStrip ? 54 : 24;
          const lx = w - boxW - 24;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.roundRect(lx, topOff, boxW, boxH, 12);
          ctx.fill();
          ctx.shadowBlur = 0;
          const pad = 8;
          const ar = Math.min((boxW - pad * 2) / logoImg.naturalWidth, (boxH - pad * 2) / logoImg.naturalHeight);
          const lw = logoImg.naturalWidth * ar;
          const lh = logoImg.naturalHeight * ar;
          ctx.drawImage(logoImg, lx + (boxW - lw) / 2, topOff + (boxH - lh) / 2, lw, lh);
          ctx.restore();
        }
      }

      // Promo Badge Overlay
      const activeBadge = PROMO_BADGES.find((b) => b.id === activeProject.promoBadge && b.id !== 'none');
      if (activeBadge) {
        ctx.save();
        const bFont = Math.round(Math.min(w, h) * 0.025);
        ctx.font = `800 ${bFont}px Cairo, sans-serif`;
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        const bw = ctx.measureText(activeBadge.shortText).width + 34;
        const bh = bFont + 20;
        const bx = 24;
        const by = activeProject.showBrandsStrip ? 56 : 24;
        ctx.fillStyle = activeBadge.color;
        ctx.shadowColor = 'rgba(0,0,0,0.38)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 999);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(activeBadge.shortText, bx + bw / 2, by + bh - 12);
        ctx.restore();
      }

      // Animated Subtitle (Hormozi Word-by-Word OR classic / reels-glow / emerald-box)
      const subText = (active.subtitle || '').trim();
      if (subText) {
        ctx.save();
        if (activeProject.autoCaptionsHormozi) {
          const words = subText.split(/\s+/).filter(Boolean);
          const activeWordIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
          const chunkStart = Math.floor(activeWordIdx / 4) * 4;
          const visibleWords = words.slice(chunkStart, chunkStart + 4);
          const localActive = activeWordIdx - chunkStart;
          const fontSize = Math.round(Math.min(w, h) * 0.056);
          ctx.font = `900 ${fontSize}px Cairo, sans-serif`;
          ctx.direction = 'rtl';
          ctx.textAlign = 'center';
          const gap = Math.round(fontSize * 0.45);
          const widths = visibleWords.map((wd) => ctx.measureText(wd).width);
          const totalW = widths.reduce((a, b) => a + b, 0) + gap * (visibleWords.length - 1);
          let cursorX = w / 2 + totalW / 2;
          const ty = h - (activeProject.showPhoneBar ? 136 : 88);
          const hiColor = activeProject.captionColor || '#facc15';
          visibleWords.forEach((wd, idx) => {
            const ww = widths[idx];
            const centerX = cursorX - ww / 2;
            if (idx === localActive) {
              ctx.save();
              ctx.translate(centerX, ty - fontSize * 0.25);
              ctx.scale(1.12, 1.12);
              ctx.fillStyle = hiColor;
              ctx.shadowColor = hiColor;
              ctx.shadowBlur = 18;
              ctx.beginPath();
              ctx.roundRect(-ww / 2 - 14, -fontSize * 0.72, ww + 28, fontSize + 18, 12);
              ctx.fill();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#020617';
              ctx.fillText(wd, 0, fontSize * 0.28);
              ctx.restore();
            } else {
              ctx.lineWidth = 7;
              ctx.strokeStyle = 'rgba(0,0,0,0.92)';
              ctx.strokeText(wd, centerX, ty);
              ctx.fillStyle = '#FFFFFF';
              ctx.fillText(wd, centerX, ty);
            }
            cursorX -= ww + gap;
          });
        } else {
          const subStyle: SubtitleStyle = activeProject.subtitleStyle || 'classic';
          const fontSize = Math.round(Math.min(w, h) * (subStyle === 'reels-glow' ? 0.052 : 0.044));
          ctx.font = `800 ${fontSize}px Cairo, sans-serif`;
          ctx.textAlign = 'center';
          ctx.direction = 'rtl';

          let displayTxt = subText;
          let yOffset = 0;
          let alpha = 1;
          if (active.textAnim === 'typewriter') {
            displayTxt = subText.slice(0, Math.max(1, Math.floor(subText.length * Math.min(1, progress * 1.45))));
          } else if (active.textAnim === 'fade-up') {
            const t = Math.min(1, progress * 3.5);
            alpha = t;
            yOffset = (1 - t) * 28;
          } else if (active.textAnim === 'pop') {
            const t = Math.min(1, progress * 4);
            const cy = h - (activeProject.showPhoneBar ? 132 : 80);
            ctx.translate(w / 2, cy);
            const s = 0.78 + 0.22 * t;
            ctx.scale(s, s);
            ctx.translate(-w / 2, -cy);
          } else if (active.textAnim === 'slide-in') {
            const t = Math.min(1, progress * 3.5);
            ctx.translate((1 - t) * 80, 0);
          }

          const ty = h - (activeProject.showPhoneBar ? 128 : 76) + yOffset;
          ctx.globalAlpha = alpha;
          if (subStyle === 'reels-glow') {
            ctx.lineWidth = 8;
            ctx.strokeStyle = 'rgba(0,0,0,0.92)';
            ctx.strokeText(displayTxt, w / 2, ty);
            ctx.shadowColor = '#10B981';
            ctx.shadowBlur = 18;
            ctx.fillStyle = '#FACC15';
            ctx.fillText(displayTxt, w / 2, ty);
          } else if (subStyle === 'emerald-box') {
            ctx.fillStyle = 'rgba(5, 150, 105, 0.92)';
            const textW = Math.min(w - 60, ctx.measureText(displayTxt).width + 48);
            ctx.beginPath();
            ctx.roundRect((w - textW) / 2, ty - fontSize - 6, textW, fontSize + 24, 16);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(displayTxt, w / 2, ty);
          } else {
            ctx.fillStyle = 'rgba(5, 9, 18, 0.78)';
            const textW = Math.min(w - 60, ctx.measureText(displayTxt).width + 44);
            ctx.beginPath();
            ctx.roundRect((w - textW) / 2, ty - fontSize - 6, textW, fontSize + 24, 14);
            ctx.fill();
            ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#F8FAFC';
            ctx.fillText(displayTxt, w / 2, ty);
          }
        }
        ctx.restore();
      }

      // Phone & Brand Bar
      if (activeProject.showPhoneBar) {
        ctx.fillStyle = 'rgba(11, 79, 158, 0.94)';
        ctx.fillRect(0, h - 60, w, 60);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(0, h - 64, w, 4);
        ctx.font = `700 ${Math.round(Math.min(w, h) * 0.028)}px Cairo, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.direction = 'rtl';
        ctx.fillText(`${settings.companyNameAr}  ·  توصيل مجاني داخل بغداد  ·  ${settings.phone}`, w / 2, h - 20);
      }

      if (activeProject.showDeveloperTag) {
        ctx.font = '600 13px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(226,232,240,0.75)';
        ctx.textAlign = 'left';
        ctx.direction = 'ltr';
        ctx.fillText(`Studio by ${DEVELOPER_CREDIT.name} ${DEVELOPER_CREDIT.handle}`, 20, activeProject.showBrandsStrip ? 62 : 28);
      }

      // Viral Laser Neon Edge Frame
      if (activeProject.laserFrame) {
        ctx.save();
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#00e5ff');
        grad.addColorStop(0.5, '#2563eb');
        grad.addColorStop(1, '#10f5a0');
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(6, Math.round(Math.min(w, h) * 0.01));
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 18;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.restore();
      }

      // Subtle Animated Film Grain Texture
      if (activeProject.filmGrain) {
        ctx.save();
        ctx.globalAlpha = 0.055;
        ctx.fillStyle = '#FFFFFF';
        const seed = Math.floor(timeSec * 18);
        for (let i = 0; i < 160; i++) {
          const gx = ((i * 73 + seed * 37) % 997) / 997 * w;
          const gy = ((i * 191 + seed * 89) % 991) / 991 * h;
          ctx.fillRect(gx, gy, 2, 2);
        }
        ctx.restore();
      }

      // Scrolling News / Offer Ticker Marquee
      if (activeProject.tickerEnabled) {
        const tickerMsg =
          (activeProject.tickerText || '').trim() ||
          `توصيل مجاني داخل بغداد  ★  ضمان وفحص قبل التسليم  ★  ${settings.companyNameAr}  ★  ${settings.phone}  ★  وكالات أصلية 100%  ★`;
        const barH = Math.round(Math.min(w, h) * 0.055);
        const ty = activeProject.tickerPosition === 'top' ? 0 : h - (activeProject.showPhoneBar ? 64 + barH : barH);
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.fillRect(0, ty, w, barH);
        ctx.fillStyle = '#00e5ff';
        ctx.fillRect(0, ty, w, 2);
        ctx.fillStyle = '#10f5a0';
        ctx.fillRect(0, ty + barH - 2, w, 2);
        ctx.font = `800 ${Math.round(barH * 0.56)}px Cairo, sans-serif`;
        ctx.fillStyle = '#f8fafc';
        ctx.direction = 'rtl';
        ctx.textAlign = 'left';
        const fullLoop = `${tickerMsg}     •     ${tickerMsg}`;
        const tw = Math.max(w, ctx.measureText(tickerMsg).width + 120);
        const scrollX = ((timeSec * 145) % tw) - tw * 0.2;
        ctx.fillText(fullLoop, scrollX, ty + barH * 0.68);
        ctx.restore();
      }

      // Top Kinetic Reels Progress Bar
      if (activeProject.showProgressBar) {
        const pRatio = Math.max(0, Math.min(1, timeSec / Math.max(0.1, totalDuration)));
        const pgH = Math.max(6, Math.round(h * 0.008));
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(0, 0, w, pgH);
        const pgGrad = ctx.createLinearGradient(0, 0, w, 0);
        pgGrad.addColorStop(0, '#00e5ff');
        pgGrad.addColorStop(0.5, '#3b82f6');
        pgGrad.addColorStop(1, '#10f5a0');
        ctx.fillStyle = pgGrad;
        ctx.fillRect(0, 0, w * pRatio, pgH);
        ctx.restore();
      }

      // Viral Hook Flash Title Card (first 2.2 seconds)
      if (activeProject.hookFlashText?.trim() && timeSec < 2.2) {
        const hp = timeSec / 2.2;
        const alpha = hp < 0.15 ? hp / 0.15 : hp > 0.8 ? (1 - hp) / 0.2 : 1;
        const zoom = 1 + (1 - Math.min(1, hp * 4)) * 0.12;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.fillRect(0, h * 0.24, w, h * 0.22);
        ctx.translate(w / 2, h * 0.35);
        ctx.scale(zoom, zoom);
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.font = `900 ${Math.round(Math.min(w, h) * 0.068)}px Cairo, sans-serif`;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 8;
        ctx.strokeText(activeProject.hookFlashText.trim(), 0, 12);
        const hg = ctx.createLinearGradient(-220, 0, 220, 0);
        hg.addColorStop(0, '#00e5ff');
        hg.addColorStop(0.5, '#facc15');
        hg.addColorStop(1, '#10f5a0');
        ctx.fillStyle = hg;
        ctx.fillText(activeProject.hookFlashText.trim(), 0, 12);
        ctx.restore();
      }

      // CTA WhatsApp Flash Pulse (last 3 seconds before end card)
      if (activeProject.ctaFlashEnd && timeSec > totalDuration - 3.2 && timeSec < totalDuration - 0.1) {
        const pulse = 1 + Math.sin(timeSec * 12) * 0.04;
        ctx.save();
        ctx.translate(w / 2, h * 0.74);
        ctx.scale(pulse, pulse);
        const bw = Math.min(w * 0.84, 520);
        const bh = 62;
        ctx.fillStyle = '#059669';
        ctx.shadowColor = '#10f5a0';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 999);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${Math.round(Math.min(w, h) * 0.036)}px Cairo, sans-serif`;
        ctx.fillText(`اطلب الآن واتساب: ${settings.phone}`, 0, 11);
        ctx.restore();
      }

      // 3D-feel Laser Logo Reveal Intro (first 2.0 seconds)
      if (activeProject.logoIntroEnabled && timeSec < 2.0) {
        const ip = timeSec / 2.0;
        const fade = ip > 0.78 ? (1 - ip) / 0.22 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, fade);
        ctx.fillStyle = 'rgba(2, 6, 20, 0.94)';
        ctx.fillRect(0, 0, w, h);

        // Rotating Neon Laser Rings
        ctx.save();
        ctx.translate(w / 2, h * 0.44);
        ctx.rotate(timeSec * 2.2);
        const r1 = Math.min(w, h) * (0.16 + ip * 0.08);
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 5;
        ctx.setLineDash([42, 18]);
        ctx.beginPath();
        ctx.arc(0, 0, r1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-timeSec * 3.8);
        ctx.strokeStyle = '#10f5a0';
        ctx.lineWidth = 3;
        ctx.setLineDash([24, 24]);
        ctx.beginPath();
        ctx.arc(0, 0, r1 * 1.24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Official Logo Emblem
        const logoImg = loadImage(activeProject.brandLogoUrl || settings.logoUrl);
        if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
          const boxS = Math.min(w, h) * 0.24 * Math.min(1, ip * 2.6);
          ctx.save();
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowColor = '#00e5ff';
          ctx.shadowBlur = 32;
          ctx.beginPath();
          ctx.roundRect(w / 2 - boxS / 2, h * 0.44 - boxS / 2, boxS, boxS, 28);
          ctx.fill();
          ctx.shadowBlur = 0;
          const ar = Math.min((boxS - 20) / logoImg.naturalWidth, (boxS - 20) / logoImg.naturalHeight);
          const lw = logoImg.naturalWidth * ar;
          const lh = logoImg.naturalHeight * ar;
          ctx.drawImage(logoImg, w / 2 - lw / 2, h * 0.44 - lh / 2, lw, lh);
          ctx.restore();
        }

        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.font = `900 ${Math.round(Math.min(w, h) * 0.052)}px Cairo, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(settings.companyNameAr, w / 2, h * 0.72);
        ctx.font = `700 ${Math.round(Math.min(w, h) * 0.025)}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = '#00e5ff';
        ctx.fillText('JANNAH AI CREATIVE STUDIO — ULTRA', w / 2, h * 0.78);
        ctx.restore();
      }

      // Branches End Card
      if (activeProject.showBranchesEndCard && timeSec > totalDuration - 2.3) {
        const endAlpha = Math.min(1, (timeSec - (totalDuration - 2.3)) / 0.5);
        ctx.save();
        ctx.globalAlpha = endAlpha;
        ctx.fillStyle = 'rgba(5, 9, 18, 0.95)';
        ctx.fillRect(0, 0, w, h);
        ctx.textAlign = 'center';
        ctx.direction = 'rtl';
        ctx.fillStyle = '#10B981';
        ctx.font = `800 ${Math.round(w * 0.048)}px Cairo, sans-serif`;
        ctx.fillText(settings.companyNameAr, w / 2, h * 0.34);
        ctx.fillStyle = '#93C5FD';
        ctx.font = `600 ${Math.round(w * 0.025)}px "IBM Plex Mono", monospace`;
        ctx.fillText('HLEM • GM • GENERAL TECH • JANATI PUMP • TURKSAN • D&FU', w / 2, h * 0.41);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `600 ${Math.round(w * 0.028)}px Cairo, sans-serif`;
        STUDIO_BRANCHES.forEach((b, i) => {
          ctx.fillText(b.addressAr, w / 2, h * (0.51 + i * 0.072));
        });
        ctx.fillStyle = '#34D399';
        ctx.font = `800 ${Math.round(w * 0.042)}px "IBM Plex Mono", monospace`;
        ctx.fillText(settings.phone, w / 2, h * 0.8);
        ctx.restore();
      }
    },
    [activeProject, clips, loadImage, loadVideo, settings.companyNameAr, settings.logoUrl, settings.phone, totalDuration]
  );

  // Sync audio volumes + Real Auto-Ducking when voiceover plays
  useEffect(() => {
    if (voiceAudioRef.current) voiceAudioRef.current.volume = Math.max(0, Math.min(1, activeProject.voiceVolume));
    if (musicAudioRef.current) {
      const duckFactor = activeProject.autoDucking && activeProject.voiceoverDataUrl && isPlaying ? 0.3 : 1;
      musicAudioRef.current.volume = Math.max(0, Math.min(1, activeProject.musicVolume * duckFactor));
    }
  }, [activeProject.voiceVolume, activeProject.musicVolume, activeProject.autoDucking, activeProject.voiceoverDataUrl, isPlaying]);

  useEffect(() => {
    renderFrame(currentTime);
  }, [currentTime, renderFrame]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      voiceAudioRef.current?.pause();
      musicAudioRef.current?.pause();
      return;
    }
    lastFrameRef.current = performance.now();
    if (voiceAudioRef.current && activeProject.voiceoverDataUrl) {
      voiceAudioRef.current.currentTime = Math.min(voiceAudioRef.current.duration || currentTime, currentTime);
      void voiceAudioRef.current.play().catch(() => undefined);
    }
    if (musicAudioRef.current && activeProject.musicDataUrl) {
      musicAudioRef.current.currentTime = currentTime % (musicAudioRef.current.duration || 1);
      void musicAudioRef.current.play().catch(() => undefined);
    }

    const tick = (now: number) => {
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, totalDuration, activeProject.voiceoverDataUrl, activeProject.musicDataUrl]);

  const updateSelected = (patch: Partial<TimelineClip>) => {
    if (!selectedClip) return;
    commitChange({
      ...activeProject,
      clips: clips.map((c) => (c.id === selectedClip.id ? { ...c, ...patch } : c)),
    });
  };

  const duplicateSelected = () => {
    if (!selectedClip) return;
    const idx = clips.findIndex((c) => c.id === selectedClip.id);
    const copy: TimelineClip = {
      ...selectedClip,
      id: `dup-${Date.now()}`,
      title: `${selectedClip.title} (نسخة)`,
    };
    const next = [...clips];
    next.splice(idx + 1, 0, copy);
    commitChange({ ...activeProject, clips: next });
    setSelectedClipId(copy.id);
    onNotify('تم نسخ المشهد.', 'success');
  };

  const splitSelected = () => {
    if (!selectedClip || selectedClip.durationSec < 2) {
      onNotify('المشهد قصير جداً للتقسيم (أقل من ثانيتين).', 'info');
      return;
    }
    const half = Number((selectedClip.durationSec / 2).toFixed(2));
    const idx = clips.findIndex((c) => c.id === selectedClip.id);
    const first = { ...selectedClip, durationSec: half };
    const second = { ...selectedClip, id: `split-${Date.now()}`, title: `${selectedClip.title} (2)`, durationSec: half };
    const nextClips = [...clips];
    nextClips.splice(idx, 1, first, second);
    commitChange({ ...activeProject, clips: nextClips });
    setSelectedClipId(second.id);
    onNotify('تم تقسيم المشهد إلى جزأين.', 'success');
  };

  const moveClip = (dir: -1 | 1) => {
    if (!selectedClip) return;
    const idx = clips.findIndex((c) => c.id === selectedClip.id);
    const target = idx + dir;
    if (target < 0 || target >= clips.length) return;
    const next = [...clips];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    commitChange({ ...activeProject, clips: next });
  };

  const deleteClip = () => {
    if (!selectedClip || clips.length <= 1) {
      onNotify('لا يمكن حذف آخر مشهد في المشروع.', 'info');
      return;
    }
    const next = clips.filter((c) => c.id !== selectedClip.id);
    commitChange({ ...activeProject, clips: next });
    setSelectedClipId(next[0].id);
  };

  const beatSyncClips = () => {
    const beatSec = 60 / Math.max(60, Math.min(200, activeProject.bpm || 112));
    const barsSec = Number((beatSec * 8).toFixed(2));
    commitChange({
      ...activeProject,
      clips: clips.map((c) => ({ ...c, durationSec: barsSec })),
    });
    onNotify(`تمت مزامنة مدة كل مشهد مع الإيقاع (${activeProject.bpm} BPM → ${barsSec}ث).`, 'success');
  };

  const handleUploadMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const url = isVideo ? URL.createObjectURL(file) : '';

    const pushClip = (sourceUrl: string) => {
      const newClip: TimelineClip = {
        id: `up-${Date.now()}`,
        track: 'video',
        title: file.name.replace(/\.[^/.]+$/, '').slice(0, 26),
        startSec: totalDuration,
        durationSec: isVideo ? 6 : 4,
        speed: 1,
        sourceUrl,
        mediaType: isVideo ? 'video' : 'image',
        cameraMove: isVideo ? 'static' : 'zoom-in',
        transition: 'fade',
        opacity: 1,
        scaleStart: 1,
        scaleEnd: isVideo ? 1 : 1.1,
        brightness: 102,
        contrast: 106,
        saturation: 106,
        chromaKeyEnabled: false,
        chromaKeyColor: '#00ff00',
        chromaKeyTolerance: 35,
        lut: 'none',
        mask: 'none',
        textAnim: 'fade-up',
        subtitle: settings.companyNameAr,
        volume: 1,
      };
      commitChange({ ...activeProject, clips: [...clips, newClip] });
      setSelectedClipId(newClip.id);
      onNotify(isVideo ? 'تمت إضافة مقطع فيديو حقيقي للتايملاين!' : 'تمت إضافة الصورة للتايملاين!', 'success');
    };

    if (isVideo) {
      pushClip(url);
    } else {
      const reader = new FileReader();
      reader.onload = () => pushClip(String(reader.result || ''));
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleUploadMusic = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      commitChange({
        ...activeProject,
        musicDataUrl: String(reader.result || ''),
        musicTrackName: file.name,
      });
      onNotify(`تم إرفاق الموسيقى: ${file.name}`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const generateKeylessSceneImage = async () => {
    if (!aiImgPrompt.trim() || generatingAiImg) return;
    setGeneratingAiImg(true);
    try {
      const { w, h } = getCanvasSize(activeProject.aspectRatio);
      const res = await fetch('/api/ai/keyless-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiImgPrompt,
          width: Math.min(1024, Math.round(w * 0.75)),
          height: Math.min(1024, Math.round(h * 0.75)),
          model: aiImgModel,
        }),
      });
      const data = (await res.json()) as { imageDataUrl?: string; error?: string };
      if (!res.ok || !data.imageDataUrl) throw new Error(data.error || 'تعذر توليد الصورة.');
      const newClip: TimelineClip = {
        id: `ai-img-${Date.now()}`,
        track: 'video',
        title: `مشهد AI: ${aiImgPrompt.slice(0, 18)}`,
        startSec: totalDuration,
        durationSec: 4.5,
        speed: 1,
        sourceUrl: data.imageDataUrl,
        mediaType: 'image',
        cameraMove: 'zoom-in',
        transition: 'fade',
        opacity: 1,
        scaleStart: 1,
        scaleEnd: 1.12,
        brightness: 104,
        contrast: 108,
        saturation: 106,
        chromaKeyEnabled: false,
        chromaKeyColor: '#00ff00',
        chromaKeyTolerance: 35,
        lut: 'industrial-blue',
        mask: 'none',
        textAnim: 'fade-up',
        subtitle: settings.companyNameAr,
        volume: 1,
      };
      commitChange({ ...activeProject, clips: [...clips, newClip] });
      setSelectedClipId(newClip.id);
      setAiImgPrompt('');
      onNotify('تم توليد مشهد بالذكاء الاصطناعي (بدون مفتاح!) وإضافته للتايملاين.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل التوليد المجاني.', 'error');
    } finally {
      setGeneratingAiImg(false);
    }
  };

  const exportVideoInternal = async (
    convertToMp4: boolean,
    overrideRatio?: StudioProject['aspectRatio']
  ) => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') return;
    const prevRatio = activeProject.aspectRatio;
    const targetRatio = overrideRatio || prevRatio;
    const { w, h } = getCanvasSize(targetRatio);
    canvas.width = w;
    canvas.height = h;
    const canvasStream = canvas.captureStream(activeProject.fps || 30);

    let audioCtx: AudioContext | null = null;
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
    if (activeProject.voiceoverDataUrl || activeProject.musicDataUrl) {
      try {
        audioCtx = new AudioContext();
        const dest = audioCtx.createMediaStreamDestination();
        if (activeProject.voiceoverDataUrl) {
          const resp = await fetch(activeProject.voiceoverDataUrl);
          const buf = await audioCtx.decodeAudioData(await resp.arrayBuffer());
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          const g = audioCtx.createGain();
          g.gain.value = activeProject.voiceVolume;
          src.connect(g).connect(dest);
          src.start(0);
        }
        if (activeProject.musicDataUrl) {
          const resp = await fetch(activeProject.musicDataUrl);
          const buf = await audioCtx.decodeAudioData(await resp.arrayBuffer());
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const g = audioCtx.createGain();
          const duckFactor = activeProject.autoDucking && activeProject.voiceoverDataUrl ? 0.32 : 1;
          g.gain.value = activeProject.musicVolume * duckFactor;
          src.connect(g).connect(dest);
          src.start(0);
        }
        tracks.push(...dest.stream.getAudioTracks());
      } catch {
        // continue silently
      }
    }

    const combinedStream = new MediaStream(tracks);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : 'video/webm';
    const bps =
      activeProject.exportQuality === 'ultra' ? 8_000_000 : activeProject.exportQuality === 'draft' ? 2_500_000 : 5_000_000;
    const recorder = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: bps });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });

    recorder.start();
    const fps = 24;
    const step = 1 / fps;
    for (let t = 0; t <= totalDuration; t += step) {
      renderFrame(t);
      setCurrentTime(t);
      setExportProgress(Math.round((t / totalDuration) * 100));
      await new Promise((r) => setTimeout(r, 1000 / fps));
    }
    recorder.stop();
    const blob = await done;
    if (audioCtx) void audioCtx.close();

    const safeBase = `${activeProject.title.replace(/\s+/g, '_')}_${targetRatio.replace(':', 'x')}`;
    if (convertToMp4) {
      setMp4Converting(true);
      try {
        const b64 = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('فشل قراءة الفيديو'));
          r.readAsDataURL(blob);
        });
        const resp = await fetch('/api/video/convert-mp4', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ webmBase64: b64, filename: safeBase }),
        });
        if (!resp.ok) {
          const err = (await resp.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error || 'تعذر التحويل إلى MP4.');
        }
        const mp4Blob = await resp.blob();
        const url = URL.createObjectURL(mp4Blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeBase}.mp4`;
        a.click();
        URL.revokeObjectURL(url);
        onNotify(`تم تصدير الفيديو الاحترافي HD MP4 (${targetRatio})!`, 'success');
        return;
      } catch (err) {
        onNotify(`${err instanceof Error ? err.message : 'تعذر التحويل'} — سيتم تنزيل نسخة WebM بدلاً منه.`, 'info');
      } finally {
        setMp4Converting(false);
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeBase}.webm`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`تم تصدير الفيديو (${targetRatio}) مع دمج الصوت!`, 'success');
  };

  const exportWebmWithMixedAudio = async (convertToMp4 = false) => {
    if (exporting) return;
    setExporting(true);
    setIsPlaying(false);
    setExportProgress(0);
    try {
      await exportVideoInternal(convertToMp4);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تصدير الفيديو.', 'error');
    } finally {
      setExporting(false);
      setExportProgress(0);
    }
  };

  const exportAllRatiosBatch = async () => {
    if (exporting || batchRatioExporting) return;
    setBatchRatioExporting(true);
    setExporting(true);
    setIsPlaying(false);
    const ratios: StudioProject['aspectRatio'][] = ['9:16', '1:1', '16:9'];
    try {
      for (const r of ratios) {
        onNotify(`جارٍ تصدير المقاس ${r}...`, 'info');
        await exportVideoInternal(Boolean(ffmpegAvailable), r);
      }
      onNotify('اكتمل التصدير الثلاثي (9:16 + 1:1 + 16:9) بنجاح!', 'success');
    } catch {
      onNotify('حدث خطأ أثناء التصدير المتعدد.', 'error');
    } finally {
      setBatchRatioExporting(false);
      setExporting(false);
      setExportProgress(0);
      renderFrame(currentTime);
    }
  };

  const openAbThumbnails = () => {
    const srcCanvas = canvasRef.current;
    if (!srcCanvas) return;
    renderFrame(currentTime);
    const variants: { label: string; badge: string; color1: string; color2: string }[] = [
      { label: 'ليزر نيون (Reels)', badge: 'الأقوى في بغداد!', color1: '#00e5ff', color2: '#10f5a0' },
      { label: 'فخامة ذهبية (YouTube)', badge: 'وكالة أصلية 100%', color1: '#fbbf24', color2: '#f59e0b' },
      { label: 'عرض عاجل (TikTok)', badge: 'توصيل مجاني اليوم', color1: '#ff2e63', color2: '#fb923c' },
    ];
    const generated = variants.map((v) => {
      const c = document.createElement('canvas');
      c.width = 720;
      c.height = 405;
      const g = c.getContext('2d');
      if (g) {
        g.drawImage(srcCanvas, 0, 0, 720, 405);
        const bg = g.createLinearGradient(0, 180, 0, 405);
        bg.addColorStop(0, 'rgba(2,6,23,0)');
        bg.addColorStop(1, 'rgba(2,6,23,0.92)');
        g.fillStyle = bg;
        g.fillRect(0, 180, 720, 225);
        g.strokeStyle = v.color1;
        g.lineWidth = 8;
        g.strokeRect(4, 4, 712, 397);
        g.direction = 'rtl';
        g.textAlign = 'center';
        g.font = '900 42px Cairo, sans-serif';
        const tx = g.createLinearGradient(160, 0, 560, 0);
        tx.addColorStop(0, v.color1);
        tx.addColorStop(1, v.color2);
        g.fillStyle = tx;
        g.fillText(activeProject.hookFlashText || v.badge, 360, 326);
        g.font = '700 22px Cairo, sans-serif';
        g.fillStyle = '#FFFFFF';
        g.fillText(`${settings.companyNameAr} • ${settings.phone}`, 360, 370);
      }
      return { label: v.label, dataUrl: c.toDataURL('image/png') };
    });
    setThumbPreviews(generated);
    setThumbModalOpen(true);
  };

  const handleDropClip = (targetIdx: number) => {
    if (dragClipIdx === null || dragClipIdx === targetIdx) {
      setDragClipIdx(null);
      return;
    }
    const next = [...clips];
    const [moved] = next.splice(dragClipIdx, 1);
    next.splice(targetIdx, 0, moved);
    commitChange({ ...activeProject, clips: next });
    setDragClipIdx(null);
    onNotify('تم إعادة ترتيب المشهد بالسحب والإفلات!', 'success');
  };

  const copyFfmpegCmd = async () => {
    const safeName = activeProject.title.replace(/\s+/g, '_');
    const cmd = `ffmpeg -i "${safeName}.webm" -c:v libx264 -preset fast -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k "${safeName}.mp4"`;
    await navigator.clipboard.writeText(cmd);
    onNotify('تم نسخ أمر FFmpeg لتحويل الفيديو إلى MP4 بجودة عالية.', 'success');
  };

  const exportSrt = () => {
    let cursor = 0;
    const lines = clips.map((c, idx) => {
      const eff = c.durationSec / Math.max(0.5, c.speed);
      const start = formatSrtTime(cursor);
      cursor += eff;
      const end = formatSrtTime(cursor);
      const caption = (c.narration || c.subtitle || c.title).trim();
      return `${idx + 1}\n${start} --> ${end}\n${caption}\n`;
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.title.replace(/\s+/g, '_')}.srt`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('تم تصدير ملف الترجمة .SRT الجاهز لـ TikTok وYouTube!', 'success');
  };

  // Real Keyboard Shortcuts: Space (play/pause), Ctrl+Z (undo), Ctrl+Y (redo), S (split), Delete (delete)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        redo();
      } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        splitSelected();
      } else if (e.key === 'Delete') {
        deleteClip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const applyViralPreset = (preset: 'million-laser' | 'tiktok-shock' | 'luxury-gold' | 'industrial-doc') => {
    const map = {
      'million-laser': {
        label: 'مليونّي ليزري 🔥',
        aspectRatio: '9:16' as const,
        subtitleStyle: 'reels-glow' as SubtitleStyle,
        promoBadge: 'free-delivery' as PromoBadgeId,
        lut: 'industrial-blue' as LutPreset,
        mask: 'none' as MaskPreset,
        textAnim: 'pop' as TextAnimation,
        transition: 'zoom-cross' as TransitionPreset,
        hookFlashText: 'الأقوى في بغداد — وصلت!',
        tickerEnabled: true,
        tickerText: `توصيل مجاني داخل بغداد ★ أصلي 100% مع فحص ★ ${settings.companyNameAr} ★ ${settings.phone} ★`,
        tickerPosition: 'bottom' as const,
        showProgressBar: true,
        ctaFlashEnd: true,
        laserFrame: true,
        filmGrain: false,
        bpm: 128,
      },
      'tiktok-shock': {
        label: 'تيك توك صاعق ⚡',
        aspectRatio: '9:16' as const,
        subtitleStyle: 'emerald-box' as SubtitleStyle,
        promoBadge: 'special-offer' as PromoBadgeId,
        lut: 'high-contrast' as LutPreset,
        mask: 'none' as MaskPreset,
        textAnim: 'typewriter' as TextAnimation,
        transition: 'wipe' as TransitionPreset,
        hookFlashText: 'لا تشتري مضخة قبل تشوف هذا!',
        tickerEnabled: true,
        tickerText: `عرض محدود ★ اتصل الآن ${settings.phone} ★ فحص وتشغيل مضمون قبل التسليم ★`,
        tickerPosition: 'top' as const,
        showProgressBar: true,
        ctaFlashEnd: true,
        laserFrame: true,
        filmGrain: true,
        bpm: 138,
      },
      'luxury-gold': {
        label: 'فخامة ذهبية ✨',
        aspectRatio: '16:9' as const,
        subtitleStyle: 'classic' as SubtitleStyle,
        promoBadge: 'original-100' as PromoBadgeId,
        lut: 'warm-gold' as LutPreset,
        mask: 'cinematic-bars' as MaskPreset,
        textAnim: 'fade-up' as TextAnimation,
        transition: 'fade' as TransitionPreset,
        hookFlashText: `${settings.companyNameAr}`,
        tickerEnabled: false,
        tickerText: '',
        tickerPosition: 'bottom' as const,
        showProgressBar: true,
        ctaFlashEnd: true,
        laserFrame: false,
        filmGrain: true,
        bpm: 96,
      },
      'industrial-doc': {
        label: 'وثائقي صناعي 🎬',
        aspectRatio: '16:9' as const,
        subtitleStyle: 'classic' as SubtitleStyle,
        promoBadge: 'warranty' as PromoBadgeId,
        lut: 'cinematic-teal' as LutPreset,
        mask: 'vignette' as MaskPreset,
        textAnim: 'slide-in' as TextAnimation,
        transition: 'fade' as TransitionPreset,
        hookFlashText: 'جودة هندسية بمعايير عالمية',
        tickerEnabled: true,
        tickerText: `HLEM ★ TURKSAN POMPA ★ IRANIAN PUMP ★ GENERAL TECH ★ D&FU ALHARETH ★ ${settings.phone}`,
        tickerPosition: 'bottom' as const,
        showProgressBar: false,
        ctaFlashEnd: false,
        laserFrame: false,
        filmGrain: true,
        bpm: 108,
      },
    }[preset];

    const updatedClips = clips.map((c, idx) => ({
      ...c,
      lut: map.lut,
      mask: map.mask,
      textAnim: map.textAnim,
      transition: map.transition,
      cameraMove: (idx % 2 === 0 ? 'zoom-in' : 'pan-left') as TimelineClip['cameraMove'],
    }));
    commitChange({
      ...activeProject,
      aspectRatio: map.aspectRatio,
      subtitleStyle: map.subtitleStyle,
      promoBadge: map.promoBadge,
      hookFlashText: map.hookFlashText,
      tickerEnabled: map.tickerEnabled,
      tickerText: map.tickerText,
      tickerPosition: map.tickerPosition,
      showProgressBar: map.showProgressBar,
      ctaFlashEnd: map.ctaFlashEnd,
      laserFrame: map.laserFrame,
      filmGrain: map.filmGrain,
      viralPresetId: preset,
      bpm: map.bpm,
      showLogo: true,
      showPhoneBar: true,
      showBranchesEndCard: true,
      clips: updatedClips,
    });
    onNotify(`تم تطبيق القالب السينمائي «${map.label}» بنقرة واحدة!`, 'success');
  };

  const toggleAdrDubbing = async () => {
    if (adrRecording) {
      if (adrRecorderRef.current && adrRecorderRef.current.state !== 'inactive') {
        adrRecorderRef.current.stop();
      }
      setAdrRecording(false);
      setIsPlaying(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      adrChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) adrChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(adrChunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            commitChange({ ...activeProject, voiceoverDataUrl: reader.result });
            onNotify('تم تسجيل الدبلجة المباشرة ودمجها مع الفيديو!', 'success');
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      adrRecorderRef.current = mr;
      setCurrentTime(0);
      setIsPlaying(true);
      mr.start();
      setAdrRecording(true);
      onNotify('تكلّم الآن أثناء عرض الفيديو! اضغط إيقاف عند الانتهاء.', 'info');
    } catch {
      onNotify('تعذر فتح الميكروفون للدبلجة المباشرة.', 'error');
    }
  };

  const handleStoryAutoAssemble = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 8);
    if (files.length === 0) return;
    const readDataUrl = (file: File) =>
      new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
        r.readAsDataURL(file);
      });
    const urls = (await Promise.all(files.map(readDataUrl))).filter(Boolean);
    const beatDur = Number((60 / Math.max(80, activeProject.bpm || 120) * 6).toFixed(1));
    const newClips: TimelineClip[] = urls.map((url, idx) => ({
      id: `story-${Date.now()}-${idx}`,
      track: 'video',
      title: `لقطة ستوري ${idx + 1}`,
      startSec: idx * beatDur,
      durationSec: Math.max(2.5, Math.min(4.5, beatDur)),
      speed: 1,
      sourceUrl: url,
      mediaType: 'image',
      cameraMove: idx % 3 === 0 ? 'zoom-in' : idx % 3 === 1 ? 'zoom-out' : 'pan-right',
      transition: idx % 2 === 0 ? 'zoom-cross' : 'wipe',
      opacity: 1,
      scaleStart: 1,
      scaleEnd: 1.14,
      brightness: 105,
      contrast: 108,
      saturation: 112,
      chromaKeyEnabled: false,
      chromaKeyColor: '#00ff00',
      chromaKeyTolerance: 35,
      lut: 'industrial-blue',
      mask: 'none',
      textAnim: 'pop',
      subtitle: idx === 0 ? settings.companyNameAr : idx === urls.length - 1 ? `توصيل مجاني داخل بغداد • ${settings.phone}` : 'أصلي 100% ومفحوص قبل التسليم',
      volume: 1,
    }));
    commitChange({
      ...activeProject,
      aspectRatio: '9:16',
      subtitleStyle: 'reels-glow',
      showProgressBar: true,
      laserFrame: true,
      ctaFlashEnd: true,
      tickerEnabled: true,
      clips: newClips,
    });
    setSelectedClipId(newClips[0]?.id || '');
    onNotify(`تم تجميع ستوري 9:16 من ${newClips.length} صور جاهز للتصدير!`, 'success');
    e.target.value = '';
  };

  return (
    <div className="space-y-4 animate-view">
      {activeProject.voiceoverDataUrl && <audio ref={voiceAudioRef} src={activeProject.voiceoverDataUrl} preload="auto" />}
      {activeProject.musicDataUrl && <audio ref={musicAudioRef} src={activeProject.musicDataUrl} loop preload="auto" />}

      {/* Viral Million-View 1-Click Preset Strip */}
      <div className="studio-panel laser-line flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-laser">
            <Zap className="h-4 w-4 text-cyan-400" />
            قوالب فيديوهات مليونية بضغطة:
          </span>
          {(
            [
              { id: 'million-laser', label: 'مليونّي ليزري 🔥' },
              { id: 'tiktok-shock', label: 'تيك توك صاعق ⚡' },
              { id: 'luxury-gold', label: 'فخامة ذهبية ✨' },
              { id: 'industrial-doc', label: 'وثائقي صناعي 🎬' },
            ] as const
          ).map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => applyViralPreset(pr.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                activeProject.viralPresetId === pr.id
                  ? 'btn-laser border-transparent'
                  : 'border-[var(--studio-border)] bg-[var(--studio-elevated)] text-[var(--studio-text)] hover:border-cyan-400/60'
              }`}
            >
              {pr.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={storyInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void handleStoryAutoAssemble(e)} />
          <button
            type="button"
            onClick={() => storyInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-600 hover:text-white transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            صانع ستوري 9:16
          </button>
          <button
            type="button"
            onClick={() => void toggleAdrDubbing()}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              adrRecording
                ? 'border-rose-500 bg-rose-600/25 text-rose-200 animate-pulse'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-600 hover:text-white'
            }`}
          >
            {adrRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {adrRecording ? 'إيقاف وحفظ الدبلجة' : 'دبلجة صوتية مباشرة'}
          </button>
          {ffmpegAvailable === true && (
            <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
              FFmpeg جاهز ✓
            </span>
          )}
        </div>
      </div>

      {/* Top Transport & Export Bar */}
      <div className="studio-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={undoStack.length === 0}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-2 text-[var(--studio-text)] disabled:opacity-35 hover:border-blue-500/40"
            title="تراجع"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={redoStack.length === 0}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-2 text-[var(--studio-text)] disabled:opacity-35 hover:border-blue-500/40"
            title="إعادة"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <select
            value={activeProject.aspectRatio}
            onChange={(e) => commitChange({ ...activeProject, aspectRatio: e.target.value as StudioProject['aspectRatio'] })}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2.5 py-2 text-xs font-semibold text-[var(--studio-text)]"
          >
            <option value="16:9">16:9 عرضي (YouTube / بانر)</option>
            <option value="9:16">9:16 عمودي (Reels / TikTok)</option>
            <option value="4:5">4:5 منشور (IG / FB)</option>
            <option value="1:1">1:1 مربع</option>
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleUploadMedia}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-semibold text-[var(--studio-text)] hover:border-blue-500/50"
          >
            <Upload className="h-3.5 w-3.5 text-blue-400" />
            <span>رفع صورة / فيديو</span>
          </button>

          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={handleUploadMusic}
          />
          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-semibold text-[var(--studio-text)] hover:border-emerald-500/50"
          >
            <Music className="h-3.5 w-3.5 text-emerald-400" />
            <span>{activeProject.musicTrackName ? 'تغيير الموسيقى' : 'إرفاق موسيقى'}</span>
          </button>

          <button
            type="button"
            onClick={beatSyncClips}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-semibold text-[var(--studio-text)] hover:border-emerald-500/50"
          >
            <Wand2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>مزامنة ({activeProject.bpm} BPM)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportSrt}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-600 hover:text-white transition"
            title="تحميل ملف الترجمة SRT لـ TikTok / YouTube / Reels"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>تصدير SRT</span>
          </button>
          <button
            type="button"
            onClick={() => void copyFfmpegCmd()}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-semibold text-[var(--studio-text)] hover:border-blue-500/40"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>أمر FFmpeg MP4</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSafeZones((s) => !s)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${
              showSafeZones
                ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                : 'border-[var(--studio-border)] bg-[var(--studio-elevated)] text-[var(--studio-text)]'
            }`}
            title="إظهار مناطق الأمان للريلز وتيك توك"
          >
            <span>مناطق الأمان</span>
          </button>
          <button
            type="button"
            onClick={openAbThumbnails}
            className="flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-2 text-xs font-bold text-blue-300 hover:bg-blue-600 hover:text-white transition"
            title="مقارنة وتنزيل 3 أغلفة A/B للفيديو"
          >
            <span>أغلفة A/B</span>
          </button>
          <button
            type="button"
            onClick={() => void exportAllRatiosBatch()}
            disabled={exporting}
            className="flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-600 hover:text-white transition disabled:opacity-45"
            title="تصدير تلقائي لـ 9:16 و 1:1 و 16:9 دفعة واحدة"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{batchRatioExporting ? `تصدير ×3 ${exportProgress}%` : 'تصدير ×3 مقاسات'}</span>
          </button>
          {ffmpegAvailable && (
            <button
              type="button"
              onClick={() => void exportWebmWithMixedAudio(true)}
              disabled={exporting}
              className="btn-laser flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs disabled:opacity-50"
            >
              {exporting || mp4Converting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span>{mp4Converting ? 'تحويل MP4...' : exporting ? `${exportProgress}%` : 'تصدير HD MP4 مباشر'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void exportWebmWithMixedAudio(false)}
            disabled={exporting}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-blue-600 to-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-blue-900/30 hover:opacity-95 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span>{exporting ? `${exportProgress}%` : 'WebM + الصوت'}</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Live Canvas Monitor */}
        <div className="studio-panel flex flex-col justify-between gap-3 rounded-2xl p-4 lg:col-span-7">
          <div className="relative flex w-full items-center justify-center rounded-xl bg-[#03060C] p-3 border border-[var(--studio-border)]">
            <canvas ref={canvasRef} className="max-h-[420px] w-auto max-w-full rounded-lg shadow-2xl" />
            {showSafeZones && (
              <div className="pointer-events-none absolute inset-6 flex items-center justify-center">
                <div className="h-full w-full max-w-[82%] border-2 border-dashed border-amber-400/70 rounded-lg relative">
                  <span className="absolute top-1.5 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                    منطقة آمنة Reels / TikTok
                  </span>
                  <div className="absolute bottom-0 inset-x-0 h-[18%] border-t border-dashed border-rose-400/60 bg-rose-500/10" />
                  <div className="absolute inset-y-0 left-0 w-[14%] border-r border-dashed border-rose-400/60 bg-rose-500/10" />
                </div>
              </div>
            )}
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-l from-blue-600 to-emerald-600 text-white shadow-md hover:opacity-90"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <span className="font-mono-tech text-xs font-semibold text-[var(--studio-text)]">
                {formatTimecode(currentTime)} <span className="text-[var(--studio-muted)]">/ {formatTimecode(totalDuration)}</span>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.05}
              value={currentTime}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
              className="h-1.5 flex-1 min-w-[160px] accent-blue-500"
            />
          </div>

          {/* Keyless AI Scene Generator Strip */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]/60 p-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
            <input
              value={aiImgPrompt}
              onChange={(e) => setAiImgPrompt(e.target.value)}
              placeholder="وصف مشهد جديد بالذكاء الاصطناعي (بدون مفتاح API!)..."
              className="flex-1 min-w-[160px] bg-transparent text-xs text-[var(--studio-text)] placeholder:text-[var(--studio-muted)] focus:outline-none"
            />
            <select
              value={aiImgModel}
              onChange={(e) => setAiImgModel(e.target.value)}
              className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1 text-[11px] font-bold text-[var(--studio-text)]"
            >
              {POLLINATIONS_IMAGE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void generateKeylessSceneImage()}
              disabled={generatingAiImg || !aiImgPrompt.trim()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-45"
            >
              {generatingAiImg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Film className="h-3.5 w-3.5" />}
              <span>{generatingAiImg ? 'جارٍ التوليد...' : 'توليد مشهد مجاني'}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[var(--studio-muted)] px-1">
            <span>اختصارات:</span>
            <span><kbd className="rounded border border-[var(--studio-border)] px-1 font-mono-tech">Space</kbd> تشغيل/إيقاف</span>
            <span><kbd className="rounded border border-[var(--studio-border)] px-1 font-mono-tech">S</kbd> تقسيم</span>
            <span><kbd className="rounded border border-[var(--studio-border)] px-1 font-mono-tech">Del</kbd> حذف</span>
            <span><kbd className="rounded border border-[var(--studio-border)] px-1 font-mono-tech">Ctrl+Z</kbd> تراجع</span>
          </div>
        </div>

        {/* Clip Effects & Brand Overlays Inspector */}
        <div className="studio-panel space-y-3 rounded-2xl p-4 lg:col-span-5 max-h-[560px] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-[var(--studio-border)] pb-2.5">
            <h3 className="text-sm font-bold text-[var(--studio-text)]">خصائص المشهد والهوية</h3>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => moveClip(-1)} className="rounded p-1.5 hover:bg-white/10" title="تقديم">
                <ChevronRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => moveClip(1)} className="rounded p-1.5 hover:bg-white/10" title="تأخير">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={duplicateSelected} className="rounded p-1.5 hover:bg-white/10" title="نسخ">
                <CopyPlus className="h-4 w-4 text-emerald-400" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedClip) return;
                  commitChange({
                    ...activeProject,
                    clips: clips.map((c) => ({
                      ...c,
                      brightness: selectedClip.brightness,
                      contrast: selectedClip.contrast,
                      saturation: selectedClip.saturation,
                      lut: selectedClip.lut,
                      mask: selectedClip.mask,
                    })),
                  });
                  onNotify('تم تطبيق ألوان وإعدادات المشهد الحالي على جميع المشاهد!', 'success');
                }}
                className="rounded px-2 py-1 text-[10px] font-bold text-amber-300 border border-amber-500/30 hover:bg-amber-500/15"
                title="تطبيق التلوين والفلتر على كل المشاهد"
              >
                نسخ اللون للكل
              </button>
              <button type="button" onClick={splitSelected} className="rounded p-1.5 hover:bg-white/10" title="تقسيم">
                <Scissors className="h-4 w-4 text-blue-400" />
              </button>
              <button type="button" onClick={deleteClip} className="rounded p-1.5 hover:bg-rose-500/20" title="حذف">
                <Trash2 className="h-4 w-4 text-rose-400" />
              </button>
            </div>
          </div>

          {selectedClip && (
            <div className="space-y-3 text-xs">
              <input
                value={selectedClip.title}
                onChange={(e) => updateSelected({ title: e.target.value })}
                className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-semibold text-[var(--studio-text)]"
              />
              <input
                value={selectedClip.subtitle || ''}
                onChange={(e) => updateSelected({ subtitle: e.target.value })}
                placeholder="النص المتحرك / الترجمة على الشاشة"
                className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>المدة ({selectedClip.durationSec}s)</span>
                  <input
                    type="range"
                    min={1.5}
                    max={15}
                    step={0.5}
                    value={selectedClip.durationSec}
                    onChange={(e) => updateSelected({ durationSec: Number(e.target.value) })}
                    className="w-full accent-blue-500"
                  />
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>السرعة ({selectedClip.speed}x)</span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={selectedClip.speed}
                    onChange={(e) => updateSelected({ speed: Number(e.target.value) })}
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>Keyframe بداية ({selectedClip.scaleStart.toFixed(2)}x)</span>
                  <input
                    type="range"
                    min={0.8}
                    max={1.5}
                    step={0.02}
                    value={selectedClip.scaleStart}
                    onChange={(e) => updateSelected({ scaleStart: Number(e.target.value) })}
                    className="w-full accent-blue-500"
                  />
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>Keyframe نهاية ({selectedClip.scaleEnd.toFixed(2)}x)</span>
                  <input
                    type="range"
                    min={0.8}
                    max={1.5}
                    step={0.02}
                    value={selectedClip.scaleEnd}
                    onChange={(e) => updateSelected({ scaleEnd: Number(e.target.value) })}
                    className="w-full accent-emerald-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>الانتقال</span>
                  <select
                    value={selectedClip.transition}
                    onChange={(e) => updateSelected({ transition: e.target.value as TransitionPreset })}
                    className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="none">بدون</option>
                    <option value="fade">Fade</option>
                    <option value="slide-left">Slide Left</option>
                    <option value="wipe">Wipe</option>
                    <option value="zoom-cross">Zoom Cross</option>
                    <option value="glitch-laser">Glitch ليزري ⚡</option>
                    <option value="whip-pan">Whip Pan سريع</option>
                    <option value="flash-white">Flash فلاش أبيض</option>
                    <option value="zoom-blur">Zoom Blur سينمائي</option>
                  </select>
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>LUT الألوان</span>
                  <select
                    value={selectedClip.lut}
                    onChange={(e) => updateSelected({ lut: e.target.value as LutPreset })}
                    className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="none">طبيعي</option>
                    <option value="industrial-blue">Industrial Blue</option>
                    <option value="cinematic-teal">Cinematic Teal</option>
                    <option value="emerald-brand">Emerald Brand</option>
                    <option value="warm-gold">Warm Gold</option>
                    <option value="high-contrast">High Contrast</option>
                  </select>
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>القناع (Mask)</span>
                  <select
                    value={selectedClip.mask}
                    onChange={(e) => updateSelected({ mask: e.target.value as MaskPreset })}
                    className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="none">بدون</option>
                    <option value="cinematic-bars">Cinematic Bars</option>
                    <option value="vignette">Vignette</option>
                    <option value="rounded">Rounded</option>
                    <option value="circle">Circle</option>
                  </select>
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>حركة النص</span>
                  <select
                    value={selectedClip.textAnim}
                    onChange={(e) => updateSelected({ textAnim: e.target.value as TextAnimation })}
                    className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="fade-up">Fade Up</option>
                    <option value="typewriter">Typewriter</option>
                    <option value="pop">Pop</option>
                    <option value="slide-in">Slide In</option>
                    <option value="none">ثابت</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>سطوع {selectedClip.brightness}%</span>
                  <input type="range" min={50} max={150} value={selectedClip.brightness} onChange={(e) => updateSelected({ brightness: Number(e.target.value) })} className="w-full accent-blue-500" />
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>تباين {selectedClip.contrast}%</span>
                  <input type="range" min={50} max={160} value={selectedClip.contrast} onChange={(e) => updateSelected({ contrast: Number(e.target.value) })} className="w-full accent-blue-500" />
                </label>
                <label className="space-y-1 text-[var(--studio-muted)]">
                  <span>تشبع {selectedClip.saturation}%</span>
                  <input type="range" min={0} max={200} value={selectedClip.saturation} onChange={(e) => updateSelected({ saturation: Number(e.target.value) })} className="w-full accent-blue-500" />
                </label>
              </div>

              {/* Chroma Key */}
              <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]/60 p-2.5 space-y-2">
                <label className="flex items-center justify-between text-[var(--studio-text)]">
                  <span className="font-semibold">Chroma Key (إزالة الكرومة)</span>
                  <input type="checkbox" checked={selectedClip.chromaKeyEnabled} onChange={(e) => updateSelected({ chromaKeyEnabled: e.target.checked })} className="accent-emerald-500" />
                </label>
                {selectedClip.chromaKeyEnabled && (
                  <div className="flex items-center gap-2">
                    <input type="color" value={selectedClip.chromaKeyColor} onChange={(e) => updateSelected({ chromaKeyColor: e.target.value })} className="h-7 w-10 rounded border-0 bg-transparent" />
                    <input type="range" min={5} max={95} value={selectedClip.chromaKeyTolerance} onChange={(e) => updateSelected({ chromaKeyTolerance: Number(e.target.value) })} className="flex-1 accent-emerald-500" />
                    <span className="font-mono-tech text-[11px]">{selectedClip.chromaKeyTolerance}</span>
                  </div>
                )}
              </div>

              {/* Official Brand Overlays + Subtitle Style + Promo Badge + Logo Picker */}
              <div className="space-y-2.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]/50 p-3">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <label className="space-y-1 text-[var(--studio-muted)]">
                    <span>نمط الترجمة (Captions)</span>
                    <select
                      value={activeProject.subtitleStyle || 'classic'}
                      onChange={(e) => commitChange({ ...activeProject, subtitleStyle: e.target.value as SubtitleStyle })}
                      className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5 text-[var(--studio-text)]"
                    >
                      <option value="classic">كلاسيك داكن</option>
                      <option value="reels-glow">Reels / TikTok متوهج</option>
                      <option value="emerald-box">شريط زمردي واضح</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-[var(--studio-muted)]">
                    <span>شارة العرض (Promo Badge)</span>
                    <select
                      value={activeProject.promoBadge || 'none'}
                      onChange={(e) => commitChange({ ...activeProject, promoBadge: e.target.value as PromoBadgeId })}
                      className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5 text-[var(--studio-text)]"
                    >
                      {PROMO_BADGES.map((b) => (
                        <option key={b.id} value={b.id}>{b.labelAr}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div>
                  <div className="mb-1 text-[11px] font-bold text-[var(--studio-muted)]">
                    اختر شعار الوكالة المعروض على الفيديو:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {OFFICIAL_BRAND_LOGOS.map((lg) => {
                      const active = (activeProject.brandLogoUrl || settings.logoUrl) === lg.url;
                      return (
                        <button
                          key={lg.id}
                          type="button"
                          onClick={() => commitChange({ ...activeProject, showLogo: true, brandLogoUrl: lg.url })}
                          className={`flex h-9 items-center rounded-lg border bg-white px-2 transition ${
                            active ? 'border-emerald-500 ring-2 ring-emerald-400/50' : 'border-slate-300 opacity-80 hover:opacity-100'
                          }`}
                          title={lg.name}
                        >
                          <img src={lg.url} alt={lg.name} className="h-6 max-w-[54px] object-contain" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <label className="flex items-center gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5">
                    <input type="checkbox" checked={activeProject.showLogo} onChange={(e) => commitChange({ ...activeProject, showLogo: e.target.checked })} className="accent-blue-500" />
                    <span>إظهار الشعار</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5">
                    <input type="checkbox" checked={activeProject.showPhoneBar} onChange={(e) => commitChange({ ...activeProject, showPhoneBar: e.target.checked })} className="accent-blue-500" />
                    <span>شريط 07713213240</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.showBrandsStrip)} onChange={(e) => commitChange({ ...activeProject, showBrandsStrip: e.target.checked })} className="accent-emerald-500" />
                    <span>شريط الوكالات</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.beforeAfterMode)} onChange={(e) => commitChange({ ...activeProject, beforeAfterMode: e.target.checked })} className="accent-amber-500" />
                    <span>مقارنة قبل/بعد</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 col-span-2">
                    <input type="checkbox" checked={activeProject.showBranchesEndCard} onChange={(e) => commitChange({ ...activeProject, showBranchesEndCard: e.target.checked })} className="accent-emerald-500" />
                    <span>بطاقة الفروع الثلاثة في نهاية الفيديو</span>
                  </label>
                </div>
              </div>

              {/* Viral Million-View FX & Ticker Panel */}
              <div className="space-y-2.5 rounded-xl border border-cyan-500/30 bg-cyan-950/15 p-3 text-[11px]">
                <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" /> مؤثرات الإعلان المليونّي (ليزر · شريط عروض · خطّاف)
                </div>
                <input
                  value={activeProject.hookFlashText || ''}
                  onChange={(e) => commitChange({ ...activeProject, hookFlashText: e.target.value })}
                  placeholder="عنوان خطّاف بأول ثانيتين (مثال: الأقوى في بغداد!)"
                  className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.laserFrame)} onChange={(e) => commitChange({ ...activeProject, laserFrame: e.target.checked })} className="accent-cyan-400" />
                    <span>إطار ليزر متوهج</span>
                  </label>
                  <label className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.showProgressBar)} onChange={(e) => commitChange({ ...activeProject, showProgressBar: e.target.checked })} className="accent-cyan-400" />
                    <span>شريط تقدم علوي</span>
                  </label>
                  <label className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.ctaFlashEnd)} onChange={(e) => commitChange({ ...activeProject, ctaFlashEnd: e.target.checked })} className="accent-emerald-400" />
                    <span>نبض زر واتساب</span>
                  </label>
                  <label className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.filmGrain)} onChange={(e) => commitChange({ ...activeProject, filmGrain: e.target.checked })} className="accent-amber-400" />
                    <span>تحبيب سينمائي</span>
                  </label>
                </div>
                <label className="flex items-center justify-between gap-2 pt-1">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--studio-text)]">
                    <input type="checkbox" checked={Boolean(activeProject.tickerEnabled)} onChange={(e) => commitChange({ ...activeProject, tickerEnabled: e.target.checked })} className="accent-emerald-400" />
                    شريط أخبار/عروض متحرك (Ticker)
                  </span>
                  <select
                    value={activeProject.tickerPosition || 'bottom'}
                    onChange={(e) => commitChange({ ...activeProject, tickerPosition: e.target.value as 'top' | 'bottom' })}
                    className="rounded border border-[var(--studio-border)] bg-[var(--studio-bg)] px-1.5 py-0.5 text-[10px]"
                  >
                    <option value="bottom">أسفل</option>
                    <option value="top">أعلى</option>
                  </select>
                </label>
                {activeProject.tickerEnabled && (
                  <input
                    value={activeProject.tickerText || ''}
                    onChange={(e) => commitChange({ ...activeProject, tickerText: e.target.value })}
                    placeholder="نص الشريط المتحرك..."
                    className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)]"
                  />
                )}
              </div>

              {/* Next-Gen Cinema FX Panel (Hormozi Captions, Logo Intro, Particles, Auto-Ducking) */}
              <div className="space-y-2.5 rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3 text-[11px]">
                <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> محرك السينما المتقدم (كابشن متفاعل · جسيمات · إنترو)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.autoCaptionsHormozi)} onChange={(e) => commitChange({ ...activeProject, autoCaptionsHormozi: e.target.checked })} className="accent-yellow-400" />
                    <span>كابشن كلمة بكلمة 🔥</span>
                  </label>
                  <label className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.logoIntroEnabled)} onChange={(e) => commitChange({ ...activeProject, logoIntroEnabled: e.target.checked })} className="accent-cyan-400" />
                    <span>إنترو ليزر للشعار</span>
                  </label>
                  <label className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5">
                    <input type="checkbox" checked={Boolean(activeProject.autoDucking)} onChange={(e) => commitChange({ ...activeProject, autoDucking: e.target.checked })} className="accent-emerald-400" />
                    <span>Auto-Ducking للصوت</span>
                  </label>
                  <div className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1">
                    <span className="text-[var(--studio-muted)]">لون الكلمة:</span>
                    <input type="color" value={activeProject.captionColor || '#facc15'} onChange={(e) => commitChange({ ...activeProject, captionColor: e.target.value })} className="h-5 w-7 rounded border-0 bg-transparent" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-[var(--studio-muted)]">
                    <span>جسيمات سينمائية</span>
                    <select
                      value={activeProject.particlesMode || 'none'}
                      onChange={(e) => commitChange({ ...activeProject, particlesMode: e.target.value as StudioProject['particlesMode'] })}
                      className="w-full rounded border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1 text-[var(--studio-text)]"
                    >
                      <option value="none">بدون</option>
                      <option value="sparks">شرارات صناعية ✨</option>
                      <option value="bokeh">إضاءة Bokeh ناعمة</option>
                      <option value="laser-rain">مطر ليزري ⚡</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-[var(--studio-muted)]">
                    <span>جودة التصدير</span>
                    <select
                      value={activeProject.exportQuality || 'hd'}
                      onChange={(e) => commitChange({ ...activeProject, exportQuality: e.target.value as StudioProject['exportQuality'] })}
                      className="w-full rounded border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1 text-[var(--studio-text)]"
                    >
                      <option value="draft">سريع (8GB RAM)</option>
                      <option value="hd">HD قياسي (5 Mbps)</option>
                      <option value="ultra">Ultra سينمائي (8 Mbps)</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Audio Mixer */}
              <div className="space-y-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]/60 p-3">
                <div className="flex items-center gap-2 text-[11px] font-bold text-[var(--studio-text)]">
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>مكساج الصوت (مدمج في التصدير)</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[var(--studio-muted)]">
                  <span className="w-16">التعليق</span>
                  <input type="range" min={0} max={1} step={0.05} value={activeProject.voiceVolume} onChange={(e) => commitChange({ ...activeProject, voiceVolume: Number(e.target.value) })} className="flex-1 accent-emerald-500" />
                  <span className="w-9 text-left font-mono-tech">{Math.round(activeProject.voiceVolume * 100)}%</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[var(--studio-muted)]">
                  <span className="w-16">الموسيقى</span>
                  <input type="range" min={0} max={1} step={0.05} value={activeProject.musicVolume} onChange={(e) => commitChange({ ...activeProject, musicVolume: Number(e.target.value) })} className="flex-1 accent-blue-500" />
                  <span className="w-9 text-left font-mono-tech">{Math.round(activeProject.musicVolume * 100)}%</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Brand Media Shelf */}
      <div className="studio-panel rounded-2xl p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-bold text-[var(--studio-text)]">قوالب مشاهد جنة الحارث الجاهزة (انقر لإضافة مشهد فوري)</span>
          <span className="font-mono-tech text-[10px] text-emerald-400">Official Brand Pack</span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {BRAND_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => {
                const clip: TimelineClip = {
                  id: `tpl-${Date.now()}`,
                  track: 'video',
                  title: tpl.label,
                  startSec: totalDuration,
                  durationSec: 4,
                  speed: 1,
                  sourceUrl: tpl.url,
                  mediaType: 'image',
                  cameraMove: 'zoom-in',
                  transition: 'fade',
                  opacity: 1,
                  scaleStart: 1,
                  scaleEnd: 1.08,
                  brightness: 103,
                  contrast: 106,
                  saturation: 106,
                  chromaKeyEnabled: false,
                  chromaKeyColor: '#00ff00',
                  chromaKeyTolerance: 35,
                  lut: 'none',
                  mask: 'none',
                  textAnim: 'fade-up',
                  subtitle: tpl.subtitle,
                  volume: 1,
                };
                commitChange({ ...activeProject, clips: [...clips, clip] });
                setSelectedClipId(clip.id);
                onNotify(`تمت إضافة "${tpl.label}" للتايملاين.`, 'success');
              }}
              className="group flex shrink-0 items-center gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-1.5 pr-2.5 transition hover:border-blue-500/60"
            >
              <img src={tpl.url} alt={tpl.label} className="h-9 w-12 rounded-lg object-cover bg-white" />
              <span className="text-[11px] font-semibold text-[var(--studio-text)] whitespace-nowrap">{tpl.label}</span>
              <Plus className="h-3.5 w-3.5 text-blue-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Multi-Track Timeline */}
      <div className="studio-panel timeline-grid space-y-2.5 rounded-2xl p-4 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--studio-text)]">التايملاين متعدد المسارات (Multi-Track Timeline)</span>
          <div className="flex items-center gap-2 text-[11px] text-[var(--studio-muted)]">
            <span>تكبير التايملاين</span>
            <input type="range" min={1} max={2.5} step={0.1} value={timelineZoom} onChange={(e) => setTimelineZoom(Number(e.target.value))} className="w-24 accent-blue-500" />
          </div>
        </div>

        <div className="space-y-2" style={{ minWidth: `${Math.round(680 * timelineZoom)}px` }}>
          {/* Video Track */}
          <div className="flex items-center gap-2">
            <div className="w-20 shrink-0 rounded-lg bg-blue-600/20 border border-blue-500/30 px-2 py-2.5 text-center text-[11px] font-bold text-blue-400">
              Video 1
            </div>
            <div className="flex flex-1 gap-1.5">
              {clips.map((c, cIdx) => {
                const effDur = c.durationSec / Math.max(0.5, c.speed);
                const pct = (effDur / totalDuration) * 100;
                const isSel = c.id === selectedClip?.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    draggable
                    onDragStart={() => setDragClipIdx(cIdx)}
                    onDragOver={(ev) => ev.preventDefault()}
                    onDrop={() => handleDropClip(cIdx)}
                    onClick={() => {
                      setSelectedClipId(c.id);
                      const startAt = clips
                        .slice(0, cIdx)
                        .reduce((a, item) => a + item.durationSec / Math.max(0.5, item.speed), 0);
                      setCurrentTime(startAt);
                    }}
                    title="اسحب لإعادة ترتيب المشهد"
                    style={{ width: `${Math.max(11, pct)}%` }}
                    className={`relative flex h-14 cursor-grab active:cursor-grabbing items-center gap-2 overflow-hidden rounded-xl border px-2 text-right transition ${
                      isSel
                        ? 'border-blue-400 bg-blue-600/30 ring-1 ring-blue-400/60'
                        : 'border-[var(--studio-border)] bg-[var(--studio-elevated)] hover:border-blue-500/45'
                    } ${dragClipIdx === cIdx ? 'opacity-50 scale-95' : ''}`}
                  >
                    {c.mediaType === 'video' ? (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-950 text-blue-300">
                        <Film className="h-5 w-5" />
                      </div>
                    ) : (
                      <img src={c.sourceUrl} alt={c.title} className="h-10 w-10 shrink-0 rounded-lg object-cover bg-white" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-semibold text-white">{c.title}</div>
                      <div className="font-mono-tech text-[10px] text-blue-300">
                        {effDur.toFixed(1)}s · {c.speed}x {c.mediaType === 'video' ? '· MP4' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overlay Track */}
          <div className="flex items-center gap-2">
            <div className="w-20 shrink-0 rounded-lg bg-amber-600/15 border border-amber-500/30 px-2 py-1.5 text-center text-[11px] font-bold text-amber-400">
              Text FX
            </div>
            <div className="flex flex-1 gap-1.5">
              {clips.map((c) => (
                <div
                  key={`ov-${c.id}`}
                  style={{ width: `${Math.max(11, (c.durationSec / Math.max(0.5, c.speed) / totalDuration) * 100)}%` }}
                  className="truncate rounded-lg border border-amber-500/25 bg-amber-950/30 px-2 py-1.5 text-[10px] text-amber-200"
                >
                  {c.subtitle || '—'}
                </div>
              ))}
            </div>
          </div>

          {/* Voiceover Track */}
          <div className="flex items-center gap-2">
            <div className="w-20 shrink-0 rounded-lg bg-emerald-600/15 border border-emerald-500/30 px-2 py-1.5 text-center text-[11px] font-bold text-emerald-400">
              Voice
            </div>
            <div className="flex-1 rounded-lg border border-emerald-500/25 bg-emerald-950/25 px-3 py-1.5 text-[11px] text-emerald-300">
              {activeProject.voiceoverDataUrl
                ? `تعليق صوتي WAV مرفق — مستوى ${Math.round(activeProject.voiceVolume * 100)}%`
                : 'لا يوجد تعليق صوتي — أضفه من مختبر الصوت العراقي'}
            </div>
          </div>

          {/* Music Track */}
          <div className="flex items-center gap-2">
            <div className="w-20 shrink-0 rounded-lg bg-indigo-600/15 border border-indigo-500/30 px-2 py-1.5 text-center text-[11px] font-bold text-indigo-300">
              Music
            </div>
            <div className="flex-1 rounded-lg border border-indigo-500/25 bg-indigo-950/25 px-3 py-1.5 text-[11px] text-indigo-200">
              {activeProject.musicTrackName
                ? `${activeProject.musicTrackName} — مستوى ${Math.round(activeProject.musicVolume * 100)}%`
                : 'يمكنك إرفاق موسيقى خلفية MP3/WAV من الشريط العلوي ليتم دمجها في التصدير'}
            </div>
          </div>
        </div>
      </div>
      {/* A/B Thumbnail Studio Modal */}
      {thumbModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setThumbModalOpen(false)}
        >
          <div
            className="studio-panel laser-line w-full max-w-4xl rounded-2xl p-5 space-y-4 animate-view"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--studio-border)] pb-3">
              <h3 className="text-sm font-black text-laser">استوديو مقارنة الأغلفة (A/B Thumbnail Studio)</h3>
              <button
                type="button"
                onClick={() => setThumbModalOpen(false)}
                className="rounded-lg border border-[var(--studio-border)] px-3 py-1 text-xs font-bold"
              >
                إغلاق
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {thumbPreviews.map((tp) => (
                <div key={tp.label} className="space-y-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/60 p-2.5">
                  <img src={tp.dataUrl} alt={tp.label} className="w-full rounded-lg border border-white/10" />
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">{tp.label}</span>
                    <a
                      href={tp.dataUrl}
                      download={`${activeProject.title.replace(/\s+/g, '_')}_${tp.label}.png`}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      تنزيل PNG
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
