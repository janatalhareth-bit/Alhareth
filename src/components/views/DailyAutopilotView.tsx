import { useEffect, useState } from 'react';
import {
  Activity,
  CloudSun,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  CheckCircle2,
  FileCheck2,
  Film,
  CalendarClock,
} from 'lucide-react';
import type { SocialScheduledPost, StudioDatabase, StudioSection } from '../../types/studio';

interface DailyAutopilotViewProps {
  db: StudioDatabase;
  onAddSocialPost: (post: SocialScheduledPost) => void;
  onClearActivity: () => void;
  onNavigate: (s: StudioSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

interface WeatherData {
  city: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  campaignTip: string;
}

export function DailyAutopilotView({
  db,
  onAddSocialPost,
  onClearActivity,
  onNavigate,
  onNotify,
}: DailyAutopilotViewProps) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [sendingTg, setSendingTg] = useState(false);
  const [generatedBrief, setGeneratedBrief] = useState('');

  const fetchWeather = async () => {
    setLoadingWeather(true);
    try {
      const r = await fetch('/api/context/baghdad-weather');
      if (!r.ok) return;
      const d = (await r.json()) as WeatherData;
      setWeather(d);
    } catch {
      // ignore offline
    } finally {
      setLoadingWeather(false);
    }
  };

  useEffect(() => {
    void fetchWeather();
  }, []);

  const overdueQuotes = db.quotations.filter(
    (q) => (q.status === 'draft' || q.status === 'sent') && Date.now() - Date.parse(q.createdAt || q.issueDate) > 3 * 86400000
  );
  const pinnedNotes = db.notes.filter((n) => n.pinned).slice(0, 5);
  const logs = db.activityLog ?? [];

  const launchDailyMission = () => {
    const tip =
      weather?.campaignTip ||
      'ركز اليوم على إعلان سريع يبرز قوة الوكالات الأصلية والفحص قبل التسليم مع التوصيل المجاني داخل بغداد!';
    const caption = `🔥 عرض اليوم من ${db.settings.companyNameAr}\n\n${tip}\n\n📞 للطلب والاستفسار واتساب: ${db.settings.phone}\n🚚 توصيل مجاني داخل بغداد!`;
    const post: SocialScheduledPost = {
      id: `daily-${Date.now()}`,
      platform: 'telegram',
      title: `حملة اليوم الذكية — ${new Date().toLocaleDateString('ar-IQ')}`,
      caption,
      hashtags: '#جنة_الحارث #بغداد #مضخات #عراق',
      scheduledAt: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    onAddSocialPost(post);
    setGeneratedBrief(caption);
    onNotify('تم تجهيز وإدراج مهمة اليوم في جدول النشر!', 'success');
  };

  const sendSummaryToTelegram = async () => {
    setSendingTg(true);
    const summary =
      generatedBrief ||
      `📋 ملخص استوديو جنة الحارث — ${new Date().toLocaleDateString('ar-IQ')}\n` +
        `• طقس بغداد: ${weather ? `${weather.temperatureC}°م` : 'غير متاح'}\n` +
        `• التوصية: ${weather?.campaignTip || 'إنتاج ريلز جديد اليوم'}\n` +
        `• عروض الأسعار المتأخرة (+3 أيام): ${overdueQuotes.length}\n` +
        `• ملاحظات مثبتة: ${pinnedNotes.length}\n` +
        `• منشورات مجدولة: ${db.socialPosts.filter((p) => p.status === 'scheduled').length}`;
    try {
      const r = await fetch('/api/publish/telegram-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: summary }),
      });
      const d = (await r.json()) as { ok?: boolean; error?: string };
      if (!r.ok || !d.ok) throw new Error(d.error || 'تعذر الإرسال لتليجرام.');
      onNotify('تم إرسال ملخص اليوم إلى قناة تليجرام بنجاح!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Telegram غير مضبوط في .env.', 'info');
    } finally {
      setSendingTg(false);
    }
  };

  return (
    <div className="space-y-5 animate-view">
      {/* Live Baghdad Weather & Mission Hero */}
      <div className="studio-panel holo-card laser-line rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl hud-badge text-amber-300">
              <CloudSun className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-black text-laser">مهمة اليوم التلقائية — نظام القيادة الذكي</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                يربط طقس بغداد الحي + عروض الأسعار المتأخرة + مهامك المثبتة + سجل نشاط الاستوديو.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={launchDailyMission}
              className="btn-laser inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Sparkles className="h-4 w-4" /> أطلق حملة اليوم التلقائية
            </button>
            <button
              type="button"
              onClick={() => void sendSummaryToTelegram()}
              disabled={sendingTg}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-600 hover:text-white transition"
            >
              {sendingTg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              إرسال الملخص لتليجرام
            </button>
          </div>
        </div>

        {/* Live Weather Strip */}
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/60 p-3">
            <div className="text-[10px] font-bold text-[var(--studio-muted)]">طقس بغداد المباشر</div>
            <div className="mt-1 font-mono-tech text-2xl font-black text-[var(--laser-2)]">
              {loadingWeather ? '...' : weather ? `${weather.temperatureC}°C` : '—'}
            </div>
            {weather && (
              <div className="text-[10px] text-[var(--studio-muted)]">
                رطوبة {weather.humidityPct}% • رياح {weather.windKmh} كم/س
              </div>
            )}
          </div>
          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/60 p-3 md:col-span-2 flex flex-col justify-center">
            <div className="text-[10px] font-bold text-emerald-400">توصية الحملة حسب الجو الآن</div>
            <div className="mt-1 text-xs font-bold text-[var(--studio-text)] leading-relaxed">
              {weather?.campaignTip || 'اضغط تحديث لجلب توصية اليوم الذكية لشركة جنة الحارث.'}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/60 p-3 flex flex-col justify-between">
            <div className="text-[10px] font-bold text-amber-400">متابعة عروض الأسعار (+3 أيام)</div>
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-2xl font-black text-amber-300">{overdueQuotes.length}</span>
              <button
                type="button"
                onClick={() => onNavigate('quotations')}
                className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500/35"
              >
                عرض الأسعار
              </button>
            </div>
          </div>
        </div>

        {generatedBrief && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3 text-xs whitespace-pre-wrap text-emerald-100">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> تم إنشاء مسودة حملة اليوم وإرسالها لجدول النشر:
            </div>
            {generatedBrief}
          </div>
        )}
      </div>

      {/* Quick Actions + Pinned Notes */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="studio-panel space-y-3 rounded-2xl p-4 lg:col-span-5">
          <h3 className="text-xs font-black flex items-center gap-1.5">
            <CalendarClock className="h-4 w-4 text-[var(--laser-2)]" /> مهامك المثبتة لليوم ({pinnedNotes.length})
          </h3>
          {pinnedNotes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--studio-border)] p-4 text-center text-xs text-[var(--studio-muted)]">
              لا توجد ملاحظات مثبتة حالياً — ثبّت مهامك من تبويب الملاحظات.
            </div>
          ) : (
            <div className="space-y-2">
              {pinnedNotes.map((n) => (
                <div key={n.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/55 p-3 text-xs">
                  <div className="font-bold text-[var(--studio-text)]">{n.title}</div>
                  <div className="mt-0.5 line-clamp-2 text-[11px] text-[var(--studio-muted)]">{n.content}</div>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('editor')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] py-2 text-xs font-bold hover:border-[var(--laser-2)]"
            >
              <Film className="h-3.5 w-3.5 text-[var(--laser-2)]" /> اصنع فيديو اليوم
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quotations')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] py-2 text-xs font-bold hover:border-[var(--laser-3)]"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-[var(--laser-3)]" /> عرض سعر جديد
            </button>
          </div>
        </div>

        {/* Real Activity Log */}
        <div className="studio-panel space-y-3 rounded-2xl p-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--studio-border)] pb-2">
            <h3 className="text-xs font-black flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-[var(--laser-3)]" /> سجل نشاط الاستوديو (آخر {logs.length} حركة)
            </h3>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={onClearActivity}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3 w-3" /> مسح السجل
              </button>
            )}
          </div>
          {logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--studio-border)] p-6 text-center text-xs text-[var(--studio-muted)]">
              سيبدأ تسجيل تنقلاتك وحفظ المشاريع والعروض تلقائياً هنا.
            </div>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--studio-text)]">{entry.action}</span>
                  </div>
                  <span className="shrink-0 font-mono-tech text-[10px] text-[var(--studio-muted)]" dir="ltr">
                    {new Date(entry.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
