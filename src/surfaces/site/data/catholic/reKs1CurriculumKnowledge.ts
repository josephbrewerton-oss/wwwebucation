// src/data/catholic/reKs1CurriculumKnowledge.ts
// St Joseph's Catholic Life & Faith Sanctuary
// UK CES Religious Education Directory (RED — "To Know You More Clearly") Key Stage 1 (Ages 5–7)

import type { CurriculumTopicKnowledge } from '../oakCurriculumKnowledge';

export const CATHOLIC_KS1_KNOWLEDGE: Record<string, CurriculumTopicKnowledge> = {
  'ks1:religious-education-catholic:creation-and-covenant': {
    topicId: 'creation-and-covenant',
    title: "God's Wonderful World: Creation & Stewardship",
    keyStage: 'Key Stage 1',
    subject: 'Religious Education (Catholic)',
    coreAxiom: 'God created the whole world out of love and saw that it was very good (Genesis 1). God invites every person to be a caring steward of our common home, protecting animals, plants, and people (CCC 299, Laudato Si\').',
    cognitiveTrap: 'Thinking that Creation belongs only to humans to use carelessly, rather than being a precious gift from God entrusted to our care.',
    socraticPivot: 'Why does the Bible say God rested on the seventh day and called His creation "very good"?',
    hook: 'Look outside at the sky, trees, and birds — how can we thank God for making such a beautiful world?',
    guidedStep: 'Explore the Creation story in Genesis 1, the sign of God\'s covenant rainbow with Noah, and simple everyday ways KS1 pupils care for God\'s world.',
    scaffoldHints: {
      level1: 'Genesis is the very first book of the Bible. It tells us that God made light, sky, seas, plants, sun, moon, animals, and people.',
      level2: 'Every person is made in God\'s image and likeness, which means every single human being is deeply loved and special.',
      level3: 'Stewardship means looking after something precious that someone has trusted you with — like turning off lights, recycling, and being kind to living things.'
    },
    questions: [
      {
        id: 'ks1-re-cre-1',
        prompt: 'In the very first book of the Bible (Genesis), why did God create the universe, the Earth, and every living creature?',
        options: [
          'Out of pure love, wanting to share His goodness with creation',
          'Because God was bored and needed workers',
          'By accident when two clouds bumped together',
          'Only so humans could build tall skyscrapers'
        ],
        answerKey: 0,
        hint: 'Catholic faith teaches that God is Love, and everything He makes comes from His loving heart.',
        explanation: 'The Book of Genesis and the Catechism (CCC 293) teach that God created everything freely out of love and called it "very good".'
      },
      {
        id: 'ks1-re-cre-2',
        prompt: 'What does it mean for a Christian to be a good "steward" of God\'s creation?',
        options: [
          'Looking after nature, animals, water, and people with kindness and care',
          'Throwing litter on the playground because someone else will pick it up',
          'Wasting clean water and electricity every day',
          'Ignoring people who do not have enough food to eat'
        ],
        answerKey: 0,
        hint: 'A steward takes loving care of a treasure entrusted to them.',
        explanation: 'Pope Francis reminds us in Laudato Si\' that God entrusts our common home to us so we protect it for everyone.'
      },
      {
        id: 'ks1-re-cre-3',
        prompt: 'What colourful sign did God place in the sky after the flood as a promise (covenant) with Noah and all living creatures?',
        options: [
          'A rainbow',
          'A shooting star',
          'A silver trumpet',
          'A snowstorm'
        ],
        answerKey: 0,
        hint: 'You can still see this bright seven-colour arch in the sky when sunshine meets rain.',
        explanation: 'In Genesis 9:13, God set a rainbow in the clouds as a lasting covenant sign of His faithful love for the Earth.'
      },
      {
        id: 'ks1-re-cre-4',
        prompt: 'What special prayer do Catholics say to thank God our Father for His gifts and our "daily bread"?',
        options: [
          'The Our Father (The Lord\'s Prayer)',
          'The alphabet song',
          'A school register',
          'A shopping list'
        ],
        answerKey: 0,
        hint: 'Jesus Himself taught this prayer to His friends when they asked how to pray.',
        explanation: 'Jesus taught His disciples the Our Father (Matthew 6:9-13), thanking God for His Kingdom and our daily bread.'
      }
    ]
  },

  'ks1:religious-education-catholic:parables-of-jesus': {
    topicId: 'parables-of-jesus',
    title: 'Parables of Jesus: Good Samaritan, Lost Sheep & Mustard Seed',
    keyStage: 'Key Stage 1',
    subject: 'Religious Education (Catholic)',
    coreAxiom: 'Jesus told short, memorable everyday stories called parables to reveal God\'s Kingdom, God\'s never-giving-up mercy, and how to love every neighbour (CCC 546).',
    cognitiveTrap: 'Thinking a "neighbour" only means the person who lives next door or is already our best friend, instead of anyone who needs our help.',
    socraticPivot: 'In the Parable of the Good Samaritan, why did Jesus praise the Samaritan even though he came from a different land?',
    hook: 'If you lost one favourite toy out of a hundred, or saw someone hurt on the path, what would love ask you to do?',
    guidedStep: 'Discover three beloved parables of Jesus: The Good Samaritan (Luke 10), The Lost Sheep (Luke 15), and The Mustard Seed (Matthew 13).',
    scaffoldHints: {
      level1: 'A parable is an earthly story with a heavenly meaning — Jesus used shepherds, seeds, and travellers so children and adults could understand God\'s love.',
      level2: 'In the Good Samaritan, the Samaritan stopped, cleaned the hurt man\'s wounds, carried him to safety, and paid for his care.',
      level3: 'In the Lost Sheep, the Good Shepherd leaves the 99 safe sheep to search gently until He finds the 1 lost sheep and rejoices!'
    },
    questions: [
      {
        id: 'ks1-re-par-1',
        prompt: 'What is a "parable" told by Jesus in the Gospels?',
        options: [
          'A simple everyday story that teaches an important lesson about God\'s love and Kingdom',
          'A list of difficult sums from a maths textbook',
          'A scary fairy tale about dragons and castles',
          'A weather forecast for the Sea of Galilee'
        ],
        answerKey: 0,
        hint: 'Jesus used familiar pictures like seeds, sheep, and travellers to help people understand God.',
        explanation: 'Parables are stories Jesus told to reveal God\'s Kingdom and invite listeners to respond with love and mercy (CCC 546).'
      },
      {
        id: 'ks1-re-par-2',
        prompt: 'In the Parable of the Good Samaritan (Luke 10), who proved to be a true neighbour to the injured traveller?',
        options: [
          'The Samaritan, who stopped, bandaged his wounds, and took him safely to an inn',
          'The travellers who crossed to the other side of the road and hurried past',
          'The robbers who stole his cloak and ran away',
          'Nobody stopped to help him at all'
        ],
        answerKey: 0,
        hint: 'Jesus asked, "Which of these three showed mercy?" and told us, "Go and do likewise."',
        explanation: 'Jesus teaches that every person in need is our neighbour — regardless of where they come from — and love shows itself in action.'
      },
      {
        id: 'ks1-re-par-3',
        prompt: 'In the Parable of the Lost Sheep (Luke 15), what does the Good Shepherd do when just 1 of his 100 sheep wanders off?',
        options: [
          'He searches carefully until he finds the lost sheep, lifts it gently on his shoulders, and rejoices',
          'He forgets about the lost sheep because 99 is plenty',
          'He gets angry and locks the lost sheep outside the gate',
          'He sells the rest of the flock and goes home'
        ],
        answerKey: 0,
        hint: 'This parable reveals how fiercely and tenderly God loves every single person.',
        explanation: 'Jesus is the Good Shepherd who never gives up on even one lost soul and celebrates with joy when we return to God.'
      },
      {
        id: 'ks1-re-par-4',
        prompt: 'In the Parable of the Mustard Seed (Matthew 13), why does Jesus compare the Kingdom of God to a tiny mustard seed?',
        options: [
          'Because even small acts of faith and kindness grow into something big that shelters others',
          'Because the Kingdom of God stays tiny and invisible forever',
          'Because mustard seeds never need sunlight or water',
          'Because only giant trees are welcome in God\'s garden'
        ],
        answerKey: 0,
        hint: 'A tiny seed can grow into a large bush where birds come to build their nests.',
        explanation: 'Small beginnings of faith, prayer, and love grow through God\'s grace into a welcoming Kingdom for the whole world.'
      }
    ]
  },

  'ks1:religious-education-catholic:nativity-and-holy-family': {
    topicId: 'nativity-and-holy-family',
    title: "The Nativity, Holy Family & Belonging to God's Family",
    keyStage: 'Key Stage 1',
    subject: 'Religious Education (Catholic)',
    coreAxiom: 'At the Annunciation, Mary said "Yes" to God\'s messenger Angel Gabriel, and Jesus the Son of God was born in Bethlehem into the Holy Family of Jesus, Mary, and Joseph (CCC 484–534).',
    cognitiveTrap: 'Thinking Christmas is only about presents and snow, rather than celebrating the Incarnation — God becoming a human baby out of love for us.',
    socraticPivot: 'Why did God choose humble shepherds in the fields to be the very first visitors to hear the angels sing about baby Jesus?',
    hook: 'Imagine an angel arriving with the greatest news in history — how did Mary answer God?',
    guidedStep: 'Follow the Gospel story of the Annunciation, the journey of Mary and Joseph to Bethlehem, the visit of the shepherds and Magi, and how Baptism welcomes us into God\'s family.',
    scaffoldHints: {
      level1: 'The Angel Gabriel visited Mary in Nazareth and greeted her: "Hail, full of grace, the Lord is with you!" (Luke 1:28).',
      level2: 'Jesus was born in a humble stable in Bethlehem and laid in a manger, showing that God comes close to the poor and humble.',
      level3: 'At Epiphany, the Wise Men (Magi) followed a bright star and brought gold (for a King), frankincense (for God), and myrrh (healing and sacrifice).'
    },
    questions: [
      {
        id: 'ks1-re-nat-1',
        prompt: 'Which angel brought God\'s special message to Mary in Nazareth at the Annunciation?',
        options: [
          'The Archangel Gabriel',
          'King Herod',
          'A Roman census guard',
          'A shepherd from Bethlehem'
        ],
        answerKey: 0,
        hint: 'We remember his greeting every time we pray the Hail Mary.',
        explanation: 'In Luke 1:26-38, the Archangel Gabriel announced that Mary would become the Mother of Jesus, and Mary faithfully answered "Yes".'
      },
      {
        id: 'ks1-re-nat-2',
        prompt: 'Who are the three members of the Holy Family honoured by the Catholic Church?',
        options: [
          'Jesus, Mary, and Saint Joseph',
          'Peter, James, and John',
          'Noah, Moses, and David',
          'Matthew, Mark, and Luke'
        ],
        answerKey: 0,
        hint: 'Our school patron Saint Joseph was Jesus\'s loving foster-father on Earth!',
        explanation: 'Jesus, His Blessed Mother Mary, and His foster-father Saint Joseph form the Holy Family, a model of faith, love, and care.'
      },
      {
        id: 'ks1-re-nat-3',
        prompt: 'What three symbolic gifts did the Wise Men (Magi) bring to baby Jesus at Epiphany?',
        options: [
          'Gold, frankincense, and myrrh',
          'Bread, fish, and honey',
          'Silver coins, wool, and salt',
          'Olives, grapes, and cedar wood'
        ],
        answerKey: 0,
        hint: 'One gift is for a King, one sweet incense is for God, and one precious oil honours His sacrifice.',
        explanation: 'In Matthew 2:11, the Magi offered gold (Christ\'s kingship), frankincense (His divinity), and myrrh (pointing ahead to His Passion).'
      },
      {
        id: 'ks1-re-nat-4',
        prompt: 'Through which first Sacrament are babies, children, and adults welcomed into God\'s family, the Church?',
        options: [
          'Baptism',
          'Anointing of the Sick',
          'Holy Orders',
          'Matrimony'
        ],
        answerKey: 0,
        hint: 'The priest pours holy water gently over the person\'s head in the name of the Father, Son, and Holy Spirit.',
        explanation: 'Baptism is the first Sacrament of Initiation, welcoming us as beloved children of God into the family of the Church.'
      }
    ]
  }
};
