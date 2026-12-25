// AR / EN / FR strings (UI, subtitles, items, objectives)
const D = {
en: {
 start:'NEW GAME',continue:'CONTINUE',skip:'SKIP ›',settings:'SETTINGS',controls:'CONTROLS',language:'LANGUAGE',exit:'EXIT',resume:'RESUME',restart:'RESTART PART 1',mainmenu:'MAIN MENU',pause:'PAUSED',back:'BACK',
 master:'Master',menumusic:'Menu Music',ambient:'Ambient',voice:'Voice',sfx:'SFX',sens:'Look Sensitivity',dprcap:'Resolution Cap',headbob:'Head Bob',bright:'Brightness',grain:'Film grain',grainres:'Grain fineness',scan:'Scanlines',vig:'Vignette',auto:'Auto',
 inventory:'BACKPACK',equip:'EQUIP',unequip:'UNEQUIP',inspect:'360° VIEW',drop:'DROP',close:'CLOSE',empty:'Empty',full:'Backpack full',equipped:'EQUIPPED',pickhint:'Select an item',
 take:'Take',use:'Use',tv_on:'Turn on TV',put_items:'Put phone & car key down',door:'Open front door',car:'Enter car',
 it_phone:'Phone',it_car_key:'Car Key',it_flashlight:'Flashlight',it_battery:'Battery',batt_dead:'Battery depleted - replace it',batt_none:'Battery depleted - no spare battery',batt_changed:'Battery replaced',batt_found:'Battery picked up',it_food:'Canned Food',
 no_light:'You have no flashlight',light_on:'Flashlight ON',light_off:'Flashlight OFF',not_now:'Not now.',
 o_living:'Go to the living room',o_tv:'Turn on the TV',o_tvclose:'Step closer to the TV',o_sofa:'Put your phone and car key on the table',o_table:'Put your phone and car key on the table',open_fridge:'Open the fridge',o_tv2:'Turn on the TV',
 o_food:'Get some food from the fridge',o_ret:'Go back to the living room',o_pick:'Take the phone, car key and flashlight',o_exit:'Leave through the front door',o_car:'Get in the car',
 c_morning:'MORNING',c_evening:'THAT NIGHT',
 s1:'Wow... that felt so real.',s2:'I have to stop watching scary movies.',s3:'03:33... I need to go back to sleep.',s4:'Wait... that is the cinema I was in last night.',
 s5:'What was that sound?... There is nothing.',s6:'I must take the car key, the phone, and the flashlight... and get out.',
 sms:'Go to the location sent to you. Something is waiting.',sms_from:'UNKNOWN',tbc:'TO BE CONTINUED...',p1:'PART 1 COMPLETE',
 loading:'LOADING',capture:'Click to capture mouse',exit_msg:'Close the app/tab to exit.',
 k_move:'Move',k_look:'Look',k_int:'Interact',k_jump:'Jump',k_light:'Flashlight',k_bag:'Backpack',k_pause:'Pause',
 ctl_pc:'WASD — Move\nMouse — Look\nE — Interact\nSpace — Jump\nF — Flashlight\nTab / I — Backpack\nEsc / P — Pause',
 ctl_touch:'Left stick — Move\nSwipe right side — Look\nHand — Interact\nArrow — Jump\nTorch — Flashlight\nBag — Backpack\nBar — Pause'},
ar: {
 start:'لعبة جديدة',continue:'متابعة',skip:'تخطي ›',settings:'الإعدادات',controls:'التحكم',language:'اللغة',exit:'خروج',resume:'استئناف',restart:'إعادة الجزء الأول',mainmenu:'القائمة الرئيسية',pause:'متوقف مؤقتاً',back:'رجوع',
 master:'الصوت العام',menumusic:'موسيقى القائمة',ambient:'الأجواء',voice:'الأصوات',sfx:'المؤثرات',sens:'حساسية النظر',dprcap:'حد الدقة',headbob:'اهتزاز الرأس',bright:'السطوع',grain:'حبيبات الفيلم',grainres:'دقة الحبيبات',scan:'خطوط المسح',vig:'التعتيم الجانبي',auto:'تلقائي',
 inventory:'الحقيبة',equip:'تجهيز',unequip:'إلغاء التجهيز',inspect:'عرض 360°',drop:'إسقاط',close:'إغلاق',empty:'فارغ',full:'الحقيبة ممتلئة',equipped:'مجهّز',pickhint:'اختر عنصراً',
 take:'التقاط',use:'استخدام',tv_on:'تشغيل التلفاز',put_items:'ضع الهاتف والمفتاح',door:'فتح الباب الأمامي',car:'ركوب السيارة',
 it_phone:'الهاتف',it_car_key:'مفتاح السيارة',it_flashlight:'المصباح اليدوي',it_battery:'بطارية',batt_dead:'نفدت البطارية، غيّرها',batt_none:'نفدت البطارية ولا تملك بطارية أخرى',batt_changed:'تم تغيير البطارية',batt_found:'التقطتَ بطارية',it_food:'طعام معلّب',
 no_light:'لا تملك مصباحاً',light_on:'المصباح يعمل',light_off:'المصباح مطفأ',not_now:'ليس الآن.',
 o_living:'اذهب إلى غرفة المعيشة',o_tv:'شغّل التلفاز',o_tvclose:'اقترب من التلفاز',o_sofa:'ضع هاتفك ومفتاح السيارة على الطاولة',o_table:'ضع هاتفك ومفتاح السيارة على الطاولة',open_fridge:'افتح الثلاجة',o_tv2:'شغّل التلفاز',
 o_food:'احضر طعاماً من الثلاجة',o_ret:'عد إلى غرفة المعيشة',o_pick:'خذ الهاتف ومفتاح السيارة والمصباح',o_exit:'اخرج من الباب الأمامي',o_car:'اركب السيارة',
 c_morning:'الصباح',c_evening:'تلك الليلة',
 s1:'واو... كان ذلك يبدو حقيقياً.',s2:'لابد أن أتوقف عن حضور الأفلام المرعبة.',s3:'03:33... عليّ أن أعود إلى النوم.',s4:'انتظر... هذه السينما التي كنت فيها البارحة.',
 s5:'ما هذا الصوت؟... لا يوجد شيء.',s6:'يجب أن آخذ مفتاح السيارة، والهاتف، والمصباح اليدوي... وأخرج.',
 sms:'اذهب إلى الموقع المرسل إليك. هناك شيء ينتظرك.',sms_from:'مجهول',tbc:'يتبع...',p1:'اكتمل الجزء الأول',
 loading:'جارٍ التحميل',capture:'انقر لالتقاط الفأرة',exit_msg:'أغلق التطبيق أو التبويب للخروج.',
 k_move:'حركة',k_look:'نظر',k_int:'تفاعل',k_jump:'قفز',k_light:'مصباح',k_bag:'حقيبة',k_pause:'إيقاف',
 ctl_pc:'WASD — حركة\nالفأرة — نظر\nE — تفاعل\nSpace — قفز\nF — مصباح\nTab / I — الحقيبة\nEsc / P — إيقاف',
 ctl_touch:'العصا اليسرى — حركة\nالسحب على اليمين — نظر\nاليد — تفاعل\nالسهم — قفز\nالمصباح — إضاءة\nالحقيبة — فتح\nالشريط — إيقاف'},
fr: {
 start:'NOUVELLE PARTIE',continue:'CONTINUER',skip:'PASSER ›',settings:'PARAMÈTRES',controls:'COMMANDES',language:'LANGUE',exit:'QUITTER',resume:'REPRENDRE',restart:'RECOMMENCER LA PARTIE 1',mainmenu:'MENU PRINCIPAL',pause:'PAUSE',back:'RETOUR',
 master:'Général',menumusic:'Musique du menu',ambient:'Ambiance',voice:'Voix',sfx:'Effets',sens:'Sensibilité',dprcap:'Limite de résolution',headbob:'Balancement',bright:'Luminosité',grain:'Grain du film',grainres:'Finesse du grain',scan:'Lignes de balayage',vig:'Vignettage',auto:'Auto',
 inventory:'SAC À DOS',equip:'ÉQUIPER',unequip:'RANGER',inspect:'VUE 360°',drop:'JETER',close:'FERMER',empty:'Vide',full:'Sac plein',equipped:'ÉQUIPÉ',pickhint:'Choisis un objet',
 take:'Prendre',use:'Utiliser',tv_on:'Allumer la télé',put_items:'Poser téléphone et clé',door:'Ouvrir la porte',car:'Monter dans la voiture',
 it_phone:'Téléphone',it_car_key:'Clé de voiture',it_flashlight:'Lampe de poche',it_battery:'Pile',batt_dead:'Pile épuisée, change-la',batt_none:'Pile épuisée, aucune pile de rechange',batt_changed:'Pile changée',batt_found:'Pile ramassée',it_food:'Conserve',
 no_light:'Pas de lampe de poche',light_on:'Lampe allumée',light_off:'Lampe éteinte',not_now:'Pas maintenant.',
 o_living:'Va au salon',o_tv:'Allume la télé',o_tvclose:'Approche-toi de la télé',o_sofa:'Pose ton téléphone et ta clé sur la table',o_table:'Pose ton téléphone et ta clé sur la table',open_fridge:'Ouvrir le frigo',o_tv2:'Allume la télé',
 o_food:'Prends à manger dans le frigo',o_ret:'Retourne au salon',o_pick:'Prends le téléphone, la clé et la lampe',o_exit:'Sors par la porte d\'entrée',o_car:'Monte dans la voiture',
 c_morning:'LE MATIN',c_evening:'CETTE NUIT-LÀ',
 s1:'Waouh... ça avait l\'air si réel.',s2:'Je dois arrêter de regarder des films d\'horreur.',s3:'03:33... Je dois me rendormir.',s4:'Attends... c\'est le cinéma où j\'étais hier soir.',
 s5:'C\'était quoi ce bruit ?... Il n\'y a rien.',s6:'Je dois prendre la clé de voiture, le téléphone et la lampe de poche... et sortir.',
 sms:'Rends-toi à l\'emplacement envoyé. Quelque chose t\'attend.',sms_from:'INCONNU',tbc:'À SUIVRE...',p1:'PARTIE 1 TERMINÉE',
 loading:'CHARGEMENT',capture:'Clique pour capturer la souris',exit_msg:'Ferme l\'application ou l\'onglet pour quitter.',
 k_move:'Marcher',k_look:'Regarder',k_int:'Interagir',k_jump:'Sauter',k_light:'Lampe',k_bag:'Sac',k_pause:'Pause',
 ctl_pc:'WASD — Marcher\nSouris — Regarder\nE — Interagir\nEspace — Sauter\nF — Lampe\nTab / I — Sac\nÉchap / P — Pause',
 ctl_touch:'Stick gauche — Marcher\nGlisser à droite — Regarder\nMain — Interagir\nFlèche — Sauter\nTorche — Lampe\nSac — Inventaire\nBarre — Pause'},
};
Object.assign(D.en, { s12:'Son, are you alright? What happened? How did you swerve?', s13:'Ahh... my head hurts.', s14:'I was driving and then the cinema monster appeared in front of me.',
 s15:'What? The cinema monster? What are you saying? You must have taken a hard blow to the head.', s16:'I am so scared... it is here.', s17:'Do not be afraid, you are safe under the protection of the National Gendarmerie.',
 s19:'Aaah! Watch out behind you!!!',s18:'I am really scared!.. it is here..', o_escape:'Take the gendarme\'s car and escape fast', nosig:'NO SIGNAL' });
Object.assign(D.ar, { s12:'بني، هل أنت بخير؟ ما الذي حدث؟ كيف انحرفت؟', s13:'آخخ... رأسي يؤلمني.', s14:'كنت أسوق ثم ظهر في وجهي وحش السينما.',
 s15:'ماذا؟ وحش السينما؟ ما الذي تقوله؟ يبدو أنك تلقيت ضربة قوية على رأسك.', s16:'أنا خائف جداً... إنه هنا.', s17:'لا تخف، أنت بأمان تحت حماية الدرك الوطني.',
 s19:'آععع! انتبه خلفك!!!',s18:'أنا خائف حقاً!.. إنه هنا..', o_escape:'خذ سيارة الدركي واهرب بسرعة', nosig:'لا توجد إشارة' });
Object.assign(D.fr, { s12:'Mon fils, ça va ? Que s\'est-il passé ? Comment as-tu dérapé ?', s13:'Aïe... ma tête me fait mal.', s14:'Je conduisais et le monstre du cinéma est apparu devant moi.',
 s15:'Quoi ? Le monstre du cinéma ? Qu\'est-ce que tu racontes ? Tu as dû recevoir un sacré coup à la tête.', s16:'J\'ai très peur... il est là.', s17:'N\'aie pas peur, tu es en sécurité sous la protection de la Gendarmerie nationale.',
 s19:'Aaah ! Attention derrière toi !!!',s18:'J\'ai vraiment peur !.. il est là..', o_escape:'Prends la voiture du gendarme et fuis vite', nosig:'AUCUN SIGNAL' });
let lang = 'en'; const subs = [];
export const t = (k) => (D[lang] && D[lang][k]) ?? D.en[k] ?? k;
export const getLang = () => lang;
export const onLang = (f) => subs.push(f);
export function applyDOM() { document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); }); }
export function setLang(l) {
  if (!D[l]) l = 'en'; lang = l;
  document.documentElement.lang = l; document.body.classList.toggle('rtl', l === 'ar');
  applyDOM(); subs.forEach((f) => f(l));
}
