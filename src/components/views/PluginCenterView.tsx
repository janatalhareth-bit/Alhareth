import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  HardDrive,
  KeyRound,
  Loader2,
  Plug,
  Plus,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  AI_PLUGIN_REGISTRY,
  POLLINATIONS_TEXT_MODELS,
  type PluginDefinition,
} from '../../data/studioDefaults';
import type { StudioDatabase } from '../../types/studio';

interface PluginCenterViewProps {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

interface TestState {
  status: 'idle' | 'testing' | 'ok' | 'error';
  message?: string;
}

type AuthTab = 'all' | 'keyless' | 'local' | 'cloud-key' | 'ram8';

export function PluginCenterView({ db, onUpdateDb, onNotify }: PluginCenterViewProps) {
  const [tab, setTab] = useState<AuthTab>('all');
  const [testResults, setTestResults] = useState<Record<string, TestState>>({});
  const [serverStatus, setServerStatus] = useState<Record<string, boolean>>({});
  const [newPlugin, setNewPlugin] = useState({
    name: '',
    authMode: 'local' as 'keyless' | 'local' | 'key',
    endpointUrl: '',
    modelName: '',
    notes: '',
  });

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d) => setServerStatus(d as Record<string, boolean>))
      .catch(() => undefined);
  }, []);

  const testProvider = async (plugin: PluginDefinition) => {
    if (!plugin.testProviderKey) return;

    if (plugin.testProviderKey === 'webspeech') {
      const hasTts = typeof window !== 'undefined' && 'speechSynthesis' in window;
      const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
      const hasStt = typeof window !== 'undefined' && Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
      const ok = plugin.domain === 'stt' ? hasStt : hasTts;
      setTestResults((prev) => ({
        ...prev,
        [plugin.id]: {
          status: ok ? 'ok' : 'error',
          message:
            plugin.domain === 'stt'
              ? ok
                ? 'الإملاء الصوتي العراقي (SpeechRecognition) متاح مجاناً وبدون مفتاح!'
                : 'الإملاء الصوتي غير مدعوم بهذا المتصفح (جرّب Chrome أو Edge).'
              : ok
                ? 'Web Speech TTS متاح ويعمل داخل المتصفح مجاناً وبدون مفتاح!'
                : 'غير مدعوم في هذا المتصفح.',
        },
      }));
      return;
    }

    setTestResults((prev) => ({ ...prev, [plugin.id]: { status: 'testing' } }));
    try {
      const res = await fetch('/api/ai/test-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: plugin.testProviderKey,
          ollamaBaseUrl: db.settings.ollamaBaseUrl,
          ollamaModel: db.settings.ollamaModel,
          lmStudioBaseUrl: db.settings.lmStudioBaseUrl,
          lmStudioModel: db.settings.lmStudioModel,
          janBaseUrl: db.settings.janBaseUrl,
          janModel: db.settings.janModel,
          llamaCppBaseUrl: db.settings.llamaCppBaseUrl,
          koboldBaseUrl: db.settings.koboldBaseUrl,
          localAiBaseUrl: db.settings.localAiBaseUrl || 'http://127.0.0.1:8080/v1',
          vllmBaseUrl: db.settings.vllmBaseUrl || 'http://127.0.0.1:8000/v1',
          tabbyBaseUrl: db.settings.tabbyBaseUrl || 'http://127.0.0.1:5000/v1',
          comfyUiBaseUrl: db.settings.comfyUiBaseUrl,
          a1111BaseUrl: db.settings.a1111BaseUrl,
          hfModel: db.settings.hfModel,
          openRouterModel: db.settings.openRouterModel,
          pollinationsModel: db.settings.pollinationsModel,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      setTestResults((prev) => ({
        ...prev,
        [plugin.id]: {
          status: res.ok && data.ok ? 'ok' : 'error',
          message: res.ok && data.ok ? data.message || 'متصل ويعمل!' : data.error || 'فشل الاتصال.',
        },
      }));
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [plugin.id]: { status: 'error', message: err instanceof Error ? err.message : 'تعذر الاختبار.' },
      }));
    }
  };

  const addCustomPlugin = () => {
    if (!newPlugin.name.trim()) return;
    onUpdateDb((prev) => ({
      ...prev,
      customPlugins: [...prev.customPlugins, { id: `cp-${Date.now()}`, category: 'llm', ...newPlugin }],
    }));
    setNewPlugin({ name: '', authMode: 'local', endpointUrl: '', modelName: '', notes: '' });
    onNotify('تمت إضافة المزود المخصص بنجاح.', 'success');
  };

  const counts = {
    all: AI_PLUGIN_REGISTRY.length,
    keyless: AI_PLUGIN_REGISTRY.filter((p) => p.authMode === 'keyless').length,
    local: AI_PLUGIN_REGISTRY.filter((p) => p.authMode === 'local').length,
    'cloud-key': AI_PLUGIN_REGISTRY.filter((p) => p.authMode === 'cloud-key').length,
    ram8: AI_PLUGIN_REGISTRY.filter((p) => p.ramFit8gb === 'excellent').length,
  };

  const list = AI_PLUGIN_REGISTRY.filter((p) => {
    if (tab === 'all') return true;
    if (tab === 'ram8') return p.ramFit8gb === 'excellent';
    return p.authMode === tab;
  });

  const envRows = [
    { key: 'geminiConfigured', label: 'Gemini', env: 'GEMINI_API_KEY' },
    { key: 'groqConfigured', label: 'Groq', env: 'GROQ_API_KEY' },
    { key: 'openrouterConfigured', label: 'OpenRouter', env: 'OPENROUTER_API_KEY' },
    { key: 'huggingfaceConfigured', label: 'Hugging Face', env: 'HF_TOKEN' },
    { key: 'deepseekConfigured', label: 'DeepSeek', env: 'DEEPSEEK_API_KEY' },
    { key: 'mistralConfigured', label: 'Mistral', env: 'MISTRAL_API_KEY' },
    { key: 'togetherConfigured', label: 'Together', env: 'TOGETHER_API_KEY' },
    { key: 'cerebrasConfigured', label: 'Cerebras', env: 'CEREBRAS_API_KEY' },
    { key: 'sambanovaConfigured', label: 'SambaNova', env: 'SAMBANOVA_API_KEY' },
    { key: 'fireworksConfigured', label: 'Fireworks AI', env: 'FIREWORKS_API_KEY' },
    { key: 'siliconflowConfigured', label: 'SiliconFlow', env: 'SILICONFLOW_API_KEY' },
    { key: 'nvidiaConfigured', label: 'NVIDIA NIM', env: 'NVIDIA_API_KEY' },
    { key: 'xaiConfigured', label: 'xAI Grok', env: 'XAI_API_KEY' },
  ];

  return (
    <div className="space-y-6 animate-view">
      {/* Header & Category Tabs */}
      <div className="studio-panel space-y-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/25 to-emerald-500/20 text-blue-400">
              <Plug className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--studio-text)]">مركز المزودات والإضافات — بدون مفتاح / محلي / مع مفتاح</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                أكثر من <strong className="text-emerald-400 font-mono-tech">{AI_PLUGIN_REGISTRY.length}</strong> مزود ومحرك — مصنف بوضوح ليناسب جهازك <strong className="text-blue-400 font-mono-tech">RAM {db.settings.ramProfileGb}GB</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Modern Segmented Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all' as AuthTab, label: `الكل (${counts.all})`, icon: Plug },
            { id: 'keyless' as AuthTab, label: `بدون مفتاح (${counts.keyless})`, icon: Unlock },
            { id: 'local' as AuthTab, label: `محلي أوفلاين (${counts.local})`, icon: HardDrive },
            { id: 'cloud-key' as AuthTab, label: `مع مفتاح سحابي (${counts['cloud-key']})`, icon: KeyRound },
            { id: 'ram8' as AuthTab, label: `ممتاز لـ 8GB (${counts.ram8})`, icon: Cpu },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-gradient-to-l from-blue-600 to-emerald-600 text-white shadow-md'
                    : 'border border-[var(--studio-border)] bg-[var(--studio-elevated)] text-[var(--studio-text)] hover:border-blue-500/45'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Read-only Server Key Status */}
        <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 text-xs">
          {envRows.map((row) => (
            <div key={row.key} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2">
              <div className="text-[11px] font-bold text-[var(--studio-text)]">{row.label}</div>
              <div className={serverStatus[row.key] ? 'text-[10px] font-semibold text-emerald-400' : 'text-[10px] text-[var(--studio-muted)]'}>
                {serverStatus[row.key] ? 'نشط ✓' : 'اختياري (.env)'}
              </div>
            </div>
          ))}
        </div>

        {/* Local HTTP Endpoints Configuration */}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { label: 'Ollama', value: db.settings.ollamaBaseUrl, set: (v: string) => ({ ollamaBaseUrl: v }) },
            { label: 'LM Studio', value: db.settings.lmStudioBaseUrl, set: (v: string) => ({ lmStudioBaseUrl: v }) },
            { label: 'Jan.ai', value: db.settings.janBaseUrl, set: (v: string) => ({ janBaseUrl: v }) },
            { label: 'llama.cpp', value: db.settings.llamaCppBaseUrl, set: (v: string) => ({ llamaCppBaseUrl: v }) },
            { label: 'KoboldCpp', value: db.settings.koboldBaseUrl, set: (v: string) => ({ koboldBaseUrl: v }) },
            { label: 'LocalAI', value: db.settings.localAiBaseUrl || 'http://127.0.0.1:8080/v1', set: (v: string) => ({ localAiBaseUrl: v }) },
            { label: 'vLLM', value: db.settings.vllmBaseUrl || 'http://127.0.0.1:8000/v1', set: (v: string) => ({ vllmBaseUrl: v }) },
            { label: 'TabbyAPI', value: db.settings.tabbyBaseUrl || 'http://127.0.0.1:5000/v1', set: (v: string) => ({ tabbyBaseUrl: v }) },
          ].map((e) => (
            <label key={e.label} className="space-y-1 text-[var(--studio-muted)]">
              <span>رابط {e.label}</span>
              <input
                value={e.value}
                onChange={(ev) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, ...e.set(ev.target.value) } }))}
                className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 font-mono-tech text-[11px] text-[var(--studio-text)]"
                dir="ltr"
              />
            </label>
          ))}
        </div>

        {/* Pollinations Multi-Model Keyless Picker */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/15 px-4 py-3 text-xs">
          <div>
            <div className="font-bold text-emerald-300">اختيار نموذج Pollinations المجاني (بدون مفتاح API)</div>
            <div className="text-[11px] text-[var(--studio-muted)]">يُستخدم تلقائياً في الدردشة والمسار الذكي Auto-Free.</div>
          </div>
          <select
            value={db.settings.pollinationsModel}
            onChange={(e) =>
              onUpdateDb((p) => ({ ...p, settings: { ...p.settings, pollinationsModel: e.target.value } }))
            }
            className="rounded-lg border border-emerald-500/40 bg-[var(--studio-bg)] px-3 py-2 text-xs font-bold text-emerald-300"
          >
            {POLLINATIONS_TEXT_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Registry Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((plugin) => {
          const ts = testResults[plugin.id];
          const authBadge =
            plugin.authMode === 'keyless'
              ? { text: 'بدون مفتاح', cls: 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30' }
              : plugin.authMode === 'local'
                ? { text: 'محلي أوفلاين', cls: 'bg-blue-600/20 text-blue-300 border-blue-500/30' }
                : { text: 'مفتاح سحابي', cls: 'bg-amber-600/15 text-amber-300 border-amber-500/30' };

          const fitLabel =
            plugin.ramFit8gb === 'excellent'
              ? { text: 'ممتاز 8GB', cls: 'text-emerald-400' }
              : plugin.ramFit8gb === 'limited'
                ? { text: 'محدود 8GB', cls: 'text-amber-400' }
                : { text: 'GPU قوي', cls: 'text-rose-400' };

          return (
            <div key={plugin.id} className="studio-panel studio-panel-interactive flex flex-col justify-between gap-3 rounded-2xl p-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${authBadge.cls}`}>{authBadge.text}</span>
                  <span className={`flex items-center gap-1 text-[10px] font-bold ${fitLabel.cls}`}>
                    <Cpu className="h-3 w-3" /> {fitLabel.text}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[var(--studio-text)]">{plugin.name}</h3>
                <p className="text-xs leading-relaxed text-[var(--studio-muted)]">{plugin.requirementsAr}</p>
                <p className="text-[11px] text-blue-300/90">{plugin.freeTierNoteAr}</p>

                {plugin.envVarHint && (
                  <div className="font-mono-tech text-[10px] text-amber-300/90" dir="ltr">
                    ENV: {plugin.envVarHint}
                  </div>
                )}

                {plugin.installCmd && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 font-mono-tech text-[10px] text-emerald-300" dir="ltr">
                    <span className="truncate">{plugin.installCmd}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(plugin.installCmd || '');
                        onNotify('تم نسخ أمر التثبيت.', 'success');
                      }}
                      className="text-blue-400"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {ts && ts.status !== 'idle' && (
                  <div
                    className={`flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] ${
                      ts.status === 'ok'
                        ? 'bg-emerald-950/45 text-emerald-300'
                        : ts.status === 'error'
                          ? 'bg-rose-950/45 text-rose-300'
                          : 'bg-blue-950/45 text-blue-300'
                    }`}
                  >
                    {ts.status === 'ok' && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                    {ts.status === 'error' && <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                    {ts.status === 'testing' && <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" />}
                    <span>{ts.message || 'جارٍ الاختبار الفعلي...'}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--studio-border)] pt-2.5">
                {plugin.testProviderKey ? (
                  <button
                    type="button"
                    onClick={() => void testProvider(plugin)}
                    disabled={ts?.status === 'testing'}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                  >
                    اختبار فعلي
                  </button>
                ) : (
                  <span className="text-[11px] text-[var(--studio-muted)]">جاهز محلياً / يدوي</span>
                )}
                <a href={plugin.officialUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-blue-400 hover:underline">
                  <span>الموقع</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Provider */}
      <div className="studio-panel space-y-3 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-[var(--studio-text)]">إضافة مزود أو خادم مستقبلي مخصص</h3>
        <div className="grid gap-2.5 md:grid-cols-6 text-xs">
          <input value={newPlugin.name} onChange={(e) => setNewPlugin((p) => ({ ...p, name: e.target.value }))} placeholder="اسم المزود" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          <select value={newPlugin.authMode} onChange={(e) => setNewPlugin((p) => ({ ...p, authMode: e.target.value as 'keyless' | 'local' | 'key' }))} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-2 text-[var(--studio-text)]">
            <option value="keyless">بدون مفتاح</option>
            <option value="local">محلي</option>
            <option value="key">مع مفتاح</option>
          </select>
          <input value={newPlugin.endpointUrl} onChange={(e) => setNewPlugin((p) => ({ ...p, endpointUrl: e.target.value }))} placeholder="Endpoint URL" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" dir="ltr" />
          <input value={newPlugin.modelName} onChange={(e) => setNewPlugin((p) => ({ ...p, modelName: e.target.value }))} placeholder="النموذج" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" dir="ltr" />
          <input value={newPlugin.notes} onChange={(e) => setNewPlugin((p) => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          <button type="button" onClick={addCustomPlugin} className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 font-bold text-white hover:bg-emerald-500">
            <Plus className="h-4 w-4" />
            <span>إضافة</span>
          </button>
        </div>
        {db.customPlugins.length > 0 && (
          <div className="space-y-2 pt-2">
            {db.customPlugins.map((cp) => (
              <div key={cp.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs">
                <div>
                  <strong className="text-blue-400">{cp.name}</strong> · <span className="text-emerald-400">{cp.authMode}</span> · <span className="font-mono-tech">{cp.modelName}</span> · {cp.endpointUrl}
                </div>
                <button type="button" onClick={() => onUpdateDb((prev) => ({ ...prev, customPlugins: prev.customPlugins.filter((x) => x.id !== cp.id) }))} className="text-rose-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
