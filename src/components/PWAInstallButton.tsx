import React, { useEffect, useState } from 'react';
import { Download, MonitorDown, X } from 'lucide-react';
import type { Language } from '../types/business';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: Boolean(deferredPrompt), isInstalled, install };
}

export const PWAInstallButton: React.FC<{ lang: Language }> = ({ lang }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowGuide(true);
          }
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3 py-1.5 text-xs font-medium text-[#0B4F9E] dark:text-[#60A5FA] hover:bg-[#EBF3FC] dark:hover:bg-[#132A4A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title={lang === 'ar' ? 'تثبيت البرنامج على Windows' : 'Install as Windows Desktop App'}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{lang === 'ar' ? 'تثبيت Windows' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 no-print">
          <div className="w-full max-w-md rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2 text-[#0B4F9E] dark:text-[#60A5FA]">
                <MonitorDown className="w-5 h-5" />
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  {lang === 'ar' ? 'تثبيت البرنامج على Windows 10/11' : 'Install on Windows 10/11'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'ar' ? (
                <>
                  <p>1. في متصفح <strong>Microsoft Edge</strong> أو <strong>Google Chrome</strong> اضغط أيقونة التثبيت في شريط العنوان أعلى الصفحة.</p>
                  <p>2. أو افتح القائمة ← <strong>Apps</strong> ← <strong>Install Jannah Al-Harith Business OS</strong>.</p>
                  <p>3. لبناء ملف تثبيت مستقل بصيغة <strong>.exe</strong> راجع الإعدادات الجاهزة داخل مجلد <code className="font-num text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">electron/</code>.</p>
                </>
              ) : (
                <>
                  <p>1. In <strong>Microsoft Edge</strong> or <strong>Google Chrome</strong>, click the install icon in the address bar.</p>
                  <p>2. Or open the menu → <strong>Apps</strong> → <strong>Install Jannah Al-Harith Business OS</strong>.</p>
                  <p>3. To compile a standalone <strong>.exe</strong> installer, use the included <code className="font-num text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">electron/</code> build files.</p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'حسناً' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
