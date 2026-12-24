# تجهيز اللعبة لـ Android Studio (APK)
اسم اللعبة: 3:33 — الأيقونة: صورة الغلاف (resources/icon.png) — الاتجاه أفقي وملء الشاشة.

## الطريقة الأسرع (على جهازك: Node 20+ و Android Studio)
```
git clone https://github.com/jalilidriss111-hub/3.33 && cd 3.33
bash tools/android-prepare.sh      # npm + three محلي + build + cap add/sync + الاسم والأيقونة
```
ثم افتح مجلد `android/` في Android Studio ← Build ▸ Build APK(s). الملف يظهر في android/app/build/outputs/apk/debug/.

## بدون جهازك
GitHub Actions يبني APK تلقائياً عند كل push (تبويب Actions ← Build Android debug APK ← Artifacts).

## ملاحظات
- التقدم والإعدادات: localStorage + ملف n0333_data.json عبر @capacitor/filesystem (يُثبَّت تلقائياً في السكربت وفي الـ CI).
- APK للنشر على Google Play: يلزم AAB وتوقيع (Build ▸ Generate Signed Bundle). ملفات OBB غير مدعومة للتطبيقات الجديدة؛ استعمل Play Asset Delivery للأصول الكبيرة.
- iOS (IPA): يحتاج Mac وXcode: `npx cap add ios` ثم `npx cap sync ios` وفتح ios/App في Xcode (الأيقونة من resources/icon.png).
- أصول ناقصة تُسجَّل في الكونسول بوسم [ASSET MISSING] — القائمة في docs/MISSING_FILES.md.
