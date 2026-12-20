# تثبيت Jannah Al-Harith Business OS على Windows 10 / 11

## الطريقة الأولى (فورية — PWA Desktop App)
1. افتح التطبيق في متصفح **Microsoft Edge** أو **Google Chrome** على جهاز Windows.
2. اضغط زر **"تثبيت على Windows"** في الشريط العلوي داخل البرنامج (أو أيقونة التثبيت في شريط عنوان المتصفح).
3. سيُثبَّت البرنامج كنافذة مستقلّة مع اختصار في سطح المكتب وقائمة Start، ويعمل محلياً دون إنترنت لجميع وظائف الـ ERP وعروض الأسعار والمخزون والكتالوج والموردين.

## الطريقة الثانية (توليد ملف تثبيت Windows `.exe` عبر Electron)
على جهاز Windows مزوّد بـ Node.js 20+:
```bash
npm install
npm install --save-dev electron electron-builder
npm run build
npx electron-builder --config electron/electron-builder.json --win
```
ستجد ملف التثبيت `Jannah Al-Harith Business OS Setup.exe` داخل مجلد `release/`.
