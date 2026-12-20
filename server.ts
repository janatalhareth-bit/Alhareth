import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'node:child_process';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '25mb' }));

// Shared Gemini client (server-only, never exposed to browser)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for TTS (gemini-3.8-flash-lite-tts) & Transcription (gemini-3.5-transcribe)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

function validateLocalUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    const isLocalHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
    if (!isLocalHost) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; code?: number; message?: string };
  const raw = e?.message || 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي.';
  const code = e?.status || e?.code || 500;
  if (raw.includes('API_KEY_INVALID') || raw.includes('API key not valid') || code === 400) {
    return {
      status: 400,
      message: 'مفتاح Gemini API غير صالح أو غير مضبوط. يرجى التحقق من Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || code === 403) {
    return {
      status: 403,
      message: 'تم رفض الصلاحية من Gemini API. تحقق من إعدادات المفتاح في Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || code === 429) {
    return {
      status: 429,
      message: 'تم الوصول لحد الاستخدام أو الحصة (429). حاول بعد قليل أو اختر مزوداً آخر مثل Pollinations (بدون مفتاح) أو Ollama.',
    };
  }
  return { status: typeof code === 'number' && code >= 400 && code < 600 ? code : 502, message: raw };
}

function requireGeminiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'مفتاح GEMINI_API_KEY غير مضبوط على الخادم. يمكنك إضافة المفتاح في Settings > Secrets أو استخدام Pollinations (بدون مفتاح) / Ollama المحلي.',
    });
    return false;
  }
  return true;
}

const JANNAH_BRAND_SYSTEM = `أنت المخرج والمنسق الإبداعي الذكي لاستوديو JANNAH AI CREATIVE STUDIO — ULTRA الخاص بشركة جنة الحارث في بغداد (تطوير: MUSTAFA SAAD @6g.r).
معلومات الشركة الدقيقة (التزم بها ولا تخترع غيرها):
- الاسم: شركة جنة الحارث (JANAT AL-HARITH CO)
- النشاط: بيع مضخات الماء الإيرانية والتركية، مضخات غاطسة، الغطاسات، مضخات الدهن، مضخات الزفت، ماطورات الكهرباء، ورشة ربط المضخات والمحركات، منظومات الحريق والتجارة العامة.
- الوكالات والبراندات المعتمدة التي تظهر على البانر الرسمي للشركة: HLEM، GM General Motors، GENERAL TECH، JANATI PUMP، TURKSAN POMPA، D&FU ALHARETH، IRANIAN PUMP.
- رقم الهاتف والواتساب الرئيسي: 07713213240
- الفروع الثلاثة الرسمية:
  1) بغداد - سيد سلطان علي قرب مدرسة المنصور للبنات
  2) بغداد - سيد سلطان علي الشارع الرئيسي
  3) الكرغولية - السايد الواحد قرب محطة وقود الجادات
- التوصيل مجاني داخل بغداد.
- لا تخترع أسعاراً أو مواصفات تقنية غير معطاة لك.
- تفهم اللهجة العراقية البغدادية بعمق (مثل: شلون، هسه، اريد، سويلي، مضبوط، خابرنا، ماطور، غاطسة، حيل، خوش، ليش، شكد، يمعود، على راسي، تمام، كمل، طور) وترد بأسلوب عراقي بغدادي مهني، واضح، ذكي، ومباشر يشعرك أنك مخرج ومنتج فني خبير يفهم السوق العراقي.`;

async function callOpenAiCompatibleChat(
  endpointUrl: string,
  headers: Record<string, string>,
  model: string,
  messages: Array<{ role: string; content: string }>,
  timeoutMs = 35000
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const upstream = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ model, messages, temperature: 0.7 }),
      signal: controller.signal,
    });
    if (!upstream.ok) {
      const txt = await upstream.text();
      throw new Error(`HTTP ${upstream.status}: ${txt.slice(0, 220)}`);
    }
    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? '';
  } finally {
    clearTimeout(timer);
  }
}

async function callPollinationsText(
  messages: Array<{ role: string; content: string }>,
  model = 'openai'
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const upstream = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages }),
      signal: controller.signal,
    });
    if (!upstream.ok) {
      throw new Error(`استجاب Pollinations بحالة HTTP ${upstream.status}`);
    }
    const raw = await upstream.text();
    try {
      const json = JSON.parse(raw) as { choices?: Array<{ message?: { content?: string } }> };
      return json.choices?.[0]?.message?.content ?? raw;
    } catch {
      return raw;
    }
  } finally {
    clearTimeout(timer);
  }
}

function safeParseJson<T>(raw: string): T | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(cleaned.slice(first, last + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

const CLOUD_OPENAI_PROVIDERS: Record<
  string,
  { envKey: string; url: string; defaultModel: string; label: string }
> = {
  openrouter: {
    envKey: 'OPENROUTER_API_KEY',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    label: 'OpenRouter',
  },
  groq: {
    envKey: 'GROQ_API_KEY',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
    label: 'Groq Cloud',
  },
  deepseek: {
    envKey: 'DEEPSEEK_API_KEY',
    url: 'https://api.deepseek.com/v1/chat/completions',
    defaultModel: 'deepseek-chat',
    label: 'DeepSeek',
  },
  mistral: {
    envKey: 'MISTRAL_API_KEY',
    url: 'https://api.mistral.ai/v1/chat/completions',
    defaultModel: 'mistral-small-latest',
    label: 'Mistral AI',
  },
  together: {
    envKey: 'TOGETHER_API_KEY',
    url: 'https://api.together.xyz/v1/chat/completions',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    label: 'Together AI',
  },
  cerebras: {
    envKey: 'CEREBRAS_API_KEY',
    url: 'https://api.cerebras.ai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b',
    label: 'Cerebras Cloud',
  },
  sambanova: {
    envKey: 'SAMBANOVA_API_KEY',
    url: 'https://api.sambanova.ai/v1/chat/completions',
    defaultModel: 'Meta-Llama-3.3-70B-Instruct',
    label: 'SambaNova Cloud',
  },
  fireworks: {
    envKey: 'FIREWORKS_API_KEY',
    url: 'https://api.fireworks.ai/inference/v1/chat/completions',
    defaultModel: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
    label: 'Fireworks AI',
  },
  siliconflow: {
    envKey: 'SILICONFLOW_API_KEY',
    url: 'https://api.siliconflow.com/v1/chat/completions',
    defaultModel: 'Qwen/Qwen2.5-72B-Instruct',
    label: 'SiliconFlow',
  },
  nvidia: {
    envKey: 'NVIDIA_API_KEY',
    url: 'https://integrate.api.nvidia.com/v1/chat/completions',
    defaultModel: 'meta/llama-3.3-70b-instruct',
    label: 'NVIDIA NIM',
  },
  xai: {
    envKey: 'XAI_API_KEY',
    url: 'https://api.x.ai/v1/chat/completions',
    defaultModel: 'grok-2-latest',
    label: 'xAI Grok',
  },
};

function getLocalEndpointConfig(body: Record<string, unknown>, provider: string) {
  const map: Record<string, { url: string; fallback: string; model: string; modelsPath: string }> = {
    ollama: {
      url: String(body.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434'),
      fallback: 'http://localhost:11434',
      model: String(body.ollamaModel || 'qwen2.5:3b'),
      modelsPath: '/api/tags',
    },
    lmstudio: {
      url: String(body.lmStudioBaseUrl || process.env.LM_STUDIO_BASE_URL || 'http://localhost:1234'),
      fallback: 'http://localhost:1234',
      model: String(body.lmStudioModel || 'local-model'),
      modelsPath: '/v1/models',
    },
    jan: {
      url: String(body.janBaseUrl || 'http://localhost:1337'),
      fallback: 'http://localhost:1337',
      model: String(body.janModel || 'qwen2.5-3b-instruct'),
      modelsPath: '/v1/models',
    },
    llamacpp: {
      url: String(body.llamaCppBaseUrl || 'http://localhost:8080'),
      fallback: 'http://localhost:8080',
      model: 'local-gguf',
      modelsPath: '/v1/models',
    },
    koboldcpp: {
      url: String(body.koboldBaseUrl || 'http://localhost:5001'),
      fallback: 'http://localhost:5001',
      model: 'kobold-local',
      modelsPath: '/v1/models',
    },
    localai: {
      url: String(body.localAiBaseUrl || 'http://localhost:8081'),
      fallback: 'http://localhost:8081',
      model: 'localai-model',
      modelsPath: '/v1/models',
    },
    vllm: {
      url: String(body.vllmBaseUrl || 'http://localhost:8000'),
      fallback: 'http://localhost:8000',
      model: 'vllm-local',
      modelsPath: '/v1/models',
    },
    tabbyapi: {
      url: String(body.tabbyBaseUrl || 'http://localhost:5000'),
      fallback: 'http://localhost:5000',
      model: 'tabby-local',
      modelsPath: '/v1/models',
    },
  };
  return map[provider];
}

// 1. Honest provider status (keyless + local + cloud env keys)
app.get('/api/ai/status', (_req, res) => {
  res.json({
    developer: 'MUSTAFA SAAD @6g.r',
    autoFreeReady: true,
    pollinationsKeyless: true,
    pollinationsModels: [
      'openai',
      'openai-large',
      'mistral',
      'llama',
      'deepseek',
      'deepseek-reasoning',
      'qwen-coder',
      'phi',
    ],
    pollinationsImageModels: ['flux', 'flux-realism', 'flux-3d', 'turbo'],
    wikiKeylessReady: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    geminiModel: 'gemini-helium',
    geminiTtsModel: 'gemini-3.8-flash-lite-tts',
    geminiTranscribeModel: 'gemini-3.5-transcribe',
    huggingfaceConfigured: Boolean(process.env.HF_TOKEN),
    openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    deepseekConfigured: Boolean(process.env.DEEPSEEK_API_KEY),
    mistralConfigured: Boolean(process.env.MISTRAL_API_KEY),
    togetherConfigured: Boolean(process.env.TOGETHER_API_KEY),
    cerebrasConfigured: Boolean(process.env.CEREBRAS_API_KEY),
    sambanovaConfigured: Boolean(process.env.SAMBANOVA_API_KEY),
    fireworksConfigured: Boolean(process.env.FIREWORKS_API_KEY),
    siliconflowConfigured: Boolean(process.env.SILICONFLOW_API_KEY),
    nvidiaConfigured: Boolean(process.env.NVIDIA_API_KEY),
    xaiConfigured: Boolean(process.env.XAI_API_KEY),
    defaultOllamaUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    defaultLmStudioUrl: process.env.LM_STUDIO_BASE_URL || 'http://localhost:1234',
    defaultComfyUiUrl: process.env.COMFYUI_BASE_URL || 'http://127.0.0.1:8188',
  });
});

async function callAutoFreeChain(
  historyMsgs: Array<{ role: string; content: string }>,
  systemInstruction: string,
  preferredPollinationsModel = 'openai'
): Promise<{ text: string; provider: string; model: string }> {
  const attempts: string[] = [];
  if (process.env.GEMINI_API_KEY) {
    try {
      const formatted = historyMsgs
        .filter((m) => m.role !== 'system')
        .map((m) => `${m.role === 'assistant' ? 'المساعد' : 'المستخدم'}: ${m.content}`)
        .join('\n\n');
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: formatted || 'مرحباً',
        system_instruction: systemInstruction,
        store: false,
      });
      const out = interaction.output_text?.trim();
      if (out) return { text: out, provider: 'gemini', model: 'gemini-helium (Auto-Free)' };
    } catch (err) {
      attempts.push(`gemini: ${err instanceof Error ? err.message.slice(0, 60) : 'error'}`);
    }
  }
  const freeModels = Array.from(
    new Set([preferredPollinationsModel || 'openai', 'openai', 'mistral', 'llama'])
  );
  for (const m of freeModels) {
    try {
      const out = (await callPollinationsText(historyMsgs, m)).trim();
      if (out) return { text: out, provider: 'pollinations', model: `${m} (بدون مفتاح)` };
    } catch (err) {
      attempts.push(`pollinations:${m}: ${err instanceof Error ? err.message.slice(0, 60) : 'error'}`);
    }
  }
  throw new Error(`تعذر الرد عبر جميع المسارات المجانية حالياً (${attempts.join(' | ')}).`);
}

// 2. Test individual AI provider connection (honest real checks only)
app.post('/api/ai/test-provider', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const provider = String(body.provider || '');

  try {
    if (provider === 'pollinations') {
      const txt = await callPollinationsText([{ role: 'user', content: 'Reply with: OK' }], String(body.pollinationsModel || 'openai'));
      res.json({
        ok: true,
        provider: 'pollinations',
        model: String(body.pollinationsModel || 'openai'),
        sample: txt.slice(0, 40),
        message: 'اتصال Pollinations المجاني (بدون مفتاح) نشط ويعمل فعلياً!',
      });
      return;
    }

    if (provider === 'pollinations-image') {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const upstream = await fetch('https://image.pollinations.ai/prompt/blue%20industrial%20water%20pump%20studio?width=256&height=256&nologo=true', {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: `استجاب خادم Pollinations Image بحالة HTTP ${upstream.status}.` });
        return;
      }
      res.json({
        ok: true,
        provider: 'pollinations-image',
        message: 'محرك توليد الصور المجاني (بدون مفتاح) نشط وجاهز!',
      });
      return;
    }

    if (provider === 'gemini') {
      if (!requireGeminiKey(res)) return;
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: 'Reply with exactly: OK',
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });
      res.json({
        ok: true,
        provider: 'gemini',
        model: 'gemini-helium',
        message: 'اتصال Google Gemini API نشط ويعمل فعلياً (gemini-helium).',
        sample: interaction.output_text?.trim() || 'OK',
      });
      return;
    }

    if (
      provider === 'ollama' ||
      provider === 'lmstudio' ||
      provider === 'jan' ||
      provider === 'llamacpp' ||
      provider === 'koboldcpp' ||
      provider === 'localai' ||
      provider === 'vllm' ||
      provider === 'tabbyapi'
    ) {
      const cfg = getLocalEndpointConfig(body, provider);
      const origin = validateLocalUrl(cfg.url);
      if (!origin) {
        res.status(400).json({ ok: false, error: `الرابط المحلي غير صالح. استخدم عنواناً مثل ${cfg.fallback}` });
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(`${origin}${cfg.modelsPath}`, { signal: controller.signal });
      clearTimeout(timer);
      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: `تعذر الوصول إلى ${provider} (HTTP ${upstream.status}). تأكد من تشغيل الخادم محلياً.` });
        return;
      }
      const data = (await upstream.json()) as { models?: Array<{ name: string }>; data?: Array<{ id: string }> };
      const models = provider === 'ollama'
        ? (data.models ?? []).map((m) => m.name)
        : (data.data ?? []).map((m) => m.id);
      res.json({
        ok: true,
        provider,
        model: models[0] || cfg.model,
        models,
        message: `تم الاتصال بـ ${provider} المحلي بنجاح (${models.length} نموذج متاح).`,
      });
      return;
    }

    if (provider === 'comfyui') {
      const origin = validateLocalUrl(body.comfyUiBaseUrl || process.env.COMFYUI_BASE_URL || 'http://127.0.0.1:8188');
      if (!origin) {
        res.status(400).json({ ok: false, error: 'رابط ComfyUI غير صالح. استخدم http://127.0.0.1:8188' });
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(`${origin}/system_stats`, { signal: controller.signal });
      clearTimeout(timer);
      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: `تعذر الوصول إلى ComfyUI (HTTP ${upstream.status}).` });
        return;
      }
      res.json({ ok: true, provider: 'comfyui', message: 'تم الاتصال بخادم ComfyUI المحلي بنجاح!' });
      return;
    }

    if (provider === 'a1111') {
      const origin = validateLocalUrl(body.a1111BaseUrl || 'http://127.0.0.1:7860');
      if (!origin) {
        res.status(400).json({ ok: false, error: 'رابط A1111 / Fooocus غير صالح. استخدم http://127.0.0.1:7860' });
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(`${origin}/sdapi/v1/sd-models`, { signal: controller.signal });
      clearTimeout(timer);
      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: `تعذر الوصول إلى A1111 / Fooocus (HTTP ${upstream.status}).` });
        return;
      }
      res.json({ ok: true, provider: 'a1111', message: 'تم الاتصال بخادم الصور المحلي بنجاح!' });
      return;
    }

    if (provider === 'huggingface') {
      if (!process.env.HF_TOKEN) {
        res.status(503).json({
          ok: false,
          error: 'متغير HF_TOKEN غير مضبوط على الخادم. أضفه في ملف .env أو Settings > Secrets.',
        });
        return;
      }
      const model = typeof body.hfModel === 'string' && body.hfModel.trim() ? body.hfModel.trim() : 'Qwen/Qwen2.5-7B-Instruct';
      const upstream = await fetch(`https://api-inference.huggingface.co/models/${encodeURIComponent(model).replace(/%2F/g, '/')}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: 'Hello', parameters: { max_new_tokens: 5 } }),
      });
      if (!upstream.ok) {
        res.status(upstream.status).json({
          ok: false,
          error: `استجاب Hugging Face بخطأ HTTP ${upstream.status}.`,
        });
        return;
      }
      res.json({ ok: true, provider: 'huggingface', model, message: 'اتصال Hugging Face نشط.' });
      return;
    }

    if (CLOUD_OPENAI_PROVIDERS[provider]) {
      const cfg = CLOUD_OPENAI_PROVIDERS[provider];
      const apiKey = process.env[cfg.envKey];
      if (!apiKey) {
        res.status(503).json({
          ok: false,
          error: `متغير ${cfg.envKey} غير مضبوط على الخادم. أضفه في Settings > Secrets أو .env لتفعيل ${cfg.label}.`,
        });
        return;
      }
      const model =
        provider === 'openrouter' && typeof body.openRouterModel === 'string' && body.openRouterModel.trim()
          ? body.openRouterModel.trim()
          : cfg.defaultModel;
      const txt = await callOpenAiCompatibleChat(
        cfg.url,
        { Authorization: `Bearer ${apiKey}` },
        model,
        [{ role: 'user', content: 'Reply with OK' }],
        15000
      );
      res.json({ ok: true, provider, model, sample: txt.slice(0, 40), message: `اتصال ${cfg.label} نشط!` });
      return;
    }

    res.status(400).json({ ok: false, error: 'مزود غير معروف للاختبار.' });
  } catch (err) {
    if (provider === 'gemini') {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ ok: false, error: mapped.message });
      return;
    }
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'تعذر الاتصال بالمزود.',
    });
  }
});

// 3. Keyless AI Image Generation Proxy (Pollinations -> base64 dataURL to prevent Canvas CORS taint)
app.post('/api/ai/keyless-image', async (req, res) => {
  const { prompt, width = 768, height = 768, model = 'flux' } = req.body ?? {};
  if (typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'أدخل وصف الصورة بالإنجليزية أو العربية.' });
    return;
  }
  const safeW = Math.max(256, Math.min(1280, Number(width) || 768));
  const safeH = Math.max(256, Math.min(1280, Number(height) || 768));
  const allowedModels = new Set(['flux', 'flux-realism', 'flux-3d', 'turbo']);
  const safeModel = allowedModels.has(String(model)) ? String(model) : 'flux';
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.trim())}?width=${safeW}&height=${safeH}&model=${safeModel}&nologo=true&seed=${Math.floor(Math.random() * 99999)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 38000);
    const upstream = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!upstream.ok) {
      res.status(502).json({ error: `فشل توليد الصورة المجانية (HTTP ${upstream.status}). حاول مرة أخرى.` });
      return;
    }
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    const arr = Buffer.from(await upstream.arrayBuffer());
    res.json({
      imageDataUrl: `data:${contentType};base64,${arr.toString('base64')}`,
      provider: 'pollinations-image',
      model: safeModel,
    });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'تعذر توليد الصورة المجانية.' });
  }
});

// 4. General multi-provider text generation
app.post('/api/ai/generate', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const prompt = String(body.prompt || '');
  const provider = String(body.provider || 'gemini');
  const sys =
    typeof body.systemInstruction === 'string' && body.systemInstruction.trim()
      ? body.systemInstruction
      : JANNAH_BRAND_SYSTEM;

  if (!prompt.trim()) {
    res.status(400).json({ error: 'النص المطلوب فارغ.' });
    return;
  }

  try {
    if (provider === 'auto-free') {
      const result = await callAutoFreeChain(
        [
          { role: 'system', content: sys },
          { role: 'user', content: prompt },
        ],
        sys,
        String(body.pollinationsModel || 'openai')
      );
      res.json(result);
      return;
    }

    if (provider === 'pollinations') {
      const text = await callPollinationsText(
        [
          { role: 'system', content: sys },
          { role: 'user', content: prompt },
        ],
        String(body.pollinationsModel || 'openai')
      );
      res.json({ text, provider: 'pollinations', model: String(body.pollinationsModel || 'openai') });
      return;
    }

    if (provider === 'ollama') {
      const origin = validateLocalUrl(body.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434');
      if (!origin) {
        res.status(400).json({ error: 'عنوان Ollama يجب أن يكون محلياً.' });
        return;
      }
      const model = typeof body.ollamaModel === 'string' && body.ollamaModel.trim() ? body.ollamaModel.trim() : 'qwen2.5:3b';
      const upstream = await fetch(`${origin}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, prompt: `${sys}\n\n${prompt}`, stream: false }),
      });
      if (!upstream.ok) {
        res.status(502).json({ error: `فشل طلب Ollama (HTTP ${upstream.status}).` });
        return;
      }
      const json = (await upstream.json()) as { response?: string };
      res.json({ text: json.response ?? '', provider: 'ollama', model });
      return;
    }

    if (
      provider === 'lmstudio' ||
      provider === 'jan' ||
      provider === 'llamacpp' ||
      provider === 'koboldcpp' ||
      provider === 'localai' ||
      provider === 'vllm' ||
      provider === 'tabbyapi'
    ) {
      const cfg = getLocalEndpointConfig(body, provider);
      const origin = validateLocalUrl(cfg.url);
      if (!origin) {
        res.status(400).json({ error: `عنوان ${provider} يجب أن يكون محلياً.` });
        return;
      }
      const text = await callOpenAiCompatibleChat(`${origin}/v1/chat/completions`, {}, cfg.model, [
        { role: 'system', content: sys },
        { role: 'user', content: prompt },
      ]);
      res.json({ text, provider, model: cfg.model });
      return;
    }

    if (CLOUD_OPENAI_PROVIDERS[provider]) {
      const cfg = CLOUD_OPENAI_PROVIDERS[provider];
      const apiKey = process.env[cfg.envKey];
      if (!apiKey) {
        res.status(503).json({ error: `متغير ${cfg.envKey} غير مضبوط على الخادم.` });
        return;
      }
      const model =
        provider === 'openrouter' && typeof body.openRouterModel === 'string' && body.openRouterModel.trim()
          ? body.openRouterModel.trim()
          : cfg.defaultModel;
      const text = await callOpenAiCompatibleChat(cfg.url, { Authorization: `Bearer ${apiKey}` }, model, [
        { role: 'system', content: sys },
        { role: 'user', content: prompt },
      ]);
      res.json({ text, provider, model });
      return;
    }

    if (provider === 'huggingface') {
      if (!process.env.HF_TOKEN) {
        res.status(503).json({ error: 'متغير HF_TOKEN غير مضبوط على الخادم.' });
        return;
      }
      const model = typeof body.hfModel === 'string' && body.hfModel.trim() ? body.hfModel.trim() : 'Qwen/Qwen2.5-7B-Instruct';
      const upstream = await fetch(`https://api-inference.huggingface.co/models/${encodeURIComponent(model).replace(/%2F/g, '/')}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: `${sys}\n\n${prompt}`, parameters: { max_new_tokens: 900, return_full_text: false } }),
      });
      if (!upstream.ok) {
        const bodyText = await upstream.text();
        res.status(upstream.status).json({ error: `خطأ Hugging Face (${upstream.status}): ${bodyText.slice(0, 220)}` });
        return;
      }
      const data = (await upstream.json()) as Array<{ generated_text?: string }> | { generated_text?: string };
      const text = Array.isArray(data) ? data[0]?.generated_text ?? '' : data?.generated_text ?? '';
      res.json({ text, provider: 'huggingface', model });
      return;
    }

    if (!requireGeminiKey(res)) return;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: sys,
      store: false,
    });
    res.json({ text: interaction.output_text ?? '', provider: 'gemini', model: 'gemini-helium' });
  } catch (err) {
    if (provider === 'gemini') {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
      return;
    }
    res.status(502).json({ error: err instanceof Error ? err.message : 'فشل الاتصال بالمزود.' });
  }
});

// 5. Master Creative Command — Deep Iraqi-Dialect Orchestrator Chat (Multi-provider: Keyless + Local + Cloud)
app.post('/api/ai/chat', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const messages = body.messages as Array<{ role: string; text: string }> | undefined;
  const studioContext = body.studioContext;
  const provider = String(body.provider || 'gemini');

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'لا توجد رسائل للإرسال.' });
    return;
  }

  const commandSystem = `${JANNAH_BRAND_SYSTEM}

دورك الآن: أنت "غرفة القيادة الإبداعية — Master Creative Command" داخل استوديو إنتاج إعلامي متكامل.
المستخدم يتكلم معك باللهجة العراقية أو العربية البغدادية. افهم مقصده الحقيقي، ناقش فكرته كـ مخرج سينمائي ومسوق خبير بالسوق العراقي، واقترح عليه خطة عملية واضحة ومباشرة.
إذا طلب عمل إعلان، فيديو، سيناريو، تعليق صوتي عراقي، منشورات سوشيال ميديا، عرض سعر أو فاتورة PDF/Excel، عرض 360 لمنتج، مونتاج تلقائي، أو فحص جودة، وجّهه للأداة المناسبة داخل الاستوديو عبر actionSuggestions.

الأقسام المتاحة (targetSection المسموح بها فقط):
- "dashboard" : لوحة إحصائيات الاستوديو والرسوم البيانية
- "product-library" : مكتبة المنتجات الذكية (رفع صورة منتج واستخراج الاسم والمواصفات والبرومبت تلقائياً)
- "one-click" : الإنتاج الكامل لحملة كاملة بضغطة واحدة
- "fast-templates" : قوالب الفيديو السريعة (بدون انتظار رندر)
- "director" : المخرج السينمائي (Storyboard + Prompts + توليد صور مجانية بدون مفتاح)
- "editor" : محرر هوليوود متعدد المسارات (صور + فيديو حقيقي + كابشنز Reels + SRT + مكساج صوت)
- "montage" : المونتاج التلقائي الذكي
- "ad-lab" : مختبر الإعلانات (9 أنماط إعلانات)
- "visualizer" : مصور المنتجات 360 درجة
- "voice-lab" : مختبر الصوت العراقي (TTS + Web Speech أوفلاين + مؤثرات + تفريغ صوت)
- "image-studio" : استوديو الصور الاحترافي
- "social-designer" : مصمم بوستات وستوريات السوشيال الجاهزة (PNG)
- "comparison" : استوديو المقارنة البصرية بين منتجين
- "media-tools" : أداة ضغط وتحويل الصور محلياً (WebP / PNG / JPG)
- "content-factory" : مصنع المحتوى (×5)
- "sales-replies" : قوالب ردود الواتساب العراقية الذكية
- "social" : جدولة ومنشورات السوشيال ميديا
- "quotations" : عروض الأسعار والفواتير (PDF + Excel + صورة WhatsApp PNG + QR Code)
- "catalog" : مولّد كاتالوك الشركة الرسمي PDF بضغطة واحدة
- "presentation" : وضع العرض السينمائي لشاشة المحل
- "qc" : الفحص العام الشامل للاستوديو والمشاريع (QC)
- "workflows" : أتمتة سير العمل
- "plugins" : مركز الإضافات (بدون مفتاح + محلي + مع مفتاح)

${typeof studioContext === 'string' && studioContext.trim() ? `سياق المشروع الحالي:\n${studioContext.slice(0, 3500)}` : ''}`;

  const lastUserText = String(messages[messages.length - 1]?.text ?? '');

  try {
    const historyMsgs = [
      { role: 'system', content: commandSystem },
      ...messages.slice(-14).map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.text ?? ''),
      })),
    ];

    if (provider === 'auto-free') {
      const result = await callAutoFreeChain(historyMsgs, commandSystem, String(body.pollinationsModel || 'openai'));
      res.json({
        text: result.text,
        provider: result.provider,
        model: result.model,
        actionSuggestions: inferSmartActions(lastUserText),
      });
      return;
    }

    if (provider === 'pollinations') {
      const reply = await callPollinationsText(historyMsgs, String(body.pollinationsModel || 'openai'));
      res.json({
        text: reply,
        provider: 'pollinations',
        model: String(body.pollinationsModel || 'openai (بدون مفتاح)'),
        actionSuggestions: inferSmartActions(lastUserText),
      });
      return;
    }

    if (
      provider === 'ollama' ||
      provider === 'lmstudio' ||
      provider === 'jan' ||
      provider === 'llamacpp' ||
      provider === 'koboldcpp' ||
      provider === 'localai' ||
      provider === 'vllm' ||
      provider === 'tabbyapi'
    ) {
      const cfg = getLocalEndpointConfig(body, provider);
      const origin = validateLocalUrl(cfg.url);
      if (!origin) {
        res.status(400).json({ error: `عنوان ${provider} غير صالح.` });
        return;
      }
      let reply = '';
      if (provider === 'ollama') {
        const upstream = await fetch(`${origin}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: cfg.model, messages: historyMsgs, stream: false }),
        });
        if (!upstream.ok) {
          res.status(502).json({ error: `فشل محادثة Ollama (HTTP ${upstream.status}).` });
          return;
        }
        const data = (await upstream.json()) as { message?: { content?: string } };
        reply = data.message?.content ?? '';
      } else {
        reply = await callOpenAiCompatibleChat(`${origin}/v1/chat/completions`, {}, cfg.model, historyMsgs);
      }
      res.json({
        text: reply,
        provider,
        model: cfg.model,
        actionSuggestions: inferSmartActions(lastUserText),
      });
      return;
    }

    if (CLOUD_OPENAI_PROVIDERS[provider]) {
      const cfg = CLOUD_OPENAI_PROVIDERS[provider];
      const apiKey = process.env[cfg.envKey];
      if (!apiKey) {
        res.status(503).json({ error: `متغير ${cfg.envKey} غير مضبوط على الخادم. اختر Gemini أو Pollinations (بدون مفتاح).` });
        return;
      }
      const model =
        provider === 'openrouter' && typeof body.openRouterModel === 'string' && body.openRouterModel.trim()
          ? body.openRouterModel.trim()
          : cfg.defaultModel;
      const reply = await callOpenAiCompatibleChat(cfg.url, { Authorization: `Bearer ${apiKey}` }, model, historyMsgs);
      res.json({
        text: reply,
        provider,
        model,
        actionSuggestions: inferSmartActions(lastUserText),
      });
      return;
    }

    if (!requireGeminiKey(res)) return;
    const formatted = messages
      .slice(-14)
      .map((m) => `${m.role === 'assistant' ? 'المخرج الذكي' : 'المستخدم'}: ${String(m.text ?? '')}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: formatted,
      system_instruction: `${commandSystem}\nأرجع JSON دقيق يحتوي على reply (رد عراقي مهني وذكي ومنظم) و actionSuggestions (قائمة من 0 إلى 3 أزرار أدوات عملية مناسبة تماماً لطلب المستخدم).`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            actionSuggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  targetSection: {
                    type: 'string',
                    enum: [
                      'dashboard',
                      'assistants',
                      'arena',
                      'notes',
                      'product-library',
                      'pump-selector',
                      'one-click',
                      'fast-templates',
                      'hooks',
                      'director',
                      'editor',
                      'montage',
                      'audio-pro',
                      'ad-lab',
                      'visualizer',
                      'voice-lab',
                      'image-studio',
                      'social-designer',
                      'carousel',
                      'comparison',
                      'media-tools',
                      'watermark',
                      'content-factory',
                      'monthly-plan',
                      'sales-replies',
                      'customers',
                      'social',
                      'quotations',
                      'warranty',
                      'catalog',
                      'print-kit',
                      'presentation',
                      'qc',
                      'workflows',
                      'plugins',
                      'vault',
                      'guide',
                      'video-radar',
                      'daily-autopilot',
                      'multi-arena',
                    ],
                  },
                  promptPayload: { type: 'string' },
                },
                required: ['label', 'targetSection'],
              },
            },
          },
          required: ['reply', 'actionSuggestions'],
        },
      },
    });

    const parsed = safeParseJson<{
      reply?: string;
      actionSuggestions?: Array<{ label: string; targetSection: string; promptPayload?: string }>;
    }>(interaction.output_text || '');

    res.json({
      text: parsed?.reply || interaction.output_text || '',
      actionSuggestions: parsed?.actionSuggestions?.length
        ? parsed.actionSuggestions
        : inferSmartActions(lastUserText),
      provider: 'gemini',
      model: 'gemini-helium',
    });
  } catch (err) {
    if (provider === 'gemini') {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
      return;
    }
    res.status(502).json({ error: err instanceof Error ? err.message : 'فشل الاتصال بالمزود.' });
  }
});

function inferSmartActions(prompt: string): Array<{ label: string; targetSection: string; promptPayload?: string }> {
  const p = prompt.toLowerCase();
  const out: Array<{ label: string; targetSection: string; promptPayload?: string }> = [];
  if (/(اضافة منتج|صورة منتج|كاتالوك|مكتبة المنتجات|منتج جديد)/.test(p)) {
    out.push({ label: 'فتح مكتبة المنتجات الذكية (AI)', targetSection: 'product-library' });
  }
  if (/(عرض المحل|شاشة|سلايد|presentation|عرض للزبون)/.test(p)) {
    out.push({ label: 'تشغيل وضع عرض المحل السينمائي', targetSection: 'presentation' });
  }
  if (/(اعلان|إعلان|فيديو|ريل|تيك توك|بضغطة|كامل|حملة)/.test(p)) {
    out.push({ label: 'إنتاج حملة كاملة بضغطة واحدة', targetSection: 'one-click', promptPayload: prompt });
    out.push({ label: 'فتح المخرج السينمائي', targetSection: 'director', promptPayload: prompt });
  }
  if (/(صوت|تعليق|نبرة|فويس|ترجمة|تفريغ|srt)/.test(p)) {
    out.push({ label: 'فتح مختبر الصوت العراقي', targetSection: 'voice-lab', promptPayload: prompt });
  }
  if (/(عرض سعر|فاتورة|quote|كوتيشن|سعر|اكسل|excel|pdf|واتساب)/.test(p)) {
    out.push({ label: 'فتح الفواتير وعروض الأسعار (PDF/Excel/PNG)', targetSection: 'quotations' });
  }
  if (/(محتوى|منشور|حملة|5|خمس|جدول|نشر)/.test(p)) {
    out.push({ label: 'تشغيل مصنع المحتوى (×5)', targetSection: 'content-factory', promptPayload: prompt });
  }
  if (/(360|دوران|مجسم|منتج)/.test(p)) {
    out.push({ label: 'فتح مصور المنتجات 360°', targetSection: 'visualizer' });
  }
  if (/(مونتاج|تايملاين|تحرير|لون|كرومة)/.test(p)) {
    out.push({ label: 'فتح محرر هوليوود', targetSection: 'editor' });
  }
  if (/(جودة|فحص|مراجعة|qc)/.test(p)) {
    out.push({ label: 'تشغيل فحص الجودة (QC)', targetSection: 'qc' });
  }
  if (/(مزود|مفتاح|محلي|ollama|مجاني|بدون)/.test(p)) {
    out.push({ label: 'فتح مركز الإضافات والمزودات', targetSection: 'plugins' });
  }
  if (/(كاتالوك|كتالوج|catalog|ملف الشركة|بروفايل)/.test(p)) {
    out.push({ label: 'توليد كاتالوك PDF بضغطة واحدة', targetSection: 'catalog' });
  }
  if (/(بوست|ستوري|تصميم|غلاف|cover|story)/.test(p)) {
    out.push({ label: 'فتح مصمم السوشيال الجاهز (PNG)', targetSection: 'social-designer' });
  }
  if (/(مقارن|قارن|فرق بين)/.test(p)) {
    out.push({ label: 'فتح استوديو مقارنة منتجين', targetSection: 'comparison' });
  }
  if (/(رد|ردود|واتساب|زبون|تعليق|رسالة)/.test(p)) {
    out.push({ label: 'فتح ردود الواتساب العراقية', targetSection: 'sales-replies' });
  }
  if (/(ضغط|تصغير|تحويل|webp|حجم الصورة)/.test(p)) {
    out.push({ label: 'فتح ضغط وتحويل الصور محلياً', targetSection: 'media-tools' });
  }
  if (/(قالب|قوالب|سريع)/.test(p)) {
    out.push({ label: 'فتح قوالب الفيديو السريعة', targetSection: 'fast-templates' });
  }
  if (/(إحصائي|احصائي|لوحة|داشبورد|تقرير)/.test(p)) {
    out.push({ label: 'فتح لوحة الإحصائيات', targetSection: 'dashboard' });
  }
  if (/(ملاحظ|ملاحض|تذكير|مهمة|مهام|notes)/.test(p)) {
    out.push({ label: 'فتح ملاحظات ومهام الاستوديو', targetSection: 'notes' });
  }
  if (/(ضمان|شهادة|فحص|تسليم|سيريال|warranty)/.test(p)) {
    out.push({ label: 'فتح شهادة الفحص والضمان PDF', targetSection: 'warranty' });
  }
  if (/(علامة مائية|ختم|watermark|جماعي)/.test(p)) {
    out.push({ label: 'فتح مُختِم العلامة المائية الجماعي', targetSection: 'watermark' });
  }
  if (/(اختيار مضخة|حاسبة|مناسبة|عمق|ارتفاع|طابق|بئر)/.test(p)) {
    out.push({ label: 'فتح مساعد اختيار المضخة للزبون', targetSection: 'pump-selector' });
  }
  if (/(كارت|فلاير|بطاقة|ملصق|مطبوع|qr)/.test(p)) {
    out.push({ label: 'فتح مطبوعات الشركة وQR الفروع', targetSection: 'print-kit' });
  }
  if (/(هوك|hook|بداية|فايرال|ريلز)/.test(p)) {
    out.push({ label: 'فتح مولّد خطّافات الريلز العراقية', targetSection: 'hooks' });
  }
  if (/(مساعد|خبير|مستشار)/.test(p)) {
    out.push({ label: 'فتح فريق المساعدين الأذكياء (×8)', targetSection: 'assistants' });
  }
  if (/(شرح|دليل|تشغيل|تنزيل|exe|ويندوز)/.test(p)) {
    out.push({ label: 'فتح دليل التشغيل وتنزيل المشروع', targetSection: 'guide' });
  }
  if (/(مقارنة نماذج|arena|أفضل نموذج)/.test(p)) {
    out.push({ label: 'فتح ساحة مقارنة النماذج (AI Arena)', targetSection: 'arena' });
  }
  if (/(كاروسيل|carousel|كولاج|collage|لايت)/.test(p)) {
    out.push({ label: 'فتح مصمم الكاروسيل والكولاج', targetSection: 'carousel' });
  }
  if (/(خطة شهر|30 يوم|موسم|رمضان|صيف)/.test(p)) {
    out.push({ label: 'فتح خطة المحتوى الشهرية (30 يوم)', targetSection: 'monthly-plan' });
  }
  if (/(زبون|زبائن|عملاء|تسليم|سند|صيانة)/.test(p)) {
    out.push({ label: 'فتح دفتر الزبائن وسند التسليم PDF', targetSection: 'customers' });
  }
  if (/(مايك|تسجيل|مؤثرات|sfx|شوت ليست)/.test(p)) {
    out.push({ label: 'فتح استوديو الصوت والمؤثرات المتقدم', targetSection: 'audio-pro' });
  }
  if (/(سلة|مهملات|استرجاع|نسخة|zip|تحميل المشروع)/.test(p)) {
    out.push({ label: 'فتح سلة المهملات وتنزيل المشروع الكامل', targetSection: 'vault' });
  }
  if (out.length === 0) {
    out.push({ label: 'إنتاج بضغطة واحدة', targetSection: 'one-click', promptPayload: prompt });
    out.push({ label: 'محرر هوليوود', targetSection: 'editor' });
  }
  return out.slice(0, 3);
}

// 5a. Keyless Wikipedia Arabic Context Lookup (zero API key)
app.post('/api/ai/wiki-lookup', async (req, res) => {
  const { query } = req.body ?? {};
  if (typeof query !== 'string' || !query.trim()) {
    res.status(400).json({ error: 'أدخل كلمة البحث.' });
    return;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const url = `https://ar.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.trim())}`;
    const upstream = await fetch(url, {
      headers: { 'User-Agent': 'JannahCreativeStudio/1.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!upstream.ok) {
      res.status(404).json({ error: 'لم يتم العثور على ملخص مباشر في ويكيبيديا العربية.' });
      return;
    }
    const data = (await upstream.json()) as { title?: string; extract?: string; content_urls?: { desktop?: { page?: string } } };
    res.json({
      title: data.title || query,
      summary: data.extract || '',
      extract: data.extract || '',
      url: data.content_urls?.desktop?.page || '',
      provider: 'wikipedia-ar (keyless)',
    });
  } catch {
    res.status(502).json({ error: 'تعذر الوصول إلى ويكيبيديا حالياً.' });
  }
});

// 5a-2. Keyless MyMemory AR <-> EN Translation Proxy
app.post('/api/ai/translate', async (req, res) => {
  const { text, from = 'ar', to = 'en' } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'أدخل النص المطلوب ترجمته.' });
    return;
  }
  try {
    const safeFrom = from === 'en' ? 'en' : 'ar';
    const safeTo = to === 'ar' ? 'ar' : 'en';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.trim().slice(0, 500))}&langpair=${safeFrom}|${safeTo}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const upstream = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!upstream.ok) {
      res.status(502).json({ error: 'تعذرت الترجمة المجانية حالياً.' });
      return;
    }
    const data = (await upstream.json()) as { responseData?: { translatedText?: string } };
    res.json({
      translatedText: data.responseData?.translatedText || '',
      provider: 'mymemory (keyless)',
    });
  } catch {
    res.status(502).json({ error: 'تعذر الاتصال بخدمة الترجمة المجانية.' });
  }
});

// 5a-3. Keyless DuckDuckGo Instant Answer Proxy
app.post('/api/ai/ddg-lookup', async (req, res) => {
  const { query } = req.body ?? {};
  if (typeof query !== 'string' || !query.trim()) {
    res.status(400).json({ error: 'أدخل كلمة البحث.' });
    return;
  }
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query.trim())}&format=json&no_html=1&skip_disambig=1`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const upstream = await fetch(url, {
      headers: { 'User-Agent': 'JannahCreativeStudio/1.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!upstream.ok) {
      res.status(502).json({ error: 'تعذر الوصول إلى DuckDuckGo.' });
      return;
    }
    const data = (await upstream.json()) as { Heading?: string; AbstractText?: string; AbstractURL?: string };
    res.json({
      title: data.Heading || query.trim(),
      extract: data.AbstractText || 'لم يرجع DuckDuckGo ملخصاً مباشراً — جرّب كلمة بحث بالإنجليزية أو استخدم ويكيبيديا العربية.',
      url: data.AbstractURL || '',
      provider: 'duckduckgo (keyless)',
    });
  } catch {
    res.status(502).json({ error: 'تعذر البحث عبر DuckDuckGo حالياً.' });
  }
});

// 5a-4. Honest Publishing Connectors Status (server env only, no UI keys)
app.get('/api/publish/status', (_req, res) => {
  const telegramConfigured = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim());
  res.json({
    telegramConfigured,
    facebookConfigured: false,
    instagramConfigured: false,
    tiktokConfigured: false,
    youtubeConfigured: false,
  });
});

// 5a-5. Real Telegram Bot API Publisher (supports text + optional photo attachment, server env only)
app.post('/api/publish/telegram', async (req, res) => {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const { text, imageDataUrl } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'أدخل نص المنشور أولاً.' });
    return;
  }
  if (!token || !chatId) {
    res.status(503).json({
      configured: false,
      error: 'النشر المباشر للتليجرام غير مربوط بعد. أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في ملف .env على الخادم لتفعيل الإرسال الحقيقي للقناة، أو استخدم زر "نسخ + فتح تليجرام".',
    });
    return;
  }
  try {
    let tgRes: Response;
    if (typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/')) {
      const [meta, b64] = imageDataUrl.split(',');
      const mimeMatch = meta.match(/data:(image\/[a-zA-Z0-9+.-]+);base64/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/png';
      const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
      const buf = Buffer.from(b64 || '', 'base64');
      const form = new FormData();
      form.append('chat_id', chatId);
      form.append('caption', text.trim().slice(0, 1000));
      form.append('photo', new Blob([buf], { type: mime }), `jannah-post.${ext}`);
      tgRes = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: 'POST',
        body: form,
      });
    } else {
      tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: text.trim().slice(0, 4000),
        }),
      });
    }
    const tgData = (await tgRes.json()) as { ok?: boolean; description?: string; result?: { message_id?: number } };
    if (!tgRes.ok || !tgData.ok) {
      res.status(502).json({ error: tgData.description || 'رفض Telegram API الإرسال — تأكد من صلاحية البوت كمشرف في القناة.' });
      return;
    }
    res.json({
      ok: true,
      configured: true,
      mode: imageDataUrl ? 'photo' : 'text',
      messageId: tgData.result?.message_id,
    });
  } catch {
    res.status(502).json({ error: 'تعذر الاتصال بخوادم Telegram حالياً.' });
  }
});

// 5a-6. Safe Full Project Source ZIP Exporter (strict allowlist, NEVER includes .env/node_modules/.git)
app.get('/api/project/download-zip', (_req, res) => {
  const rootDir = path.resolve(__dirname);
  const pyScript = `
import os, sys, zipfile
root = sys.argv[1]
allowed_dirs = ['src', 'public', 'windows']
allowed_files = ['package.json', 'tsconfig.json', 'vite.config.ts', 'index.html', 'server.ts', 'metadata.json', '.env.example', '.gitignore']
zf = zipfile.ZipFile(sys.stdout.buffer, 'w', zipfile.ZIP_DEFLATED)
for f in allowed_files:
    p = os.path.join(root, f)
    if os.path.isfile(p):
        zf.write(p, f)
for d in allowed_dirs:
    dp = os.path.join(root, d)
    if not os.path.isdir(dp):
        continue
    for cur, dirs, files in os.walk(dp):
        dirs[:] = [x for x in dirs if x not in ('node_modules', '.git', 'dist', 'release')]
        for fn in files:
            if fn == '.env' or fn.startswith('.env.') and fn != '.env.example':
                continue
            full = os.path.join(cur, fn)
            rel = os.path.relpath(full, root)
            if os.path.getsize(full) > 20 * 1024 * 1024:
                continue
            zf.write(full, rel)
zf.close()
`;
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="JANNAH_STUDIO_ULTRA_FULL_PROJECT.zip"');
  const child = spawn('python3', ['-c', pyScript, rootDir]);
  child.stdout.pipe(res);
  child.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'تعذر تجهيز ملف ZIP على الخادم.' });
    }
  });
});

// 5a-7. Honest FFmpeg Detection + Optional Local WebM -> MP4 Conversion
app.get('/api/video/ffmpeg-status', (_req, res) => {
  const probe = spawn('ffmpeg', ['-version']);
  let responded = false;
  probe.on('error', () => {
    if (!responded) {
      responded = true;
      res.json({ available: false });
    }
  });
  probe.on('close', (code) => {
    if (!responded) {
      responded = true;
      res.json({ available: code === 0 });
    }
  });
});

app.post('/api/video/convert-mp4', (req, res) => {
  const { webmBase64, filename = 'jannah-video' } = (req.body ?? {}) as {
    webmBase64?: string;
    filename?: string;
  };
  if (!webmBase64 || typeof webmBase64 !== 'string') {
    res.status(400).json({ error: 'ملف الفيديو مفقود.' });
    return;
  }
  const clean = webmBase64.includes(',') ? webmBase64.split(',')[1] : webmBase64;
  const rawBuf = Buffer.from(clean, 'base64');
  if (rawBuf.length > 40 * 1024 * 1024) {
    res.status(413).json({ error: 'حجم الفيديو أكبر من الحد المسموح للتحويل المباشر (40MB).' });
    return;
  }
  const safeName = filename.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'jannah-video';
  const tmpIn = path.join('/tmp', `${safeName}-${Date.now()}.webm`);
  const tmpOut = path.join('/tmp', `${safeName}-${Date.now()}.mp4`);
  try {
    fs.writeFileSync(tmpIn, rawBuf);
  } catch {
    res.status(500).json({ error: 'تعذر كتابة الملف المؤقت للتحويل.' });
    return;
  }
  const ff = spawn('ffmpeg', [
    '-y',
    '-i',
    tmpIn,
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    tmpOut,
  ]);
  const cleanup = () => {
    try {
      if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn);
      if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    } catch {
      // ignore
    }
  };
  ff.on('error', () => {
    cleanup();
    res.status(503).json({
      available: false,
      error: 'برنامج FFmpeg غير مثبت على هذا الخادم. استخدم ملف windows/CONVERT_TO_MP4.bat على جهاز الويندوز لتحويل فوري!',
    });
  });
  ff.on('close', (code) => {
    if (code !== 0 || !fs.existsSync(tmpOut)) {
      cleanup();
      if (!res.headersSent) {
        res.status(500).json({ error: 'فشل تحويل الفيديو إلى MP4.' });
      }
      return;
    }
    const outBuf = fs.readFileSync(tmpOut);
    cleanup();
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.mp4"`);
    res.send(outBuf);
  });
});

// 5a-8. Honest Telegram Scheduled Queue Dispatcher
app.post('/api/publish/run-scheduled', async (req, res) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    res.status(503).json({
      ok: false,
      error: 'Telegram غير مضبوط على الخادم (أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في ملف .env).',
    });
    return;
  }
  const { posts = [] } = (req.body ?? {}) as {
    posts?: { id: string; text: string }[];
  };
  const sentIds: string[] = [];
  for (const p of posts.slice(0, 5)) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: p.text }),
      });
      if (r.ok) sentIds.push(p.id);
    } catch {
      // skip failed item
    }
  }
  res.json({ ok: true, sentIds });
});

// 5a-9. Keyless 5-Engine Simultaneous Free AI Matrix
app.post('/api/ai/keyless-multi-arena', async (req, res) => {
  const { prompt, systemInstruction } = (req.body ?? {}) as {
    prompt?: string;
    systemInstruction?: string;
  };
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'أدخل الطلب أو الفكرة أولاً.' });
    return;
  }
  const sys = systemInstruction?.trim() || JANNAH_BRAND_SYSTEM;
  const models = [
    { id: 'openai', label: 'OpenAI GPT-4o Mini' },
    { id: 'mistral', label: 'Mistral Small' },
    { id: 'llama', label: 'Llama 3.3' },
    { id: 'deepseek', label: 'DeepSeek V3' },
    { id: 'qwen-coder', label: 'Qwen (سريع للعربية)' },
  ];
  const results = await Promise.all(
    models.map(async (m) => {
      const start = Date.now();
      try {
        const text = await callPollinationsText(
          [
            { role: 'system', content: sys },
            { role: 'user', content: prompt.trim().slice(0, 1200) },
          ],
          m.id
        );
        return {
          modelId: m.id,
          label: m.label,
          ok: Boolean(text.trim()),
          text: text.trim().slice(0, 2600),
          latencyMs: Date.now() - start,
        };
      } catch (err) {
        return {
          modelId: m.id,
          label: m.label,
          ok: false,
          text: '',
          error: err instanceof Error ? err.message.slice(0, 120) : 'انتهت مهلة الاستجابة',
          latencyMs: Date.now() - start,
        };
      }
    })
  );
  res.json({ results });
});

// 5a-10. Keyless Live Baghdad Weather Context (Open-Meteo) for Smart Daily Campaigns
app.get('/api/context/baghdad-weather', async (_req, res) => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=33.3152&longitude=44.3661&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FBaghdad';
    const upstream = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!upstream.ok) {
      res.status(502).json({ error: 'تعذر جلب طقس بغداد حالياً.' });
      return;
    }
    const data = (await upstream.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
    };
    const temp = data.current?.temperature_2m ?? 26;
    const code = data.current?.weather_code ?? 0;
    const isRain = code >= 51 && code <= 99;
    const isHot = temp >= 36;
    const campaignTip = isRain
      ? 'موسم أمطار وزخات — ركّز اليوم على إعلانات الغاطسات وسحب المياه ومنظومات الحماية!'
      : isHot
        ? 'جو بغداد حار جداً — ركّز اليوم على مضخات الماء المنزلية والزراعية وماطورات الدفع العالي!'
        : 'جو معتدل ومناسب للصيانة والمشاريع — ركّز على منظومات الحريق وورشة الربط والفحص والعروض الرسمية!';
    res.json({
      ok: true,
      city: 'بغداد، العراق',
      temperatureC: Math.round(temp),
      humidityPct: data.current?.relative_humidity_2m ?? 35,
      windKmh: Math.round(data.current?.wind_speed_10m ?? 10),
      weatherCode: code,
      campaignTip,
      provider: 'open-meteo (keyless)',
    });
  } catch {
    res.status(502).json({ error: 'تعذر الاتصال بخدمة Open-Meteo حالياً.' });
  }
});

// 5a-11. Honest Telegram Text Summary Sender (for Quotation Pro summaries & Daily Autopilot briefs)
app.post('/api/publish/telegram-text', async (req, res) => {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const { text } = (req.body ?? {}) as { text?: string };
  if (!text || !text.trim()) {
    res.status(400).json({ error: 'النص فارغ.' });
    return;
  }
  if (!token || !chatId) {
    res.status(503).json({
      ok: false,
      error: 'Telegram غير مربوط على الخادم — أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في ملف .env.',
    });
    return;
  }
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: text.trim().slice(0, 4000) }),
    });
    const d = (await r.json()) as { ok?: boolean; description?: string };
    if (!r.ok || !d.ok) {
      res.status(502).json({ ok: false, error: d.description || 'رفض Telegram الإرسال.' });
      return;
    }
    res.json({ ok: true });
  } catch {
    res.status(502).json({ ok: false, error: 'تعذر الاتصال بخادم Telegram.' });
  }
});

// 5b. Vision AI: Analyze Product Photo -> Auto-fill Arabic/English Name, Brand, Specs, Ad Hook, Prompt
app.post('/api/ai/analyze-product-image', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const { imageBase64, mimeType = 'image/jpeg' } = req.body ?? {};
  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    res.status(400).json({ error: 'يرجى رفع صورة المنتج أولاً.' });
    return;
  }

  try {
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const safeMime =
      typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'image',
          data: cleanBase64,
          mime_type: safeMime,
        },
        {
          type: 'text',
          text: `افحص صورة المنتج الصناعي/الكهربائي لشركة جنة الحارث في بغداد.
استخرج المعلومات الدقيقة الظاهرة فقط ولا تخترع أسعاراً أو أرقاماً غير ظاهرة على الصورة:
1. nameAr: اسم المنتج بالعربية (مثلاً: مضخة طرد مركزي / مضخة غاطسة / منظومة حريق / ماطور كهربائي / مضخة دهن / مضخة زفت).
2. nameEn: اسم المنتج بالإنجليزية.
3. brand: إذا كان شعار أو اسم إحدى وكالات جنة الحارث ظاهراً فاختره بدقة (HLEM, TURKSAN POMPA, IRANIAN PUMP, GENERAL TECH, D&FU ALHARETH, GM General Motors, JANATI PUMP) وإلا اكتب "شركة جنة الحارث".
4. category: الفئة بالعربية (مضخات طرد مركزي / مضخات غاطسة / منظومات الحريق / ماطورات الكهرباء / مضخات الدهن والزفت / معدات صناعية).
5. specs: وصف مختصر واضح لما يظهر على المنتج (مثلاً: هيكل معدني أزرق، قاعدة تثبيت، مدخل ومخرج فلنج... إلخ دون اختراع أرقام غير مرئية).
6. suggestedAdHook: جملة تسويقية إعلانية قصيرة وقوية باللهجة العراقية البغدادية.
7. englishVideoPrompt: برومبت إنجليزي سينمائي جاهز لتوليد فيديو أو خلفية إعلانية للمنتج.
8. suggestedSubtitle: سطر ترجمة قصير (5–8 كلمات) مناسب للفيديو.`,
        },
      ],
      system_instruction: `${JANNAH_BRAND_SYSTEM}\nأرجع JSON دقيق فقط.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            brand: { type: 'string' },
            category: { type: 'string' },
            specs: { type: 'string' },
            suggestedAdHook: { type: 'string' },
            englishVideoPrompt: { type: 'string' },
            suggestedSubtitle: { type: 'string' },
          },
          required: [
            'nameAr',
            'nameEn',
            'brand',
            'category',
            'specs',
            'suggestedAdHook',
            'englishVideoPrompt',
            'suggestedSubtitle',
          ],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text || '');
    if (!parsed) {
      res.status(502).json({ error: 'تعذر قراءة استجابة تحليل الصورة. أعد المحاولة.' });
      return;
    }
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 6. AI Cinematic Director
app.post('/api/ai/director', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const {
    idea,
    productFocus,
    adType = 'cinematic',
    dialect = 'iraqi',
    durationSec = 24,
    aspectRatio = '16:9',
    sceneCount = 4,
  } = req.body ?? {};

  const safeScenes = Math.max(3, Math.min(7, Number(sceneCount) || 4));
  const dialectText = dialect === 'iraqi' ? 'اللهجة العراقية البغدادية التسويقية الاحترافية' : 'العربية الفصحى الإعلانية القوية';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `صمم خطة إخراج سينمائي متكاملة (Storyboard + Prompts) لإعلان شركة جنة الحارث في بغداد.
الفكرة: ${idea || 'إعلان سينمائي يبرز قوة مضخات الماء الإيرانية والتركية وورشة الربط والفحص ومنظومات الحريق'}
المنتج الرئيسي: ${productFocus || 'مضخات الماء والماطورات ومنظومات الحريق'}
نوع الإعلان: ${adType}
الأبعاد: ${aspectRatio}
المدة التقريبية: ${durationSec} ثانية
عدد المشاهد المطلوب: ${safeScenes}
لغة التعليق والترجمة: ${dialectText}

تأكد من:
1. الحفاظ على هوية المنتج والبراندات الأصلية (HLEM, GM, GENERAL TECH, JANATI PUMP, TURKSAN POMPA, D&FU ALHARETH).
2. تحديد حركة الكاميرا، الزاوية، الإضاءة، لوحة الألوان، وبرومبت إنجليزي احترافي جاهز لأدوات توليد الفيديو/الصور.
3. إنهاء آخر مشهد بدعوة تواصل واضحة تتضمن رقم الهاتف 07713213240 والتوصيل المجاني داخل بغداد.`,
      system_instruction: `${JANNAH_BRAND_SYSTEM}\nأرجع JSON دقيق فقط وفق المخطط المطلوب.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            projectTitle: { type: 'string' },
            logline: { type: 'string' },
            characterConsistencyNotes: { type: 'string' },
            productConsistencyNotes: { type: 'string' },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  cameraMove: { type: 'string', enum: ['static', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'tilt-up'] },
                  cameraAngle: { type: 'string' },
                  lighting: { type: 'string' },
                  colorPalette: { type: 'string' },
                  prompt: { type: 'string' },
                  narration: { type: 'string' },
                  subtitle: { type: 'string' },
                  durationSec: { type: 'number' },
                  transition: { type: 'string', enum: ['none', 'fade', 'slide-left', 'wipe', 'zoom-cross'] },
                  lut: { type: 'string', enum: ['none', 'cinematic-teal', 'warm-gold', 'industrial-blue', 'high-contrast', 'emerald-brand'] },
                  mask: { type: 'string', enum: ['none', 'rounded', 'vignette', 'circle', 'cinematic-bars'] },
                  textAnim: { type: 'string', enum: ['none', 'fade-up', 'typewriter', 'pop', 'slide-in'] },
                },
                required: [
                  'title',
                  'cameraMove',
                  'cameraAngle',
                  'lighting',
                  'colorPalette',
                  'prompt',
                  'narration',
                  'subtitle',
                  'durationSec',
                  'transition',
                  'lut',
                  'mask',
                  'textAnim',
                ],
              },
            },
          },
          required: ['projectTitle', 'logline', 'characterConsistencyNotes', 'productConsistencyNotes', 'scenes'],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text || '');
    if (!parsed) {
      res.status(502).json({ error: 'تعذر تحليل استجابة المخرج السينمائي. أعد المحاولة.' });
      return;
    }
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 7. AI Content Factory (1 topic -> 5 packs)
app.post('/api/ai/content-factory', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const { topic, dialect = 'iraqi' } = req.body ?? {};
  if (typeof topic !== 'string' || !topic.trim()) {
    res.status(400).json({ error: 'أدخل موضوع الحملة أو المنتج أولاً.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `حوّل الموضوع التالي إلى مصنع محتوى كامل مكون من 5 حزم جاهزة لشركة جنة الحارث في بغداد:
الموضوع: "${topic}"
اللهجة: ${dialect === 'iraqi' ? 'العراقية البغدادية المهنية الجذابة' : 'العربية الفصحى التسويقية'}
تأكد أن كل عنصر يحتوي على: فكرة إعلان، سكربت قصير، وصف تصميم، خطة فيديو، كابشن سوشيال ميديا يتضمن 07713213240 وهاشتاكات بغداد، اليوم المقترح، وأفضل وقت نشر، والمنصة الأنسب.`,
      system_instruction: `${JANNAH_BRAND_SYSTEM}\nأرجع JSON دقيق يحتوي بالضبط على 5 عناصر داخل items.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  index: { type: 'number' },
                  adIdea: { type: 'string' },
                  script: { type: 'string' },
                  designBrief: { type: 'string' },
                  videoPlan: { type: 'string' },
                  socialCaption: { type: 'string' },
                  suggestedDay: { type: 'string' },
                  bestTime: { type: 'string' },
                  platform: { type: 'string', enum: ['facebook', 'instagram', 'tiktok', 'youtube'] },
                },
                required: [
                  'index',
                  'adIdea',
                  'script',
                  'designBrief',
                  'videoPlan',
                  'socialCaption',
                  'suggestedDay',
                  'bestTime',
                  'platform',
                ],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text || '');
    if (!parsed) {
      res.status(502).json({ error: 'تعذر تحليل حزمة مصنع المحتوى.' });
      return;
    }
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 8. Real Iraqi / Arabic Voiceover TTS (WAV via gemini-3.8-flash-lite-tts on v1beta)
app.post('/api/ai/tts', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const { text, voice = 'Kore', dialect = 'iraqi', mood = 'commercial' } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'أدخل نص التعليق الصوتي أولاً.' });
    return;
  }

  const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
  const safeVoice = allowedVoices.has(voice) ? voice : 'Kore';
  const moodMap: Record<string, string> = {
    commercial: 'Confident commercial narrator, energetic yet trustworthy',
    luxury: 'Deep, calm, cinematic luxury narrator with smooth pauses',
    documentary: 'Clear, authoritative documentary storyteller',
    friendly: 'Warm, approachable everyday Baghdadi conversation tone',
  };
  const styleHint = `${dialect === 'iraqi' ? 'Iraqi Baghdadi Arabic accent.' : 'Modern Standard Arabic.'} ${moodMap[mood] || moodMap.commercial}`;

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: text.trim().slice(0, 2600),
          annotations: [{ type: 'speech_metadata', style: styleHint }],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ language: 'ar-IQ', voice: safeVoice }],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'لم يتم إرجاع ملف صوتي من خدمة TTS.' });
      return;
    }
    res.json({
      audioDataUrl: `data:${audio.mime_type || 'audio/wav'};base64,${audio.data}`,
      mimeType: audio.mime_type || 'audio/wav',
      voice: safeVoice,
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 9. Real Audio Transcription (gemini-3.5-transcribe on v1beta)
app.post('/api/ai/transcribe', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const { audioBase64, mimeType = 'audio/wav' } = req.body ?? {};
  if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
    res.status(400).json({ error: 'يرجى رفع ملف صوتي أولاً.' });
    return;
  }

  try {
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: cleanBase64,
          mime_type: typeof mimeType === 'string' && mimeType.startsWith('audio/') ? mimeType : 'audio/wav',
        },
        {
          type: 'text',
          text: 'فرّغ هذا التسجيل الصوتي العربي/العراقي بدقة إلى نص واضح ومقسم إلى جمل قصيرة مناسبة للترجمة على الفيديو (Subtitles).',
        },
      ],
      store: false,
    });

    const fullText = (interaction.output_text || '').trim();
    const lines = fullText
      .split(/[\n.!؟،]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1);
    const cues = lines.map((line, i) => ({
      index: i + 1,
      startSec: i * 3,
      endSec: (i + 1) * 3,
      text: line,
    }));

    res.json({ text: fullText, cues });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`JANNAH AI CREATIVE STUDIO — ULTRA by MUSTAFA SAAD (@6g.r) running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
