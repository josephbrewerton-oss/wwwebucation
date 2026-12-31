// src/data/catholic/latinPrayers.ts
// St Joseph's Catholic Life & Faith Sanctuary
// Latin Mass Prayers Chapel (Ordinary of the Mass & Universal Prayers)

export interface LatinPrayerVerse {
  latin: string;
  english: string;
  phonetic: string;
}

export interface LatinPrayerItem {
  id: string;
  titleLatin: string;
  titleEnglish: string;
  category: 'Ordinary of the Mass' | 'Universal Prayers' | 'Thanksgiving & Adoration';
  liturgicalMoment: string;
  verses: LatinPrayerVerse[];
  sacredContext: string;
  historicalNote: string;
}

export const LATIN_PRAYERS_DATA: LatinPrayerItem[] = [
  {
    id: 'signum-crucis',
    titleLatin: 'Signum Crucis',
    titleEnglish: 'The Sign of the Cross',
    category: 'Ordinary of the Mass',
    liturgicalMoment: 'Beginning of every Mass, prayer, and sacrament',
    sacredContext: 'We touch our forehead, heart, left shoulder, and right shoulder, sealing ourselves in the Holy Trinity.',
    historicalNote: 'Used by the earliest Christian martyrs from the apostolic age as a mark of belonging to Christ.',
    verses: [
      {
        latin: 'In nómine Patris, et Fílii, et Spíritus Sancti.',
        english: 'In the name of the Father, and of the Son, and of the Holy Spirit.',
        phonetic: 'In NOH-mee-neh PAH-trees, et FEE-lee-ee, et SPEE-ree-toos SAHNK-tee.',
      },
      {
        latin: 'Amen.',
        english: 'Amen (So be it).',
        phonetic: 'AH-men.',
      },
    ],
  },
  {
    id: 'dominus-vobiscum',
    titleLatin: 'Salútátio (Dóminus Vobíscum)',
    titleEnglish: 'The Liturgical Greeting',
    category: 'Ordinary of the Mass',
    liturgicalMoment: 'Beginning of the Mass, Gospel proclamation, and Preface',
    sacredContext: 'The priest greets the congregation, praying that Christ is active among us, and we respond to his holy office.',
    historicalNote: 'Based on the biblical greetings of Boaz (Ruth 2:4) and the Archangel Gabriel (Luke 1:28).',
    verses: [
      {
        latin: 'Sacerdos: Dóminus vobíscum.',
        english: 'Priest: The Lord be with you.',
        phonetic: 'DOH-mee-noos voh-BEES-koom.',
      },
      {
        latin: 'Populus: Et cum spíritu tuo.',
        english: 'People: And with your spirit.',
        phonetic: 'Et koom SPEE-ree-too TOH-oh.',
      },
    ],
  },
  {
    id: 'kyrie-eleison',
    titleLatin: 'Kýrie, Eléison',
    titleEnglish: 'Lord, Have Mercy',
    category: 'Ordinary of the Mass',
    liturgicalMoment: 'Penitential Act after confessing our sins',
    sacredContext: 'The only Greek prayer retained in the Roman Rite, pleading for Christ’s tender mercy and compassion.',
    historicalNote: 'Kept in ancient Greek since the 4th century to remind all Catholics of the undivided ancient Church.',
    verses: [
      {
        latin: 'Kýrie, eléison.',
        english: 'Lord, have mercy.',
        phonetic: 'KEE-ree-ay eh-LAY-ee-zohn.',
      },
      {
        latin: 'Christe, eléison.',
        english: 'Christ, have mercy.',
        phonetic: 'KREES-tay eh-LAY-ee-zohn.',
      },
      {
        latin: 'Kýrie, eléison.',
        english: 'Lord, have mercy.',
        phonetic: 'KEE-ree-ay eh-LAY-ee-zohn.',
      },
    ],
  },
  {
    id: 'sanctus',
    titleLatin: 'Sanctus, Sanctus, Sanctus',
    titleEnglish: 'Holy, Holy, Holy',
    category: 'Ordinary of the Mass',
    liturgicalMoment: 'End of the Eucharistic Preface, just before the Consecration',
    sacredContext: 'We join the celestial choirs of Angels and Archangels in singing praise before the Eucharistic mystery begins.',
    historicalNote: 'Taken directly from the vision of the prophet Isaiah (Isaiah 6:3) and Psalm 118:26.',
    verses: [
      {
        latin: 'Sanctus, Sanctus, Sanctus Dóminus Deus Sábaoth.',
        english: 'Holy, Holy, Holy Lord God of hosts.',
        phonetic: 'SAHNK-toos, SAHNK-toos, SAHNK-toos DOH-mee-noos DAY-oos SAH-bah-oht.',
      },
      {
        latin: 'Pleni sunt cæli et terra glória tua.',
        english: 'Heaven and earth are full of your glory.',
        phonetic: 'PLAY-nee soont CHAY-lee et TAIR-rah GLOH-ree-ah TOO-ah.',
      },
      {
        latin: 'Hosánna in excélsis.',
        english: 'Hosanna in the highest.',
        phonetic: 'Hoh-ZAHN-nah een ex-CHEL-sees.',
      },
      {
        latin: 'Benedíctus qui venit in nómine Dómini.',
        english: 'Blessed is he who comes in the name of the Lord.',
        phonetic: 'Bay-nay-DEEK-toos kwee VAY-neet een NOH-mee-nay DOH-mee-nee.',
      },
      {
        latin: 'Hosánna in excélsis.',
        english: 'Hosanna in the highest.',
        phonetic: 'Hoh-ZAHN-nah een ex-CHEL-sees.',
      },
    ],
  },
  {
    id: 'mysterium-fidei',
    titleLatin: 'Mystérium Fídei',
    titleEnglish: 'The Mystery of Faith',
    category: 'Ordinary of the Mass',
    liturgicalMoment: 'Immediately following the Consecration of the Chalice',
    sacredContext: 'The priest acclaims the great miracle that has just occurred on the altar, and the faithful profess their faith.',
    historicalNote: 'Proclaimed by the Church throughout the ages to anchor our hope in the resurrection and Second Coming.',
    verses: [
      {
        latin: 'Sacerdos: Mystérium fídei.',
        english: 'Priest: The mystery of faith.',
        phonetic: 'Mee-STAIR-ee-oom FEE-day-ee.',
      },
      {
        latin: 'Populus: Mortem tuam annuntiámus, Dómine, et tuam resurrectiónem confitémur, donec vénias.',
        english: 'People: We proclaim your Death, O Lord, and profess your Resurrection until you come again.',
        phonetic: 'MOHR-tem TOO-ahm ahn-noon-chee-AH-moos, DOH-mee-nay, et TOO-ahm ray-zoor-rek-tsyo-nem kon-fee-TAY-moor, DOH-nek VAY-nee-ahs.',
      },
    ],
  },
  {
    id: 'agnus-dei',
    titleLatin: 'Agnus Dei',
    titleEnglish: 'Lamb of God',
    category: 'Ordinary of the Mass',
    liturgicalMoment: 'Fraction of the Host before Holy Communion',
    sacredContext: 'As the priest breaks the consecrated Host, we pray to Jesus, the true Paschal Lamb who takes away the sin of the world.',
    historicalNote: 'Introduced into the Roman Mass by Pope Saint Sergius I in the 7th century.',
    verses: [
      {
        latin: 'Agnus Dei, qui tollis peccáta mundi: miserére nobis.',
        english: 'Lamb of God, you take away the sins of the world: have mercy on us.',
        phonetic: 'AHNG-yoos DAY-ee, kwee TOHL-lees pek-KAH-tah MOON-dee: mee-zay-RAY-ray NOH-bees.',
      },
      {
        latin: 'Agnus Dei, qui tollis peccáta mundi: miserére nobis.',
        english: 'Lamb of God, you take away the sins of the world: have mercy on us.',
        phonetic: 'AHNG-yoos DAY-ee, kwee TOHL-lees pek-KAH-tah MOON-dee: mee-zay-RAY-ray NOH-bees.',
      },
      {
        latin: 'Agnus Dei, qui tollis peccáta mundi: dona nobis pacem.',
        english: 'Lamb of God, you take away the sins of the world: grant us peace.',
        phonetic: 'AHNG-yoos DAY-ee, kwee TOHL-lees pek-KAH-tah MOON-dee: DOH-nah NOH-bees PAH-chem.',
      },
    ],
  },
  {
    id: 'pater-noster',
    titleLatin: 'Pater Noster',
    titleEnglish: 'The Lord’s Prayer (Our Father)',
    category: 'Universal Prayers',
    liturgicalMoment: 'Communion Rite, praying as children of one Heavenly Father',
    sacredContext: 'The perfect prayer taught directly by Jesus to His Apostles on the Mount.',
    historicalNote: 'Recited at every Catholic Mass since the early centuries as the preparation for receiving Holy Communion.',
    verses: [
      {
        latin: 'Pater noster, qui es in cælis:',
        english: 'Our Father, who art in heaven:',
        phonetic: 'PAH-tair NOH-stair, kwee es een CHAY-lees:',
      },
      {
        latin: 'sanctificétur nomen tuum;',
        english: 'hallowed be thy name;',
        phonetic: 'sahnk-tee-fee-CHAY-toor NOH-men TOO-oom;',
      },
      {
        latin: 'advéniat regnum tuum;',
        english: 'thy kingdom come;',
        phonetic: 'ahd-VAY-nee-aht RAYNG-yoom TOO-oom;',
      },
      {
        latin: 'fiat volúntas tua, sicut in cælo, et in terra.',
        english: 'thy will be done, on earth as it is in heaven.',
        phonetic: 'FEE-aht voh-LOON-tahs TOO-ah, SEE-koot een CHAY-loh, et een TAIR-rah.',
      },
      {
        latin: 'Panem nostrum quotidiánum da nobis hódie;',
        english: 'Give us this day our daily bread;',
        phonetic: 'PAH-nem NOH-stroom kwoh-tee-dee-AH-noom dah NOH-bees OH-dee-ay;',
      },
      {
        latin: 'et dimítte nobis débita nostra, sicut et nos dimíttimus debitóribus nostris;',
        english: 'and forgive us our trespasses, as we forgive those who trespass against us;',
        phonetic: 'et dee-MEET-tay NOH-bees DAY-bee-tah NOH-strah, SEE-koot et nohs dee-MEET-tee-moos day-bee-TOH-ree-boos NOH-strees;',
      },
      {
        latin: 'et ne nos indúcas in tentatiónem;',
        english: 'and lead us not into temptation;',
        phonetic: 'et nay nohs een-DOO-kahs een ten-tah-tsyOH-nem;',
      },
      {
        latin: 'sed líbera nos a malo. Amen.',
        english: 'but deliver us from evil. Amen.',
        phonetic: 'sed LEE-bay-rah nohs ah MAH-loh. AH-men.',
      },
    ],
  },
  {
    id: 'ave-maria',
    titleLatin: 'Ave Maria',
    titleEnglish: 'Hail Mary',
    category: 'Universal Prayers',
    liturgicalMoment: 'Devotional prayer, Angelus, and Holy Rosary',
    sacredContext: 'Greeting Our Blessed Lady with the words of Archangel Gabriel and Saint Elizabeth, asking her holy intercession.',
    historicalNote: 'Beloved prayer of Catholic children around the globe; Mary leads all children straight to her Son Jesus.',
    verses: [
      {
        latin: 'Ave, María, grátia plena, Dóminus tecum.',
        english: 'Hail, Mary, full of grace, the Lord is with thee.',
        phonetic: 'AH-vay, mah-REE-ah, GRAH-tsy-ah PLAY-nah, DOH-mee-noos TAY-koom.',
      },
      {
        latin: 'Benedícta tu in muliéribus, et benedíctus fructus ventris tui, Iesus.',
        english: 'Blessed art thou among women, and blessed is the fruit of thy womb, Jesus.',
        phonetic: 'Bay-nay-DEEK-tah too een moo-lee-AY-ree-boos, et bay-nay-DEEK-toos FROOK-toos VEN-trees TOO-ee, YAY-zoos.',
      },
      {
        latin: 'Sancta María, Mater Dei, ora pro nobis peccatóribus, nunc et in hora mortis nostræ. Amen.',
        english: 'Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.',
        phonetic: 'SAHNK-tah mah-REE-ah, MAH-tair DAY-ee, OH-rah proh NOH-bees pek-kah-TOH-ree-boos, noonk et een OH-rah MOHR-tees NAY-stray. AH-men.',
      },
    ],
  },
  {
    id: 'gloria-patri',
    titleLatin: 'Glória Patri',
    titleEnglish: 'Glory Be to the Father',
    category: 'Universal Prayers',
    liturgicalMoment: 'Doxology ending psalms and decades of the Rosary',
    sacredContext: 'A praise of the Blessed Trinity, giving glory to God who was, is, and ever shall be.',
    historicalNote: 'Dates back to the 4th Council of Toledo in 633 AD.',
    verses: [
      {
        latin: 'Glória Patri, et Fílio, et Spirítui Sancto.',
        english: 'Glory be to the Father, and to the Son, and to the Holy Spirit.',
        phonetic: 'GLOH-ree-ah PAH-tree, et FEE-lee-oh, et spee-REE-too-ee SAHNK-toh.',
      },
      {
        latin: 'Sicut erat in princípio, et nunc, et semper, et in sǽcula sæculórum. Amen.',
        english: 'As it was in the beginning, is now, and ever shall be, world without end. Amen.',
        phonetic: 'SEE-koot AY-raht een preen-CHEE-pee-oh, et noonk, et SEM-pair, et een SAY-koo-lah say-koo-LOH-room. AH-men.',
      },
    ],
  },
  {
    id: 'salve-regina',
    titleLatin: 'Salve, Regína',
    titleEnglish: 'Hail, Holy Queen',
    category: 'Universal Prayers',
    liturgicalMoment: 'Concluding antiphon of the Holy Rosary and Night Prayer (Compline)',
    sacredContext: 'Turning to Mary as Queen of Mercy and Mother of Hope during our earthly pilgrimage, asking her to show us Jesus.',
    historicalNote: 'Attributed to Blessed Hermann of Reichenau (11th century), chanted by monks and pilgrims across Europe for a millennium.',
    verses: [
      {
        latin: 'Salve, Regína, Mater misericórdiæ, vita, dulcédo, et spes nostra, salve.',
        english: 'Hail, holy Queen, Mother of mercy, our life, our sweetness, and our hope.',
        phonetic: 'SAHL-vay, ray-JEE-nah, MAH-tair mee-zay-ree-KOHR-dee-ay, VEE-tah, dool-CHAY-doh, et spes NOH-strah, SAHL-vay.',
      },
      {
        latin: 'Ad te clamámus, éxsules fílii Hevæ; ad te suspirámus, geméntes et flentes in hac lacrimárum valle.',
        english: 'To thee do we cry, poor banished children of Eve; to thee do we send up our sighs, mourning and weeping in this valley of tears.',
        phonetic: 'Ahd tay klah-MAH-moos, EK-soo-les FEE-lee-ee AY-vay; ahd tay soo-spee-RAH-moos, jay-MEN-tes et FLEN-tes een ahk lah-kree-MAH-room VAHL-lay.',
      },
      {
        latin: 'Eia, ergo, advocáta nostra, illos tuos misericórdes óculos ad nos convérte.',
        english: 'Turn then, most gracious advocate, thine eyes of mercy toward us.',
        phonetic: 'AY-yah, AIR-goh, ahd-voh-KAH-tah NOH-strah, EEL-lohs TOO-ohs mee-zay-ree-KOHR-des OH-koo-lohs ahd nohs kon-VAIR-tay.',
      },
      {
        latin: 'Et Iesum, benedíctum fructum ventris tui, nobis post hoc exsílium osténde. O clemens, O pia, O dulcis Virgo María.',
        english: 'And after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary.',
        phonetic: 'Et YAY-zoom, bay-nay-DEEK-toom FROOK-toom VEN-trees TOO-ee, NOH-bees pohst ohk ek-SEE-lee-oom oh-STEN-day. Oh KLAY-mens, Oh PEE-ah, Oh DOOL-chees VEER-goh mah-REE-ah.',
      },
    ],
  },
  {
    id: 'veni-sancte-spiritus',
    titleLatin: 'Veni, Sancte Spíritus',
    titleEnglish: 'Come, Holy Spirit',
    category: 'Universal Prayers',
    liturgicalMoment: 'Invocation before study, Confirmation, and Pentecost',
    sacredContext: 'Calling upon the Third Person of the Blessed Trinity to kindle the fire of divine wisdom and charity in our hearts.',
    historicalNote: 'The classic Pentecost invocation of the Roman Rite, prayed before every school lesson and council of the Church.',
    verses: [
      {
        latin: 'Veni, Sancte Spíritus, reple tuórum corda fidélium, et tui amóris in eis ignem accénde.',
        english: 'Come, Holy Spirit, fill the hearts of your faithful, and kindle in them the fire of your love.',
        phonetic: 'VAY-nee, SAHNK-tay SPEE-ree-toos, RAY-play too-OH-room KOHR-dah fee-DAY-lee-oom, et TOO-ee ah-MOH-rees een AY-ees EEN-yem ahk-CHEN-day.',
      },
      {
        latin: 'Emítte Spíritum tuum et creabúntur, et renovábis fáciem terræ. Amen.',
        english: 'Send forth your Spirit and they shall be created, and you shall renew the face of the earth. Amen.',
        phonetic: 'Ay-MEET-tay SPEE-ree-toom TOO-oom et kray-ah-BOON-toor, et ray-noh-VAH-bees FAH-chee-em TAIR-ray. AH-men.',
      },
    ],
  },
  {
    id: 'anima-christi',
    titleLatin: 'Anima Christi',
    titleEnglish: 'Soul of Christ (Thanksgiving Prayer)',
    category: 'Thanksgiving & Adoration',
    liturgicalMoment: 'Quiet thanksgiving after receiving Holy Communion',
    sacredContext: 'A very tender prayer of intimacy with Jesus right after He enters our heart in the Blessed Sacrament.',
    historicalNote: 'Composed in the early 14th century, popularized by Saint Ignatius of Loyola.',
    verses: [
      {
        latin: 'Ánima Christi, sanctífica me.',
        english: 'Soul of Christ, sanctify me.',
        phonetic: 'AH-nee-mah KREES-tee, sahnk-TEE-fee-kah may.',
      },
      {
        latin: 'Corpus Christi, salva me.',
        english: 'Body of Christ, save me.',
        phonetic: 'KOHR-poos KREES-tee, SAHL-vah may.',
      },
      {
        latin: 'Sanguis Christi, inébria me.',
        english: 'Blood of Christ, inebriate me (fill my soul with love).',
        phonetic: 'SAHNG-gwees KREES-tee, ee-NAY-bree-ah may.',
      },
      {
        latin: 'Aqua láteris Christi, lava me.',
        english: 'Water from the side of Christ, wash me.',
        phonetic: 'AH-kwah LAH-tay-rees KREES-tee, LAH-vah may.',
      },
      {
        latin: 'Pássio Christi, confórta me.',
        english: 'Passion of Christ, strengthen me.',
        phonetic: 'PAHS-sy-oh KREES-tee, kon-FOHR-tah may.',
      },
      {
        latin: 'O bone Iesu, exáudi me.',
        english: 'O good Jesus, hear me.',
        phonetic: 'Oh BOH-nay YAY-zoo, ex-OW-dee may.',
      },
      {
        latin: 'Intra tua vúlnera abscónde me.',
        english: 'Within your wounds hide me.',
        phonetic: 'EEN-trah TOO-ah VOOL-nay-rah ahb-SKOHN-day may.',
      },
      {
        latin: 'Ne permíttas me separári a te.',
        english: 'Suffer me not to be separated from you.',
        phonetic: 'Nay pair-MEET-tahs may say-pah-RAH-ree ah tay.',
      },
      {
        latin: 'Ab hoste malígno defénde me.',
        english: 'From the malicious enemy defend me.',
        phonetic: 'Ahb OH-stay mah-LEEN-yoh day-FEN-day may.',
      },
      {
        latin: 'In hora mortis meæ voca me, et iube me veníre ad te, ut cum Sanctis tuis laudem te in sǽcula sæculórum. Amen.',
        english: 'In the hour of my death call me, and bid me come unto you, that with your saints I may praise you forever and ever. Amen.',
        phonetic: 'Een OH-rah MOHR-tees MAY-ay VOH-kah may, et YOO-bay may vay-NEE-ray ahd tay, oot koom SAHNK-tees TOO-ees LOW-dem tay een SAY-koo-lah say-koo-LOH-room. AH-men.',
      },
    ],
  },
  {
    id: 'tantum-ergo',
    titleLatin: 'Tantum Ergo Sacraméntum',
    titleEnglish: 'Down in Adoration Falling',
    category: 'Thanksgiving & Adoration',
    liturgicalMoment: 'Eucharistic Benediction and Holy Thursday Procession',
    sacredContext: 'Bowing low in adoration before the Blessed Sacrament, where faith supplies what our human senses cannot see.',
    historicalNote: 'Final two stanzas of Pange Lingua, composed by Saint Thomas Aquinas in 1264 for the Feast of Corpus Christi.',
    verses: [
      {
        latin: 'Tantum ergo Sacraméntum venerémur cérnui, et antíquum documéntum novo cedat rítui.',
        english: 'Down in adoration falling, lo the sacred Host we hail; lo o’er ancient forms departing, newer rites of grace prevail.',
        phonetic: 'TAHN-toom AIR-goh sah-krah-MEN-toom vay-nay-RAY-moor CHAIR-noo-ee, et ahn-TEE-kwoom doh-koo-MEN-toom NOH-voh CHAY-daht REE-too-ee.',
      },
      {
        latin: 'Præstet fides suppleméntum sénsuum deféctui.',
        english: 'Faith for all defects supplying, where the feeble senses fail.',
        phonetic: 'PRAY-stet FEE-des soop-play-MEN-toom SEN-soo-oom day-FEK-too-ee.',
      },
      {
        latin: 'Genitóri, Genitóque laus et iubilátio, salus, honor, virtus quoque sit et benedíctio; procedénti ab utróque compar sit laudátio. Amen.',
        english: 'To the everlasting Father, and the Son who reigns on high, with the Spirit blest proceeding forth from each eternally, be salvation, honour, blessing, might, and endless majesty. Amen.',
        phonetic: 'Jay-nee-TOH-ree, jay-nee-TOH-kway low-s et yoo-bee-LAH-tsyo, SAH-loos, OH-nohr, VEER-toos KWOH-kway seet et bay-nay-DEEK-tsyo; proh-chay-DEN-tee ahb oo-TROH-kway KOHM-pahr seet low-DAH-tsyo. AH-men.',
      },
    ],
  },
  {
    id: 'o-salutaris-hostia',
    titleLatin: 'O Salutáris Hóstia',
    titleEnglish: 'O Saving Victim',
    category: 'Thanksgiving & Adoration',
    liturgicalMoment: 'Opening hymn of Exposition of the Blessed Sacrament',
    sacredContext: 'Welcoming Christ exposed in the golden Monstrance, asking for His strength amidst the trials of life.',
    historicalNote: 'Final stanzas of Verbum Supernum Prodiens by Saint Thomas Aquinas (1264), sung as the priest incenses the Monstrance.',
    verses: [
      {
        latin: 'O salutáris Hóstia, quæ cæli pandis óstium: bella premunt hostília, da robur, fer auxílium.',
        english: 'O saving Victim, opening wide the gate of heaven to us below; our foes press on from every side; your aid supply, your strength bestow.',
        phonetic: 'Oh sah-loo-TAH-rees OH-stee-ah, kway CHAY-lee PAHN-dees OH-stee-oom: BEL-lah PRAY-moont oh-STEE-lee-ah, dah ROH-boor, fair owk-SEE-lee-oom.',
      },
      {
        latin: 'Uni trinóque Dómino sit sempitérna glória, qui vitam sine término nobis donet in pátria. Amen.',
        english: 'To your great name be endless praise, immortal Godhead, One in Three; O grant us endless length of days in our true native land with thee. Amen.',
        phonetic: 'OO-nee tree-NOH-kway DOH-mee-noh seet sem-pee-TAIR-nah GLOH-ree-ah, kwee VEE-tahm SEE-nay TAIR-mee-noh NOH-bees DOH-net een PAH-tree-ah. AH-men.',
      },
    ],
  },
  {
    id: 'adoro-te-devote',
    titleLatin: 'Adóro te Devóte',
    titleEnglish: 'Godhead Here in Hiding',
    category: 'Thanksgiving & Adoration',
    liturgicalMoment: 'Eucharistic Adoration and Private Thanksgiving',
    sacredContext: 'A meditative hymn of faith affirming that beneath the appearances of bread and wine lies the true Body and Blood of Christ.',
    historicalNote: 'Composed by Saint Thomas Aquinas as a personal prayer of thanksgiving; famously translated by Gerard Manley Hopkins.',
    verses: [
      {
        latin: 'Adóro te devóte, latens Déitas, quæ sub his figúris vere látitas.',
        english: 'Godhead here in hiding, whom I do adore, masked by these bare shadows, shape and nothing more.',
        phonetic: 'Ah-DOH-roh tay day-VOH-tay, LAH-tens DAY-ee-tahs, kway soob ees fee-GOO-rees VAY-ray LAH-tee-tahs.',
      },
      {
        latin: 'Tibi se cor meum totum súbicit, quia te contémplans totum déficit.',
        english: 'See, Lord, at thy service low lies here a heart, lost, all lost in wonder at the God thou art.',
        phonetic: 'TEE-bee say kohr MAY-oom TOH-toom SOO-bee-cheet, KWEE-ah tay kon-TEM-plahns TOH-toom DAY-fee-cheet.',
      },
      {
        latin: 'Visus, tactus, gustus in te fállitur, sed audítu solo tuto créditur. Credo quidquid dixit Dei Fílius: nil hoc verbo veritátis vérius. Amen.',
        english: 'Seeing, touching, tasting are in thee deceived; how says trusty hearing? That shall be believed. What God’s Son has told me, take for truth I do; truth himself speaks truly or there’s nothing true. Amen.',
        phonetic: 'VEE-zoos, TAHK-toos, GOO-stoos een tay FAHL-lee-toor, sed ow-DEE-too SOH-loh TOO-toh KRAY-dee-toor. KRAY-doh KWEED-kweed DEEK-seet DAY-ee FEE-lee-oos: neel ohk VAIR-boh vay-ree-TAH-tees VAY-ree-oos. AH-men.',
      },
    ],
  },
];
