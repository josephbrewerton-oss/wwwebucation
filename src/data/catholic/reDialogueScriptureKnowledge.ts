// src/data/catholic/reDialogueScriptureKnowledge.ts
// St Joseph's Catholic Life & Faith Sanctuary
// CES RED Scripture, Salvation History, Beatitudes/Works of Mercy & Dialogue/Encounter (Judaism & Passover)

import type { CurriculumTopicKnowledge } from '../oakCurriculumKnowledge';

export const CATHOLIC_KS2_DIALOGUE_SCRIPTURE_KNOWLEDGE: Record<string, CurriculumTopicKnowledge> = {
  'ks2:religious-education-catholic:salvation-history-covenants': {
    topicId: 'salvation-history-covenants',
    title: 'Salvation History & Covenants: Creation, Abraham, Moses & New Covenant',
    keyStage: 'Key Stage 2',
    subject: 'Religious Education (Catholic)',
    coreAxiom: 'Salvation History is the unfolding story of God\'s faithful covenants — with Noah, Abraham, Moses at Sinai, and King David — fulfilled forever in Jesus Christ\'s New and Eternal Covenant in the Eucharist (CCC 54–73, 613).',
    cognitiveTrap: 'Treating the Old Testament as unrelated to the New Testament, instead of seeing how the Old Covenant prepares for and prefigures Christ (typology).',
    socraticPivot: 'How does the Passover lamb in the Book of Exodus point forward to Jesus as the "Lamb of God" at the Last Supper?',
    hook: 'A contract exchanges goods, but a covenant creates a sacred family bond. How did God keep widening His family across the Bible?',
    guidedStep: 'Trace the five great biblical covenants: Adam & Noah (Creation), Abraham (a great family), Moses & Sinai (Exodus & Law), David (eternal Kingdom), and Jesus (the New Covenant in His Blood).',
    scaffoldHints: {
      level1: 'Start with Abraham: God promised to make his descendants as numerous as the stars and to bless all nations through his family (Genesis 12 & 15).',
      level2: 'Through Moses, God liberated Israel from slavery in Egypt during the Passover and gave the Ten Commandments on Mount Sinai.',
      level3: 'At the Last Supper during Passover, Jesus said: "This cup is the New Covenant in my Blood" — uniting the Old and New Testaments.'
    },
    questions: [
      {
        id: 'ks2-re-salv-1',
        prompt: 'What is a biblical "covenant" between God and His people?',
        options: [
          'A sacred, faithful promise that unites God and His people in a loving family relationship',
          'A temporary business rental agreement that expires after one year',
          'A secret map hidden inside an Egyptian pyramid',
          'A set of sports rules for temple festivals'
        ],
        answerKey: 0,
        hint: 'Unlike a business contract, a covenant creates a solemn bond of love and fidelity.',
        explanation: 'Throughout Scripture, God makes covenants — solemn promises of love and fidelity — culminating in the New Covenant sealed by Christ.'
      },
      {
        id: 'ks2-re-salv-2',
        prompt: 'What great promise did God make to Abraham when He asked him to look up at the night sky (Genesis 15)?',
        options: [
          'That his descendants would be as numerous as the stars and all nations would be blessed through him',
          'That he would become Pharaoh of Egypt',
          'That he would never have to leave his home town',
          'That it would never rain again in Canaan'
        ],
        answerKey: 0,
        hint: 'Abraham is called our "Father in Faith" because he trusted God\'s promise.',
        explanation: 'God covenanted with Abraham to make him father of a great multitude and to bless all nations of the Earth through his line (CCC 59-61).'
      },
      {
        id: 'ks2-re-salv-3',
        prompt: 'How does Catholic Scripture typology connect the Passover Lamb of Exodus 12 to Jesus Christ?',
        options: [
          'Just as the unblemished lamb\'s blood saved Israel from slavery, Jesus the "Lamb of God" frees humanity from sin and death',
          'They have no connection because Exodus is only a history book',
          'Jesus replaced Passover with a harvest festival',
          'The Passover Lamb was a symbol of Roman emperors'
        ],
        answerKey: 0,
        hint: 'Remember what John the Baptist cried out when he saw Jesus: "Behold, the Lamb of God!"',
        explanation: 'Jesus celebrated Passover at the Last Supper and offered Himself as the true Paschal Lamb (1 Corinthians 5:7; CCC 608).'
      },
      {
        id: 'ks2-re-salv-4',
        prompt: 'What did God promise King David in 2 Samuel 7 that Christians recognise as fulfilled in Jesus?',
        options: [
          'That a descendant from David\'s royal line would establish an everlasting Kingdom',
          'That Jerusalem\'s walls would never need repairs',
          'That David would live for five hundred years',
          'That Israel would never have prophets again'
        ],
        answerKey: 0,
        hint: 'At the Annunciation, Gabriel told Mary that God would give Jesus "the throne of His ancestor David".',
        explanation: 'Jesus is the promised Messiah, Son of David, whose Kingdom of truth, justice, and peace has no end (Luke 1:32-33).'
      }
    ]
  },

  'ks2:religious-education-catholic:judaism-passover-dialogue': {
    topicId: 'judaism-passover-dialogue',
    title: 'Dialogue & Encounter: Judaism, Passover Seder & Torah',
    keyStage: 'Key Stage 2',
    subject: 'Religious Education (Catholic)',
    coreAxiom: 'The Catholic Church honours the Jewish people as our "elder brothers and sisters in faith" (Nostra Aetate 4; CCC 839). Studying Judaism — the Torah, Shabbat, Synagogue, and Passover (Pesach) — deepens mutual respect and illuminates the roots of Christian worship.',
    cognitiveTrap: 'Assuming Judaism and Christianity share nothing in common, or confusing Jewish sacred practices with Christian sacraments rather than respecting Judaism in its own right.',
    socraticPivot: 'Why does the Second Vatican Council (Nostra Aetate) teach Catholics to study and esteem the Jewish roots of our faith?',
    hook: 'Every item on the Jewish Passover Seder plate tells a vivid story of liberation from slavery in Egypt. How does remembering the past shape gratitude today?',
    guidedStep: 'Explore core Jewish beliefs and practices with reverence: the Shema ("Hear, O Israel, the Lord is One"), the Torah scrolls in the Synagogue Ark, Shabbat rest, and the symbolic foods of the Pesach Seder meal.',
    scaffoldHints: {
      level1: 'The Shema (Deuteronomy 6:4) is Judaism\'s central declaration of monotheism — belief in One God. It is placed inside a small Mezuzah on Jewish doorposts.',
      level2: 'During Passover (Pesach), Jewish families gather for the Seder meal, eating unleavened bread (Matzah) to remember fleeing Egypt in haste, and bitter herbs (Maror) to recall slavery.',
      level3: 'Jesus Himself was a faithful first-century Jew who prayed the Psalms, read the Torah in the synagogue, and celebrated Passover with His disciples.'
    },
    questions: [
      {
        id: 'ks2-re-jud-1',
        prompt: 'What are the first five books of the Hebrew Bible — the holiest scripture scroll kept inside the Synagogue Ark (Aron Hakodesh)?',
        options: [
          'The Torah (Genesis, Exodus, Leviticus, Numbers, Deuteronomy)',
          'The Four Gospels',
          'The Book of Revelation',
          'The Catechism'
        ],
        answerKey: 0,
        hint: 'This Hebrew word means "instruction" or "teaching", and readers use a silver pointer called a Yad to follow the text.',
        explanation: 'The Torah (Five Books of Moses) is the foundational sacred scripture of Judaism, handwritten on parchment scrolls and revered in the synagogue.'
      },
      {
        id: 'ks2-re-jud-2',
        prompt: 'Why do Jewish families eat flat, unleavened bread called Matzah during the Passover (Pesach) Seder meal?',
        options: [
          'To remember how the Israelites left Egypt in haste before their bread dough had time to rise',
          'Because yeast had not yet been discovered anywhere in the world',
          'Because Matzah is only eaten in winter',
          'To celebrate the building of Solomon\'s Temple'
        ],
        answerKey: 0,
        hint: 'Read Exodus 12: Israel left slavery so quickly that their dough remained flat and unleavened.',
        explanation: 'Matzah recalls the urgency of the Exodus liberation and humility before God; it also forms the biblical background for unleavened altar bread.'
      },
      {
        id: 'ks2-re-jud-3',
        prompt: 'What do the bitter herbs (Maror) and sweet fruit-nut paste (Charoset) on the Passover Seder plate represent?',
        options: [
          'Maror recalls the bitterness of slavery in Egypt; Charoset recalls the mortar used by Israelite slaves and the sweetness of freedom',
          'They are simply random snacks chosen by children',
          'Maror represents victory in battle and Charoset represents rainfall',
          'They symbolise the twelve months of the solar calendar'
        ],
        answerKey: 0,
        hint: 'Every food on the Seder plate helps families taste and remember the story of the Exodus.',
        explanation: 'In Jewish tradition, the Seder engages all the senses so each generation remembers God\'s deliverance from bondage in Egypt.'
      },
      {
        id: 'ks2-re-jud-4',
        prompt: 'What does the Catholic Church teach in Nostra Aetate (Vatican II) about the relationship between Catholics and the Jewish people?',
        options: [
          'Catholics share a deep spiritual heritage with the Jewish people, reject all antisemitism, and seek mutual respect and dialogue',
          'Catholics should never learn about Jewish history or scripture',
          'The Old Testament is no longer part of the Catholic Bible',
          'Dialogue between faiths is discouraged'
        ],
        answerKey: 0,
        hint: 'Pope St John Paul II warmly called the Jewish people our "elder brothers in faith".',
        explanation: 'Nostra Aetate (4) affirms our shared spiritual patrimony with Judaism, condemns every form of hatred or antisemitism, and encourages fraternal dialogue.'
      }
    ]
  }
};

export const CATHOLIC_KS3_DIALOGUE_SCRIPTURE_KNOWLEDGE: Record<string, CurriculumTopicKnowledge> = {
  'ks3:religious-education-catholic:beatitudes-works-of-mercy': {
    topicId: 'beatitudes-works-of-mercy',
    title: 'The Beatitudes & Corporal/Spiritual Works of Mercy',
    keyStage: 'Key Stage 3',
    subject: 'Religious Education (Catholic)',
    coreAxiom: 'In the Sermon on the Mount (Matthew 5:1-12), Jesus proclaims the Eight Beatitudes as the portrait of true Christian happiness and holiness, lived out concretely through the Seven Corporal and Seven Spiritual Works of Mercy (Matthew 25:31-46; CCC 1716–1729, 2447).',
    cognitiveTrap: 'Thinking "Blessed are the meek" means being weak or passive, or thinking Christian faith is purely private feeling rather than active service of the poor and suffering.',
    socraticPivot: 'In the Parable of the Sheep and the Goats (Matthew 25), why does Jesus say "Whatever you did for one of the least of these brothers and sisters of mine, you did for me"?',
    hook: 'The world often measures success by wealth, fame, and power — why does Jesus flip those values upside down in the Beatitudes?',
    guidedStep: 'Examine all eight Beatitudes alongside the Seven Corporal Works of Mercy (feeding the hungry, sheltering the homeless, visiting the sick and imprisoned) and Seven Spiritual Works of Mercy (forgiving injuries, comforting the sorrowful, praying for the living and the dead).',
    scaffoldHints: {
      level1: 'The Latin word "beatus" means deeply happy or blessed — the Beatitudes show how Christ\'s own heart responds to poverty, grief, injustice, and conflict.',
      level2: 'Corporal Works of Mercy care for bodily needs (food, water, clothing, shelter, visiting the sick/imprisoned, burying the dead).',
      level3: 'Spiritual Works of Mercy care for the soul and heart (counselling the doubtful, instructing the ignorant, comforting the sorrowful, forgiving wrongs, bearing wrongs patiently, praying for all).'
    },
    questions: [
      {
        id: 'ks3-re-beat-1',
        prompt: 'In the Sermon on the Mount (Matthew 5:3), what does Jesus mean by "Blessed are the poor in spirit, for theirs is the kingdom of heaven"?',
        options: [
          'Those who humbly depend on God rather than pride, greed, or self-sufficiency',
          'Those who refuse to work or learn anything new',
          'Those who feel sad and hopeless all the time',
          'Only people who give away their Bibles'
        ],
        answerKey: 0,
        hint: 'Poverty of spirit is humility — recognising that every good gift comes from God.',
        explanation: 'Being "poor in spirit" means interior humility and radical trust in God rather than putting wealth or ego first (CCC 2546).'
      },
      {
        id: 'ks3-re-beat-2',
        prompt: 'Which of the following is one of the Seven Corporal Works of Mercy rooted in Matthew 25:35–40?',
        options: [
          'Feeding the hungry, giving drink to the thirsty, and visiting the sick or imprisoned',
          'Winning an argument on social media',
          'Collecting expensive luxury items',
          'Ignoring strangers who ask for help'
        ],
        answerKey: 0,
        hint: '"Corporal" comes from the Latin "corpus" (body) — caring for our neighbour\'s physical needs.',
        explanation: 'The Seven Corporal Works of Mercy directly care for the bodily dignity of Christ present in the poor and vulnerable (CCC 2447).'
      },
      {
        id: 'ks3-re-beat-3',
        prompt: 'Which action is an example of a Spiritual Work of Mercy?',
        options: [
          'Forgiving someone who hurt you willingly and comforting a friend who is grieving',
          'Serving hot soup at a night shelter',
          'Donating winter coats to a foodbank',
          'Repairing a leaking roof for an elderly neighbour'
        ],
        answerKey: 0,
        hint: 'Spiritual Works of Mercy heal the heart, mind, and soul (while food, clothing, and shelter are Corporal Works).',
        explanation: 'Forgiving injuries willingly and comforting the sorrowful are Spiritual Works of Mercy that nurture the soul and restore peace.'
      },
      {
        id: 'ks3-re-beat-4',
        prompt: 'According to Jesus\'s Parable of the Sheep and the Goats (Matthew 25:31–46), on what standard will nations be judged at the end of time?',
        options: [
          'Whether we showed practical, loving mercy to Christ disguised in the hungry, stranger, sick, and imprisoned',
          'How much money we accumulated during our lifetime',
          'How many famous people knew our name',
          'Whether we avoided all contact with people who were suffering'
        ],
        answerKey: 0,
        hint: 'Jesus says: "Whatever you did for one of the least of these, you did for Me."',
        explanation: 'Matthew 25 teaches that authentic faith in Christ must bear fruit in compassionate love for the vulnerable (see also James 2:17).'
      }
    ]
  }
};
