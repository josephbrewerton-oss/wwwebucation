// src/data/knowledge/ks1.ts
// Lazy-loaded KS1 National Curriculum Knowledge Pack (offline-first)
import type { CurriculumTopicKnowledge } from './types';
import { CATHOLIC_KS1_KNOWLEDGE } from '../catholic/reKs1CurriculumKnowledge';

export const KS1_CURRICULUM_KNOWLEDGE: Record<string, CurriculumTopicKnowledge> = {
  "ks1:science:seasonal-changes": {
    "topicId": "seasonal-changes",
    "title": "Seasonal Changes",
    "keyStage": "Key Stage 1",
    "subject": "Science",
    "coreAxiom": "There are four seasons (Autumn, Winter, Spring, Summer) with distinct daylight hours and weather patterns caused by the Earth orbiting the Sun.",
    "cognitiveTrap": "Believing that seasonal weather changes happen randomly overnight rather than as a continuous cyclical pattern.",
    "socraticPivot": "Why do daylight hours get shorter in Winter and longer in Summer?",
    "hook": "Have you noticed why you wear a warm coat in January but light clothes in July?",
    "guidedStep": "Observe changes in trees, daylight hours, and temperature across the four seasons.",
    "scaffoldHints": {
      "level1": "Think about when leaves turn orange and drop to the ground, versus when flowers bloom in warm sunshine.",
      "level2": "The UK experiences four seasons in order: Spring, Summer, Autumn, and Winter. Days are longest in Summer and shortest in Winter.",
      "level3": "Look at the calendar: December to February is Winter (cold, short days); June to August is Summer (warm, long days)."
    },
    "questions": [
      {
        "id": "ks1-sci-season-1",
        "prompt": "In which season in the UK are the daylight hours shortest and the weather typically coldest?",
        "options": [
          "Winter",
          "Summer",
          "Spring",
          "Autumn"
        ],
        "answerKey": 0,
        "hint": "Think about when it gets dark before 4:30 PM and you need a heavy winter coat.",
        "explanation": "Winter has the shortest daylight hours and coldest temperatures because our hemisphere is tilted away from the Sun."
      },
      {
        "id": "ks1-sci-season-2",
        "prompt": "What happens to deciduous trees during Autumn?",
        "options": [
          "Their leaves change colour and fall off",
          "They grow fresh green leaves",
          "They produce brand new spring blossoms",
          "They freeze and turn to stone"
        ],
        "answerKey": 0,
        "hint": "What happens to the leaves in September and October?",
        "explanation": "In Autumn, deciduous trees prepare for cold weather by shedding their leaves to conserve moisture and energy."
      },
      {
        "id": "ks1-sci-season-3",
        "prompt": "Why do we have more daylight hours to play outside in Summer compared to Winter?",
        "options": [
          "In Summer, the UK is tilted towards the Sun, giving us longer days",
          "The Sun moves much faster across the sky in Summer",
          "Clouds block the Sun completely for the entire Winter",
          "Street lamps make the sky look brighter earlier"
        ],
        "answerKey": 0,
        "hint": "The tilt of Earth means we face the Sun for more hours each day in summer.",
        "explanation": "During summer in the UK, the Northern Hemisphere is tilted towards the Sun, which makes the Sun rise earlier and set later."
      },
      {
        "id": "ks1-sci-season-4",
        "prompt": "What exciting signs of new life do we see during Spring?",
        "options": [
          "Flowers begin to bud, birds build nests, and baby animals are born",
          "Snow covers all fields and trees lose all their leaves",
          "The weather turns freezing cold and days become very short",
          "All plants stop growing and dry up"
        ],
        "answerKey": 0,
        "hint": "Spring is the season between Winter and Summer when the weather gets warmer.",
        "explanation": "In Spring, temperatures rise, daylight increases, seeds germinate, and animals give birth."
      },
      {
        "id": "ks1-sci-season-5",
        "prompt": "What is special about an evergreen tree (like a pine or fir tree) in Winter?",
        "options": [
          "It keeps its green needle-leaves all year round",
          "It sheds all its branches into the mud",
          "It turns bright purple and stops breathing",
          "It melts completely when snow falls"
        ],
        "answerKey": 0,
        "hint": "The name \"ever-green\" gives you a big clue!",
        "explanation": "Evergreen trees have tough, waxy needles that do not fall off in Autumn, staying green throughout Winter."
      },
      {
        "id": "ks1-sci-season-6",
        "prompt": "Which weather tool can a young scientist use to measure how much rain falls in one day?",
        "options": [
          "A rain gauge",
          "A thermometer",
          "A wind vane",
          "A measuring tape"
        ],
        "answerKey": 0,
        "hint": "A container that catches and measures rainwater in millimetres.",
        "explanation": "A rain gauge collects rainwater with marked measurements to show how much rain fell over a period of time."
      }
    ]
  },
  "ks1:science:animals-humans": {
    "topicId": "animals-humans",
    "title": "Animals and Humans",
    "keyStage": "Key Stage 1",
    "subject": "Science",
    "coreAxiom": "Animals, including humans, need water, food, and air to survive and can be grouped as carnivores, herbivores, or omnivores.",
    "cognitiveTrap": "Thinking humans are not animals, or that all animals eat the exact same food.",
    "socraticPivot": "What three things does every animal—including you—need to stay alive?",
    "hook": "If a lion eats only meat, what happens if you try to feed it grass?",
    "guidedStep": "Compare body parts (limbs, senses) and diets of birds, fish, mammals, amphibians, and reptiles.",
    "scaffoldHints": {
      "level1": "Think about your own day: you drink water, breathe fresh air, and eat meals to have energy.",
      "level2": "Herbivores eat plants. Carnivores eat other animals (meat). Omnivores eat both plants and meat.",
      "level3": "A cow eats grass (herbivore). A tiger eats meat (carnivore). A human eats carrots and chicken (omnivore)."
    },
    "questions": [
      {
        "id": "ks1-sci-anim-1",
        "prompt": "What do we call an animal that eats only plants (like grass, leaves, and berries)?",
        "options": [
          "Herbivore",
          "Carnivore",
          "Omnivore",
          "Insectivore"
        ],
        "answerKey": 0,
        "hint": "The word starts with \"Herb\" (think of plants and herbs).",
        "explanation": "Herbivores eat plant material. Carnivores eat meat, and omnivores eat both plants and animals."
      },
      {
        "id": "ks1-sci-anim-2",
        "prompt": "Which of the following do ALL living animals, including humans, need to survive?",
        "options": [
          "Water, food, and air",
          "Shelter, toys, and milk",
          "Sunlight, soil, and fertiliser",
          "Only fruit and warm blankets"
        ],
        "answerKey": 0,
        "hint": "What do you breathe, drink, and eat every single day?",
        "explanation": "All animals need air (oxygen), water, and food (nutrients) to survive and stay healthy."
      },
      {
        "id": "ks1-sci-anim-3",
        "prompt": "Which animal is a carnivore that hunts other animals for meat?",
        "options": [
          "A lion",
          "A sheep",
          "A rabbit",
          "A dairy cow"
        ],
        "answerKey": 0,
        "hint": "Think of an animal that has sharp teeth for eating meat, not flat teeth for chewing grass.",
        "explanation": "Lions are carnivores because their diet consists almost entirely of other animals (meat)."
      },
      {
        "id": "ks1-sci-anim-4",
        "prompt": "What do we call animals like humans and bears that eat BOTH plants and meat?",
        "options": [
          "Omnivores",
          "Carnivores",
          "Herbivores",
          "Vegetarians"
        ],
        "answerKey": 0,
        "hint": "The prefix \"omni-\" means \"all\".",
        "explanation": "Omnivores eat both plant materials (fruits, vegetables) and animal meats."
      },
      {
        "id": "ks1-sci-anim-5",
        "prompt": "Which sense organ allows you to hear music and sounds in your environment?",
        "options": [
          "Ears",
          "Eyes",
          "Nose",
          "Tongue"
        ],
        "answerKey": 0,
        "hint": "You have two on the sides of your head.",
        "explanation": "Our ears are our sense organs for hearing vibrations and sounds."
      },
      {
        "id": "ks1-sci-anim-6",
        "prompt": "Which feature is unique to birds and found on no other animal group?",
        "options": [
          "Feathers",
          "Two eyes",
          "A skeleton of bones",
          "Breathing air"
        ],
        "answerKey": 0,
        "hint": "What covers a bird's wings to help it fly and stay warm?",
        "explanation": "Feathers are unique to birds; reptiles have scales, mammals have hair/fur, and amphibians have moist skin."
      }
    ]
  },
  "ks1:science:materials-properties": {
    "topicId": "materials-properties",
    "title": "Materials and Properties",
    "keyStage": "Key Stage 1",
    "subject": "Science",
    "coreAxiom": "Everyday objects are made from materials chosen for their specific physical properties (e.g. waterproof, flexible, transparent, rigid).",
    "cognitiveTrap": "Confusing the name of the object with the material it is made from (e.g. calling plastic \"spoon\").",
    "socraticPivot": "Why would an umbrella made of paper be a terrible idea?",
    "hook": "Imagine trying to build a window out of solid wood. Why wouldn't that work?",
    "guidedStep": "Test and classify materials as wood, plastic, glass, metal, water, or rock by testing transparency and flexibility.",
    "scaffoldHints": {
      "level1": "If you want to see outside, what material must a window be made of? Clear glass!",
      "level2": "Materials have properties: glass is transparent and brittle; rubber is flexible and waterproof; metal is strong and rigid.",
      "level3": "An umbrella needs to keep water out, so it must be made of a waterproof material like nylon or plastic, not absorbent paper."
    },
    "questions": [
      {
        "id": "ks1-sci-mat-1",
        "prompt": "Why are windows usually made of glass instead of wood?",
        "options": [
          "Glass is transparent so light can pass through",
          "Glass is softer than wood",
          "Wood is completely waterproof",
          "Glass is cheap and flexible"
        ],
        "answerKey": 0,
        "hint": "Think about being able to see through the window.",
        "explanation": "Glass is transparent, which allows daylight into a room while keeping the wind and rain out."
      },
      {
        "id": "ks1-sci-mat-2",
        "prompt": "Which property makes rubber a great material for waterproof rain boots (wellies)?",
        "options": [
          "It is waterproof and flexible",
          "It is transparent and brittle",
          "It absorbs water like a sponge",
          "It is made of heavy metal"
        ],
        "answerKey": 0,
        "hint": "Wellies must keep your feet dry and bend as you walk.",
        "explanation": "Rubber is waterproof (stops water getting through) and flexible (bends comfortably with foot movement)."
      },
      {
        "id": "ks1-sci-mat-3",
        "prompt": "If you spill water on the kitchen floor, which material is best to mop it up because it is absorbent?",
        "options": [
          "A cotton cloth or paper towel",
          "A plastic ruler",
          "A metal baking tray",
          "A sheet of glass"
        ],
        "answerKey": 0,
        "hint": "An absorbent material soaks up liquid rather than letting it run off.",
        "explanation": "Cotton and paper towels are porous and absorbent, soaking up water trapped in their fibres."
      },
      {
        "id": "ks1-sci-mat-4",
        "prompt": "What word describes a material like thick cardboard that blocks all light and cannot be seen through?",
        "options": [
          "Opaque",
          "Transparent",
          "Translucent",
          "Invisible"
        ],
        "answerKey": 0,
        "hint": "Transparent lets light through; what is the opposite word?",
        "explanation": "Opaque materials do not allow light to pass through them, casting a solid shadow behind them."
      },
      {
        "id": "ks1-sci-mat-5",
        "prompt": "Why do cooking saucepans usually have a metal base but a plastic or wooden handle?",
        "options": [
          "Metal conducts heat quickly to cook food, while plastic or wood protects your hands from getting burned",
          "Metal is soft and light, while wood is heavy and metallic",
          "Plastic melts easily into the food to add flavour",
          "Wood conducts heat much faster than copper and iron"
        ],
        "answerKey": 0,
        "hint": "Think about how you pick up the hot pan safely from the cooker.",
        "explanation": "Metal is a thermal conductor that heats food quickly; wood and plastic are thermal insulators that stay cool to touch."
      },
      {
        "id": "ks1-sci-mat-6",
        "prompt": "Which everyday object is made of a flexible, stretchy material?",
        "options": [
          "An elastic rubber band",
          "A ceramic teacup",
          "A brick wall",
          "A glass bottle"
        ],
        "answerKey": 0,
        "hint": "It can be pulled long and snaps back to its original shape.",
        "explanation": "Elastic bands are made of flexible, stretchy rubber that deforms under tension and returns to its shape."
      }
    ]
  },
  "ks1:maths:addition-subtraction-20": {
    "topicId": "addition-subtraction-20",
    "title": "Addition & Subtraction within 20",
    "keyStage": "Key Stage 1",
    "subject": "Mathematics",
    "coreAxiom": "Addition combines groups (commutative: 7 + 5 = 5 + 7); subtraction finds the difference or removes an amount (inverse of addition).",
    "cognitiveTrap": "Counting every single item starting from 1 rather than \"counting on\" from the larger number.",
    "socraticPivot": "If you already have 9 apples, why count from 1 to add 4 more?",
    "hook": "If you have 8 marbles and your friend gives you 5 more, how fast can you count them without starting from 1?",
    "guidedStep": "Use number bonds to 10 (e.g. 8 + 2 = 10, then add 3 = 13) and counting on from the largest number.",
    "scaffoldHints": {
      "level1": "Put the biggest number in your head (like 9), and hold up 4 fingers to count on: 10, 11, 12, 13!",
      "level2": "Bridge through 10: to calculate 8 + 5, split 5 into 2 and 3. 8 + 2 = 10, then 10 + 3 = 13.",
      "level3": "For subtraction like 14 - 6: take away 4 to reach 10, then take away 2 more to reach 8."
    },
    "questions": [
      {
        "id": "ks1-mat-add-1",
        "prompt": "What is 8 + 7?",
        "options": [
          "15",
          "14",
          "16",
          "13"
        ],
        "answerKey": 0,
        "hint": "Bridge through 10: 8 + 2 = 10, then add the remaining 5.",
        "explanation": "8 + 7 = 15. We know 8 + 2 = 10, and 7 is 2 + 5, so 10 + 5 = 15."
      },
      {
        "id": "ks1-mat-add-2",
        "prompt": "If you have 17 counters and take away 9, how many are left?",
        "options": [
          "8",
          "9",
          "7",
          "10"
        ],
        "answerKey": 0,
        "hint": "17 take away 7 is 10. Now take away 2 more.",
        "explanation": "17 - 9 = 8. (17 - 7 = 10, and 10 - 2 = 8)."
      },
      {
        "id": "ks1-mat-add-3",
        "prompt": "What is the double of 6 (6 + 6)?",
        "options": [
          "12",
          "10",
          "14",
          "16"
        ],
        "answerKey": 0,
        "hint": "Count two groups of 6 or count on 6 from 6.",
        "explanation": "Double 6 is 12 (6 + 6 = 12)."
      },
      {
        "id": "ks1-mat-add-4",
        "prompt": "What is the missing number bond to 20 in this calculation: 14 + ___ = 20?",
        "options": [
          "6",
          "5",
          "7",
          "16"
        ],
        "answerKey": 0,
        "hint": "How many ones do you add to 4 to reach 10?",
        "explanation": "14 + 6 = 20. Since 4 + 6 = 10, 14 + 6 = 20."
      },
      {
        "id": "ks1-mat-add-5",
        "prompt": "Leo had 13 shiny stickers. He gave 5 stickers to his sister. How many stickers does Leo have left?",
        "options": [
          "8 stickers",
          "9 stickers",
          "7 stickers",
          "18 stickers"
        ],
        "answerKey": 0,
        "hint": "13 take away 3 is 10, then take away 2 more.",
        "explanation": "13 - 5 = 8. Leo has 8 stickers remaining."
      },
      {
        "id": "ks1-mat-add-6",
        "prompt": "If we know that 9 + 4 = 13, what is 4 + 9 without counting?",
        "options": [
          "13 (Addition is commutative and can be done in any order)",
          "14",
          "9",
          "4"
        ],
        "answerKey": 0,
        "hint": "Addition can be done in any order and gives the exact same total.",
        "explanation": "Addition is commutative: swapping the order of numbers (9 + 4 = 4 + 9 = 13) does not change the sum."
      }
    ]
  },
  "ks1:maths:2d-3d-shapes": {
    "topicId": "2d-3d-shapes",
    "title": "2D & 3D Shapes",
    "keyStage": "Key Stage 1",
    "subject": "Mathematics",
    "coreAxiom": "2D shapes are flat with sides and vertices; 3D shapes are solid with faces, edges, and vertices.",
    "cognitiveTrap": "Calling a 3D sphere a \"circle\" or a 3D cube a \"square\".",
    "socraticPivot": "Can you hold a circle in your hand, or can you only hold a sphere like a ball?",
    "hook": "Look at a cardboard box. Is it flat like a drawing of a square, or can you store items inside it?",
    "guidedStep": "Count vertices (corners), edges/sides, and faces on common 2D and 3D shapes.",
    "scaffoldHints": {
      "level1": "A drawing on paper is flat (2D). A real object you can hold (like a football or dice) is solid (3D).",
      "level2": "A cube has 6 square faces, 12 edges, and 8 vertices. A cylinder has 2 flat circular faces and 1 curved surface.",
      "level3": "A triangle has 3 sides and 3 vertices. A rectangle has 4 straight sides (opposite sides equal) and 4 right angles."
    },
    "questions": [
      {
        "id": "ks1-mat-shape-1",
        "prompt": "How many flat square faces does a cube have?",
        "options": [
          "6",
          "4",
          "8",
          "12"
        ],
        "answerKey": 0,
        "hint": "Think of a 6-sided playing dice.",
        "explanation": "A cube has exactly 6 identical square faces, 12 straight edges, and 8 vertices."
      },
      {
        "id": "ks1-mat-shape-2",
        "prompt": "Which 2D shape has 3 straight sides and 3 corners (vertices)?",
        "options": [
          "Triangle",
          "Square",
          "Pentagon",
          "Circle"
        ],
        "answerKey": 0,
        "hint": "\"Tri\" means three (like a tricycle has 3 wheels).",
        "explanation": "A triangle has 3 straight sides and 3 vertices."
      },
      {
        "id": "ks1-mat-shape-3",
        "prompt": "Which 3D solid shape has 2 flat circular faces and 1 curved surface connecting them (like a baked bean tin)?",
        "options": [
          "Cylinder",
          "Cone",
          "Sphere",
          "Pyramid"
        ],
        "answerKey": 0,
        "hint": "Think of a food tin or toilet roll tube.",
        "explanation": "A cylinder has 2 identical parallel circular flat faces and 1 continuous curved surface."
      },
      {
        "id": "ks1-mat-shape-4",
        "prompt": "Which 2D shape has 4 straight sides that are ALL equal in length and 4 right-angle corners?",
        "options": [
          "Square",
          "Rectangle",
          "Triangle",
          "Hexagon"
        ],
        "answerKey": 0,
        "hint": "All four sides are identical in length.",
        "explanation": "A square is a regular quadrilateral with four equal sides and four right angles (90 degrees)."
      },
      {
        "id": "ks1-mat-shape-5",
        "prompt": "What 3D shape is a football, with 1 continuous curved surface and 0 flat faces or vertices?",
        "options": [
          "Sphere",
          "Cube",
          "Cuboid",
          "Cone"
        ],
        "answerKey": 0,
        "hint": "A completely round 3D ball is called a sphere.",
        "explanation": "A sphere is a perfectly round 3D solid where every point on the surface is an equal distance from the center."
      },
      {
        "id": "ks1-mat-shape-6",
        "prompt": "How many straight sides does a 2D pentagon shape have?",
        "options": [
          "5",
          "6",
          "8",
          "4"
        ],
        "answerKey": 0,
        "hint": "\"Penta\" means five.",
        "explanation": "A pentagon is a 2D polygon with exactly 5 straight sides and 5 vertices."
      }
    ]
  },
  "ks1:maths:place-value-50": {
    "topicId": "place-value-50",
    "title": "Place Value to 50",
    "keyStage": "Key Stage 1",
    "subject": "Mathematics",
    "coreAxiom": "Two-digit numbers up to 50 are composed of tens and ones (e.g. 43 is 4 tens and 3 ones, which equals 40 + 3). The position of each digit determines its value.",
    "cognitiveTrap": "Reversing digits (writing 34 for 43) or thinking the 4 in 43 just means 4 counters instead of 4 bundles of 10.",
    "socraticPivot": "If you have 4 packs of 10 pencils and 3 single pencils, how many pencils do you have in total?",
    "hook": "If you swap the digits in 14, you get 41! How does changing the place change the whole amount?",
    "guidedStep": "1. Count the tens (groups of 10). 2. Count the leftover ones. 3. Combine: Tens + Ones.",
    "scaffoldHints": {
      "level1": "In a 2-digit number, the left digit tells you how many TENS (10, 20, 30, 40) and the right digit tells you how many ONES.",
      "level2": "Dienes blocks: 1 tall stick = 1 ten (10). 1 little cube = 1 one.",
      "level3": "3 tens and 7 ones = 30 + 7 = 37."
    },
    "questions": [
      {
        "id": "ks1-mat-pv-1",
        "prompt": "What is the value of the digit 4 in the number 47?",
        "options": [
          "4 tens (40)",
          "4 ones (4)",
          "7 tens (70)",
          "400"
        ],
        "answerKey": 0,
        "hint": "The 4 is in the tens column: 4 tens = 40.",
        "explanation": "In 47, the 4 is in the tens place, representing 4 tens (40), and 7 is in the ones place."
      },
      {
        "id": "ks1-mat-pv-2",
        "prompt": "Which number is partitioned into 3 tens and 6 ones?",
        "options": [
          "36",
          "63",
          "306",
          "9"
        ],
        "answerKey": 0,
        "hint": "3 tens = 30. 30 + 6 = 36.",
        "explanation": "3 tens (30) plus 6 ones (6) equals 36."
      },
      {
        "id": "ks1-mat-pv-3",
        "prompt": "Which number is 1 more than 29?",
        "options": [
          "30",
          "28",
          "39",
          "20"
        ],
        "answerKey": 0,
        "hint": "When you have 9 ones and add 1 more one, you make a brand new ten!",
        "explanation": "Adding 1 to 29 gives 30 (2 tens and 10 ones regroup to 3 tens)."
      },
      {
        "id": "ks1-mat-pv-4",
        "prompt": "Which comparison symbol correctly completes this statement: 42 ___ 24?",
        "options": [
          "> (greater than)",
          "< (less than)",
          "= (equal to)",
          "+ (plus)"
        ],
        "answerKey": 0,
        "hint": "42 has 4 tens, while 24 only has 2 tens.",
        "explanation": "42 has 4 tens (40), which is greater than 24, which only has 2 tens (20). So 42 > 24."
      },
      {
        "id": "ks1-mat-pv-5",
        "prompt": "How many tens and how many ones are in the number 50?",
        "options": [
          "5 tens and 0 ones",
          "0 tens and 5 ones",
          "50 tens and 0 ones",
          "5 ones and 5 tens"
        ],
        "answerKey": 0,
        "hint": "Look at the digit in the tens position (5) and ones position (0).",
        "explanation": "50 is composed of exactly 5 tens (5 × 10 = 50) and 0 ones."
      },
      {
        "id": "ks1-mat-pv-6",
        "prompt": "Which two-digit number is formed by 2 tens and 9 ones?",
        "options": [
          "29",
          "92",
          "209",
          "11"
        ],
        "answerKey": 0,
        "hint": "2 tens = 20, plus 9 ones = 29.",
        "explanation": "2 tens (20) and 9 ones (9) combine to make 29."
      }
    ]
  },
  "ks1:english:capital-letters-stops": {
    "topicId": "capital-letters-stops",
    "title": "Capital Letters & Full Stops",
    "keyStage": "Key Stage 1",
    "subject": "English",
    "coreAxiom": "Every complete sentence starts with a capital letter, expresses a whole thought, and ends with a punctuation mark (full stop, question mark, or exclamation mark).",
    "cognitiveTrap": "Putting capital letters in the middle of words, or forgetting full stops between distinct ideas.",
    "socraticPivot": "How does a reader know where one idea stops and the next one starts?",
    "hook": "What would happen if all the words in a book ran together without any stops?",
    "guidedStep": "Identify sentence boundaries and apply capital letters for sentence starts, \"I\", and proper nouns.",
    "scaffoldHints": {
      "level1": "A sentence is like a train: the capital letter is the engine at the front, and the full stop is the red light at the end.",
      "level2": "Capital letters are used for: 1) The first word in every sentence; 2) The pronoun \"I\"; 3) Names of people and places (proper nouns).",
      "level3": "Check: Does your sentence start with a capital? Does it make sense on its own? Does it end with a full stop?"
    },
    "questions": [
      {
        "id": "ks1-eng-punc-1",
        "prompt": "Which sentence is punctuated correctly with a capital letter and full stop?",
        "options": [
          "The dog ran across the sunny garden.",
          "the dog ran across the sunny garden.",
          "The dog ran across the sunny garden",
          "The Dog Ran Across The Sunny Garden."
        ],
        "answerKey": 0,
        "hint": "Check the first letter (capital) and the last mark (full stop), without random capitals in the middle.",
        "explanation": "Sentences must start with a single capital letter (\"The\") and end with a full stop, keeping regular nouns in lowercase."
      },
      {
        "id": "ks1-eng-punc-2",
        "prompt": "Which sentence correctly capitalises the name of a person?",
        "options": [
          "My best friend in class is Jack.",
          "My best friend in class is jack.",
          "my best friend in class is Jack",
          "My Best Friend In Class Is jack."
        ],
        "answerKey": 0,
        "hint": "Proper names of people always begin with a capital letter.",
        "explanation": "People's names are proper nouns and must always begin with a capital letter (Jack)."
      },
      {
        "id": "ks1-eng-punc-3",
        "prompt": "Which word in this sentence is missing a required capital letter: \"yesterday, my sister and i went to the park.\"",
        "options": [
          "Both the first word \"yesterday\" and the personal pronoun \"i\"",
          "Only the word \"park\"",
          "Only the word \"sister\"",
          "None of the words need a capital"
        ],
        "answerKey": 0,
        "hint": "Sentences must start with a capital, and the word \"I\" is always capitalized when referring to yourself.",
        "explanation": "The sentence must begin with a capital \"Yesterday\" and the pronoun \"I\" must always be written with a capital letter."
      },
      {
        "id": "ks1-eng-punc-4",
        "prompt": "Which punctuation mark should replace the star at the end of this sentence: \"Where did you put your school jumper *\"",
        "options": [
          "A question mark (?)",
          "A full stop (.)",
          "A comma (,)",
          "An exclamation mark (!)"
        ],
        "answerKey": 0,
        "hint": "The sentence asks for information and starts with \"Where\".",
        "explanation": "Sentences that ask an inquiry or question require a question mark (?) at the end."
      },
      {
        "id": "ks1-eng-punc-5",
        "prompt": "Which day of the week is written with correct capitalisation?",
        "options": [
          "Friday",
          "friday",
          "FRiDAy",
          "fRiday"
        ],
        "answerKey": 0,
        "hint": "Days of the week are proper nouns.",
        "explanation": "All seven days of the week (Monday, Tuesday, etc.) must begin with a capital letter."
      },
      {
        "id": "ks1-eng-punc-6",
        "prompt": "Which sentence correctly uses an exclamation mark to show strong surprise or urgency?",
        "options": [
          "Look out, the ball is coming right at you!",
          "look out the ball is coming right at you?",
          "Look out the ball is coming right at you.",
          "Look Out The Ball Is Coming Right At You?"
        ],
        "answerKey": 0,
        "hint": "Exclamation marks are used for shouting, sudden alarms, or great excitement.",
        "explanation": "An exclamation mark (!) expresses sudden emotion, warning, or excitement."
      }
    ]
  },
  "ks1:history:living-memory": {
    "topicId": "living-memory",
    "title": "Changes Within Living Memory",
    "keyStage": "Key Stage 1",
    "subject": "History",
    "coreAxiom": "Living memory refers to events remembered by people alive today (e.g. grandparents, parents), contrasting with times before anyone alive was born.",
    "cognitiveTrap": "Believing everything in the past was in black-and-white, or confusing 50 years ago with the time of castles and dinosaurs.",
    "socraticPivot": "How can we find out what childhood was like for people alive today compared to people who lived hundreds of years ago?",
    "hook": "Did you know your grandparents didn't have smartphones, the internet, or streaming video when they were your age?",
    "guidedStep": "Compare everyday household objects, toys, and communication methods from the 1960s-1980s with today.",
    "scaffoldHints": {
      "level1": "Think about people you can talk to directly: grandparents, older neighbours, or parents.",
      "level2": "Living memory means someone alive today was there to witness it firsthand.",
      "level3": "A wooden spinning top or dial telephone belongs to living memory; a medieval knight does not."
    },
    "questions": [
      {
        "id": "ks1-hist-mem-1",
        "prompt": "What does the phrase \"within living memory\" mean in history?",
        "options": [
          "Events remembered by people who are still alive today",
          "Things that happened thousands of years ago in ancient times",
          "Stories made up in storybooks and fairy tales",
          "Events that only happen inside a person's dreams"
        ],
        "answerKey": 0,
        "hint": "Think about stories an older family member can tell you from their own childhood.",
        "explanation": "Living memory covers the past ~80-100 years because there are people alive today who personally experienced those events."
      },
      {
        "id": "ks1-hist-mem-2",
        "prompt": "Which of these communication devices was commonly used in homes before mobile phones existed?",
        "options": [
          "A landline telephone with a rotary dial and cord",
          "A smartphone with touchscreen apps",
          "A tablet computer with wireless internet",
          "A smartwatch with voice assistant"
        ],
        "answerKey": 0,
        "hint": "It had a round wheel with numbers that you turned with your finger.",
        "explanation": "Before mobile phones, families had landline rotary dial phones connected to the wall with a curly cord."
      },
      {
        "id": "ks1-hist-mem-3",
        "prompt": "How did people commonly listen to music at home in the 1970s and 1980s before internet streaming existed?",
        "options": [
          "On vinyl record players and cassette tape decks",
          "By streaming on wireless earbuds connected to the cloud",
          "Through digital satellite holograms in the living room",
          "Music could only be heard in outdoor football stadiums"
        ],
        "answerKey": 0,
        "hint": "Music was stored physically on spinning plastic discs or magnetic tape.",
        "explanation": "Before digital MP3s and streaming, people purchased physical vinyl LP records and cassette tapes to play on home stereos."
      },
      {
        "id": "ks1-hist-mem-4",
        "prompt": "How did schoolchildren find facts for a school project before internet search engines were created?",
        "options": [
          "By reading printed encyclopedia books and non-fiction library books",
          "By asking artificial intelligence chatbots on tablets",
          "By downloading files from classroom satellites",
          "School projects did not exist before computers"
        ],
        "answerKey": 0,
        "hint": "Big hardback books filled with facts in alphabetical order.",
        "explanation": "Children and adults looked up information in multi-volume printed encyclopedias and library reference collections."
      },
      {
        "id": "ks1-hist-mem-5",
        "prompt": "Which of these major historical events took place WITHIN living memory?",
        "options": [
          "The Apollo 11 Moon Landing in 1969",
          "The Building of the Great Pyramid of Giza",
          "The Battle of Hastings in 1066",
          "The extinction of the dinosaurs"
        ],
        "answerKey": 0,
        "hint": "There are millions of grandparents and parents alive today who watched it live on television.",
        "explanation": "The 1969 Moon Landing occurred within living memory; many people alive today remember watching it on black-and-white TVs."
      },
      {
        "id": "ks1-hist-mem-6",
        "prompt": "Why do historians interview older people to record \"oral history\"?",
        "options": [
          "To hear firsthand memories of what daily life, work, and school were like in the past",
          "Because older people know how to build medieval castles",
          "To test if older people can remember poetry",
          "Because books are no longer allowed in museums"
        ],
        "answerKey": 0,
        "hint": "Hearing real stories directly from people who lived through the event.",
        "explanation": "Oral history captures living memories, giving personal and emotional insight into how everyday life changed over recent decades."
      }
    ]
  },
  "ks1:history:historical-figures": {
    "topicId": "historical-figures",
    "title": "Significant Historical Figures",
    "keyStage": "Key Stage 1",
    "subject": "History",
    "coreAxiom": "Significant historical figures (such as Florence Nightingale, Mary Seacole, and Neil Armstrong) made lasting contributions that changed society or human knowledge.",
    "cognitiveTrap": "Thinking significant figures only worked alone, or confusing who did what.",
    "socraticPivot": "Why do we remember nurses like Florence Nightingale and Mary Seacole more than 150 years later?",
    "hook": "Imagine going to a hospital where doctors didn't wash hands and beds had dirty sheets. Who changed that forever?",
    "guidedStep": "Identify key contributions of historical changemakers and analyze how hospitals and space exploration improved.",
    "scaffoldHints": {
      "level1": "Florence Nightingale carried a lamp at night to care for wounded soldiers in the Crimean War.",
      "level2": "Mary Seacole was a British-Jamaican nurse who set up the British Hotel to treat sick and wounded soldiers.",
      "level3": "Their work established modern, clean nursing standards and hygiene in hospitals."
    },
    "questions": [
      {
        "id": "ks1-hist-fig-1",
        "prompt": "Why is Florence Nightingale remembered as a significant historical figure?",
        "options": [
          "She reformed hospital hygiene and established modern professional nursing",
          "She was the first queen to rule England",
          "She invented the electric light bulb",
          "She discovered the laws of gravity"
        ],
        "answerKey": 0,
        "hint": "She was called \"The Lady with the Lamp\" and cleaned dirty military hospitals.",
        "explanation": "Florence Nightingale showed that clean water, fresh air, healthy food, and handwashing saved soldiers' lives, creating modern nursing."
      },
      {
        "id": "ks1-hist-fig-2",
        "prompt": "Who was Mary Seacole, and what courageous work did she do?",
        "options": [
          "A British-Jamaican nurse who travelled to Crimea to nurse sick and wounded soldiers",
          "The first female astronaut to orbit the Earth",
          "A Victorian railway engineer who built bridges",
          "An ancient Roman explorer who mapped Britain"
        ],
        "answerKey": 0,
        "hint": "She used herbal remedies and her own funds to help soldiers during the Crimean War.",
        "explanation": "Mary Seacole showed immense courage and compassion caring for wounded soldiers in the Crimean War."
      },
      {
        "id": "ks1-hist-fig-3",
        "prompt": "What famous nickname was given to Florence Nightingale by the wounded soldiers in the Crimean military hospital?",
        "options": [
          "\"The Lady with the Lamp\"",
          "\"The Queen of the Battlefield\"",
          "\"The Red Cross Angel\"",
          "\"The Iron Duchess\""
        ],
        "answerKey": 0,
        "hint": "She carried a lamp down the dark hallways at night to comfort patients.",
        "explanation": "Soldiers called her \"The Lady with the Lamp\" because she patrolled the hospital wards at night making sure every wounded man was attended to."
      },
      {
        "id": "ks1-hist-fig-4",
        "prompt": "Who was Neil Armstrong and why is he famous in world history?",
        "options": [
          "He was the first human being to walk on the surface of the Moon in 1969",
          "He discovered the continent of Australia",
          "He invented the steam train engine",
          "He wrote the English dictionary"
        ],
        "answerKey": 0,
        "hint": "Commander of the Apollo 11 space mission.",
        "explanation": "On July 20, 1969, American astronaut Neil Armstrong stepped off the Apollo 11 lunar module onto the Moon."
      },
      {
        "id": "ks1-hist-fig-5",
        "prompt": "What memorable words did Neil Armstrong say as his boot first touched lunar dust?",
        "options": [
          "\"That's one small step for man, one giant leap for mankind\"",
          "\"Good luck to all the stars in heaven\"",
          "\"The earth is flat and very bright\"",
          "\"We have arrived at the final frontier\""
        ],
        "answerKey": 0,
        "hint": "One small step for a person, but a huge leap for all humanity.",
        "explanation": "Armstrong's immortal phrase captured how a single physical step represented centuries of human scientific and technological achievement."
      },
      {
        "id": "ks1-hist-fig-6",
        "prompt": "What did Mary Seacole build in the Crimea to provide shelter, hot meals, and care for soldiers?",
        "options": [
          "The British Hotel",
          "St Thomas's Hospital",
          "The Royal Observatory",
          "A military fortress"
        ],
        "answerKey": 0,
        "hint": "She named it after Britain and ran it using her own funds.",
        "explanation": "Mary Seacole funded and built the \"British Hotel\" near Balaclava to serve nourishing food and care for convalescing troops."
      }
    ]
  },
  "ks1:geography:local-area": {
    "topicId": "local-area",
    "title": "Our Local Area",
    "keyStage": "Key Stage 1",
    "subject": "Geography",
    "coreAxiom": "A local area contains both human features (built by people, e.g. roads, houses, shops) and physical features (formed by nature, e.g. rivers, hills, trees).",
    "cognitiveTrap": "Classifying a park as entirely natural when humans designed the paths and planted the lawn.",
    "socraticPivot": "Look around your school: which features were made by people, and which were created by nature?",
    "hook": "If humans disappeared for 100 years, which parts of your town would survive and which would return to nature?",
    "guidedStep": "Sort local features into \"Human Features\" and \"Physical Features\" using simple map keys and directional compass points.",
    "scaffoldHints": {
      "level1": "Human features = built by people (school, road, bridge).",
      "level2": "Physical features = created by nature (hill, river, woodland, beach).",
      "level3": "A park has physical grass and trees, but paths, benches, and fences are human features."
    },
    "questions": [
      {
        "id": "ks1-geo-loc-1",
        "prompt": "Which of the following is a HUMAN geographical feature in a local area?",
        "options": [
          "A zebra crossing on a paved street",
          "A natural meandering river",
          "A rocky natural cliff",
          "A steep green hill formed by glaciers"
        ],
        "answerKey": 0,
        "hint": "Which of these was constructed and built by workers?",
        "explanation": "Human features are built by people to help us live, travel, and work (like roads, zebra crossings, houses, and schools)."
      },
      {
        "id": "ks1-geo-loc-2",
        "prompt": "Which of the following is a PHYSICAL geographical feature?",
        "options": [
          "A flowing freshwater river",
          "A brick primary school building",
          "A post office and supermarket",
          "A railway station platform"
        ],
        "answerKey": 0,
        "hint": "It formed naturally on the Earth without people building it.",
        "explanation": "Rivers, oceans, mountains, and forests are physical features created by natural processes of the Earth."
      },
      {
        "id": "ks1-geo-loc-3",
        "prompt": "What does a map KEY (or legend) show on a local street map?",
        "options": [
          "What the symbols, colours, and shapes on the map represent",
          "The key that unlocks the school front door",
          "The names of all the car drivers in the town",
          "The weather forecast for tomorrow afternoon"
        ],
        "answerKey": 0,
        "hint": "It unlocks the meaning of symbols like a cross for church or blue line for river.",
        "explanation": "A map key explains what each symbol, line, and shading means so the reader can understand the map."
      },
      {
        "id": "ks1-geo-loc-4",
        "prompt": "Which compass direction points towards the bottom of a standard map when North is at the top?",
        "options": [
          "South",
          "East",
          "West",
          "North-East"
        ],
        "answerKey": 0,
        "hint": "Remember the four cardinal directions: North (top), South (bottom), East (right), West (left).",
        "explanation": "On standard maps with North pointing upwards, South is directly opposite pointing downwards."
      },
      {
        "id": "ks1-geo-loc-5",
        "prompt": "Is a man-made canal with brick towpaths and water locks classified as a human or physical feature?",
        "options": [
          "A human feature, because it was dug and constructed by human engineers",
          "A physical feature, because it contains water and ducks",
          "Neither, it is an astronomical feature",
          "Both, but it turns into a physical feature when it rains"
        ],
        "answerKey": 0,
        "hint": "Even though it holds water, workers dug the channel with shovels and machines.",
        "explanation": "Because humans planned, dug, and constructed canals to transport goods, canals are human features."
      },
      {
        "id": "ks1-geo-loc-6",
        "prompt": "What kind of view does an aerial map (bird's-eye view) show of a school playground?",
        "options": [
          "Looking straight down from high up in the sky",
          "Looking through a window from inside the classroom",
          "Looking up from underneath the playground tarmac",
          "A side view of the school roof"
        ],
        "answerKey": 0,
        "hint": "Imagine being a bird or drone looking directly down towards the ground.",
        "explanation": "An aerial or bird's-eye plan view shows ground features viewed from directly above."
      }
    ]
  },
  "ks1:english:phonics-simple-sentences": {
    "topicId": "phonics-simple-sentences",
    "title": "Phonics & Simple Sentences",
    "keyStage": "Key Stage 1",
    "subject": "English",
    "coreAxiom": "A complete simple sentence contains a subject and a verb, expresses a complete thought, and begins with a capital letter and ends with punctuation.",
    "cognitiveTrap": "Treating a random group of words or an incomplete clause without a verb as a sentence.",
    "socraticPivot": "What makes \"The dog barked\" a complete sentence, but \"The big brown dog\" incomplete?",
    "hook": "Can you spot which word is missing to make this group of words make complete sense?",
    "guidedStep": "Check each sentence for: 1. Capital letter, 2. Subject, 3. Doing word (verb), 4. Full stop.",
    "scaffoldHints": {
      "level1": "Every sentence needs someone or something (the subject) doing an action (the verb).",
      "level2": "If there is no action word, the thought is not finished.",
      "level3": "\"The cat\" = who. \"slept in the sun\" = action. Together: \"The cat slept in the sun.\""
    },
    "questions": [
      {
        "id": "ks1-eng-pho-1",
        "prompt": "Which of these is a complete, correctly punctuated simple sentence?",
        "options": [
          "The children played in the park.",
          "in the green park under the trees",
          "Running quickly to the big yellow bus",
          "the tall teacher and the happy pupils"
        ],
        "answerKey": 0,
        "hint": "Look for the option that has a capital letter, an action verb, and a full stop.",
        "explanation": "\"The children played in the park.\" is complete because it has a subject (the children), a verb (played), and proper punctuation."
      },
      {
        "id": "ks1-eng-pho-2",
        "prompt": "Every complete written sentence must always start with which kind of letter?",
        "options": [
          "A capital letter",
          "A lowercase letter",
          "An italic number",
          "A punctuation symbol"
        ],
        "answerKey": 0,
        "hint": "A large uppercase letter to mark the beginning of a new idea.",
        "explanation": "Sentences in English always begin with an uppercase capital letter."
      },
      {
        "id": "ks1-eng-pho-3",
        "prompt": "Which punctuation mark belongs at the end of a sentence that asks a question, like \"Where did the kitten hide\"?",
        "options": [
          "A question mark (?)",
          "A full stop (.)",
          "A comma (,)",
          "An apostrophe (')"
        ],
        "answerKey": 0,
        "hint": "Used when someone is asking for an answer.",
        "explanation": "Interrogative sentences (questions) must conclude with a question mark (?)."
      },
      {
        "id": "ks1-eng-pho-4",
        "prompt": "Which word in this sentence is the action verb: \"The playful puppy jumped over the puddle\"?",
        "options": [
          "jumped",
          "puppy",
          "playful",
          "puddle"
        ],
        "answerKey": 0,
        "hint": "The doing word that tells what the puppy did.",
        "explanation": "\"Jumped\" is the verb because it describes the action performed by the puppy."
      },
      {
        "id": "ks1-eng-pho-5",
        "prompt": "In phonics, what sound does the consonant digraph \"sh\" make in words like \"ship\", \"fish\", and \"shop\"?",
        "options": [
          "A quiet /sh/ sound like asking someone to be quiet",
          "A hard /ch/ sound like a train chugging",
          "A buzzing /zz/ sound like a bumblebee",
          "A clicking /k/ sound"
        ],
        "answerKey": 0,
        "hint": "Two letters \"s\" and \"h\" joining together to make one soft unvoiced sound.",
        "explanation": "The digraph \"sh\" represents the unvoiced postalveolar fricative /ʃ/ sound as in \"ship\" and \"brush\"."
      },
      {
        "id": "ks1-eng-pho-6",
        "prompt": "Which punctuation mark should end a sentence expressing sudden excitement or urgency, such as \"Watch out for that car!\"?",
        "options": [
          "An exclamation mark (!)",
          "A full stop (.)",
          "A question mark (?)",
          "A colon (:)"
        ],
        "answerKey": 0,
        "hint": "A line with a dot underneath used for strong feeling or warnings.",
        "explanation": "Exclamation marks (!) are used to show heightened emotion, alarm, excitement, or a strong command."
      }
    ]
  },
  "ks1:english:story-sequencing": {
    "topicId": "story-sequencing",
    "title": "Story Sequencing",
    "keyStage": "Key Stage 1",
    "subject": "English",
    "coreAxiom": "Stories have a beginning, a middle, and an end, ordered logically using chronological time connectives (First, Next, Then, After that, Finally).",
    "cognitiveTrap": "Telling events out of chronological order or jumping straight to the resolution without explaining the problem.",
    "socraticPivot": "Why would a fairy tale make no sense if the prince and princess married before they even met each other?",
    "hook": "Can you eat a banana before you peel it? Stories have a natural recipe order too!",
    "guidedStep": "1. Beginning (Introduce characters and setting). 2. Middle (A problem or exciting event happens). 3. End (The problem is solved).",
    "scaffoldHints": {
      "level1": "Chronological words: First..., Next..., Then..., Finally...",
      "level2": "Every good story has 3 parts: Beginning, Middle (the problem), and End (the solution).",
      "level3": "Look for sequence clues: \"Once upon a time\" is at the start; \"Happily ever after\" is at the end."
    },
    "questions": [
      {
        "id": "ks1-eng-seq-1",
        "prompt": "Which time connective word should you use at the very START of retelling a story?",
        "options": [
          "First",
          "Finally",
          "Suddenly",
          "After that"
        ],
        "answerKey": 0,
        "hint": "Which word means event number 1?",
        "explanation": "\"First\" introduces the opening event in a sequence. \"Finally\" is saved for the end."
      },
      {
        "id": "ks1-eng-seq-2",
        "prompt": "Which word is best used to signal the final event at the very END of a story sequence?",
        "options": [
          "Finally",
          "Initially",
          "Meanwhile",
          "First of all"
        ],
        "answerKey": 0,
        "hint": "Think of the word that means the very last stage.",
        "explanation": "\"Finally\" indicates the conclusion or final event of a chronological narrative."
      },
      {
        "id": "ks1-eng-seq-3",
        "prompt": "Look at these three story events: [1] The boy found a lost puppy. [2] The boy walked to school. [3] The puppy was reunited with its owner. What is the correct chronological order?",
        "options": [
          "2, 1, 3 (Walking to school -> finding the puppy -> reuniting with owner)",
          "3, 2, 1 (Reunited -> walking -> finding)",
          "1, 3, 2 (Finding -> reuniting -> walking)",
          "3, 1, 2 (Reunited -> finding -> walking)"
        ],
        "answerKey": 0,
        "hint": "The character must be out walking before finding the puppy, and must find it before returning it to its owner.",
        "explanation": "The logical narrative sequence begins with the character setting out, discovering the problem, and then resolving it."
      },
      {
        "id": "ks1-eng-seq-4",
        "prompt": "What important story part usually happens in the MIDDLE of a narrative?",
        "options": [
          "A problem, complication, or unexpected challenge for the main character",
          "The character going to sleep happily ever after",
          "The title page and author biography",
          "The glossary of hard words"
        ],
        "answerKey": 0,
        "hint": "The beginning introduces characters; the middle introduces tension or a problem.",
        "explanation": "The middle of a story typically contains the problem, adventure, or conflict that tests the characters before the ending."
      },
      {
        "id": "ks1-eng-seq-5",
        "prompt": "Which sentence starter is traditional for the BEGINNING of a classic fairy tale?",
        "options": [
          "\"Once upon a time in a faraway kingdom...\"",
          "\"And so they lived happily ever after.\"",
          "\"In conclusion, the experiment was a success.\"",
          "\"Finally, the castle gates were locked forever.\""
        ],
        "answerKey": 0,
        "hint": "This famous four-word phrase opens stories like Cinderella and Sleeping Beauty.",
        "explanation": "\"Once upon a time...\" is the classic opening formula introducing setting and characters in traditional tales."
      },
      {
        "id": "ks1-eng-seq-6",
        "prompt": "Which time connective shows that an exciting or unexpected event happened suddenly in the middle of a story?",
        "options": [
          "Suddenly",
          "In conclusion",
          "At the very end",
          "Hours beforehand"
        ],
        "answerKey": 0,
        "hint": "This word starts with \"Sudden-\" and creates instant surprise.",
        "explanation": "\"Suddenly\" is used by writers to introduce an unexpected twist or fast event, creating drama in the narrative."
      }
    ]
  },
  "ks1:geography:weather-patterns": {
    "topicId": "weather-patterns",
    "title": "The Four Seasons & Weather Patterns",
    "keyStage": "Key Stage 1",
    "subject": "Geography",
    "coreAxiom": "In the UK, weather patterns cycle through four seasons. Temperature, precipitation (rain, snow), wind speed, and daylight change predictably across Autumn, Winter, Spring, and Summer.",
    "cognitiveTrap": "Confusing \"weather\" (what is happening outside today) with \"climate\" or thinking hot weather only happens because of the Sun being closer.",
    "socraticPivot": "Why do we see frost and snow in December and January, but warm sunshine and long daylight hours in June and July?",
    "hook": "Why do swallows migrate south for the winter, and why do trees shed their leaves before the frost?",
    "guidedStep": "Record daily weather using symbols (sun, rain clouds, snowflakes) and track how day length changes across the year.",
    "scaffoldHints": {
      "level1": "Winter is cold and dark with short days. Summer is warm and bright with long days.",
      "level2": "Spring brings new buds, blooming flowers, and baby animals. Autumn brings falling leaves and cooler winds.",
      "level3": "A thermometer measures temperature in degrees Celsius (°C); a rain gauge measures rainfall."
    },
    "questions": [
      {
        "id": "ks1-geo-weath-1",
        "prompt": "In the United Kingdom, during which season do days have the FEWEST hours of daylight and the coldest temperatures?",
        "options": [
          "Winter",
          "Summer",
          "Spring",
          "Autumn"
        ],
        "answerKey": 0,
        "hint": "Think of the season with Christmas, frost, and dark afternoons by 4:00 PM.",
        "explanation": "Winter has the shortest daylight hours and the coldest temperatures in the UK."
      },
      {
        "id": "ks1-geo-weath-2",
        "prompt": "During which season do deciduous trees change colour to red and gold and shed their leaves to prepare for cold weather?",
        "options": [
          "Autumn",
          "Spring",
          "Summer",
          "Winter"
        ],
        "answerKey": 0,
        "hint": "This season happens in September, October, and November as days turn crisper.",
        "explanation": "In Autumn, falling temperatures trigger deciduous trees to stop chlorophyll production and drop their leaves."
      },
      {
        "id": "ks1-geo-weath-3",
        "prompt": "Which season follows winter, bringing warmer sunshine, blooming daffodils, and newborn lambs?",
        "options": [
          "Spring",
          "Autumn",
          "Summer",
          "Winter"
        ],
        "answerKey": 0,
        "hint": "This season occurs in March, April, and May as nature wakes up.",
        "explanation": "Spring is the season of renewal, warmer temperatures, budding flowers, and lengthening daylight."
      },
      {
        "id": "ks1-geo-weath-4",
        "prompt": "Which weather instrument is used by meteorologists to measure how hot or cold the air is in degrees Celsius (°C)?",
        "options": [
          "Thermometer",
          "Rain gauge",
          "Wind vane",
          "Barometer"
        ],
        "answerKey": 0,
        "hint": "The prefix \"thermo-\" refers to heat.",
        "explanation": "A thermometer measures temperature in degrees Celsius (°C) or Fahrenheit (°F)."
      },
      {
        "id": "ks1-geo-weath-5",
        "prompt": "What type of weather occurs when tiny droplets of water freeze into delicate ice crystals high in cold winter clouds and drift gently down?",
        "options": [
          "Snow",
          "Hailstones",
          "Dew",
          "Fog"
        ],
        "answerKey": 0,
        "hint": "Children love using this frozen white precipitation to build winter figures.",
        "explanation": "Snow forms when temperatures in the atmosphere fall below freezing (0°C), allowing water vapour to turn into ice crystal flakes."
      },
      {
        "id": "ks1-geo-weath-6",
        "prompt": "Which weather condition occurs when warm, moist air cools rapidly near the ground, creating a thick blanket of tiny water droplets that makes it difficult to see ahead?",
        "options": [
          "Fog / Mist",
          "Thunderstorm",
          "Heatwave",
          "Blizzard"
        ],
        "answerKey": 0,
        "hint": "Drivers have to turn on special low yellow lights to see through it.",
        "explanation": "Fog is essentially a cloud touching the ground, formed when moisture condenses into suspended water droplets in cold ground air."
      }
    ]
  },
  ...CATHOLIC_KS1_KNOWLEDGE
};
