# تغليف APK / IPA
1. `npm install` (يثبّت @capacitor/filesystem — لحفظ التقدم في ملف) ثم `npm run build` ثم `npx cap add android` / `npx cap sync`.
2. التقدّم والإعدادات يُحفظان تلقائياً في الملف `n0333_data.json` داخل مجلد بيانات التطبيق (Directory.Data) + نسخة في localStorage. نسخة الويب تبقى تعمل بـ localStorage فقط.
3. الصلاحيات: Directory.Data لا تحتاج صلاحية. زر «طلب صلاحية التخزين» في الإعدادات ← التخزين يستدعي Filesystem.requestPermissions. في AndroidManifest.xml أضف فقط ما تحتاجه:
   `<uses-permission android:name="android.permission.WAKE_LOCK"/>` (اختياري) و`android:screenOrientation="sensorLandscape"` على MainActivity.
4. OBB: متجر Google Play لم يعد يقبل OBB للتطبيقات الجديدة (يطلب AAB). للملفات الكبيرة استعمل Play Asset Delivery (asset pack من نوع install-time أو on-demand) بوضع assets/models وassets/audio في وحدة asset pack. أما APK للتوزيع المباشر فاتركها داخل www كما هي.
5. بعد كل تعديل: `npm run build && npx cap sync`.
