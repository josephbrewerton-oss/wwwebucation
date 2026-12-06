// src/data/languagesCurriculumData.ts
/**
 * MFL & Polyglot Curriculum Data
 * Systematic phonics soundboards, verb conjugation paradigms,
 * and Latin-to-Romance-to-English etymology cognate trees.
 */

export interface LanguagePhoneme {
  id: string;
  lang: 'es' | 'fr' | 'la';
  langName: string;
  flag: string;
  grapheme: string;
  ipa: string;
  soundExample: string;
  audioText: string;
  mouthTip: string;
  englishContrast: string;
  category: 'vowel' | 'consonant' | 'nasal' | 'diphthong' | 'special';
}

export interface VerbConjugation {
  infinitive: string;
  meaning: string;
  lang: 'es' | 'fr' | 'la';
  langName: string;
  flag: string;
  stem: string;
  conjugationGroup: string;
  forms: {
    person: string;
    pronoun: string;
    suffix: string;
    fullWord: string;
    english: string;
    notes?: string;
  }[];
  proDropRule: string;
}

export interface EtymologyCognate {
  latinRoot: string;
  rootMeaning: string;
  category: string;
  icon: string;
  latinWord: string;
  spanishWord: string;
  frenchWord: string;
  englishAcademicWords: string[];
  historicalNote: string;
}

export const LANGUAGE_PHONEMES: LanguagePhoneme[] = [
  // ==================== SPANISH ====================
  {
    id: 'es-a',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'a',
    ipa: '/a/',
    soundExample: 'casa (house)',
    audioText: 'casa',
    mouthTip: 'Open mouth wide and relaxed. Pure vowel with zero glide.',
    englishContrast: 'Unlike English "cat" or "car", Spanish /a/ is always bright, crisp, and unchanging.',
    category: 'vowel',
  },
  {
    id: 'es-e',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'e',
    ipa: '/e/',
    soundExample: 'mesa (table)',
    audioText: 'mesa',
    mouthTip: 'Smile gently with relaxed jaw. Crisp short "eh".',
    englishContrast: 'Never turns into the English diphthong "ay" (no trailing "y" sound).',
    category: 'vowel',
  },
  {
    id: 'es-i',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'i',
    ipa: '/i/',
    soundExample: 'libro (book)',
    audioText: 'libro',
    mouthTip: 'Wide flat smile, tongue close to palate.',
    englishContrast: 'Pure "ee" sound like "see", never the relaxed short "ih" of English "pin".',
    category: 'vowel',
  },
  {
    id: 'es-o',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'o',
    ipa: '/o/',
    soundExample: 'sol (sun)',
    audioText: 'sol',
    mouthTip: 'Lips rounded into a tight oval without moving your lips as you say it.',
    englishContrast: 'English "oh" glides into "oo" (go -> go-oo); Spanish /o/ stays perfectly stationary.',
    category: 'vowel',
  },
  {
    id: 'es-u',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'u',
    ipa: '/u/',
    soundExample: 'luna (moon)',
    audioText: 'luna',
    mouthTip: 'Lips pursed tightly forward into a small circle.',
    englishContrast: 'Pure "oo" sound. Note: silent after "q" (queso) and in "gu" before e/i (guitarra).',
    category: 'vowel',
  },
  {
    id: 'es-rr',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'rr / r-',
    ipa: '/r/',
    soundExample: 'perro (dog)',
    audioText: 'perro',
    mouthTip: 'Relaxed tongue tip vibrates against the upper alveolar ridge (alveolar trill).',
    englishContrast: 'Distinct from single "r" (tap: pero = but vs perro = dog!). Starts words with full trill.',
    category: 'consonant',
  },
  {
    id: 'es-nn',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'ñ',
    ipa: '/ɲ/',
    soundExample: 'niño (child)',
    audioText: 'niño',
    mouthTip: 'Blade of tongue presses broad against roof of mouth with nasal airflow.',
    englishContrast: 'Similar to "ny" in English "canyon" or "onion", but treated as its own independent statutory letter.',
    category: 'special',
  },
  {
    id: 'es-ll',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'll',
    ipa: '/ʝ/ or /ʎ/',
    soundExample: 'lluvia (rain)',
    audioText: 'lluvia',
    mouthTip: 'Soft palatal friction like English "y" in yellow.',
    englishContrast: 'Never sounds like English double "L" (not "l-l"). Calle sounds like "cah-yeh".',
    category: 'consonant',
  },
  {
    id: 'es-j',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    grapheme: 'j / ge, gi',
    ipa: '/x/',
    soundExample: 'rojo (red)',
    audioText: 'rojo',
    mouthTip: 'Back of tongue raises toward velum creating friction, like a strong Scottish "loch".',
    englishContrast: 'Never sounds like English "j" in jump. "Jardín" begins with an aspirated throat sound.',
    category: 'consonant',
  },

  // ==================== FRENCH ====================
  {
    id: 'fr-u',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    grapheme: 'u',
    ipa: '/y/',
    soundExample: 'tu (you)',
    audioText: 'tu',
    mouthTip: 'Say "ee" with your tongue, but round your lips into a tight circle as if whistling.',
    englishContrast: 'Does not exist in standard English. Crucial contrast: "tu" (/y/ you) vs "tout" (/u/ all).',
    category: 'vowel',
  },
  {
    id: 'fr-on',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    grapheme: 'on / om',
    ipa: '/ɔ̃/',
    soundExample: 'bon (good)',
    audioText: 'bon',
    mouthTip: 'Round lips into "o" and drop your soft palate so air flows through your nose without saying "n".',
    englishContrast: 'Pure nasal vowel. Do not pronounce the letter "n" at the end!',
    category: 'nasal',
  },
  {
    id: 'fr-an',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    grapheme: 'an / en',
    ipa: '/ɑ̃/',
    soundExample: 'enfant (child)',
    audioText: 'enfant',
    mouthTip: 'Open mouth into broad "ah", air resonates in nasal cavity.',
    englishContrast: 'Silent final "n" and "t" in "enfant" — two pure nasal vowel beats!',
    category: 'nasal',
  },
  {
    id: 'fr-in',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    grapheme: 'in / ain / ein',
    ipa: '/ɛ̃/',
    soundExample: 'pain (bread)',
    audioText: 'pain',
    mouthTip: 'Smile saying "eh" with air diverted through nasal cavity.',
    englishContrast: '"Pain" sounds like "peh(n)" with nasal tone, completely distinct from English bread.',
    category: 'nasal',
  },
  {
    id: 'fr-r',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    grapheme: 'r',
    ipa: '/ʁ/',
    soundExample: 'rouge (red)',
    audioText: 'rouge',
    mouthTip: 'Uvula vibrates gently against back of tongue (uvular fricative).',
    englishContrast: 'Formed in the throat, unlike English "r" which uses the curled tongue tip.',
    category: 'consonant',
  },
  {
    id: 'fr-silent',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    grapheme: '-e, -s, -t, -d',
    ipa: 'silent',
    soundExample: 'parlent (they speak)',
    audioText: 'parlent',
    mouthTip: 'Consonants at the end of French words are generally silent unless followed by a vowel (liaison).',
    englishContrast: 'The third person plural ending "-ent" in verbs is 100% silent! "Ils parlent" sounds identical to "il parle".',
    category: 'special',
  },

  // ==================== LATIN ====================
  {
    id: 'la-v',
    lang: 'la',
    langName: 'Latin',
    flag: '🏛️',
    grapheme: 'v / u',
    ipa: '/w/ (Class.) / /v/ (Eccl.)',
    soundExample: 'veni, vidi, vici',
    audioText: 'veni vidi vici',
    mouthTip: 'In Classical Latin, V is pronounced like English "W" (Weni, Widi, Wici). In Ecclesiastical Church Latin, pronounced /v/.',
    englishContrast: 'Romans used the letter V for both the vowel U and the consonant W sound.',
    category: 'consonant',
  },
  {
    id: 'la-c',
    lang: 'la',
    langName: 'Latin',
    flag: '🏛️',
    grapheme: 'c',
    ipa: '/k/ (Class.) / /tʃ/ (Eccl.)',
    soundExample: 'Caesar (Kaiser / Chay-zar)',
    audioText: 'Caesar',
    mouthTip: 'Classical Latin C was ALWAYS hard /k/ (even before e/i: Cicero = Kikero). Church Latin softens before e/i into "ch".',
    englishContrast: 'Source of German "Kaiser" and Russian "Tsar" from Classical hard /k/ pronunciation.',
    category: 'consonant',
  },
  {
    id: 'la-ae',
    lang: 'la',
    langName: 'Latin',
    flag: '🏛️',
    grapheme: 'ae',
    ipa: '/aɪ/ (Class.) / /e/ (Eccl.)',
    soundExample: 'rosa (rose) -> rosae',
    audioText: 'rosae',
    mouthTip: 'Diphthong: Classical Latin glides from "ah" to "ee" (sounding like "eye"). Church Latin sounds like "ay".',
    englishContrast: 'Diphthong indicating 1st declension genitive and nominative plural.',
    category: 'diphthong',
  },
];

export const VERB_CONJUGATIONS: VerbConjugation[] = [
  // SPANISH: Hablar
  {
    infinitive: 'hablar',
    meaning: 'to speak',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    stem: 'habl-',
    conjugationGroup: 'Regular -AR Verb (Present Indicative)',
    proDropRule: 'Because each suffix (-o, -as, -a, -amos, -áis, -an) is unique, Spanish is a "pro-drop" language: you do not need to say "yo"; "hablo" already means "I speak"!',
    forms: [
      { person: '1st Sing.', pronoun: 'yo', suffix: '-o', fullWord: 'hablo', english: 'I speak' },
      { person: '2nd Sing.', pronoun: 'tú', suffix: '-as', fullWord: 'hablas', english: 'you speak (informal)' },
      { person: '3rd Sing.', pronoun: 'él / ella / usted', suffix: '-a', fullWord: 'habla', english: 'he / she speaks' },
      { person: '1st Plur.', pronoun: 'nosotros', suffix: '-amos', fullWord: 'hablamos', english: 'we speak' },
      { person: '2nd Plur.', pronoun: 'vosotros', suffix: '-áis', fullWord: 'habláis', english: 'you all speak (Spain)' },
      { person: '3rd Plur.', pronoun: 'ellos / ustedes', suffix: '-an', fullWord: 'hablan', english: 'they speak' },
    ],
  },

  // SPANISH: Comer
  {
    infinitive: 'comer',
    meaning: 'to eat',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    stem: 'com-',
    conjugationGroup: 'Regular -ER Verb (Present Indicative)',
    proDropRule: 'Regular -ER verbs change the thematic vowel from "a" to "e": -o, -es, -e, -emos, -éis, -en.',
    forms: [
      { person: '1st Sing.', pronoun: 'yo', suffix: '-o', fullWord: 'como', english: 'I eat' },
      { person: '2nd Sing.', pronoun: 'tú', suffix: '-es', fullWord: 'comes', english: 'you eat' },
      { person: '3rd Sing.', pronoun: 'él / ella', suffix: '-e', fullWord: 'come', english: 'he / she eats' },
      { person: '1st Plur.', pronoun: 'nosotros', suffix: '-emos', fullWord: 'comemos', english: 'we eat' },
      { person: '2nd Plur.', pronoun: 'vosotros', suffix: '-éis', fullWord: 'coméis', english: 'you all eat' },
      { person: '3rd Plur.', pronoun: 'ellos', suffix: '-en', fullWord: 'comen', english: 'they eat' },
    ],
  },

  // FRENCH: Parler
  {
    infinitive: 'parler',
    meaning: 'to speak',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    stem: 'parl-',
    conjugationGroup: 'Regular 1st Group -ER Verb',
    proDropRule: 'Unlike Spanish, French CANNOT drop pronouns because "parle", "parles", and "parlent" all sound identical in speech (/paʁl/)! Pronouns are mandatory.',
    forms: [
      { person: '1st Sing.', pronoun: 'je', suffix: '-e', fullWord: 'je parle', english: 'I speak', notes: 'Silent -e' },
      { person: '2nd Sing.', pronoun: 'tu', suffix: '-es', fullWord: 'tu parles', english: 'you speak', notes: 'Silent -es' },
      { person: '3rd Sing.', pronoun: 'il / elle', suffix: '-e', fullWord: 'il parle', english: 'he / she speaks', notes: 'Silent -e' },
      { person: '1st Plur.', pronoun: 'nous', suffix: '-ons', fullWord: 'nous parlons', english: 'we speak', notes: 'Nasal -ons' },
      { person: '2nd Plur.', pronoun: 'vous', suffix: '-ez', fullWord: 'vous parlez', english: 'you all speak', notes: 'Sounds like /e/ (ay)' },
      { person: '3rd Plur.', pronoun: 'ils / elles', suffix: '-ent', fullWord: 'ils parlent', english: 'they speak', notes: '-ent is completely silent!' },
    ],
  },

  // LATIN: Amare
  {
    infinitive: 'amāre',
    meaning: 'to love',
    lang: 'la',
    langName: 'Latin',
    flag: '🏛️',
    stem: 'am-',
    conjugationGroup: '1st Conjugation (-ARE)',
    proDropRule: 'Classical and Ecclesiastical Latin are intensely pro-drop. The personal endings (-o, -as, -at, -amus, -atis, -ant) carry all person, number, and tense information.',
    forms: [
      { person: '1st Sing.', pronoun: '(ego)', suffix: '-o', fullWord: 'amo', english: 'I love (source of "amiable")', notes: 'Latin root of "amour"' },
      { person: '2nd Sing.', pronoun: '(tu)', suffix: '-as', fullWord: 'amas', english: 'you love' },
      { person: '3rd Sing.', pronoun: '(is / ea)', suffix: '-at', fullWord: 'amat', english: 'he / she loves' },
      { person: '1st Plur.', pronoun: '(nos)', suffix: '-amus', fullWord: 'amamus', english: 'we love' },
      { person: '2nd Plur.', pronoun: '(vos)', suffix: '-atis', fullWord: 'amatis', english: 'you all love' },
      { person: '3rd Plur.', pronoun: '(ei / eae)', suffix: '-ant', fullWord: 'amant', english: 'they love' },
    ],
  },
];

export const ETYMOLOGY_COGNATES: EtymologyCognate[] = [
  {
    latinRoot: 'scribere / scriptus',
    rootMeaning: 'to write',
    category: 'Literature & Law',
    icon: '✍️',
    latinWord: 'scribo (I write)',
    spanishWord: 'escribir (to write)',
    frenchWord: 'écrire (to write)',
    englishAcademicWords: ['script', 'describe', 'prescription', 'inscription', 'manuscript', 'scribe'],
    historicalNote: 'Norman French and Renaissance scholars imported hundreds of Latin legal and writing terms directly into English grammar.',
  },
  {
    latinRoot: 'amare / amicus',
    rootMeaning: 'to love / friend',
    category: 'Human Relationships',
    icon: '❤️',
    latinWord: 'amicus (friend)',
    spanishWord: 'amigo (friend)',
    frenchWord: 'ami (friend)',
    englishAcademicWords: ['amiable', 'amicable', 'amorous', 'amateur (one who loves)'],
    historicalNote: 'An amateur originally meant a connoisseur who pursues an art out of pure love, not for financial gain.',
  },
  {
    latinRoot: 'corpus / corporis',
    rootMeaning: 'body',
    category: 'Science & Society',
    icon: '🏛️',
    latinWord: 'corpus (body)',
    spanishWord: 'cuerpo (body)',
    frenchWord: 'corps (body)',
    englishAcademicWords: ['corporation (legal body)', 'corpse', 'incorporate', 'corpus (body of texts)', 'corps'],
    historicalNote: 'In Catholic theology, "Corpus Christi" celebrates the Body of Christ. In civics, a "corporation" is treated as an artificial body under law.',
  },
  {
    latinRoot: 'lux / lucis',
    rootMeaning: 'light',
    category: 'Optics & Faith',
    icon: '💡',
    latinWord: 'lux (light)',
    spanishWord: 'luz (light)',
    frenchWord: 'lumière (light)',
    englishAcademicWords: ['lucid', 'illuminate', 'translucent', 'luminescence', 'elucidate'],
    historicalNote: 'The Gospel of John 1:5 in Latin: "Et lux in tenebris lucet" — And the light shines in the darkness.',
  },
  {
    latinRoot: 'aqua / aquae',
    rootMeaning: 'water',
    category: 'Geography & Science',
    icon: '💧',
    latinWord: 'aqua (water)',
    spanishWord: 'agua (water)',
    frenchWord: 'eau (water)',
    englishAcademicWords: ['aquarium', 'aqueduct', 'aquatic', 'aqueous', 'aquifer'],
    historicalNote: 'Roman engineering spread "aqueducts" (water conduits: aqua + ducere, to lead) across the European continent.',
  },
  {
    latinRoot: 'pater / patris',
    rootMeaning: 'father',
    category: 'Society & Heritage',
    icon: '👑',
    latinWord: 'pater (father)',
    spanishWord: 'padre (father)',
    frenchWord: 'père (father)',
    englishAcademicWords: ['paternal', 'patriot', 'patron', 'patriarch', 'patronise'],
    historicalNote: 'A "patron saint" acts with fatherly protection over a parish, school, or craft guild.',
  },
];

export interface LanguagePhrase {
  id: string;
  theme: 'Greetings' | 'Classroom' | 'Daily Life' | 'Numbers & Time';
  english: string;
  es: string;
  esPhonetic: string;
  fr: string;
  frPhonetic: string;
  la: string;
  laPhonetic: string;
  grammarNote: string;
}

export const LANGUAGE_PHRASES: LanguagePhrase[] = [
  // Greetings & Introductions
  {
    id: 'greet-hello',
    theme: 'Greetings',
    english: 'Good morning! How are you?',
    es: '¡Buenos días! ¿Cómo estás?',
    esPhonetic: 'BWEH-nohs DEE-ahs! KOH-moh eh-STAHS?',
    fr: 'Bonjour ! Comment ça va ?',
    frPhonetic: 'bohn-ZHOOR! koh-mahn sah VAH?',
    la: 'Salvē! Quōmodo valēs?',
    laPhonetic: 'SAHL-weh! KWOH-moh-doh WAH-lays?',
    grammarNote: 'Spanish uses inverted ¡ and ¿ to mark exclamation and question intonation from the very start.',
  },
  {
    id: 'greet-name',
    theme: 'Greetings',
    english: 'My name is Joseph.',
    es: 'Me llamo José.',
    esPhonetic: 'meh YAH-moh hoh-SEH',
    fr: 'Je m’appelle Joseph.',
    frPhonetic: 'zhuh mah-PEHL zhoh-ZEHF',
    la: 'Mihi nōmen est Iōsēphus.',
    laPhonetic: 'MEE-hee NOH-men est yoh-SAY-foos',
    grammarNote: 'Spanish & French use reflexive verbs ("I call myself"), while Latin literally says "To me the name is...".',
  },
  {
    id: 'greet-pleased',
    theme: 'Greetings',
    english: 'Pleased to meet you!',
    es: '¡Mucho gusto!',
    esPhonetic: 'MOO-choh GOO-stoh',
    fr: 'Enchanté !',
    frPhonetic: 'ahn-shahn-TAY',
    la: 'Gaudeō tē vidēre!',
    laPhonetic: 'GOW-deh-oh tay wee-DEH-reh',
    grammarNote: 'French "Enchanté" comes from Latin incantāre (to enchant); add -e ("Enchantée") if spoken by a girl.',
  },
  {
    id: 'greet-peace',
    theme: 'Greetings',
    english: 'Peace be with you.',
    es: 'La paz esté contigo.',
    esPhonetic: 'lah pahs eh-STEH kohn-TEE-goh',
    fr: 'La paix soit avec vous.',
    frPhonetic: 'lah peh swah ah-VEHK voo',
    la: 'Pāx vōbīscum.',
    laPhonetic: 'pahks woh-BEES-koom',
    grammarNote: 'Notice the cognate chain: Latin pāx → Spanish paz → French paix → English peace & pacify.',
  },
  {
    id: 'greet-goodbye',
    theme: 'Greetings',
    english: 'Goodbye, see you tomorrow!',
    es: '¡Adiós, hasta mañana!',
    esPhonetic: 'ah-DYOHS, AH-stah mah-NYAH-nah',
    fr: 'Au revoir, à demain !',
    frPhonetic: 'oh ruh-VWAHR, ah duh-MAN',
    la: 'Valē, usque crās!',
    laPhonetic: 'WAH-lay, OOS-kweh krahs',
    grammarNote: 'Spanish "adiós" and French "adieu" both literally come from "a Dios / à Dieu" (to God).',
  },

  // Classroom & School
  {
    id: 'class-book',
    theme: 'Classroom',
    english: 'Open your book, please.',
    es: 'Abre tu libro, por favor.',
    esPhonetic: 'AH-breh too LEE-broh, pohr fah-BOHR',
    fr: 'Ouvre ton livre, s’il te plaît.',
    frPhonetic: 'OO-vruh tohn LEE-vruh, seel tuh PLEH',
    la: 'Aperī librum tuum, quaesō.',
    laPhonetic: 'ah-PEH-ree LEE-broom TOO-oom, KWY-soh',
    grammarNote: 'Latin liber (book) gives Spanish libro, French livre, and English library.',
  },
  {
    id: 'class-repeat',
    theme: 'Classroom',
    english: 'Can you repeat that slowly?',
    es: '¿Puedes repetir más despacio?',
    esPhonetic: 'PWEH-dehs reh-peh-TEER mahs deh-SPAH-syoh?',
    fr: 'Peux-tu répéter plus lentement ?',
    frPhonetic: 'puh-too ray-pay-TAY ploo lahn-tuh-MAHN?',
    la: 'Potesne lentē repetere?',
    laPhonetic: 'poh-TES-neh LEN-tay reh-PEH-teh-reh?',
    grammarNote: 'In Latin, attach -ne to the first word to turn a statement into a yes/no question.',
  },
  {
    id: 'class-understand',
    theme: 'Classroom',
    english: 'I understand the lesson.',
    es: 'Comprendo la lección.',
    esPhonetic: 'kohm-PREHN-doh lah lehk-SYOHN',
    fr: 'Je comprends la leçon.',
    frPhonetic: 'zhuh kohm-PRAHN lah luh-SOHN',
    la: 'Lēctiōnem intellegō.',
    laPhonetic: 'layk-tee-OH-nem in-TEL-leh-goh',
    grammarNote: 'French "comprends" drops the sound of final -ds; Spanish "comprendo" pronounces every syllable.',
  },
  {
    id: 'class-thanks',
    theme: 'Classroom',
    english: 'Thank you very much!',
    es: '¡Muchas gracias!',
    esPhonetic: 'MOO-chahs GRAH-syahs',
    fr: 'Merci beaucoup !',
    frPhonetic: 'mehr-SEE boh-KOO',
    la: 'Grātiās tibi agō!',
    laPhonetic: 'GRAH-tee-ahs TEE-bee AH-goh',
    grammarNote: 'Latin grātia (grace/thanks) directly produces Spanish gracias and English gratitude.',
  },
  {
    id: 'class-question',
    theme: 'Classroom',
    english: 'I have a question.',
    es: 'Tengo una pregunta.',
    esPhonetic: 'TEHN-goh OO-nah preh-GOON-tah',
    fr: 'J’ai une question.',
    frPhonetic: 'zhay oon kehs-TYOHN',
    la: 'Quaestiōnem habeō.',
    laPhonetic: 'kwy-stee-OH-nem HAH-beh-oh',
    grammarNote: 'French "une" and Spanish "una" are feminine indefinite articles matching feminine nouns.',
  },

  // Daily Life & Opinions
  {
    id: 'life-water',
    theme: 'Daily Life',
    english: 'I would like some water, please.',
    es: 'Quisiera agua, por favor.',
    esPhonetic: 'kee-SYEH-rah AH-gwah, pohr fah-BOHR',
    fr: 'Je voudrais de l’eau, s’il vous plaît.',
    frPhonetic: 'zhuh voo-DREH duh LOH, seel voo PLEH',
    la: 'Aquam velim, quaesō.',
    laPhonetic: 'AH-kwahm WEH-lim, KWY-soh',
    grammarNote: 'Look at aqua → agua → eau: three stages of sound evolution from Latin to modern French!',
  },
  {
    id: 'life-music',
    theme: 'Daily Life',
    english: 'I like music and science.',
    es: 'Me gustan la música y la ciencia.',
    esPhonetic: 'meh GOO-stahn lah MOO-see-kah ee lah SYEHN-syah',
    fr: 'J’aime la musique et les sciences.',
    frPhonetic: 'zhem lah moo-ZEEK ay lay SYAHNS',
    la: 'Mūsicam et scientiam amō.',
    laPhonetic: 'MOO-see-kahm et skee-EN-tee-ahm AH-moh',
    grammarNote: 'Spanish uses "gustan" (plural) when two things are pleasing to you.',
  },
  {
    id: 'life-home',
    theme: 'Daily Life',
    english: 'I live in England with my family.',
    es: 'Vivo en Inglaterra con mi familia.',
    esPhonetic: 'BEE-boh ehn een-glah-TEH-rrah kohn mee fah-MEE-lyah',
    fr: 'J’habite en Angleterre avec ma famille.',
    frPhonetic: 'zhah-BEET ahn ahn-gluh-TEHR ah-VEHK mah fah-MEE-yuh',
    la: 'In Angliā cum familiā meā habitō.',
    laPhonetic: 'in AHN-glee-ah koom fah-MEE-lee-ah MEH-ah HAH-bee-toh',
    grammarNote: 'Notice Latin habitāre → French habiter → English habitat & inhabit.',
  },
  {
    id: 'life-friend',
    theme: 'Daily Life',
    english: 'My friend is kind and brave.',
    es: 'Mi amigo es amable y valiente.',
    esPhonetic: 'mee ah-MEE-goh ehs ah-MAH-bleh ee bah-LYEHN-teh',
    fr: 'Mon ami est gentil et courageux.',
    frPhonetic: 'mohn ah-MEE eh zhahn-TEE ay koo-rah-ZHUH',
    la: 'Amīcus meus benignus et fortis est.',
    laPhonetic: 'ah-MEE-koos MEH-oos beh-NEE-gnoos et FOHR-tis est',
    grammarNote: 'Latin fortis (brave/strong) gives English fortitude, fortress, and musical forte.',
  },
  {
    id: 'life-school',
    theme: 'Daily Life',
    english: 'We study mathematics every day.',
    es: 'Estudiamos matemáticas todos los días.',
    esPhonetic: 'eh-stoo-DYAH-mohs mah-teh-MAH-tee-kahs TOH-dohs lohs DEE-ahs',
    fr: 'Nous étudions les maths tous les jours.',
    frPhonetic: 'noo zay-too-DYOHN lay maht too lay ZHOOR',
    la: 'Cotīdiē mathēmaticae studēmus.',
    laPhonetic: 'koh-TEE-dee-ay mah-tay-MAH-tee-ky stoo-DAY-moos',
    grammarNote: 'In French "Nous étudions", the final -s of nous links into the vowel é (liaison: "noo zay-").',
  },

  // Numbers, Days & Time
  {
    id: 'num-one-five',
    theme: 'Numbers & Time',
    english: 'One, two, three, four, five.',
    es: 'Uno, dos, tres, cuatro, cinco.',
    esPhonetic: 'OO-noh, dohs, trehs, KWAH-troh, SEEN-koh',
    fr: 'Un, deux, trois, quatre, cinq.',
    frPhonetic: 'uhn, duh, trwah, KAH-truh, sank',
    la: 'Ūnus, duo, trēs, quattuor, quīnque.',
    laPhonetic: 'OO-noos, DOO-oh, trays, KWAHT-too-ohr, KWEEN-kweh',
    grammarNote: 'Latin numerals power English science prefixes: uni-, duo-, tri-, quad-, quint-!',
  },
  {
    id: 'num-time',
    theme: 'Numbers & Time',
    english: 'What time is it? It is nine o’clock.',
    es: '¿Qué hora es? Son las nueve.',
    esPhonetic: 'keh OH-rah ehs? sohn lahs NWEH-beh',
    fr: 'Quelle heure est-il ? Il est neuf heures.',
    frPhonetic: 'kehl uhr eh-TEEL? eel eh nuhf UHR',
    la: 'Quota hōra est? Hōra nōna est.',
    laPhonetic: 'KWOH-tah HOH-rah est? HOH-rah NOH-nah est',
    grammarNote: 'Latin hōra nōna (ninth hour) is the origin of both Catholic None and English "noon"!',
  },
  {
    id: 'num-days',
    theme: 'Numbers & Time',
    english: 'Monday, Tuesday, Wednesday, Sunday.',
    es: 'Lunes, martes, miércoles, domingo.',
    esPhonetic: 'LOO-nehs, MAHR-tehs, MYEHR-koh-lehs, doh-MEEN-goh',
    fr: 'Lundi, mardi, mercredi, dimanche.',
    frPhonetic: 'luhn-DEE, mahr-DEE, mehr-kruh-DEE, dee-MAHNSH',
    la: 'Diēs Lūnae, Mārtis, Mercuriī, Dominicus.',
    laPhonetic: 'DEE-ays LOO-ny, MAHR-tis, mehr-KOO-ree-ee, doh-MEE-nee-koos',
    grammarNote: 'Days of the week come from the Moon, Mars, Mercury, and Dies Dominicus (The Lord’s Day)!',
  },
];

export const IRREGULAR_VERBS: VerbConjugation[] = [
  {
    infinitive: 'ser',
    meaning: 'to be (essence)',
    lang: 'es',
    langName: 'Spanish',
    flag: '🇪🇸',
    stem: '(irreg.)',
    conjugationGroup: 'Essential Irregular Verb',
    proDropRule: 'Spanish distinguishes "ser" (identity/origin/time) from "estar" (location/feelings).',
    forms: [
      { person: '1st Sing.', pronoun: 'yo', suffix: '', fullWord: 'soy', english: 'I am' },
      { person: '2nd Sing.', pronoun: 'tú', suffix: '', fullWord: 'eres', english: 'you are' },
      { person: '3rd Sing.', pronoun: 'él / ella', suffix: '', fullWord: 'es', english: 'he / she is' },
      { person: '1st Plur.', pronoun: 'nosotros', suffix: '', fullWord: 'somos', english: 'we are' },
      { person: '2nd Plur.', pronoun: 'vosotros', suffix: '', fullWord: 'sois', english: 'you all are' },
      { person: '3rd Plur.', pronoun: 'ellos', suffix: '', fullWord: 'son', english: 'they are' },
    ],
  },
  {
    infinitive: 'être',
    meaning: 'to be',
    lang: 'fr',
    langName: 'French',
    flag: '🇫🇷',
    stem: '(irreg.)',
    conjugationGroup: 'Essential Irregular Verb',
    proDropRule: 'French "être" is also used as an auxiliary verb for movement verbs in the past tense (passé composé).',
    forms: [
      { person: '1st Sing.', pronoun: 'je', suffix: '', fullWord: 'je suis', english: 'I am' },
      { person: '2nd Sing.', pronoun: 'tu', suffix: '', fullWord: 'tu es', english: 'you are' },
      { person: '3rd Sing.', pronoun: 'il / elle', suffix: '', fullWord: 'il est', english: 'he / she is' },
      { person: '1st Plur.', pronoun: 'nous', suffix: '', fullWord: 'nous sommes', english: 'we are' },
      { person: '2nd Plur.', pronoun: 'vous', suffix: '', fullWord: 'vous êtes', english: 'you all are' },
      { person: '3rd Plur.', pronoun: 'ils / elles', suffix: '', fullWord: 'ils sont', english: 'they are' },
    ],
  },
  {
    infinitive: 'esse',
    meaning: 'to be',
    lang: 'la',
    langName: 'Latin',
    flag: '🏛️',
    stem: '(irreg.)',
    conjugationGroup: 'Essential Irregular Verb',
    proDropRule: 'Latin "esse" is the ancestor of Spanish "ser" and French "être" — compare sumus / somos / sommes!',
    forms: [
      { person: '1st Sing.', pronoun: '(ego)', suffix: '', fullWord: 'sum', english: 'I am' },
      { person: '2nd Sing.', pronoun: '(tū)', suffix: '', fullWord: 'es', english: 'you are' },
      { person: '3rd Sing.', pronoun: '(is / ea)', suffix: '', fullWord: 'est', english: 'he / she is' },
      { person: '1st Plur.', pronoun: '(nōs)', suffix: '', fullWord: 'sumus', english: 'we are' },
      { person: '2nd Plur.', pronoun: '(vōs)', suffix: '', fullWord: 'estis', english: 'you all are' },
      { person: '3rd Plur.', pronoun: '(iī)', suffix: '', fullWord: 'sunt', english: 'they are' },
    ],
  },
];

