// src/engine/translationService.ts
import { SUPPORTED_LANGUAGES, SupportedLanguage, getSavedLanguage } from './operational-language';
import { aiCaller, hasUserGrantedAiConsent } from './aicaller';
import { broadcastBslSpeech } from '../surfaces/bsl/store/bslGlobalStore';
import { getLocalState, setLocalState } from '../services/localStateStore';

// In-memory LRU-like cache
const MEMORY_TRANSLATION_CACHE = new Map<string, string>();
// Cached W3C/Chrome Native Translator instances (null = unavailable for pair)
const NATIVE_TRANSLATOR_CACHE = new Map<string, Promise<any | null>>();

function getCacheKey(text: string, targetLang: string, sourceLang = 'en'): string {
  return `trans_${sourceLang}_${targetLang}_${text.trim().toLowerCase().slice(0, 80)}`;
}

/**
 * Probes whether Chrome's built-in on-device Translator API supports a language pair.
 * Checks modern W3C `window.Translator` first, then legacy `window.translation`.
 */
export async function detectNativeTranslatorCapability(
  targetLang: string,
  sourceLang = 'en'
): Promise<'available' | 'downloadable' | 'unavailable'> {
  if (typeof window === 'undefined' || !targetLang || targetLang === sourceLang) {
    return 'unavailable';
  }
  const win = window as any;
  const modernApi = win.Translator || (typeof self !== 'undefined' ? (self as any).Translator : null);
  if (modernApi && typeof modernApi.availability === 'function') {
    try {
      const status = await modernApi.availability({
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
      });
      if (status === 'available' || status === 'readily') return 'available';
      if (status === 'downloadable' || status === 'after-download' || status === 'downloading') {
        return 'downloadable';
      }
    } catch {}
  }
  const legacyApi = win.translation || (typeof self !== 'undefined' ? (self as any).translation : null);
  if (legacyApi && typeof legacyApi.canTranslate === 'function') {
    try {
      const status = await legacyApi.canTranslate({
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
      });
      if (status === 'readily' || status === 'available') return 'available';
      if (status === 'after-download' || status === 'downloadable') return 'downloadable';
    } catch {}
  }
  return 'unavailable';
}

function getOrCreateNativeTranslator(sourceLang: string, targetLang: string): Promise<any | null> {
  const pairKey = `${sourceLang}->${targetLang}`;
  const existing = NATIVE_TRANSLATOR_CACHE.get(pairKey);
  if (existing) return existing;

  const promise = (async () => {
    if (typeof window === 'undefined') return null;
    const win = window as any;

    // 0. Check if user gesture on the Language bar already started Translator.create() synchronously
    const prewarmedMap = win.__stjPrewarmedTranslators as Record<string, Promise<any | null> | undefined> | undefined;
    const prewarmedPromise = prewarmedMap?.[pairKey];
    if (prewarmedPromise) {
      try {
        const prewarmed = await prewarmedPromise;
        if (prewarmed && typeof prewarmed.translate === 'function') {
          return prewarmed;
        }
      } catch {}
      if (prewarmedMap) delete prewarmedMap[pairKey];
    }

    // 1. Modern W3C Translator API (Chrome 138+ / Built-in On-Device Neural Translation)
    const modernApi = win.Translator || (typeof self !== 'undefined' ? (self as any).Translator : null);
    if (modernApi && typeof modernApi.availability === 'function' && typeof modernApi.create === 'function') {
      try {
        const availability = await modernApi.availability({
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        });
        if (availability === 'available' || availability === 'readily' || availability === 'downloadable' || availability === 'downloading') {
          const translator = await modernApi.create({
            sourceLanguage: sourceLang,
            targetLanguage: targetLang,
          });
          if (translator && typeof translator.translate === 'function') {
            return translator;
          }
        }
      } catch {}
    }

    // 2. Legacy Chrome window.translation API fallback
    const legacyApi = win.translation || (typeof self !== 'undefined' ? (self as any).translation : null);
    if (legacyApi && typeof legacyApi.canTranslate === 'function' && typeof legacyApi.createTranslator === 'function') {
      try {
        const availability = await legacyApi.canTranslate({
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        });
        if (availability === 'readily' || availability === 'available') {
          const translator = await legacyApi.createTranslator({
            sourceLanguage: sourceLang,
            targetLanguage: targetLang,
          });
          if (translator && typeof translator.translate === 'function') {
            return translator;
          }
        }
      } catch {}
    }

    return null;
  })();

  NATIVE_TRANSLATOR_CACHE.set(pairKey, promise);
  // Evict failed/null entries so subsequent user gestures or online reconnects can retry cleanly
  promise.then((res) => {
    if (!res) NATIVE_TRANSLATOR_CACHE.delete(pairKey);
  }).catch(() => {
    NATIVE_TRANSLATOR_CACHE.delete(pairKey);
  });
  return promise;
}

function getCached(text: string, targetLang: string, sourceLang = 'en'): string | null {
  const key = getCacheKey(text, targetLang, sourceLang);
  if (MEMORY_TRANSLATION_CACHE.has(key)) {
    return MEMORY_TRANSLATION_CACHE.get(key)!;
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = getLocalState(`cache_${key}`);
      if (stored) {
        MEMORY_TRANSLATION_CACHE.set(key, stored);
        return stored;
      }
    } catch {}
  }
  return null;
}

function setCached(text: string, targetLang: string, translated: string, sourceLang = 'en'): void {
  const key = getCacheKey(text, targetLang, sourceLang);
  MEMORY_TRANSLATION_CACHE.set(key, translated);
  if (typeof window !== 'undefined') {
    try {
      setLocalState(`cache_${key}`, translated);
    } catch {}
  }
}

// Pre-compiled lexicon for instant offline translation of common educational UI terms & questions
export const OFFLINE_LEXICON: Record<string, Record<string, string>> = {
  // Common UI Phrases
  'new question': {
    es: 'Nueva pregunta',
    fr: 'Nouvelle question',
    de: 'Neue Frage',
    pl: 'Nowe pytanie',
    uk: 'Нове питання',
    ar: 'سؤال جديد',
    bn: 'নতুন প্রশ্ন',
    ur: 'نیا سوال',
    hi: 'नया प्रश्न',
    pt: 'Nova pergunta',
    it: 'Nuova domanda',
    tr: 'Yeni Soru',
    zh: '新题目',
    sw: 'Swali Jipya',
    yo: 'Ibeere Titun',
    ig: 'Ajụjụ Ọhụrụ',
    ha: 'Sabon Tambaya',
    zu: 'Umbuzo Omusha',
    am: 'አዲስ ጥያቄ',
    so: 'Su\'aal Cusub',
    rw: 'Ikibazo Gishya',
    ak: 'Asɛmmisa Foforo',
    sn: 'Mubvunzo Mutsva',
    ny: 'Funso Latsopano',
    ta: 'புதிய கேள்வி',
    te: 'కొత్త ప్రశ్న',
    mr: 'नवीन प्रश्न',
    ne: 'नयाँ प्रश्न',
    tl: 'Bagong Tanong',
    id: 'Pertanyaan Baru',
    ms: 'Soalan Baharu',
    vi: 'Câu hỏi mới',
    fa: 'پرسش جدید',
    ps: 'نوې پوښتنه',
    ht: 'Nouvo Kesyon',
    la: 'Quaestio Nova',
  },
  'next question': {
    es: 'Siguiente pregunta',
    fr: 'Question suivante',
    de: 'Nächste Frage',
    pl: 'Następne pytanie',
    uk: 'Наступне питання',
    ar: 'السؤال التالي',
    bn: 'পরবর্তী প্রশ্ন',
    ur: 'اگلا سوال',
    hi: 'अगला प्रश्न',
    pt: 'Próxima pergunta',
    it: 'Prossima domanda',
    tr: 'Sonraki Soru',
    zh: '下一题',
    sw: 'Swali Linalofuata',
    yo: 'Ibeere Ti O Kan',
    ig: 'Ajụjụ Na-esonụ',
    ha: 'Tambaya ta Gaba',
    zu: 'Umbuzo Olandelayo',
    am: 'ቀጣይ ጥያቄ',
    so: 'Su\'aasha Xigta',
    rw: 'Ikibazo Gikurikira',
    ak: 'Asɛmmisa a Edi Hɔ',
    sn: 'Mubvunzo Unotevera',
    ny: 'Funso Lotsatira',
    ta: 'அடுத்த கேள்வி',
    te: 'తదుపరి ప్రశ్న',
    mr: 'पुढील प्रश्न',
    ne: 'अर्को प्रश्न',
    tl: 'Susunod na Tanong',
    id: 'Pertanyaan Berikutnya',
    ms: 'Soalan Seterusnya',
    vi: 'Câu hỏi tiếp theo',
    fa: 'پرسش بعدی',
    ps: 'بله پوښتنه',
    ht: 'Pwochen Kesyon',
    la: 'Quaestio Sequens',
  },
  'spot on! correct conceptual deduction.': {
    es: '¡Exacto! Deducción conceptual correcta.',
    fr: 'Exactement ! Déduction conceptuelle correcte.',
    de: 'Volltreffer! Korrekte konzeptionelle Schlussfolgerung.',
    pl: 'W samo sedno! Prawidłowy wniosek koncepcyjny.',
    uk: 'Влучно! Правильний концептуальний висновок.',
    ar: 'رائع! استنتاج مفاهيمي صحيح.',
    bn: 'একদম সঠিক! সঠিক ধারণাগত অনুমান।',
    ur: 'بالکل درست! درست تصوراتی نتیجہ۔',
    hi: 'बिल्कुल सही! सही वैचारिक निष्कर्ष।',
    pt: 'Em cheio! Dedução conceitual correta.',
    it: 'Esatto! Deduzione concettuale corretta.',
    tr: 'Tam isabet! Doğru kavramsal çıkarım.',
    zh: '太棒了！正确的概念推论。',
    sw: 'Umetoa jibu sahihi kabisa!',
    yo: 'O pege! Idahun to peye.',
    ig: 'Ọ bụ eziokwu! Nkwubi okwu ziri ezi.',
    ha: 'Daidai! Hankali mai kyau.',
    zu: 'Uqondile ncamashi!',
    am: 'ልክ ነዎት! ትክክለኛ ግንዛቤ።',
  },
  'review the core definition and eliminate options that contradict the rule.': {
    es: 'Revisa la definición central y elimina las opciones que contradigan la regla.',
    fr: 'Revois la définition principale et élimine les options contraires à la règle.',
    de: 'Überprüfe die Definition und schließe widersprüchliche Optionen aus.',
    pl: 'Przejrzyj podstawową definicję i wyeliminuj opcje sprzeczne z regułą.',
    uk: 'Перегляньте основне визначення та виключіть варіанти, що суперечать правилу.',
    ar: 'راجع التعريف الأساسي واستبعد الخيارات التي تخالف القاعدة.',
    bn: 'মূল সংজ্ঞাটি পর্যালোচনা করুন এবং নিয়মবিরোধী বিকল্পগুলি বাদ দিন।',
    ur: 'بنیادی تعریف کا جائزہ لیں اور ان اختیارات کو خارج کریں جو اصول سے متصادم ہوں۔',
    hi: 'मूल परिभाषा की समीक्षा करें और उन विकल्पों को हटा दें जो नियम के विरुद्ध हैं।',
    pt: 'Reveja a definição central e elimine opções que contradigam a regra.',
    it: 'Rivedi la definizione fondamentale ed elimina le opzioni che contraddicono la regola.',
    tr: 'Temel tanımı gözden geçirin ve kuralla çelişen seçenekleri eleyin.',
    zh: '请复习核心概念并排除矛盾的选项。',
    sw: 'Kagua ufafanuzi wa msingi na uondoe majibu yanayopingana na kanuni.',
    yo: 'Ṣe atunyẹwo itumọ pataki ki o yọ awọn aṣayan ti o tako ofin.',
    ig: 'Nyochaa nkọwa ya ma wepụ nhọrọ ndị na-emegide iwu ahụ.',
    ha: 'Duba ma\'anar asali kuma ka cire zaɓin da ya saba wa dokar.',
    zu: 'Buyekeza incazelo esemqoka bese ususa izinketho eziphikisana nomthetho.',
    am: 'ዋናውን ትርጓሜ ይከልሱ እና ከህጉ ጋር የሚጋጩትን አማራጮች ያስወግዱ።',
  },
  'correct! well done.': {
    es: '¡Correcto! Bien hecho.',
    fr: 'Correct ! Bien joué.',
    de: 'Richtig! Gut gemacht.',
    pl: 'Poprawnie! Dobra robota.',
    uk: 'Правильно! Молодець.',
    ar: 'صحيح! أحسنت صنعاً.',
    bn: 'সঠিক! চমৎকার হয়েছে।',
    ur: 'درست! بہت خوب۔',
    hi: 'सही! बहुत बढ़िया।',
    pt: 'Correto! Muito bem.',
    it: 'Corretto! Ottimo lavoro.',
    tr: 'Doğru! Tebrikler.',
    zh: '回答正确！干得好。',
    sw: 'Sahihi! Hongera sana.',
    yo: 'O tọ! O ku iṣẹ.',
    ig: 'Eziokwu! Ọ dị mma.',
    ha: 'Daidai! Barka da kokari.',
    zu: 'Uqinisile! Kwenziwe kahle.',
    am: 'ትክክል! ጎበዝ።',
  },
  'try again or pick another option!': {
    es: '¡Inténtalo de nuevo o elige otra opción!',
    fr: 'Réessaie ou choisis une autre option !',
    de: 'Versuche es erneut oder wähle eine andere Option!',
    pl: 'Spróbuj ponownie lub wybierz inną opcję!',
    uk: 'Спробуйте знову або оберіть інший варіант!',
    ar: 'حاول مجدداً أو اختر خياراً آخر!',
    bn: 'আবার চেষ্টা করুন বা অন্য বিকল্প বাছুন!',
    ur: 'دوبارہ کوشش کریں یا کوئی اور آپشن منتخب کریں!',
    hi: 'पुनः प्रयास करें या कोई अन्य विकल्प चुनें!',
    pt: 'Tente novamente ou escolha outra opção!',
    it: 'Riprova o seleziona un\'altra opzione!',
    tr: 'Tekrar deneyin veya başka bir seçenek seçin!',
    zh: '再试一次或选择其他选项！',
    sw: 'Jaribu tena au chagua jibu lingine!',
    yo: 'Gbiyanju lẹẹkansi tabi yan aṣayan miiran!',
    ig: 'Nwaa ọzọ ma ọ bụ họrọ nhọrọ ọzọ!',
    ha: 'Sake gwadawa ko zaɓi wani zaɓi!',
    zu: 'Zama futhi noma khetha enye inketho!',
    am: 'እንደገና ይሞክሩ ወይም ሌላ አማራጭ ይምረጡ!',
  },
  'not quite — check the clue below and try another choice!': {
    es: '¡Casi! Revisa la pista abajo y elige otra opción.',
    fr: 'Pas tout à fait — regarde l\'indice ci-dessous et réessaie !',
    de: 'Nicht ganz — sieh dir den Hinweis an und wähle eine andere Option!',
    pl: 'Nie do końca — sprawdź wskazówkę poniżej i spróbuj ponownie!',
    uk: 'Не зовсім — подивіться підказку нижче та спробуйте інший варіант!',
    ar: 'ليس تماماً — تحقق من التلميح أدناه واختر خياراً آخر!',
    bn: 'একদম ঠিক নয় — নীচের সূত্রটি দেখুন এবং অন্য বিকল্প চেষ্টা করুন!',
    ur: 'بالکل نہیں — نیچے دیا گیا اشارہ دیکھیں اور دوسرا آپشن آزمائیں!',
    hi: 'बिलकुल सही नहीं — नीचे दिए गए संकेत को देखें और दूसरा विकल्प चुनें!',
    zh: '还不太对——请查看下方的提示并尝试其他选项！',
    sw: 'Sio sahihi kabisa — angalia kidokezo hapa chini na ujaribu chaguo jingine!',
  },
  stars: {
    es: 'Estrellas',
    fr: 'Étoiles',
    de: 'Sterne',
    pl: 'Gwiazdki',
    uk: 'Зірки',
    ar: 'النجوم',
    ur: 'ستارے',
    bn: 'তারা',
    hi: 'सितारे',
    zh: '星星',
    sw: 'Nyota',
  },
  streak: {
    es: 'Racha',
    fr: 'Série',
    de: 'Serie',
    pl: 'Seria',
    uk: 'Серія',
    ar: 'التتابع',
    ur: 'سلسلہ',
    bn: 'ধারাবাহিকতা',
    hi: 'सिलसिला',
    zh: '连胜',
    sw: 'Mfululizo',
  },
  score: {
    es: 'Puntuación',
    fr: 'Score',
    de: 'Punktzahl',
    pl: 'Wynik',
    uk: 'Рахунок',
    ar: 'النتيجة',
    ur: 'اسکور',
    bn: 'স্কোর',
    hi: 'स्कोर',
    zh: '得分',
    sw: 'Alama',
  },
  mathematics: {
    es: 'Matemáticas',
    fr: 'Mathématiques',
    de: 'Mathematik',
    pl: 'Matematyka',
    uk: 'Математика',
    ar: 'الرياضيات',
    ur: 'ریاضی',
    bn: 'গণিত',
    hi: 'गणित',
    zh: '数学',
    sw: 'Hisabati',
  },
  science: {
    es: 'Ciencias',
    fr: 'Sciences',
    de: 'Naturwissenschaften',
    pl: 'Nauki Przyrodnicze',
    uk: 'Природничі Науки',
    ar: 'العلوم',
    ur: 'سائنس',
    bn: 'বিজ্ঞান',
    hi: 'विज्ञान',
    zh: '科学',
    sw: 'Sayansi',
  },
  computing: {
    es: 'Informática',
    fr: 'Informatique',
    de: 'Informatik',
    pl: 'Informatyka',
    uk: 'Інформатика',
    ar: 'الحوسبة',
    ur: 'کمپیوٹنگ',
    bn: 'কম্পিউটিং',
    hi: 'कंप्यूटिंग',
    zh: '计算机科学',
    sw: 'Sayansi ya Kompyuta',
  },
  history: {
    es: 'Historia',
    fr: 'Histoire',
    de: 'Geschichte',
    pl: 'Historia',
    uk: 'Історія',
    ar: 'التاريخ',
    ur: 'تاریخ',
    bn: 'ইতিহাস',
    hi: 'इतिहास',
    zh: '历史',
    sw: 'Historia',
  },
  geography: {
    es: 'Geografía',
    fr: 'Géographie',
    de: 'Geografie',
    pl: 'Geografia',
    uk: 'Географія',
    ar: 'الجغرافيا',
    ur: 'جغرافیہ',
    bn: 'ভূগোল',
    hi: 'भूगोल',
    zh: '地理',
    sw: 'Jiografia',
  },
  english: {
    es: 'Inglés',
    fr: 'Anglais',
    de: 'Englisch',
    pl: 'Język Angielski',
    uk: 'Англійська Мова',
    ar: 'اللغة الإنجليزية',
    ur: 'انگریزی',
    bn: 'ইংরেজি',
    hi: 'अंग्रेजी',
    zh: '英语',
    sw: 'Kiingereza',
  },
  'religious education (catholic)': {
    es: 'Educación Religiosa (Católica)',
    fr: 'Éducation Religieuse (Catholique)',
    de: 'Religionsunterricht (Katholisch)',
    pl: 'Religia (Katolicka)',
    uk: 'Релігійна Освіта (Католицька)',
    ar: 'التربية الدينية (الكاثوليكية)',
    ur: 'مذہبی تعلیم (کیتھولک)',
    bn: 'ধর্মীয় শিক্ষা (ক্যাথলিক)',
    hi: 'धार्मिक शिक्षा (कैथोलिक)',
    zh: '宗教教育（天主教）',
    sw: 'Elimu ya Dini (Kikatoliki)',
  },
  'fractions and decimals': {
    es: 'Fracciones y Decimales',
    fr: 'Fractions et Décimales',
    de: 'Brüche und Dezimalzahlen',
    pl: 'Ułamki i Liczby Dziesiętne',
    uk: 'Дроби та Десяткові Числа',
    ar: 'الكسور والأعداد العشرية',
    ur: 'کسور اور اعشاریہ',
    bn: 'ভগ্নাংশ এবং দশমিক',
    hi: 'भिन्न और दशमलव',
    zh: '分数与小数',
    sw: 'Sehemu na Desimali',
  },
  'states of matter': {
    es: 'Estados de la Materia',
    fr: 'États de la Matière',
    de: 'Aggregatzustände',
    pl: 'Stany Skupienia Materii',
    uk: 'Агрегатні Стани Речовини',
    ar: 'حالات المادة',
    ur: 'مادے کی حالتیں',
    bn: 'পদার্থের অবস্থা',
    hi: 'पदार्थ की अवस्थाएं',
    zh: '物质的状态',
    sw: 'Hali za Maada',
  },
  'seasonal changes': {
    es: 'Cambios Estacionales',
    fr: 'Changements Saisonniers',
    de: 'Jahreszeitenwechsel',
    pl: 'Zmiany Pór Roku',
    uk: 'Сезонні Зміни',
    ar: 'التغيرات الموسمية',
    ur: 'موسمی تبدیلیاں',
    bn: 'ঋতুগত পরিবর্তন',
    hi: 'मौसमी परिवर्तन',
    zh: '季节变化',
    sw: 'Mabadiliko ya Majira',
  },
  'animals and humans': {
    es: 'Animales y Humanos',
    fr: 'Animaux et Humains',
    de: 'Tiere und Menschen',
    pl: 'Zwierzęta i Ludzie',
    uk: 'Тварини та Люди',
    ar: 'الحيوانات والبشر',
    ur: 'جانور اور انسان',
    bn: 'প্রাণী এবং মানুষ',
    hi: 'जानवर और इंसान',
    zh: '动物与人类',
    sw: 'Wanyama na Binadamu',
  },
};

/**
 * Universal text translation function utilizing multi-tiered pipeline:
 * Tier 1: In-Memory / Local Storage cache
 * Tier 2: Offline Dictionary & Educational Patterns
 * Tier 3: Browser Native Translation API (Chrome Translation API)
 * Tier 4: Gemini Nano / On-device AI (via aiCaller)
 * Tier 5: Free Web Translation Service (MyMemory)
 */
export async function translateText(
  text: string,
  targetLang: string,
  sourceLang = 'en'
): Promise<string> {
  if (!text || !text.trim()) return text;
  if (!targetLang || targetLang === sourceLang) return text;

  // Tier 1: Cache check
  const cached = getCached(text, targetLang, sourceLang);
  if (cached) return cached;

  // Tier 2A: Direct Offline Lexicon lookup
  const cleanLower = text.trim().toLowerCase();
  if (OFFLINE_LEXICON[cleanLower] && OFFLINE_LEXICON[cleanLower][targetLang]) {
    const result = OFFLINE_LEXICON[cleanLower][targetLang];
    setCached(text, targetLang, result, sourceLang);
    return result;
  }

  // Tier 2B: Educational question templates
  // Pattern 1: "Calculate: <expr>"
  const calcMatch = text.match(/^Calculate:\s*(.+)$/i);
  if (calcMatch) {
    const expr = calcMatch[1].trim();
    const prefixes: Record<string, string> = {
      sw: 'Hesabu: ',
      yo: 'Ṣírò: ',
      ig: 'Gụọ: ',
      ha: 'Lissafa: ',
      zu: 'Bala: ',
      am: 'አስላ: ',
      so: 'Xisaabi: ',
      rw: 'Bara: ',
      ak: 'Bu akontaa: ',
      sn: 'Verenga: ',
      ny: 'Werengani: ',
      es: 'Calcula: ',
      pt: 'Calcule: ',
      fr: 'Calculez : ',
      de: 'Berechne: ',
      pl: 'Oblicz: ',
      uk: 'Обчисліть: ',
      ar: 'احسب: ',
      fa: 'محاسبه کنید: ',
      ps: 'محاسبه کړئ: ',
      ur: 'حساب کریں: ',
      bn: 'গণনা করুন: ',
      hi: 'गणना करें: ',
      ta: 'கணக்கிடுக: ',
      te: 'లెక్కించండి: ',
      mr: 'गणना करा: ',
      ne: 'गणना गर्नुहोस्: ',
      tl: 'Kalkulahin: ',
      id: 'Hitung: ',
      ms: 'Kira: ',
      vi: 'Tính: ',
      ht: 'Kalkile: ',
      zh: '计算：',
      la: 'Computa: ',
    };
    if (Object.prototype.hasOwnProperty.call(prefixes, targetLang)) {
      const res = `${prefixes[targetLang]}${expr}`;
      setCached(text, targetLang, res, sourceLang);
      return res;
    }
  }

  // Pattern 2: "What is <expr>?"
  const whatIsMatch = text.match(/^What is\s+(.+)\?$/i);
  if (whatIsMatch) {
    const expr = whatIsMatch[1].trim();
    const templates = new Map<string, string>([
      ['sw', 'Ni nini {0}?'],
      ['yo', 'Kí ni {0}?'],
      ['ig', 'Gịnị bụ {0}?'],
      ['ha', 'Mene ne {0}?'],
      ['zu', 'Yini i-{0}?'],
      ['am', '{0} ስንት ነው?'],
      ['so', 'Waa maxay {0}?'],
      ['rw', '{0} bingana iki?'],
      ['ak', 'Dɛn ne {0}?'],
      ['es', '¿Cuánto es {0}?'],
      ['pt', 'Quanto é {0}?'],
      ['fr', 'Combien fait {0} ?'],
      ['de', 'Was ist {0}?'],
      ['pl', 'Ile to jest {0}?'],
      ['uk', 'Скільки буде {0}?'],
      ['ar', 'ما هو {0}؟'],
      ['fa', '{0} چقدر است؟'],
      ['ps', '{0} څومره کېږي؟'],
      ['ur', '{0} کیا ہے؟'],
      ['bn', '{0} কত?'],
      ['hi', '{0} क्या है?'],
      ['ta', '{0} என்ன?'],
      ['te', '{0} ఎంత?'],
      ['mr', '{0} किती आहे?'],
      ['ne', '{0} कति हो?'],
      ['tl', 'Ano ang {0}?'],
      ['id', 'Berapa {0}?'],
      ['ms', 'Berapakah {0}?'],
      ['vi', '{0} bằng bao nhiêu?'],
      ['ht', 'Konbyen {0} fè?'],
      ['zh', '{0} 是多少？'],
      ['la', 'Quid est {0}?'],
    ]);
    const tpl = templates.get(targetLang);
    if (tpl) {
      const res = tpl.replace('{0}', expr);
      setCached(text, targetLang, res, sourceLang);
      return res;
    }
  }

  // Pattern 3: "Which fraction is equivalent to <fraction>?"
  const equivMatch = text.match(/^Which fraction is equivalent to\s+(.+)\?$/i);
  if (equivMatch) {
    const frac = equivMatch[1].trim();
    const templates = new Map<string, string>([
      ['sw', 'Ni sehemu gani iliyo sawa na {0}?'],
      ['tl', 'Aling bahagi ang katumbas ng {0}?'],
      ['id', 'Pecahan mana yang senilai dengan {0}?'],
      ['vi', 'Phân số nào tương đương với {0}?'],
      ['hi', 'कौन सा भिन्न {0} के बराबर है?'],
      ['bn', 'কোন ভগ্নাংশটি {0}-এর সমতুল্য?'],
      ['ur', 'کون سا کسر {0} کے برابر ہے؟'],
      ['ta', 'எந்த பின்னம் {0} இக்கு சமமானது?'],
      ['es', '¿Qué fracción es equivalente a {0}?'],
      ['pt', 'Qual fração é equivalente a {0}?'],
      ['fr', 'Quelle fraction est équivalente à {0} ?'],
      ['de', 'Welcher Bruch entspricht {0}?'],
      ['pl', 'Który ułamek jest równoważny {0}?'],
      ['uk', 'Який дріб еквівалентний {0}?'],
      ['ar', 'أي كسر يكافئ {0}؟'],
      ['fa', 'کدام کسر با {0} برابر است؟'],
      ['ht', 'Ki fraksyon ki egal a {0}?'],
      ['zh', '哪个分数等同于 {0}？'],
    ]);
    const tpl = templates.get(targetLang);
    if (tpl) {
      const res = tpl.replace('{0}', frac);
      setCached(text, targetLang, res, sourceLang);
      return res;
    }
  }

  // Tier 3: Browser Built-in On-Device Translator API (W3C window.Translator + legacy fallback)
  if (typeof window !== 'undefined') {
    try {
      const translator = await getOrCreateNativeTranslator(sourceLang, targetLang);
      if (translator) {
        const translated = await translator.translate(text);
        if (translated && typeof translated === 'string' && translated.trim().length > 0) {
          setCached(text, targetLang, translated, sourceLang);
          return translated;
        }
      }
    } catch {
      // Native translator failed, proceed to next tier
    }
  }

  // Tier 4: On-Device AI / Gemini Nano (via aiCaller)
  const langMeta = SUPPORTED_LANGUAGES[targetLang];
  const langLabel = langMeta ? `${langMeta.label} (${langMeta.nativeLabel})` : targetLang;

  if (hasUserGrantedAiConsent()) {
    try {
      const prompt = `Translate the following educational text from English into ${langLabel}.
Text to translate:
"${text}"

Rules:
- Translate accurately for school students.
- Output strictly and ONLY the translated text. Do not add quotes, explanations, markdown headings, or introductory remarks.
- Keep numbers, math variables, and chemical symbols unchanged.`;

      const aiResult = await aiCaller.promptText({
        prompt,
        systemPrompt: `You are an expert bilingual educational translator translating into ${langLabel}. Output only the translation.`,
        preserveContext: false,
      });

      if (aiResult && aiResult.trim().length > 0) {
        const cleaned = aiResult.replace(/^"(.*)"$/, '$1').trim();
        setCached(text, targetLang, cleaned, sourceLang);
        return cleaned;
      }
    } catch {
      // On-device AI translation unavailable
    }
  }

  // Fallback: return original local text (100% offline, zero external API calls)
  return text;
}

/**
 * Translates a complete question object (prompt, options, hint, explanation)
 */
export async function translateQuestionData(
  question: {
    prompt: string;
    displayOptions: string[];
    hint?: string;
    explanation?: string;
    misconceptions?: string[];
    socraticFollowUp?: string;
  },
  targetLang: string
): Promise<{
  prompt: string;
  displayOptions: string[];
  hint?: string;
  explanation?: string;
  misconceptions?: string[];
  socraticFollowUp?: string;
}> {
  if (targetLang === 'en' || !targetLang) {
    return question;
  }

  try {
    const [translatedPrompt, ...translatedOptions] = await Promise.all([
      translateText(question.prompt, targetLang),
      ...question.displayOptions.map((opt) => translateText(opt, targetLang)),
    ]);

    let translatedHint = question.hint;
    if (question.hint) {
      translatedHint = await translateText(question.hint, targetLang);
    }

    let translatedExplanation = question.explanation;
    if (question.explanation) {
      translatedExplanation = await translateText(question.explanation, targetLang);
    }

    let translatedMisconceptions = question.misconceptions;
    if (question.misconceptions && Array.isArray(question.misconceptions)) {
      translatedMisconceptions = await Promise.all(
        question.misconceptions.map((m) => translateText(m, targetLang))
      );
    }

    let translatedSocratic = question.socraticFollowUp;
    if (question.socraticFollowUp) {
      translatedSocratic = await translateText(question.socraticFollowUp, targetLang);
    }

    return {
      prompt: translatedPrompt || question.prompt,
      displayOptions: translatedOptions.length === question.displayOptions.length ? translatedOptions : question.displayOptions,
      hint: translatedHint,
      explanation: translatedExplanation,
      misconceptions: translatedMisconceptions,
      socraticFollowUp: translatedSocratic,
    };
  } catch (err) {
    console.warn('[Question Translation Error]:', err);
    return question;
  }
}

/**
 * Translates curriculum lesson fields
 */
export async function translateLessonData(
  lesson: {
    title: string;
    axiom: string;
    trap: string;
    hook: string;
    guidedStep: string;
    socraticCheck: string;
    fullText?: string;
  },
  targetLang: string
): Promise<{
  title: string;
  axiom: string;
  trap: string;
  hook: string;
  guidedStep: string;
  socraticCheck: string;
  fullText?: string;
}> {
  if (targetLang === 'en' || !targetLang) {
    return lesson;
  }

  try {
    const [title, axiom, trap, hook, guidedStep, socraticCheck] = await Promise.all([
      translateText(lesson.title, targetLang),
      translateText(lesson.axiom, targetLang),
      translateText(lesson.trap, targetLang),
      translateText(lesson.hook, targetLang),
      translateText(lesson.guidedStep, targetLang),
      translateText(lesson.socraticCheck, targetLang),
    ]);

    let fullText = lesson.fullText;
    if (lesson.fullText) {
      fullText = await translateText(lesson.fullText, targetLang);
    }

    return {
      title: title || lesson.title,
      axiom: axiom || lesson.axiom,
      trap: trap || lesson.trap,
      hook: hook || lesson.hook,
      guidedStep: guidedStep || lesson.guidedStep,
      socraticCheck: socraticCheck || lesson.socraticCheck,
      fullText,
    };
  } catch (err) {
    console.warn('[Lesson Translation Error]:', err);
    return lesson;
  }
}

/**
 * Text-to-speech reading in the target language with rate control and optional completion callback
 */
export function speakInLanguage(
  text: string,
  langCode: string,
  options?: { rate?: number; onEnd?: () => void; onError?: () => void; onBoundary?: (charIndex: number) => void }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const langMeta = SUPPORTED_LANGUAGES[langCode];
    const targetTag = langMeta?.ttsVoiceLang || langCode;

    utterance.lang = targetTag;

    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find(
      (v) =>
        v.lang === targetTag ||
        v.lang.toLowerCase().startsWith(langCode.toLowerCase()) ||
        v.name.toLowerCase().includes(langMeta?.label.toLowerCase() || '')
    );

    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    utterance.rate = options?.rate ?? 0.95;
    broadcastBslSpeech({ subtitle: text, isSpeaking: true });

    if (options?.onEnd) {
      utterance.onend = () => {
        broadcastBslSpeech({ isSpeaking: false });
        options.onEnd?.();
      };
    } else {
      utterance.onend = () => {
        broadcastBslSpeech({ isSpeaking: false });
      };
    }
    if (options?.onError) {
      utterance.onerror = () => {
        broadcastBslSpeech({ isSpeaking: false });
        options.onError?.();
      };
    } else {
      utterance.onerror = () => {
        broadcastBslSpeech({ isSpeaking: false });
      };
    }
    if (options?.onBoundary) {
      utterance.onboundary = (e: SpeechSynthesisEvent) => {
        if (e.name === 'word' || !e.name) {
          options.onBoundary?.(e.charIndex);
        }
      };
    }
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    broadcastBslSpeech({ isSpeaking: false });
    console.warn('[Speech Synthesis Error]:', e);
  }
}

/**
 * Sequential Dual-Audio Player:
 * Utters the primary sentence, pauses briefly for cognitive mapping, then utters the secondary sentence in the target accent.
 */
export function speakBilingual(
  primaryText: string,
  primaryLang: string,
  secondaryText: string,
  secondaryLang: string,
  options?: {
    rate?: number;
    pauseMs?: number;
    onPhaseChange?: (phase: 'primary' | 'secondary' | 'idle') => void;
    onEnd?: () => void;
  }
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return () => {};

  window.speechSynthesis.cancel();
  let isCancelled = false;

  const cancelFn = () => {
    isCancelled = true;
    window.speechSynthesis.cancel();
    options?.onPhaseChange?.('idle');
  };

  const rate = options?.rate ?? 0.95;
  const pauseMs = options?.pauseMs ?? 450;

  try {
    const utter1 = new SpeechSynthesisUtterance(primaryText);
    const meta1 = SUPPORTED_LANGUAGES[primaryLang];
    const tag1 = meta1?.ttsVoiceLang || primaryLang;
    utter1.lang = tag1;
    utter1.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const voice1 = voices.find(
      (v) =>
        v.lang === tag1 ||
        v.lang.toLowerCase().startsWith(primaryLang.toLowerCase()) ||
        v.name.toLowerCase().includes(meta1?.label.toLowerCase() || '')
    );
    if (voice1) utter1.voice = voice1;

    options?.onPhaseChange?.('primary');

    utter1.onend = () => {
      if (isCancelled) return;
      setTimeout(() => {
        if (isCancelled) return;
        const utter2 = new SpeechSynthesisUtterance(secondaryText);
        const meta2 = SUPPORTED_LANGUAGES[secondaryLang];
        const tag2 = meta2?.ttsVoiceLang || secondaryLang;
        utter2.lang = tag2;
        utter2.rate = rate;

        const voice2 = voices.find(
          (v) =>
            v.lang === tag2 ||
            v.lang.toLowerCase().startsWith(secondaryLang.toLowerCase()) ||
            v.name.toLowerCase().includes(meta2?.label.toLowerCase() || '')
        );
        if (voice2) utter2.voice = voice2;

        options?.onPhaseChange?.('secondary');

        utter2.onend = () => {
          if (!isCancelled) {
            options?.onPhaseChange?.('idle');
            options?.onEnd?.();
          }
        };

        utter2.onerror = () => {
          options?.onPhaseChange?.('idle');
          options?.onEnd?.();
        };

        window.speechSynthesis.speak(utter2);
      }, pauseMs);
    };

    utter1.onerror = () => {
      options?.onPhaseChange?.('idle');
      options?.onEnd?.();
    };

    window.speechSynthesis.speak(utter1);
  } catch (err) {
    console.warn('[Bilingual Speech Error]:', err);
    options?.onPhaseChange?.('idle');
    options?.onEnd?.();
  }

  return cancelFn;
}

/**
 * Cancel any ongoing speech synthesis across the app
 */
export function cancelSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
