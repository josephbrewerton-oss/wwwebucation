// src/data/knowledge/ks2.ts
// Lazy-loaded KS2 National Curriculum Knowledge Pack (offline-first)
import type { CurriculumTopicKnowledge } from './types';
import { CATHOLIC_KS2_KNOWLEDGE } from '../catholic/reCurriculumKnowledge';
import { CATHOLIC_KS2_DIALOGUE_SCRIPTURE_KNOWLEDGE } from '../catholic/reDialogueScriptureKnowledge';

export const KS2_CURRICULUM_KNOWLEDGE: Record<string, CurriculumTopicKnowledge> = {
  "ks2:maths:fractions-decimals": {
    "topicId": "fractions-decimals",
    "title": "Fractions and Decimals",
    "keyStage": "Key Stage 2",
    "subject": "Mathematics",
    "coreAxiom": "Fractions and decimals represent parts of a whole. A fraction a/b denotes \"a parts out of b equal parts\". To add or subtract fractions with different denominators, you must convert them to equivalent fractions with a common denominator. Decimals express fractions with powers of ten (tenths, hundredths, thousandths).",
    "cognitiveTrap": "Adding both numerators and denominators straight across (e.g. 1/3 + 1/4 = 2/7), or assuming a longer decimal is always larger (e.g. thinking 0.125 > 0.5).",
    "socraticPivot": "If you have half a pizza and another quarter of a pizza, why do you have 3/4 of a pizza and NOT 2/6?",
    "hook": "If you split a chocolate bar into 4 pieces and eat 1 piece, what fraction did you eat, and how is that written on a price tag as a decimal?",
    "guidedStep": "1. Find the Lowest Common Multiple (LCM) of denominators. 2. Scale numerators. 3. Add or subtract numerators only; keep the common denominator.",
    "scaffoldHints": {
      "level1": "Never add denominators together! 1/5 + 2/5 = 3/5, not 3/10.",
      "level2": "To add 1/2 + 1/4: convert 1/2 to 2/4. Now 2/4 + 1/4 = 3/4.",
      "level3": "Common decimal equivalents: 1/2 = 0.5, 1/4 = 0.25, 3/4 = 0.75, 1/10 = 0.1."
    },
    "questions": [
      {
        "id": "ks2-mat-frac-1",
        "prompt": "Calculate: 1/4 + 2/4 = ?",
        "options": [
          "3/4",
          "3/8",
          "2/4",
          "1/2"
        ],
        "answerKey": 0,
        "hint": "Denominators are already identical (4): add the numerators 1 + 2.",
        "explanation": "When denominators are equal, add the numerators: 1/4 + 2/4 = 3/4."
      },
      {
        "id": "ks2-mat-frac-2",
        "prompt": "Which decimal is exactly equivalent to the fraction 3/4?",
        "options": [
          "0.75",
          "0.34",
          "0.43",
          "0.3"
        ],
        "answerKey": 0,
        "hint": "1/4 is 0.25. Multiply 0.25 by 3.",
        "explanation": "3/4 = 3 ÷ 4 = 0.75."
      },
      {
        "id": "ks2-mat-frac-3",
        "prompt": "Calculate: 1/2 + 1/8 = ?",
        "options": [
          "5/8",
          "2/10",
          "1/5",
          "6/8"
        ],
        "answerKey": 0,
        "hint": "Find a common denominator: convert 1/2 into eighths (4/8), then add 1/8.",
        "explanation": "1/2 = 4/8. Then 4/8 + 1/8 = 5/8."
      },
      {
        "id": "ks2-mat-frac-4",
        "prompt": "What is the fraction 6/18 written in its simplest form (reduced by dividing numerator and denominator by 6)?",
        "options": [
          "1/3",
          "2/6",
          "3/9",
          "1/6"
        ],
        "answerKey": 0,
        "hint": "Divide both top and bottom by their greatest common factor (6).",
        "explanation": "6 ÷ 6 = 1 and 18 ÷ 6 = 3. Therefore, 6/18 simplifies to 1/3."
      },
      {
        "id": "ks2-mat-frac-5",
        "prompt": "Which of the following decimals has the greatest value: 0.45, 0.5, 0.09, or 0.495?",
        "options": [
          "0.5",
          "0.495",
          "0.45",
          "0.09"
        ],
        "answerKey": 0,
        "hint": "Compare tenths first: 0.5 is 5 tenths (or 0.500), which is more than 4 tenths.",
        "explanation": "Looking at tenths column: 0.5 has 5 tenths (0.500), whereas 0.495 only has 4 tenths. Therefore, 0.5 is greatest."
      },
      {
        "id": "ks2-mat-frac-6",
        "prompt": "What is the improper fraction 7/3 expressed as a mixed number?",
        "options": [
          "2 and 1/3",
          "1 and 4/3",
          "3 and 1/3",
          "2 and 2/3"
        ],
        "answerKey": 0,
        "hint": "How many whole groups of 3 fit into 7? What is the remainder?",
        "explanation": "7 ÷ 3 = 2 with a remainder of 1, giving 2 and 1/3."
      }
    ]
  },
  "ks2:maths:place-value-rounding": {
    "topicId": "place-value-rounding",
    "title": "Place Value and Rounding",
    "keyStage": "Key Stage 2",
    "subject": "Mathematics",
    "coreAxiom": "In the base-10 positional number system, each column represents a power of 10 (Thousands, Hundreds, Tens, Ones, Tenths, Hundredths). When rounding to the nearest 10, 100, or 1000, inspect the decisive digit immediately to the right: 0-4 rounds down, 5-9 rounds up.",
    "cognitiveTrap": "Rounding 45 to the nearest 10 as 40 instead of 50, or changing the decisive digit without replacing following digits with placeholder zeros.",
    "socraticPivot": "Why is 350 rounded to the nearest hundred 400, but 349 rounded to the nearest hundred 300?",
    "hook": "Supermarkets round prices and crowd sizes are estimated to the nearest thousand. How do estimates give us fast clarity without losing our bearings?",
    "guidedStep": "1. Underline the target place value column. 2. Circle the digit to its immediate right. 3. If 5 or more, round up (+1); if 4 or less, round down. 4. Fill remaining columns with 0.",
    "scaffoldHints": {
      "level1": "Rounding rhyme: \"5 to 9, climb the vine! 0 to 4, slide to the floor!\"",
      "level2": "Round 348 to the nearest 100: look at the tens digit (4). Since 4 < 5, round down to 300.",
      "level3": "Decisive digit: When rounding to the nearest 1000, inspect the hundreds digit."
    },
    "questions": [
      {
        "id": "ks2-mat-pvr-1",
        "prompt": "What is 4,782 rounded to the nearest thousand?",
        "options": [
          "5,000",
          "4,000",
          "4,800",
          "4,700"
        ],
        "answerKey": 0,
        "hint": "Look at the hundreds digit (7). Is 7 five or more? Round up!",
        "explanation": "The hundreds digit is 7 (≥ 5), so the thousands digit rounds up from 4 to 5, giving 5,000."
      },
      {
        "id": "ks2-mat-pvr-2",
        "prompt": "In the number 52,836, what is the value of the digit 2?",
        "options": [
          "2,000 (Two thousand)",
          "200",
          "20,000",
          "20"
        ],
        "answerKey": 0,
        "hint": "Read the place value columns: Ten-thousands (5), Thousands (2), Hundreds (8), Tens (3), Ones (6).",
        "explanation": "The digit 2 is in the thousands column, representing 2,000."
      },
      {
        "id": "ks2-mat-pvr-3",
        "prompt": "What is 385 rounded to the nearest hundred?",
        "options": [
          "400",
          "300",
          "380",
          "390"
        ],
        "answerKey": 0,
        "hint": "Look at the tens digit (8). Since 8 is 5 or more, round up.",
        "explanation": "The tens digit is 8 (≥ 5), so 3 hundreds rounds up to 4 hundreds (400)."
      },
      {
        "id": "ks2-mat-pvr-4",
        "prompt": "What is 76 rounded to the nearest ten?",
        "options": [
          "80",
          "70",
          "75",
          "100"
        ],
        "answerKey": 0,
        "hint": "Look at the ones digit (6). 6 is 5 or more.",
        "explanation": "Because the ones digit is 6, 76 is closer to 80 than 70."
      },
      {
        "id": "ks2-mat-pvr-5",
        "prompt": "Calculate: 4.5 × 100 = ?",
        "options": [
          "450",
          "45",
          "4,500",
          "0.45"
        ],
        "answerKey": 0,
        "hint": "Multiplying by 100 shifts all digits two places to the left.",
        "explanation": "When multiplying by 100, digits shift two places left: 4.5 × 100 = 450."
      },
      {
        "id": "ks2-mat-pvr-6",
        "prompt": "What number is 1,000 less than 10,000?",
        "options": [
          "9,000",
          "9,990",
          "8,000",
          "9,900"
        ],
        "answerKey": 0,
        "hint": "Subtract 1 thousand from 10 thousands.",
        "explanation": "10,000 - 1,000 = 9,000."
      },
      {
        "id": "ks2-mat-pvr-7",
        "prompt": "Why is 350 rounded to the nearest hundred 400, but 349 rounded to the nearest hundred 300?",
        "options": [
          "Because the decisive tens digit is 5 in 350 (rounds up), but 4 in 349 (rounds down).",
          "Because 350 is an even number and 349 is an odd number.",
          "Because numbers ending in zero always round up to the next hundred.",
          "Because 349 has fewer total digits than 350."
        ],
        "answerKey": 0,
        "hint": "When rounding to the nearest hundred, inspect the digit in the tens column.",
        "explanation": "When rounding to the nearest hundred, we inspect the decisive tens digit. In 350, the tens digit is 5 (5-9 rounds up to 400). In 349, the tens digit is 4 (0-4 rounds down to 300)."
      },
      {
        "id": "ks2-mat-pvr-8",
        "prompt": "A school has 645 pupils. Rounded to the nearest 10, how many pupils is this?",
        "options": [
          "650",
          "640",
          "600",
          "700"
        ],
        "answerKey": 0,
        "hint": "To round to the nearest 10, look at the ones digit (5). \"5 to 9, climb the vine!\"",
        "explanation": "The ones digit is 5, so we round up to the next ten: 645 rounds up to 650."
      }
    ]
  },
  "ks2:maths:long-division-multiplication": {
    "topicId": "long-division-multiplication",
    "title": "Long Division & Multiplication",
    "keyStage": "Key Stage 2",
    "subject": "Mathematics",
    "coreAxiom": "Formal written methods partition multi-digit calculations into place value steps. Long multiplication calculates partial products by distributing tens and ones, including placeholder zeros. Long division repeatedly groups and subtracts multiples of the divisor (Divide, Multiply, Subtract, Bring Down).",
    "cognitiveTrap": "Forgetting the placeholder 0 when multiplying by the tens digit in long multiplication, or misaligning place-value columns in long division.",
    "socraticPivot": "Why MUST you write a 0 in the ones place when multiplying by the 2 in 24?",
    "hook": "If a concert hall has 24 rows of 36 seats, how can you calculate the total capacity quickly and accurately without counting one seat at a time?",
    "guidedStep": "Long Multiplication: 1. Multiply by ones digit. 2. Write placeholder 0. 3. Multiply by tens digit. 4. Add the two partial products.",
    "scaffoldHints": {
      "level1": "Always write the placeholder 0 on the second multiplication row before multiplying by tens!",
      "level2": "Long division chant: Divide, Multiply, Subtract, Bring down (Does McDonalds Sell Burgers?).",
      "level3": "To check your division: Multiply your answer by the divisor and add any remainder."
    },
    "questions": [
      {
        "id": "ks2-mat-ldm-1",
        "prompt": "Calculate: 34 × 20 = ?",
        "options": [
          "680",
          "68",
          "340",
          "640"
        ],
        "answerKey": 0,
        "hint": "Multiply 34 × 2 = 68, then multiply by 10 (add a zero).",
        "explanation": "34 × 2 = 68. Since we are multiplying by 20 (2 tens), 68 × 10 = 680."
      },
      {
        "id": "ks2-mat-ldm-2",
        "prompt": "Calculate: 144 ÷ 12 = ?",
        "options": [
          "12",
          "14",
          "10",
          "16"
        ],
        "answerKey": 0,
        "hint": "What number multiplied by 12 gives 144?",
        "explanation": "144 ÷ 12 = 12 (since 12 × 12 = 144)."
      },
      {
        "id": "ks2-mat-ldm-3",
        "prompt": "When performing long multiplication (e.g. 54 × 23), why MUST you place a placeholder 0 in the ones column when multiplying by the 2?",
        "options": [
          "Because the 2 represents 2 tens (20), so the partial product is 10 times larger",
          "Because all maths problems must end with a zero",
          "To show that the first calculation was completed",
          "Because zero is an even number"
        ],
        "answerKey": 0,
        "hint": "The 2 in 23 stands for twenty, not two.",
        "explanation": "The 2 represents 20 (2 tens); writing the placeholder 0 ensures all subsequent digits align to their true place value."
      },
      {
        "id": "ks2-mat-ldm-4",
        "prompt": "Calculate: 25 × 16 = ?",
        "options": [
          "400",
          "350",
          "420",
          "380"
        ],
        "answerKey": 0,
        "hint": "Notice 25 × 4 = 100, and 16 is 4 × 4. So 100 × 4 = ?",
        "explanation": "25 × 16 = 25 × 4 × 4 = 100 × 4 = 400."
      },
      {
        "id": "ks2-mat-ldm-5",
        "prompt": "When 250 is divided by 6 using short division, what is the quotient and remainder?",
        "options": [
          "41 remainder 4",
          "40 remainder 10",
          "42 remainder 2",
          "39 remainder 6"
        ],
        "answerKey": 0,
        "hint": "6 × 40 = 240, 6 × 41 = 246, 250 - 246 = 4.",
        "explanation": "250 ÷ 6 = 41 with a remainder of 4 (41 × 6 = 246; 246 + 4 = 250)."
      },
      {
        "id": "ks2-mat-ldm-6",
        "prompt": "Calculate: 365 × 4 = ?",
        "options": [
          "1,460",
          "1,440",
          "1,260",
          "1,560"
        ],
        "answerKey": 0,
        "hint": "(300 × 4) + (60 × 4) + (5 × 4) = 1,200 + 240 + 20.",
        "explanation": "300 × 4 = 1,200; 60 × 4 = 240; 5 × 4 = 20. 1,200 + 240 + 20 = 1,460."
      }
    ]
  },
  "ks2:maths:perimeter-area": {
    "topicId": "perimeter-area",
    "title": "Perimeter and Area",
    "keyStage": "Key Stage 2",
    "subject": "Mathematics",
    "coreAxiom": "Perimeter is the continuous boundary distance around the outside of a 2D shape (measured in linear units: cm, m). Area is the total surface space enclosed inside the shape (measured in square units: cm², m²). For a rectangle: Perimeter = 2(length + width); Area = length × width.",
    "cognitiveTrap": "Confusing perimeter and area (multiplying sides when asked for perimeter, or adding all four sides when asked for area).",
    "socraticPivot": "If you want to build a wooden fence around a garden vs planting grass inside it, which one needs perimeter and which needs area?",
    "hook": "A ribbon around a parcel measures perimeter; the wrapping paper covering the box measures area!",
    "guidedStep": "Perimeter: Walk around the shape and add all external sides together. Area of rectangle: Count the unit squares or multiply length × width.",
    "scaffoldHints": {
      "level1": "Perimeter = Rim = Fence around outside (add sides). Area = Area code = Grass on the lawn (multiply length × width).",
      "level2": "Units check: Perimeter is cm or m. Area is always square units: cm² or m².",
      "level3": "For a rectangle with length 8 cm and width 3 cm: Perimeter = 8 + 3 + 8 + 3 = 22 cm. Area = 8 × 3 = 24 cm²."
    },
    "questions": [
      {
        "id": "ks2-mat-pa-1",
        "prompt": "A rectangular playground has a length of 9 metres and a width of 4 metres. What is its AREA?",
        "options": [
          "36 m²",
          "26 m",
          "13 m²",
          "36 m"
        ],
        "answerKey": 0,
        "hint": "Area = length × width. 9 × 4 = ?",
        "explanation": "Area of a rectangle = length × width = 9 m × 4 m = 36 m²."
      },
      {
        "id": "ks2-mat-pa-2",
        "prompt": "A rectangle has a length of 7 cm and a width of 3 cm. What is its PERIMETER?",
        "options": [
          "20 cm",
          "21 cm²",
          "10 cm",
          "20 cm²"
        ],
        "answerKey": 0,
        "hint": "Perimeter is the distance all the way around: 7 + 3 + 7 + 3.",
        "explanation": "Perimeter = 2 × (7 + 3) = 2 × 10 = 20 cm."
      },
      {
        "id": "ks2-mat-pa-3",
        "prompt": "What is the AREA of a right-angled triangle with a base of 6 cm and a perpendicular height of 4 cm?",
        "options": [
          "12 cm²",
          "24 cm²",
          "10 cm²",
          "20 cm"
        ],
        "answerKey": 0,
        "hint": "Area of a triangle = (base × height) ÷ 2.",
        "explanation": "Area of triangle = 1/2 × base × height = (6 × 4) ÷ 2 = 24 ÷ 2 = 12 cm²."
      },
      {
        "id": "ks2-mat-pa-4",
        "prompt": "A square has a PERIMETER of 24 cm. What is the length of one of its sides?",
        "options": [
          "6 cm",
          "12 cm",
          "4 cm",
          "8 cm"
        ],
        "answerKey": 0,
        "hint": "A square has 4 equal sides. Divide the total perimeter by 4.",
        "explanation": "A square has 4 equal sides: 24 cm ÷ 4 = 6 cm per side."
      },
      {
        "id": "ks2-mat-pa-5",
        "prompt": "A square vegetable garden has sides of length 8 metres. What is its AREA?",
        "options": [
          "64 m²",
          "32 m",
          "16 m²",
          "64 m"
        ],
        "answerKey": 0,
        "hint": "Area of square = side × side (8 × 8).",
        "explanation": "Area of a square = side × side = 8 m × 8 m = 64 m²."
      },
      {
        "id": "ks2-mat-pa-6",
        "prompt": "What is the key geometric difference between \"Perimeter\" and \"Area\"?",
        "options": [
          "Perimeter measures the boundary distance around the edge (in cm or m); area measures the 2D surface space enclosed inside (in cm² or m²)",
          "Perimeter is only for 3D solids; area is only for 2D circles",
          "Perimeter is calculated by multiplying all four sides together; area is calculated by adding them",
          "Perimeter and area are identical measurements given in kilograms"
        ],
        "answerKey": 0,
        "hint": "Perimeter is like the fence around the field; area is the grass inside.",
        "explanation": "Perimeter is linear distance around the perimeter rim (cm/m); Area is the two-dimensional surface space enclosed within (cm²/m²)."
      }
    ]
  },
  "ks2:science:states-of-matter": {
    "topicId": "states-of-matter",
    "title": "States of Matter",
    "keyStage": "Key Stage 2",
    "subject": "Science",
    "coreAxiom": "Matter exists as solids, liquids, or gases depending on particle arrangement and thermal energy.",
    "cognitiveTrap": "Thinking gases weigh nothing or that ice, water, and steam are three completely different chemicals.",
    "socraticPivot": "When an ice cube melts into water and then boils into steam, did the substance change, or just how its particles move?",
    "hook": "Why does steam spread out to fill an entire bathroom, while a bar of soap stays the exact same shape on the sink?",
    "guidedStep": "Model particles: tightly packed in vibrating rows (solid), close but flowing past each other (liquid), and moving rapidly far apart (gas).",
    "scaffoldHints": {
      "level1": "Solid: like children sitting frozen in desks. Liquid: walking and sliding around the room. Gas: running and bouncing off the walls!",
      "level2": "Solids have fixed shape and volume. Liquids take the shape of their container with fixed volume. Gases expand to fill the entire container.",
      "level3": "Heating adds kinetic energy: Melting turns solid to liquid (0°C for water). Evaporating/boiling turns liquid to gas (100°C for water)."
    },
    "questions": [
      {
        "id": "ks2-sci-states-1",
        "prompt": "What happens to the particles in liquid water when it freezes into solid ice?",
        "options": [
          "They lose thermal energy and vibrate in fixed positions in a rigid lattice",
          "They gain energy and move around much faster",
          "They disappear into cold air",
          "They change into a completely different chemical substance"
        ],
        "answerKey": 0,
        "hint": "In a solid, can particles freely slide past each other, or are they locked in place?",
        "explanation": "When water cools to 0°C, the particles lose kinetic energy and become locked into fixed positions vibrating in a solid structure."
      },
      {
        "id": "ks2-sci-states-2",
        "prompt": "Which state of matter has NO fixed shape and expands to fill whatever container it is in?",
        "options": [
          "Gas",
          "Liquid",
          "Solid",
          "Ice"
        ],
        "answerKey": 0,
        "hint": "Think about helium inside a balloon or steam in a room.",
        "explanation": "Gases have weak forces between particles, allowing them to move freely and expand into all available space."
      },
      {
        "id": "ks2-sci-states-3",
        "prompt": "At what temperature at normal sea level does pure solid ice melt into liquid water?",
        "options": [
          "0°C",
          "100°C",
          "50°C",
          "-10°C"
        ],
        "answerKey": 0,
        "hint": "The freezing and melting point of pure water is the zero mark on the Celsius scale.",
        "explanation": "Pure water melts from ice to liquid at 0°C and boils from liquid to steam at 100°C."
      },
      {
        "id": "ks2-sci-states-4",
        "prompt": "Why can a liquid like water be poured easily from a jug into a tall glass?",
        "options": [
          "Its particles are close together but can slide and flow past one another",
          "Its particles are completely locked in a stiff, rigid grid",
          "Liquids have no particles whatsoever inside them",
          "The particles are spaced miles apart and move faster than light"
        ],
        "answerKey": 0,
        "hint": "Liquids have a definite volume, but take the shape of their container.",
        "explanation": "In liquids, forces hold particles in contact, but they have sufficient kinetic energy to slide past each other, allowing flow."
      },
      {
        "id": "ks2-sci-states-5",
        "prompt": "Why do tiny water droplets appear on the outside of a cold can of lemonade taken from the fridge on a warm day?",
        "options": [
          "Water vapor in the warm surrounding air cools and condenses onto the cold surface",
          "Lemonade leaks directly through the solid aluminum can metal",
          "The cold can produces new water from the aluminum metal",
          "The bubbles of carbon dioxide freeze into water droplets"
        ],
        "answerKey": 0,
        "hint": "Water vapor is invisible in the air around us until it hits a cold object.",
        "explanation": "This is condensation: invisible water vapor in the warm air loses heat when touching the chilled metal and turns into liquid drops."
      },
      {
        "id": "ks2-sci-states-6",
        "prompt": "Why can a gas be easily squashed (compressed) into a smaller cylinder, while a solid block of wood cannot?",
        "options": [
          "There are large empty spaces between gas particles, whereas solid particles are tightly packed together",
          "Gas particles are soft and squishy like tiny foam balls",
          "Solid wood contains no atoms or particles",
          "Gases are magnetic and pull themselves together under pressure"
        ],
        "answerKey": 0,
        "hint": "Look at the gap between particles in a gas compared to a solid.",
        "explanation": "In gases, particles are spaced widely apart with empty space between them, so external pressure can easily push them closer together."
      }
    ]
  },
  "ks2:science:water-cycle": {
    "topicId": "water-cycle",
    "title": "The Water Cycle",
    "keyStage": "Key Stage 2",
    "subject": "Science",
    "coreAxiom": "The water cycle continuously circulates water through evaporation, condensation, precipitation, and collection powered by solar energy.",
    "cognitiveTrap": "Thinking that rain comes from new water created in the clouds, rather than recycled water from Earth's oceans and land.",
    "socraticPivot": "Could the water you drank today be the exact same water a dinosaur drank millions of years ago?",
    "hook": "Where does the water in a puddle on the playground go on a hot, sunny afternoon?",
    "guidedStep": "Trace water from the ocean (evaporation by the Sun) -> rising and cooling (condensation into clouds) -> falling as rain/snow (precipitation) -> rivers/groundwater (collection).",
    "scaffoldHints": {
      "level1": "The Sun heats the puddle -> water vapor rises invisible into the sky -> cools into fluffy clouds -> clouds get heavy and drop rain!",
      "level2": "Evaporation: liquid to gas (vapor). Condensation: gas cooling into liquid droplets. Precipitation: rain, snow, sleet, or hail.",
      "level3": "Earth's water is conserved: water does not vanish; it cycles endlessly between oceans, atmosphere, and land."
    },
    "questions": [
      {
        "id": "ks2-sci-water-1",
        "prompt": "What process causes liquid water on Earth's surface to turn into invisible water vapor when heated by the Sun?",
        "options": [
          "Evaporation",
          "Condensation",
          "Precipitation",
          "Transpiration"
        ],
        "answerKey": 0,
        "hint": "Think of heat turning water into steam/vapor.",
        "explanation": "Evaporation is the process by which liquid water absorbs thermal energy from the Sun and changes into water vapor gas."
      },
      {
        "id": "ks2-sci-water-2",
        "prompt": "When warm water vapor rises high into the cool atmosphere, what happens to form clouds?",
        "options": [
          "It cools and condenses into tiny liquid water droplets",
          "It freezes into solid rocks",
          "It catches fire in the upper atmosphere",
          "It evaporates into outer space"
        ],
        "answerKey": 0,
        "hint": "What happens when water vapor meets cold air?",
        "explanation": "Condensation happens when rising water vapor cools and turns back into billions of microscopic liquid droplets, forming clouds."
      },
      {
        "id": "ks2-sci-water-3",
        "prompt": "Which scientific term describes water falling from clouds to Earth as rain, snow, sleet, or hail?",
        "options": [
          "Precipitation",
          "Evaporation",
          "Filtration",
          "Chlorination"
        ],
        "answerKey": 0,
        "hint": "The word refers to any form of moisture falling from the sky.",
        "explanation": "Precipitation occurs when water droplets in clouds become too heavy to stay suspended in air and fall under gravity."
      },
      {
        "id": "ks2-sci-water-4",
        "prompt": "What is the main power source that drives the entire water cycle across planet Earth?",
        "options": [
          "Thermal energy and radiation from the Sun",
          "The gravitational pull of the Moon on waves",
          "Underwater electric currents from submarine cables",
          "Windmills and sailing ships on the sea"
        ],
        "answerKey": 0,
        "hint": "Without this hot celestial body, water would stay frozen and unable to evaporate.",
        "explanation": "The Sun provides solar energy, warming oceans and land, driving continuous evaporation and atmospheric movement."
      },
      {
        "id": "ks2-sci-water-5",
        "prompt": "What is the name for the process where plants absorb water through roots and release water vapor into the air through leaves?",
        "options": [
          "Transpiration",
          "Precipitation",
          "Sublimation",
          "Sedimentation"
        ],
        "answerKey": 0,
        "hint": "It sounds like \"perspiration\" (sweating), but for trees and plants.",
        "explanation": "Transpiration is the evaporation of water from plant leaves through microscopic pores called stomata."
      },
      {
        "id": "ks2-sci-water-6",
        "prompt": "Where does rainwater go after falling on land before it evaporates again to continue the cycle?",
        "options": [
          "It flows as surface runoff into streams, rivers, and oceans, or soaks into the soil as groundwater",
          "It disappears permanently from Earth and leaves our planet forever",
          "It converts instantly into solid granite rock",
          "It turns into natural gas that fuels volcanoes"
        ],
        "answerKey": 0,
        "hint": "Think about how rivers always flow downhill towards the sea.",
        "explanation": "Rain collects in soil, aquifers, lakes, and rivers, flowing back to oceans to be reheated by the Sun, sustaining the cycle."
      }
    ]
  },
  "ks2:science:forces-magnets": {
    "topicId": "forces-magnets",
    "title": "Forces and Magnets",
    "keyStage": "Key Stage 2",
    "subject": "Science",
    "coreAxiom": "Forces are pushes, pulls, or twists. Friction and air resistance oppose motion. Magnets attract magnetic materials (iron, steel) and have two poles (like repel, opposites attract).",
    "cognitiveTrap": "Thinking all shiny metals are magnetic (e.g. thinking aluminum or copper stick to magnets).",
    "socraticPivot": "If two north poles of two magnets are pushed together, what invisible force pushes back?",
    "hook": "Why do sneakers have rubber grip soles instead of smooth plastic bottom surfaces?",
    "guidedStep": "Experiment with contact forces (friction on carpet vs wood) and non-contact forces (magnetic attraction/repulsion).",
    "scaffoldHints": {
      "level1": "Try sliding across an ice rink vs a carpet: the carpet grips your shoes because of high friction.",
      "level2": "Magnetic rule: Opposite poles attract (North + South pull together). Like poles repel (North + North push away).",
      "level3": "Only certain metals are magnetic: iron, nickel, cobalt, and steel. Gold, aluminum, silver, and copper are NOT magnetic!"
    },
    "questions": [
      {
        "id": "ks2-sci-force-1",
        "prompt": "What happens when the North pole of one bar magnet is brought close to the North pole of another bar magnet?",
        "options": [
          "They repel (push apart)",
          "They attract (stick together)",
          "They cancel each other out and demagnetise",
          "They spark and catch fire"
        ],
        "answerKey": 0,
        "hint": "Rule: \"Like poles repel, opposite poles attract.\"",
        "explanation": "Identical magnetic poles (North and North, or South and South) repel each other with magnetic force."
      },
      {
        "id": "ks2-sci-force-2",
        "prompt": "Which of these common metals will be strongly attracted to a magnet?",
        "options": [
          "Iron",
          "Aluminium",
          "Copper",
          "Gold"
        ],
        "answerKey": 0,
        "hint": "Only ferrous metals (containing iron) and nickel/cobalt stick to magnets.",
        "explanation": "Iron is a ferromagnetic metal. Aluminium, copper, and gold are non-magnetic metals."
      },
      {
        "id": "ks2-sci-force-3",
        "prompt": "What happens when the North pole of a magnet is placed near the South pole of another magnet?",
        "options": [
          "They attract (pull together)",
          "They repel (push away)",
          "They spin continuously without stopping",
          "They lose all magnetism immediately"
        ],
        "answerKey": 0,
        "hint": "Opposite poles do the opposite of like poles.",
        "explanation": "Opposite magnetic poles (North and South) attract each other with a strong pulling magnetic force."
      },
      {
        "id": "ks2-sci-force-4",
        "prompt": "Why can a magnet attract a steel paperclip across a table without touching it first?",
        "options": [
          "Magnetism is a non-contact force that acts through an invisible magnetic field",
          "Air currents push the paperclip towards the magnet",
          "Magnets create static electric sparks that reel in objects",
          "Steel is naturally sticky and adheres to all hard surfaces"
        ],
        "answerKey": 0,
        "hint": "Some forces need direct physical contact (like friction), but magnetism can act over a distance.",
        "explanation": "Magnetic forces are non-contact forces. A magnetic field surrounds the magnet and exerts force on magnetic objects within that field."
      },
      {
        "id": "ks2-sci-force-5",
        "prompt": "Which surface will produce the greatest friction force opposing a moving toy car?",
        "options": [
          "Rough sandpaper",
          "Polished ice",
          "Smooth glass",
          "Oiled wooden tiles"
        ],
        "answerKey": 0,
        "hint": "Rough, bumpy surfaces grip objects more firmly than smooth ones.",
        "explanation": "Rougher surfaces have microscopic bumps that interlock, generating higher friction and slowing moving objects down more quickly."
      },
      {
        "id": "ks2-sci-force-6",
        "prompt": "Why does a parachutist fall more slowly when their parachute opens?",
        "options": [
          "The large parachute catches more air, creating huge air resistance pushing upward against gravity",
          "Gravity completely stops acting on the parachutist once fabric opens",
          "The air inside the parachute becomes lighter than hydrogen",
          "The parachute pulls the jumper sideways into clouds"
        ],
        "answerKey": 0,
        "hint": "Air resistance is a frictional drag force that increases when surface area gets larger.",
        "explanation": "A deployed parachute has a vast surface area that collides with air particles, generating strong upward air resistance (drag) opposing downward gravity."
      },
      {
        "id": "ks2-sci-force-7",
        "prompt": "On a standard bar magnet, where is the magnetic pull the strongest?",
        "options": [
          "At both poles (North and South ends)",
          "Exactly in the middle of the bar",
          "Only on the sides of the bar",
          "Equally weak at all points"
        ],
        "answerKey": 0,
        "hint": "If you dip a magnet into paperclips, where do most of them cling?",
        "explanation": "Magnetic field lines are concentrated most densely at the two poles (ends), making the magnetic pull strongest there."
      },
      {
        "id": "ks2-sci-force-8",
        "prompt": "How does a magnetic compass needle allow a hiker to find direction?",
        "options": [
          "The needle is a tiny magnet that aligns with Earth's magnetic field",
          "The needle is drawn towards sunlight reflecting from the horizon",
          "The glass cover spins the needle using wind pressure",
          "Gravity pulls the heavier end of the pointer down towards the equator"
        ],
        "answerKey": 0,
        "hint": "The Earth itself acts like a giant bar magnet with magnetic poles.",
        "explanation": "Because Earth has its own magnetic field, the North-seeking pole of the magnetized compass needle pivots until it points toward Earth's magnetic North."
      },
      {
        "id": "ks2-sci-force-9",
        "prompt": "Why are modern high-speed racing bicycles and swimmers' suits designed with sleek, streamlined shapes?",
        "options": [
          "To reduce friction with air (drag) or water resistance, allowing faster movement",
          "To make the bicycle attract magnetic energy from the track",
          "To eliminate all gravitational pull from the Earth",
          "To ensure the bicycle stays completely frozen in motion"
        ],
        "answerKey": 0,
        "hint": "Streamlining helps fluids (air and water) flow smoothly around a moving object with less resistance.",
        "explanation": "Streamlined shapes allow air and water to flow smoothly past, minimizing turbulence and reducing drag (resistance)."
      },
      {
        "id": "ks2-sci-force-10",
        "prompt": "Which of the following relies on magnets to work in everyday household equipment?",
        "options": [
          "The flexible magnetic gasket that keeps refrigerator doors firmly sealed shut",
          "A standard wooden rolling pin used in baking",
          "A ceramic drinking mug holding warm tea",
          "A cotton pillow on a bed"
        ],
        "answerKey": 0,
        "hint": "Look for an appliance door that snaps shut snugly without a mechanical latch.",
        "explanation": "Refrigerator door seals contain flexible magnetic strips that stick to the steel fridge casing, creating an airtight thermal seal."
      }
    ]
  },
  "ks2:science:electricity-circuits": {
    "topicId": "electricity-circuits",
    "title": "Electricity & Circuits",
    "keyStage": "Key Stage 2",
    "subject": "Science",
    "coreAxiom": "Electric current requires an unbroken conductive loop (circuit) powered by a cell/battery to deliver energy to components.",
    "cognitiveTrap": "The \"clashing currents\" misconception: believing positive and negative electricity rush from both ends to collide in the bulb.",
    "socraticPivot": "If there is a tiny break anywhere in the wire loop, why does the bulb immediately turn off?",
    "hook": "When you flick a light switch in your classroom, what is physically happening inside the wall?",
    "guidedStep": "Build series circuits with cells, switches, wires, bulbs, and buzzers, identifying open vs closed circuits.",
    "scaffoldHints": {
      "level1": "A circuit is like a bicycle chain: all the links must be connected in a continuous circle for the pedals to turn the wheel.",
      "level2": "Current is the flow of electric charge around a closed circuit from the positive terminal to the negative terminal.",
      "level3": "A switch works by opening (breaking) or closing (completing) the gap in the wire."
    },
    "questions": [
      {
        "id": "ks2-sci-elec-1",
        "prompt": "What happens to a bulb in a simple circuit when a switch is opened?",
        "options": [
          "The bulb turns off because the circuit is broken",
          "The bulb shines twice as bright",
          "The battery charges up",
          "The electricity spills out onto the table"
        ],
        "answerKey": 0,
        "hint": "An \"open\" switch creates a gap in the loop.",
        "explanation": "An open switch breaks the continuous conductive pathway, preventing current from flowing, so the bulb turns off."
      },
      {
        "id": "ks2-sci-elec-2",
        "prompt": "Which material is an electrical conductor commonly used inside electrical cables to carry current?",
        "options": [
          "Copper metal",
          "Plastic rubber",
          "Dry wood",
          "Ceramic glass"
        ],
        "answerKey": 0,
        "hint": "Metals allow electric current to flow through them freely.",
        "explanation": "Copper is a good electrical conductor with low resistance; plastic casing acts as an insulator to prevent shocks."
      },
      {
        "id": "ks2-sci-elec-3",
        "prompt": "What happens to the brightness of a bulb in a series circuit if you add a second identical battery (cell) in the correct direction?",
        "options": [
          "The bulb shines brighter because there is greater electrical voltage pushing current",
          "The bulb gets dimmer and slowly turns green",
          "The brightness does not change at all under any circumstances",
          "The wires immediately melt into water"
        ],
        "answerKey": 0,
        "hint": "More cells increase the electrical push (voltage) through the circuit.",
        "explanation": "Adding more cells in series increases the total circuit voltage, driving more current through the bulb filament and making it glow brighter."
      },
      {
        "id": "ks2-sci-elec-4",
        "prompt": "In a single series circuit with two bulbs, what happens if one bulb is unscrewed and removed?",
        "options": [
          "The other bulb also turns off because the complete loop is broken",
          "The other bulb stays on and burns with blinding brightness",
          "The circuit begins to spin in circles",
          "The battery instantly catches fire"
        ],
        "answerKey": 0,
        "hint": "In a simple series circuit, there is only one continuous path for the electricity.",
        "explanation": "Removing a component from a series circuit opens a gap in the only pathway, stopping the current and turning off all components."
      },
      {
        "id": "ks2-sci-elec-5",
        "prompt": "What does a circle with an \"X\" inside it represent on a standard electrical circuit diagram?",
        "options": [
          "A lamp (bulb)",
          "A battery cell",
          "An open switch",
          "A buzzer"
        ],
        "answerKey": 0,
        "hint": "The cross represents the filament of a light emitter.",
        "explanation": "In standard circuit diagrams, a circle containing an \"X\" represents a lamp (filament bulb)."
      },
      {
        "id": "ks2-sci-elec-6",
        "prompt": "Why are electric plugs and tool handles coated in thick plastic or rubber?",
        "options": [
          "Plastic and rubber are electrical insulators that stop current escaping into your hands",
          "Plastic makes the electric current flow three times faster",
          "Rubber charges the battery automatically when you hold it",
          "Metal cannot be shaped into plug handles"
        ],
        "answerKey": 0,
        "hint": "Electrical insulators resist current flow and keep you safe from electric shocks.",
        "explanation": "Plastic and rubber are non-conductive insulators that protect users from hazardous electric shocks."
      }
    ]
  },
  "ks2:computing:algorithms-sequencing": {
    "topicId": "algorithms-sequencing",
    "title": "Algorithms & Sequencing",
    "keyStage": "Key Stage 2",
    "subject": "Computing",
    "coreAxiom": "An algorithm is a precise, ordered set of instructions designed to solve a problem or complete a task; incorrect sequence causes bugs.",
    "cognitiveTrap": "Believing computers are smart and can \"guess\" missing instructions in a program.",
    "socraticPivot": "If you tell a robot \"put your shoes on, then put your socks on\", what problem happens?",
    "hook": "What would happen if a recipe told you to bake a cake in the oven before mixing the flour and eggs?",
    "guidedStep": "Deconstruct a task into sequential inputs, processes, decision conditions (if/else), and outputs.",
    "scaffoldHints": {
      "level1": "Think of a recipe or building with interlocking bricks: every step must be done in exact order or the result is ruined.",
      "level2": "Computers do exactly what you tell them, not what you meant to tell them. Bugs happen when steps are missing or out of order.",
      "level3": "Algorithms use sequence (step-by-step), selection (if condition then do X else Y), and repetition (loops)."
    },
    "questions": [
      {
        "id": "ks2-comp-algo-1",
        "prompt": "What is the definition of an algorithm in computing?",
        "options": [
          "A precise, ordered sequence of instructions to solve a problem",
          "A physical computer monitor or keyboard",
          "A virus that damages hardware",
          "An internet website address"
        ],
        "answerKey": 0,
        "hint": "Think of a step-by-step recipe for a computer.",
        "explanation": "An algorithm is an unambiguous, step-by-step set of rules or instructions to accomplish a specific task."
      },
      {
        "id": "ks2-comp-algo-2",
        "prompt": "What do programmers call the process of finding and fixing errors or mistakes in their code?",
        "options": [
          "Debugging",
          "Sequencing",
          "Encrypting",
          "Compressing"
        ],
        "answerKey": 0,
        "hint": "Named after the famous story of a moth found trapped inside an early computer relay.",
        "explanation": "Debugging is the systematic process of identifying, diagnosing, and fixing flaws (bugs) in an algorithm or program."
      },
      {
        "id": "ks2-comp-algo-3",
        "prompt": "Which programming concept allows a program to make a decision, such as \"IF score > 50 THEN play victory sound ELSE play try-again sound\"?",
        "options": [
          "Selection (conditional decision)",
          "Repetition (loop)",
          "Variable storage",
          "Hardware reboot"
        ],
        "answerKey": 0,
        "hint": "The program \"selects\" which branch of instructions to run based on a condition.",
        "explanation": "Selection uses conditional statements (IF/THEN/ELSE) to direct the flow of a program down different paths."
      },
      {
        "id": "ks2-comp-algo-4",
        "prompt": "Why would a programmer use a loop (iteration) instead of writing out the same command 100 times?",
        "options": [
          "A loop repeats commands efficiently, making code shorter, cleaner, and less prone to mistakes",
          "Computers crash if any command is typed more than once",
          "Loops speed up the computer's monitor refresh rate",
          "Loops automatically connect the computer to the Wi-Fi"
        ],
        "answerKey": 0,
        "hint": "Iteration repeats instructions without copy-pasting lines.",
        "explanation": "Iteration (loops like \"repeat 10 times\" or \"while true\") allows instructions to execute repeatedly with minimal code."
      },
      {
        "id": "ks2-comp-algo-5",
        "prompt": "What does \"decomposition\" mean when designing an algorithm for a complex game?",
        "options": [
          "Breaking a large, difficult problem down into smaller, manageable sub-tasks",
          "Deleting the whole program when you encounter a bug",
          "Letting the computer overheat until it decomposes",
          "Translating code into ancient languages"
        ],
        "answerKey": 0,
        "hint": "Think of taking a complex brick castle apart into individual blocks or rooms.",
        "explanation": "Decomposition is a core computational thinking skill where you divide a complex challenge into smaller parts that are easier to solve."
      },
      {
        "id": "ks2-comp-algo-6",
        "prompt": "Why is the exact ORDER (sequence) of commands essential in an algorithm?",
        "options": [
          "Computers execute commands strictly in order; running steps out of order produces incorrect outcomes or crashes",
          "Computers randomly shuffle all lines of code before running them",
          "Order only matters for printing text on paper, not for software",
          "Computers will automatically guess what you intended if you reverse the steps"
        ],
        "answerKey": 0,
        "hint": "Think about putting socks on after shoes—the order dictates success.",
        "explanation": "Computers follow instructions step-by-step in linear sequence unless instructed otherwise by control structures."
      }
    ]
  },
  "ks2:spanish:greetings-introductions": {
    "topicId": "greetings-introductions",
    "title": "Spanish Greetings & Introductions",
    "keyStage": "Key Stage 2",
    "subject": "Spanish",
    "coreAxiom": "In Spanish, greeting conventions and question forms change depending on formality and time of day (Buenos días, Buenas tardes, Buenas noches). Inverted punctuation (¿?) is used at the beginning of question clauses.",
    "cognitiveTrap": "Using \"Buenos días\" in the evening or forgetting that Spanish adjectives and gender agreements reflect the speaker or noun.",
    "socraticPivot": "How does Spanish signal that a sentence is a question before you even finish reading it?",
    "hook": "If you arrive in Madrid at 8:00 PM, which greeting should you use to say hello politely?",
    "guidedStep": "Practice matching time of day with the correct greeting (días = morning, tardes = afternoon, noches = evening/night).",
    "scaffoldHints": {
      "level1": "Días is like daytime/morning. Tardes is afternoon. Noches is night.",
      "level2": "Buenos días (until midday); Buenas tardes (afternoon until sunset); Buenas noches (evening/night).",
      "level3": "Notice how \"días\" is masculine (buenos), while \"tardes\" and \"noches\" are feminine (buenas)."
    },
    "questions": [
      {
        "id": "ks2-spa-greet-1",
        "prompt": "¿Cómo se dice \"Good afternoon\" en español?",
        "options": [
          "Buenas tardes",
          "Buenos días",
          "Buenas noches",
          "Hasta luego"
        ],
        "answerKey": 0,
        "hint": "Used between lunch and the evening sunset.",
        "explanation": "\"Buenas tardes\" is used in the afternoon. \"Buenos días\" is morning and \"Buenas noches\" is evening/night."
      },
      {
        "id": "ks2-spa-greet-2",
        "prompt": "Which phrase means \"My name is\" when introducing yourself in Spanish?",
        "options": [
          "Me llamo",
          "¿Cómo te llamas?",
          "Mucho gusto",
          "Por favor"
        ],
        "answerKey": 0,
        "hint": "Literally means \"I call myself\".",
        "explanation": "\"Me llamo\" followed by your name translates to \"My name is\" (literally \"I call myself\")."
      },
      {
        "id": "ks2-spa-greet-3",
        "prompt": "How would you politely answer when someone asks you \"¿Cómo estás?\" (How are you?) in Spanish?",
        "options": [
          "Muy bien, gracias",
          "Me llamo Carlos",
          "Buenas noches",
          "De nada"
        ],
        "answerKey": 0,
        "hint": "Means \"Very well, thank you\".",
        "explanation": "\"Muy bien, gracias\" means \"Very well, thank you,\" answering an inquiry about your wellbeing."
      },
      {
        "id": "ks2-spa-greet-4",
        "prompt": "What unique punctuation mark does Spanish place at the BEGINNING of a question?",
        "options": [
          "An inverted upside-down question mark (¿)",
          "A semicolon (;)",
          "A colon (:)",
          "An inverted exclamation mark (¡)"
        ],
        "answerKey": 0,
        "hint": "Spanish warns the reader that a question clause is starting before they finish reading.",
        "explanation": "Spanish uses the inverted question mark (¿) at the start of an interrogative phrase and a regular (?) at the end."
      },
      {
        "id": "ks2-spa-greet-5",
        "prompt": "Which word means \"Goodbye\" when taking your leave in Spanish?",
        "options": [
          "Adiós",
          "Hola",
          "Buenos días",
          "Por favor"
        ],
        "answerKey": 0,
        "hint": "Common parting word in Spanish.",
        "explanation": "\"Adiós\" is the standard Spanish farewell for \"Goodbye\"."
      },
      {
        "id": "ks2-spa-greet-6",
        "prompt": "What are the polite Spanish words for \"Please\" and \"Thank you\"?",
        "options": [
          "Por favor and Gracias",
          "De nada and Perdón",
          "Hola and Adiós",
          "Mucho gusto and Salud"
        ],
        "answerKey": 0,
        "hint": "\"Por favor\" means please and \"Gracias\" means thanks.",
        "explanation": "\"Por favor\" translates to \"please\" and \"gracias\" translates to \"thank you\"."
      }
    ]
  },
  "ks2:history:ancient-egypt": {
    "topicId": "ancient-egypt",
    "title": "Ancient Egypt & Pharaohs",
    "keyStage": "Key Stage 2",
    "subject": "History",
    "coreAxiom": "Ancient Egyptian civilization flourished along the River Nile, whose annual inundation (flooding) deposited fertile silt, enabling agriculture, monument construction, and divine kingship (Pharaohs).",
    "cognitiveTrap": "Believing the pyramids were built by aliens or that the Sahara desert was always barren without the Nile.",
    "socraticPivot": "Why did the Greek historian Herodotus call Egypt \"the gift of the Nile\"?",
    "hook": "Without a single river flowing through thousands of miles of scorching desert, would the Great Pyramids ever have existed?",
    "guidedStep": "Trace how seasonal Nile flooding (Akhet, Peret, Shemu) supported agriculture, papyrus making, and limestone transport.",
    "scaffoldHints": {
      "level1": "The Nile provided fresh water, fish, fertile soil (black silt), and river transport.",
      "level2": "The Pharaoh was seen as both a political ruler and a religious intermediary connected to the gods (like Horus).",
      "level3": "Pyramids were royal tombs designed to protect the Pharaoh's body and possessions for the afterlife."
    },
    "questions": [
      {
        "id": "ks2-hist-egypt-1",
        "prompt": "Why was the annual flooding of the River Nile essential for Ancient Egyptian civilization?",
        "options": [
          "It deposited fertile black silt (soil) along the riverbanks, allowing crops to grow in the desert",
          "It washed away all the homes so Egyptians could rebuild their cities every year",
          "It kept Egypt completely frozen so enemies could not invade by boat",
          "It brought saltwater straight from the ocean into people's drinking wells"
        ],
        "answerKey": 0,
        "hint": "Think about how farmers grew wheat and barley in a dry desert region.",
        "explanation": "Every year, the Nile flooded and left behind rich black silt. This made the soil fertile, providing surplus food to feed pyramid builders and craftsmen."
      },
      {
        "id": "ks2-hist-egypt-2",
        "prompt": "What was the primary religious purpose of building the stone pyramids in Ancient Egypt?",
        "options": [
          "To serve as monumental tombs safeguarding the Pharaoh's body and goods for the afterlife",
          "To act as public astronomical observatories for watching eclipses",
          "To store giant supplies of river water during summer droughts",
          "To function as outdoor market squares for trading grain with Greece"
        ],
        "answerKey": 0,
        "hint": "They contained burial chambers, mummies, and grave treasures.",
        "explanation": "Pyramids were grand tombs constructed to preserve the Pharaoh's mummy and treasures, ensuring safe passage into the afterlife."
      },
      {
        "id": "ks2-hist-egypt-3",
        "prompt": "Which famous archaeological discovery in 1799 allowed modern historians to decipher ancient Egyptian hieroglyphic writing?",
        "options": [
          "The Rosetta Stone, containing the same royal decree written in Greek, Demotic, and hieroglyphs",
          "The Golden Mask of Tutankhamun discovered in the Valley of the Kings",
          "The Great Sphinx of Giza carved out of solid limestone",
          "The wooden solar boat buried beside the Great Pyramid of Khufu"
        ],
        "answerKey": 0,
        "hint": "It had the same text carved in three scripts, including ancient Greek which scholars could already read.",
        "explanation": "The Rosetta Stone had the same text in Greek, Demotic, and hieroglyphic scripts. By translating the known Greek, Jean-François Champollion cracked the hieroglyphic code."
      },
      {
        "id": "ks2-hist-egypt-4",
        "prompt": "During the mummification process, what was the purpose of four carved stone containers known as canopic jars?",
        "options": [
          "To preserve the mummy's internal organs (lungs, stomach, liver, and intestines) for the afterlife",
          "To hold aromatic oils and holy river water used to wash temple steps",
          "To store gold coins and jewelry given by mourners at the tomb",
          "To trap desert scorpions and snakes away from the burial chamber"
        ],
        "answerKey": 0,
        "hint": "The embalmers removed internal organs and dried them with natron salt before placing them in these jars.",
        "explanation": "The stomach, liver, lungs, and intestines were removed, dried with natron salt, and placed into four canopic jars protected by the four sons of Horus."
      },
      {
        "id": "ks2-hist-egypt-5",
        "prompt": "What versatile plant growing abundantly along the banks of the Nile was used by Egyptians to make writing material, rope, sandals, and boats?",
        "options": [
          "Papyrus reed",
          "Cotton bush",
          "Oak bark",
          "Bamboo cane"
        ],
        "answerKey": 0,
        "hint": "The word \"paper\" comes from the name of this tall water reed.",
        "explanation": "Papyrus reeds were cut into thin strips, pressed, dried, and polished into scrolls for writing, as well as woven into sandals and light river craft."
      },
      {
        "id": "ks2-hist-egypt-6",
        "prompt": "In Ancient Egyptian belief, who was the Pharaoh believed to represent on Earth during his lifetime?",
        "options": [
          "The living earthly incarnation of the falcon god Horus",
          "An ordinary elected mayor who served a five-year term",
          "A Roman general sent by Julius Caesar to govern the Nile",
          "A foreign merchant chosen by lottery at the spring harvest"
        ],
        "answerKey": 0,
        "hint": "The Pharaoh wore the double crown of Upper and Lower Egypt and was seen as a divine ruler.",
        "explanation": "Ancient Egyptians revered the Pharaoh as a divine intermediary: living Horus on Earth, and uniting with Osiris in the realm of the afterlife upon death."
      }
    ]
  },
  "ks2:history:roman-empire": {
    "topicId": "roman-empire",
    "title": "The Roman Empire & Britain",
    "keyStage": "Key Stage 2",
    "subject": "History",
    "coreAxiom": "The Roman conquest of Britain (AD 43 under Emperor Claudius) transformed British society through paved roads, stone villas, aqueducts, urban planning, Latin language, and military fortifications like Hadrian's Wall.",
    "cognitiveTrap": "Thinking Julius Caesar conquered Britain permanently in 55 BC (he only mounted reconnaissance raids).",
    "socraticPivot": "Why did the Romans build thousands of miles of straight roads across Britain?",
    "hook": "If you travel on roads like the A5 (Watling Street) or the Fosse Way today, you are driving directly on top of 2,000-year-old Roman engineering!",
    "guidedStep": "Analyze the impact of Roman governance, comparing Celtic tribal life with Roman towns, underfloor heating (hypocaust), and public baths.",
    "scaffoldHints": {
      "level1": "Romans built straight roads to march legions swiftly and transport trading goods.",
      "level2": "Hadrian's Wall was built in northern England (AD 122) to defend the Roman frontier and control trade.",
      "level3": "Boudicca, Queen of the Iceni tribe, led a major rebellion against Roman rule in AD 60-61."
    },
    "questions": [
      {
        "id": "ks2-hist-rom-1",
        "prompt": "What was the primary military purpose of building Roman roads across conquered Britain?",
        "options": [
          "To enable Roman legions to march swiftly across the province to suppress rebellions and move supplies",
          "To give wild animals a safe paved path through the British countryside",
          "To mark the boundaries where farming was strictly forbidden",
          "To drain excess rainwater from the mountains into the North Sea"
        ],
        "answerKey": 0,
        "hint": "Roman soldiers had heavy armour and needed to move fast to defend forts.",
        "explanation": "Straight, stone-paved Roman roads allowed military units to march quickly in any weather, while also boosting trade between new towns."
      },
      {
        "id": "ks2-hist-rom-2",
        "prompt": "What was the hypocaust system used for in wealthy Roman villas and public baths?",
        "options": [
          "An underfloor heating system where hot air circulated from a furnace",
          "An underground prison cell for keeping Celtic captured leaders",
          "A stone gutter system for collecting rainwater off tiled roofs",
          "A pulley crane mechanism for lifting heavy building stones"
        ],
        "answerKey": 0,
        "hint": "The Romans hated the cold British damp and kept their floors warm with furnaces.",
        "explanation": "A hypocaust circulated hot air and smoke from a furnace beneath raised tile floors and through hollow wall tiles to heat rooms."
      },
      {
        "id": "ks2-hist-rom-3",
        "prompt": "Who was Queen Boudicca (Boadicea) and why is she remembered in British history?",
        "options": [
          "Queen of the Celtic Iceni tribe who led a fierce armed rebellion against Roman rule in AD 60-61",
          "A Roman empress who personally ordered the building of Hadrian's Wall",
          "The first Christian missionary to establish a cathedral in Roman London",
          "A famous gladiator who escaped the Colosseum to lead Celtic miners"
        ],
        "answerKey": 0,
        "hint": "She rode into battle on a chariot after Roman officials mistreated her family and seized tribal land.",
        "explanation": "Boudicca, queen of the Iceni in East Anglia, led a mass uprising in AD 60-61, burning Camulodunum (Colchester), Verulamium (St Albans), and Londinium (London)."
      },
      {
        "id": "ks2-hist-rom-4",
        "prompt": "Why did the Roman Emperor Hadrian order the construction of a 73-mile stone wall across northern Britain in AD 122?",
        "options": [
          "To mark and defend the northern border of the Roman Empire and control migration and trade with Celtic tribes",
          "To stop sea water from flooding across the English countryside during storms",
          "To keep Roman soldiers trapped inside Britain so they could not return home to Rome",
          "To build a gigantic elevated aqueduct delivering fresh drinking water to Paris"
        ],
        "answerKey": 0,
        "hint": "It ran from the River Tyne on the east to the Solway Firth on the west, complete with milecastles and turrets.",
        "explanation": "Hadrian's Wall marked the northwest frontier of the Roman Empire, separating Roman Britannia from the unconquered Picts and Caledonian tribes to the north."
      },
      {
        "id": "ks2-hist-rom-5",
        "prompt": "Which Roman Emperor successfully launched the full-scale Roman invasion and permanent conquest of Britain in AD 43?",
        "options": [
          "Emperor Claudius",
          "Emperor Nero",
          "Julius Caesar",
          "Emperor Constantine"
        ],
        "answerKey": 0,
        "hint": "Julius Caesar came in 55 and 54 BC but did not stay. Claudius ordered the full invading force with war elephants in AD 43.",
        "explanation": "In AD 43, Emperor Claudius sent General Aulus Plautius with four legions to conquer Britain and establish it as an official Roman province."
      },
      {
        "id": "ks2-hist-rom-6",
        "prompt": "What was the basic, highly disciplined military unit of the Roman army, consisting of about 5,000 professional heavy infantry soldiers?",
        "options": [
          "A Roman Legion",
          "A Cavalry Squadron",
          "A Chariot Cohort",
          "A Guerrilla Band"
        ],
        "answerKey": 0,
        "hint": "Each unit was commanded by a legate and subdivided into centuries led by centurions.",
        "explanation": "A Roman legion was comprised of roughly 5,000 citizen legionaries, renowned for iron discipline, engineering skill, and standard formations like the testudo (tortoise)."
      }
    ]
  },
  "ks2:geography:rivers-water-cycle": {
    "topicId": "rivers-water-cycle",
    "title": "Rivers & The Water Cycle",
    "keyStage": "Key Stage 2",
    "subject": "Geography",
    "coreAxiom": "A river profile transitions from its upper course (steep, V-shaped valleys, waterfalls) to middle course (meanders, oxbow lakes) to lower course (wide floodplains, estuaries, delta).",
    "cognitiveTrap": "Assuming a river flows uphill toward mountains or that water gets created out of nowhere.",
    "socraticPivot": "How does gravity shape the journey of river water from high mountain peaks to the ocean?",
    "hook": "Did you know the water flowing in the River Thames today may have once been drunk by a dinosaur millions of years ago?",
    "guidedStep": "Trace erosion (hydraulic action, abrasion), transportation (traction, saltation, suspension), and deposition along a river course.",
    "scaffoldHints": {
      "level1": "Upper course = steep, fast water cutting waterfalls and gorges.",
      "level2": "Middle course = water curves in bends called meanders; erosion on the outside, deposition on the inside.",
      "level3": "Lower course = river is widest and deepest, ending at the mouth where it meets the sea."
    },
    "questions": [
      {
        "id": "ks2-geo-riv-1",
        "prompt": "In a river meander (bend), where does the fastest flowing water cause erosion?",
        "options": [
          "On the outside bend of the river, forming a steep river cliff",
          "On the inside bend, where gravel and sand are deposited",
          "At the very bottom of the river bed, only during droughts",
          "Equally across every centimetre without any difference"
        ],
        "answerKey": 0,
        "hint": "Water swings outward with centrifugal force, like cars speeding around a tight corner.",
        "explanation": "Fast-moving water flows around the outside bend, eroding the bank to create a river cliff. Slower water on the inside deposits sediment."
      },
      {
        "id": "ks2-geo-riv-2",
        "prompt": "Which stage of the water cycle occurs when invisible water vapour rises, cools in the atmosphere, and turns into liquid water droplets forming clouds?",
        "options": [
          "Condensation",
          "Evaporation",
          "Precipitation",
          "Transpiration"
        ],
        "answerKey": 0,
        "hint": "Think of warm breath condensing on a cold window pane.",
        "explanation": "Condensation happens when water vapour cools as it rises, changing back into liquid water droplets that gather to form clouds."
      },
      {
        "id": "ks2-geo-riv-3",
        "prompt": "Which landscape feature is typically carved by a river in its steep upper course high in the hills or mountains?",
        "options": [
          "V-shaped valleys and dramatic waterfalls",
          "Wide flat floodplains and muddy estuaries",
          "Large oxbow lakes and sandy beaches",
          "Broad coral reefs and ocean trenches"
        ],
        "answerKey": 0,
        "hint": "In the mountains, gravity pulls water steeply downwards, causing intense vertical erosion.",
        "explanation": "In the upper course, rivers have high gravitational energy and erode vertically downwards, carving steep-sided V-shaped valleys and waterfalls."
      },
      {
        "id": "ks2-geo-riv-4",
        "prompt": "How is a horseshoe-shaped oxbow lake formed from a river meander over time?",
        "options": [
          "Continuous erosion narrows the meander neck until the river cuts straight through during a flood, depositing silt that seals off the old loop",
          "Underground volcanic lava pushes the river sideways into an artificial pond",
          "Beavers build giant stone dams that turn river curves into permanent round lakes",
          "Earthquakes split the river channel into two completely separate valleys"
        ],
        "answerKey": 0,
        "hint": "Water takes the path of least resistance. During high flow, the river cuts through the narrow neck of the bend.",
        "explanation": "Erosion on outer bends narrows the loop's neck. In floods, the river cuts straight through. Deposition seals off the cut-off bend, creating an oxbow lake."
      },
      {
        "id": "ks2-geo-riv-5",
        "prompt": "What name is given to the wide, flat area of land adjacent to a river in its lower course that naturally submerges during periods of high water discharge?",
        "options": [
          "Floodplain",
          "Gorge",
          "Watershed",
          "Tributary"
        ],
        "answerKey": 0,
        "hint": "It is a plain of land that floods, leaving fertile alluvium behind.",
        "explanation": "A floodplain is a wide, flat valley floor surrounding a river in its lower course that receives mineral-rich alluvium whenever the river bursts its banks."
      },
      {
        "id": "ks2-geo-riv-6",
        "prompt": "What is the geographical term for the point where a river finishes its journey and flows into an ocean, sea, or lake?",
        "options": [
          "The mouth (or estuary/delta)",
          "The source",
          "The tributary confluence",
          "The interlocking spur"
        ],
        "answerKey": 0,
        "hint": "A river begins at its source and ends at its mouth.",
        "explanation": "The mouth is the end of the river where it discharges its water and sediments into a sea, lake, or ocean."
      }
    ]
  },
  "ks2:geography:volcanoes-earthquakes": {
    "topicId": "volcanoes-earthquakes",
    "title": "Volcanoes and Earthquakes",
    "keyStage": "Key Stage 2",
    "subject": "Geography",
    "coreAxiom": "Earthquakes and volcanoes occur primarily along tectonic plate boundaries where the Earth's crustal plates meet, collide, pull apart, or slide past each other.",
    "cognitiveTrap": "Thinking the Earth's mantle is hollow or that volcanoes erupt randomly anywhere on Earth.",
    "socraticPivot": "Why does the Pacific \"Ring of Fire\" experience over 75% of the world's active volcanoes and earthquakes?",
    "hook": "Under your feet, the solid ground is actually floating on giant rock slabs that move as fast as your fingernails grow!",
    "guidedStep": "Differentiate magma (underground) from lava (surface), and identify tectonic plate interactions (convergent, divergent, transform).",
    "scaffoldHints": {
      "level1": "Magma is molten rock trapped underground. Once it erupts onto the surface, it is called lava.",
      "level2": "Earthquakes are caused by sudden releases of energy when locked plates slip along a fault line.",
      "level3": "The point underground where the earthquake begins is the focus; the point directly above it on the surface is the epicentre."
    },
    "questions": [
      {
        "id": "ks2-geo-vol-1",
        "prompt": "What is the scientific distinction between magma and lava?",
        "options": [
          "Magma is molten rock beneath the Earth's surface; lava is molten rock that has erupted onto the surface",
          "Magma is cold solid rock; lava is boiling liquid water mixed with gas",
          "Lava is found only inside volcanic craters; magma only exists in the ocean",
          "They are completely unrelated chemical elements found on different planets"
        ],
        "answerKey": 0,
        "hint": "One is trapped under the crust; the other flows down the volcano.",
        "explanation": "Molten rock beneath the Earth's crust is called magma. When pressure forces it out through a vent onto the surface, it is called lava."
      },
      {
        "id": "ks2-geo-vol-2",
        "prompt": "Why are most of the world's active volcanoes and major earthquakes located along the edges of the Pacific Ocean in the \"Ring of Fire\"?",
        "options": [
          "Because tectonic plate boundaries constantly collide, subduct, and slide past each other along the rim of the Pacific Plate",
          "Because ocean water cools down the Earth's core and creates giant steam explosions",
          "Because gravity is twice as strong in the Pacific Ocean than on dry land continents",
          "Because coral reefs exert magnetic pressure that cracks the ocean seafloor"
        ],
        "answerKey": 0,
        "hint": "Tectonic plates meet all along the rim of the Pacific Ocean basin.",
        "explanation": "The Ring of Fire is a horseshoe-shaped belt of active plate margins where oceanic plates collide with and subduct under continental plates, generating immense volcanic and seismic activity."
      },
      {
        "id": "ks2-geo-vol-3",
        "prompt": "In earthquake science, what is the exact difference between the \"focus\" and the \"epicentre\"?",
        "options": [
          "The focus is the underground point where rocks fracture; the epicentre is the point directly above it on the Earth's surface",
          "The epicentre is the depth in the core; the focus is the highest mountain nearby",
          "The focus is measured in kilometres; the epicentre is measured in degrees Celsius",
          "They are two identical terms that describe the outer edge of a tsunami wave"
        ],
        "answerKey": 0,
        "hint": "One is deep underground along the fault line; the other is on the map on the ground surface.",
        "explanation": "The focus (hypocentre) is the underground rupture point where stored strain energy releases. The epicentre is the point on Earth's surface vertically above the focus."
      },
      {
        "id": "ks2-geo-vol-4",
        "prompt": "Which sensitive instrument do geologists and seismologists use to record seismic shockwaves travelling through the Earth's crust?",
        "options": [
          "Seismometer (or Seismograph)",
          "Barometer",
          "Anemometer",
          "Hydrometer"
        ],
        "answerKey": 0,
        "hint": "Barometers measure air pressure; this tool measures ground vibrations (seismic waves).",
        "explanation": "A seismometer measures and records vibrations (P-waves and S-waves) caused by earthquakes, volcanic tremors, and subsurface explosions."
      },
      {
        "id": "ks2-geo-vol-5",
        "prompt": "What happens at a destructive (convergent) tectonic plate boundary when an oceanic plate collides with a continental plate?",
        "options": [
          "The heavier oceanic plate is pushed down into the hot mantle (subduction), melting into magma that rises to form volcanoes",
          "Both plates float up into the sky and create permanent cloud formations",
          "The two plates lock together forever and the Earth stops rotating on its axis",
          "A brand new ocean basin opens up instantly between the two landmasses"
        ],
        "answerKey": 0,
        "hint": "Dense oceanic basalt sinks underneath lighter continental granite into the subduction zone.",
        "explanation": "Because dense oceanic crust is heavier than continental crust, it is forced downward into the mantle (subduction zone), melting and feeding explosive volcanic arcs."
      },
      {
        "id": "ks2-geo-vol-6",
        "prompt": "What can happen if a massive underwater earthquake suddenly displaces millions of tonnes of seawater on the ocean floor?",
        "options": [
          "A tsunami: a series of powerful, fast-travelling ocean waves that grow enormously tall as they reach shallow coastal shores",
          "A tornado that sweeps inland across flat grasslands",
          "A permanent drop of the global ocean temperature down to absolute zero",
          "A localized waterspout that stays stationary in the open ocean for decades"
        ],
        "answerKey": 0,
        "hint": "The Japanese word means \"harbour wave\".",
        "explanation": "Undersea fault slips suddenly displace the entire water column above, sending out high-speed tsunami wave trains that surge inland with immense destructive force."
      }
    ]
  },
  "ks2:english:fronted-adverbials": {
    "topicId": "fronted-adverbials",
    "title": "Fronted Adverbials & Commas",
    "keyStage": "Key Stage 2",
    "subject": "English",
    "coreAxiom": "A fronted adverbial is a word, phrase, or clause at the beginning of a sentence that modifies the verb (stating when, where, how, or how often), followed by a comma.",
    "cognitiveTrap": "Omitting the mandatory comma after the fronted adverbial before the main independent clause.",
    "socraticPivot": "How does moving an adverbial to the front of a sentence change the reader's focus?",
    "hook": "\"Suddenly, the lights flickered.\" Notice how that single comma makes you pause and feel suspense!",
    "guidedStep": "Identify the time, place, or manner phrase at the start of a sentence and check that a comma separates it from the subject.",
    "scaffoldHints": {
      "level1": "Fronted adverbial tells you WHEN (In the morning), WHERE (Under the bed), or HOW (Silently).",
      "level2": "It always goes at the FRONT of the sentence and needs a COMMA right after it.",
      "level3": "Example: \"Without making a sound, the fox slipped through the fence.\""
    },
    "questions": [
      {
        "id": "ks2-eng-adv-1",
        "prompt": "Which sentence correctly uses a fronted adverbial with appropriate punctuation?",
        "options": [
          "Early that morning, the fishermen sailed out into the calm bay.",
          "Early that morning the fishermen, sailed out into the calm bay.",
          "Early that morning the fishermen sailed out, into the calm bay.",
          "Early, that morning the fishermen sailed out into the calm bay."
        ],
        "answerKey": 0,
        "hint": "The comma belongs immediately after the fronted time phrase \"Early that morning\".",
        "explanation": "\"Early that morning\" is a fronted adverbial of time and must be followed by a comma before the main clause begins."
      },
      {
        "id": "ks2-eng-adv-2",
        "prompt": "Which of the following is a fronted adverbial expressing MANNER (how an action occurred)?",
        "options": [
          "Without making a sound, the leopard crept toward the watering hole.",
          "In the dark forest, the owls hooted softly.",
          "At midnight, the clock in the tower chimed twelve.",
          "Every three weeks, the postman delivered a parcel from Canada."
        ],
        "answerKey": 0,
        "hint": "Ask yourself: does the opening phrase tell you HOW, WHERE, or WHEN?",
        "explanation": "\"Without making a sound\" describes the manner (how) the leopard crept, making it a fronted adverbial of manner."
      },
      {
        "id": "ks2-eng-adv-3",
        "prompt": "Which of the following sentences correctly demonstrates a fronted adverbial of PLACE (where)?",
        "options": [
          "Deep beneath the ocean surface, peculiar bioluminescent creatures swim.",
          "Before the sun rose, the bakers lit their brick ovens.",
          "As fast as his legs could carry him, the boy dashed towards the school bus.",
          "Occasionally, grandfather paused to adjust his brass reading spectacles."
        ],
        "answerKey": 0,
        "hint": "Look for an adverbial phrase at the start of the sentence that answers the question \"Where?\".",
        "explanation": "\"Deep beneath the ocean surface\" states the location (where) the creatures swim, followed cleanly by a comma."
      },
      {
        "id": "ks2-eng-adv-4",
        "prompt": "Which sentence correctly demonstrates a fronted adverbial of FREQUENCY (how often)?",
        "options": [
          "Every single morning, the station master polishes the brass railway bell.",
          "Beside the crumbling stone wall, wild blackberries grew in clusters.",
          "With trembling hands, the explorer unfolded the fragile parchment map.",
          "During the thunderstorm, our puppy hid quietly beneath the sofa."
        ],
        "answerKey": 0,
        "hint": "Look for a phrase telling you how often an action is repeated.",
        "explanation": "\"Every single morning\" tells the reader how frequently the action occurs, serving as a fronted adverbial of frequency."
      },
      {
        "id": "ks2-eng-adv-5",
        "prompt": "Where must the missing comma be placed in this sentence: \"After finishing her homework Sophie practiced the violin.\"",
        "options": [
          "Immediately after \"homework\" (After finishing her homework, Sophie practiced the violin.)",
          "Immediately after \"After\" (After, finishing her homework Sophie practiced the violin.)",
          "Immediately after \"Sophie\" (After finishing her homework Sophie, practiced the violin.)",
          "Immediately after \"practiced\" (After finishing her homework Sophie practiced, the violin.)"
        ],
        "answerKey": 0,
        "hint": "The comma separates the opening adverbial time clause from the main independent clause.",
        "explanation": "\"After finishing her homework\" is the fronted adverbial of time. A comma must be placed right after \"homework\" before the main subject \"Sophie\"."
      },
      {
        "id": "ks2-eng-adv-6",
        "prompt": "How can you rewrite this sentence to give it a fronted adverbial: \"The brave knight charged toward the dragon with great courage.\"",
        "options": [
          "\"With great courage, the brave knight charged toward the dragon.\"",
          "\"The brave knight charged, with great courage toward the dragon.\"",
          "\"Toward the dragon with great courage the brave knight charged,.\"",
          "\"Charged the brave knight with great courage, toward the dragon.\""
        ],
        "answerKey": 0,
        "hint": "Move the adverbial phrase \"with great courage\" to the very front of the sentence and add a comma.",
        "explanation": "Placing the adverbial phrase \"With great courage\" at the beginning creates a fronted adverbial of manner, separated from the main clause by a comma."
      }
    ]
  },
  "ks2:computing:online-safety": {
    "topicId": "online-safety",
    "title": "Online Safety & Digital Literacy",
    "keyStage": "Key Stage 2",
    "subject": "Computing",
    "coreAxiom": "Digital safety requires protecting personal identifiable information (PII), evaluating online content critically, maintaining strong unique passwords, and reporting inappropriate encounters to trusted adults.",
    "cognitiveTrap": "Assuming people online are always who they claim to be, or believing everything found on internet search results is true.",
    "socraticPivot": "Why should you never share your school name, home address, or date of birth on public gaming platforms?",
    "hook": "If a stranger on the street asked for keys to your house, would you give them? Why do people accidentally do that online?",
    "guidedStep": "Use the SMART rules: Safe, Meet, Accepting, Reliable, Tell. Protect personal digital footprints.",
    "scaffoldHints": {
      "level1": "Never share your full name, home address, school, or passwords with anyone online.",
      "level2": "If something makes you feel uncomfortable, confused, or upset online, tell a trusted adult immediately.",
      "level3": "Strong passwords combine uppercase letters, lowercase letters, numbers, and symbols."
    },
    "questions": [
      {
        "id": "ks2-comp-safe-1",
        "prompt": "Which of the following pieces of information is considered Personally Identifiable Information (PII) that should NEVER be shared publicly online?",
        "options": [
          "Your full home address and school name",
          "Your favourite colour and favourite fruit",
          "A cartoon character avatar you drew yourself",
          "Your high score in an educational math puzzle"
        ],
        "answerKey": 0,
        "hint": "Which detail could allow a stranger to locate where you live or study in real life?",
        "explanation": "Full names, home addresses, phone numbers, and school names can identify your physical location and must never be shared online."
      },
      {
        "id": "ks2-comp-safe-2",
        "prompt": "Which of the following is the most secure password according to cybersecurity standards?",
        "options": [
          "P@ss!onFr#it92 (combining uppercase, lowercase, numbers, and special symbols)",
          "password123 (common sequence of words and numbers)",
          "yourfirstname2014 (using personal names and birth years)",
          "11111111 (repeated identical numbers)"
        ],
        "answerKey": 0,
        "hint": "Strong passwords are long and mix lowercase, uppercase, numbers, and special symbols without personal info.",
        "explanation": "Strong passwords are long, unpredictable, and mix uppercase letters, lowercase letters, numbers, and symbols, avoiding obvious words or personal details."
      },
      {
        "id": "ks2-comp-safe-3",
        "prompt": "What should you do if an unexpected message from an unknown sender arrives claiming you have won a free prize and asking you to \"Click here now\"?",
        "options": [
          "Do not click the link or open attachments; delete the message and report it to a trusted adult or teacher",
          "Click the link immediately so you do not miss out on the free prize",
          "Forward the link to all your friends so they can claim prizes as well",
          "Reply with your home address and telephone number to verify delivery"
        ],
        "answerKey": 0,
        "hint": "This is a classic \"phishing\" scam designed to install malware or steal private details.",
        "explanation": "Suspicious links and prize claims are phishing attacks designed to steal information or download malicious software. Never click them."
      },
      {
        "id": "ks2-comp-safe-4",
        "prompt": "What does the term \"digital footprint\" mean regarding your activities on the internet?",
        "options": [
          "The permanent trail of data, photos, comments, and web visits left behind whenever you use digital devices",
          "The physical dirt left on your computer keyboard and mouse by fingers",
          "The number of steps recorded by a fitness watch while walking outdoors",
          "The speed at which files are transferred through your home Wi-Fi router"
        ],
        "answerKey": 0,
        "hint": "Every post, image, search, or comment you make contributes to your digital trail.",
        "explanation": "A digital footprint is the record of all your digital interactions. Once posted online, content can be saved, shared, and remain visible indefinitely."
      },
      {
        "id": "ks2-comp-safe-5",
        "prompt": "In the well-known child online safety SMART rules, what does the letter \"T\" stand for?",
        "options": [
          "TELL: Tell a parent, carer, or trusted adult if someone or something makes you feel uncomfortable or worried online",
          "TEST: Test strangers by sharing half your password to see if they guess the rest",
          "TIME: Spend at least ten hours continuously playing games without taking screen breaks",
          "TRADE: Trade your personal photos in exchange for digital tokens and skins"
        ],
        "answerKey": 0,
        "hint": "The SMART rules are: Safe, Meet, Accepting, Reliable, Tell.",
        "explanation": "In the SMART rules, T stands for TELL: Always tell a trusted adult if anything online causes worry, confusion, or discomfort."
      },
      {
        "id": "ks2-comp-safe-6",
        "prompt": "Why should you critically evaluate information you read on internet websites before using it in a school project?",
        "options": [
          "Because anyone can publish content online, meaning web pages can contain inaccurate facts, outdated information, or commercial bias",
          "Because computer screens scramble real facts after 24 hours of being posted",
          "Because all websites with pictures are strictly forbidden in school classrooms",
          "Because internet search engines only index fictional fantasy stories"
        ],
        "answerKey": 0,
        "hint": "Look for trustworthy sources like academic institutions, museums, and reputable national news organisations.",
        "explanation": "Not all online content is accurate or peer-reviewed. Critical digital literacy requires checking the author, cross-referencing facts, and assessing reliability."
      }
    ]
  },
  "ks2:mfl:french-basics": {
    "topicId": "french-basics",
    "title": "French: Greetings, Family & Gender of Nouns",
    "keyStage": "Key Stage 2",
    "subject": "Modern Foreign Languages & Latin",
    "coreAxiom": "Every French noun has a grammatical gender: masculine (marked by \"le\" or \"un\") or feminine (marked by \"la\" or \"une\"). Many English and French words share common origins (cognates), but false friends (faux amis) carry different meanings.",
    "cognitiveTrap": "Assuming that inanimate objects have no gender like in English \"it\", or assuming words that sound like English words have identical meanings (e.g., confusing \"la librairie\" with library).",
    "socraticPivot": "Why do French speakers say \"la table\" and \"le stylo\", and how can we tell whether an article is masculine or feminine?",
    "hook": "Did you know that over 30% of modern English words were borrowed directly from French after the Norman Conquest in 1066?",
    "guidedStep": "Identify the gender marker (un/une, le/la) before the noun. Watch out for cognates that trick English speakers.",
    "scaffoldHints": {
      "level1": "Look at the little word in front of the noun: \"le\" and \"un\" are masculine; \"la\" and \"une\" are feminine.",
      "level2": "In French, all nouns have gender. Adjectives change their endings to agree with the noun (e.g. un chat noir, une chatte noire).",
      "level3": "Beware of \"faux amis\" (false friends): \"la librairie\" is a shop that sells books (bookshop); \"la bibliothèque\" is where you borrow books (library)."
    },
    "questions": [
      {
        "id": "ks2-mfl-fr-1",
        "prompt": "In French, which definite article correctly completes: \"____ maison est grande\" (The house is big)?",
        "options": [
          "La (because \"maison\" is a feminine noun)",
          "Le (because houses are inanimate objects)",
          "Les (because \"grande\" is plural)",
          "Des (because it is an indefinite building)"
        ],
        "answerKey": 0,
        "hint": "\"Maison\" takes the feminine article in French.",
        "explanation": "In French, \"maison\" is feminine, so the singular definite article is \"la\" (La maison)."
      },
      {
        "id": "ks2-mfl-fr-2",
        "prompt": "Sophie wants to borrow a book for free for school. Her French penpal tells her: \"Ne va pas à la librairie, va à la bibliothèque!\" Why?",
        "options": [
          "Because \"la librairie\" is a bookshop where you must buy books, whereas \"la bibliothèque\" is the free public library",
          "Because \"la librairie\" only sells newspapers and food",
          "Because \"la bibliothèque\" is closed on weekends",
          "Because \"la librairie\" is an English word that does not exist in France"
        ],
        "answerKey": 0,
        "hint": "This is a classic \"false friend\" (faux ami) between French and English.",
        "explanation": "\"La librairie\" is a classic false cognate: it means bookshop. The French word for library is \"la bibliothèque\"."
      },
      {
        "id": "ks2-mfl-fr-3",
        "prompt": "Which standard French greeting is universally used to say \"Good morning\" or \"Hello\" politely during daytime?",
        "options": [
          "Bonjour",
          "Bonsoir",
          "Bonne nuit",
          "Au revoir"
        ],
        "answerKey": 0,
        "hint": "Comes from \"bon\" (good) + \"jour\" (day).",
        "explanation": "\"Bonjour\" literally means \"good day\" and is the standard greeting used from morning until late afternoon."
      },
      {
        "id": "ks2-mfl-fr-4",
        "prompt": "Which French noun phrase correctly translates \"the brother\"?",
        "options": [
          "Le frère",
          "La soeur",
          "Le père",
          "La mère"
        ],
        "answerKey": 0,
        "hint": "Brother is masculine, using the masculine article \"le\".",
        "explanation": "\"Le frère\" is the brother; \"la soeur\" is the sister."
      },
      {
        "id": "ks2-mfl-fr-5",
        "prompt": "What happens to the singular French definite articles \"le\" or \"la\" when the following noun begins with a vowel or silent h (such as \"école\" or \"ami\")?",
        "options": [
          "They elide (shorten) into \"l'\" with an apostrophe: \"l'école\", \"l'ami\"",
          "They change into \"les\"",
          "They become \"une\"",
          "They disappear completely with no article"
        ],
        "answerKey": 0,
        "hint": "French prevents awkward vowel clashes by dropping the vowel: \"l'homme\", \"l'arbre\".",
        "explanation": "In French, \"le\" or \"la\" drops the vowel before a noun starting with a vowel sound, contracting into \"l'\" (l'école, l'arbre, l'hôtel)."
      },
      {
        "id": "ks2-mfl-fr-6",
        "prompt": "If an English student reads the French sentence \"Actuellement, il habite à Paris\", what does \"actuellement\" mean?",
        "options": [
          "Currently / at present (a classic false friend)",
          "Actually / in reality",
          "Accidentally",
          "Actively"
        ],
        "answerKey": 0,
        "hint": "In French, \"actuellement\" refers to present time, not \"actually\". \"Actually\" is translated as \"en fait\".",
        "explanation": "\"Actuellement\" is a classic false cognate meaning \"currently\" or \"at present\". To say \"actually\" in French, one says \"en fait\" or \"en réalité\"."
      }
    ]
  },
  "ks2:mfl:spanish-basics": {
    "topicId": "spanish-basics",
    "title": "Spanish: Phonics, Numbers & Animals",
    "keyStage": "Key Stage 2",
    "subject": "Modern Foreign Languages & Latin",
    "coreAxiom": "Spanish is a phonetic, pro-drop language where verb endings show who is doing the action (e.g., \"tengo\" = I have). Noun and adjective endings must agree in gender (-o/-a) and number (-s/-es). Age is expressed with the verb \"tener\" (to have), not \"ser\" (to be).",
    "cognitiveTrap": "Translating English idioms literally word-for-word, such as saying \"Yo soy diez años\" (I am 10 years) instead of \"Tengo diez años\" (I have 10 years).",
    "socraticPivot": "Why does a Spanish speaker say they \"have\" years rather than they \"are\" years old?",
    "hook": "If you learn how Spanish vowels (A, E, I, O, U) sound once, you can pronounce almost every Spanish word correctly!",
    "guidedStep": "Listen for pure vowel sounds. Match adjective gender and number to the noun (el perro negro, las gatas negras). Express age using \"tener\".",
    "scaffoldHints": {
      "level1": "In Spanish, you don't say \"I am 10 years old\". You say \"I have 10 years\" (Tengo diez años).",
      "level2": "Nouns ending in -o are usually masculine (el gato); nouns ending in -a are usually feminine (la gata).",
      "level3": "Adjectives come after the noun: \"el perro negro\" (the dog black)."
    },
    "questions": [
      {
        "id": "ks2-mfl-es-1",
        "prompt": "A Spanish student introduces himself: \"Hola, me llamo Carlos y ____ diez años.\" Which verb correctly fills the blank?",
        "options": [
          "tengo (In Spanish, age is possessed using \"tener\")",
          "soy (Literal translation of \"I am\")",
          "estoy (Temporary state of being)",
          "hago (Literal translation of \"I make\")"
        ],
        "answerKey": 0,
        "hint": "Think about whether Spanish uses \"to have\" or \"to be\" for age.",
        "explanation": "In Spanish, age is an accumulated possession, so speakers use the verb \"tener\" (Tengo diez años = I have ten years)."
      },
      {
        "id": "ks2-mfl-es-2",
        "prompt": "Which phrase correctly translates \"the black cats\" (feminine plural) in Spanish with correct agreement?",
        "options": [
          "Las gatas negras",
          "Los gatos negra",
          "La gata negros",
          "El gato negras"
        ],
        "answerKey": 0,
        "hint": "Every word (article, noun, adjective) must be feminine and plural.",
        "explanation": "In Spanish, article, noun, and adjective must all agree: \"Las\" (fem pl) + \"gatas\" (fem pl) + \"negras\" (fem pl)."
      },
      {
        "id": "ks2-mfl-es-3",
        "prompt": "In Spanish numbers, which number corresponds to \"quince\"?",
        "options": [
          "15",
          "5",
          "50",
          "14"
        ],
        "answerKey": 0,
        "hint": "Count past diez, once, doce, trece, catorce...",
        "explanation": "In Spanish counting: once (11), doce (12), trece (13), catorce (14), quince (15)."
      },
      {
        "id": "ks2-mfl-es-4",
        "prompt": "Which Spanish noun phrase correctly means \"the dog\" in the singular masculine form?",
        "options": [
          "El perro",
          "El gato",
          "El caballo",
          "El pájaro"
        ],
        "answerKey": 0,
        "hint": "Perro = dog; gato = cat; caballo = horse; pájaro = bird.",
        "explanation": "\"El perro\" is the dog in Spanish (\"perra\" for female dog)."
      },
      {
        "id": "ks2-mfl-es-5",
        "prompt": "How is the double \"ll\" pronounced in Spanish in everyday words like \"me llamo\" or \"pollo\"?",
        "options": [
          "Like an English /y/ sound (as in \"yes\" or \"yellow\")",
          "Like a hard English /l/ sound (as in \"bell\")",
          "Like a silent letter that is never pronounced",
          "Like an English /k/ sound"
        ],
        "answerKey": 0,
        "hint": "\"Me llamo\" sounds like \"meh yah-moh\".",
        "explanation": "In standard Spanish phonetics, \"ll\" is pronounced like /j/ (similar to English \"y\" in \"yellow\")."
      },
      {
        "id": "ks2-mfl-es-6",
        "prompt": "How do you say \"Thank you very much\" politely in Spanish?",
        "options": [
          "Muchas gracias",
          "De nada",
          "Por favor",
          "Mucho gusto"
        ],
        "answerKey": 0,
        "hint": "\"Gracias\" means thanks; \"muchas\" means many.",
        "explanation": "\"Muchas gracias\" is the courteous Spanish expression for \"Thank you very much\" (to which one replies \"De nada\")."
      }
    ]
  },
  "ks2:mfl:latin-roots": {
    "topicId": "latin-roots",
    "title": "Latin Roots & English Derivatives",
    "keyStage": "Key Stage 2",
    "subject": "Modern Foreign Languages & Latin",
    "coreAxiom": "Latin is the mother tongue of the Romance languages (Spanish, French, Italian, Portuguese) and the root of over 60% of academic English vocabulary. Root morphemes (e.g., \"cred\" = believe, \"aqua\" = water, \"port\" = carry, \"scrib/script\" = write) unlock the definitions of advanced words.",
    "cognitiveTrap": "Treating complex English vocabulary words as isolated strings of letters rather than decoding them into root morphemes, prefixes, and suffixes.",
    "socraticPivot": "How does knowing that the Latin word \"Credo\" means \"I believe\" help you understand words like \"incredible\", \"credible\", \"credit\", and \"creed\"?",
    "hook": "Every time you say \"auditorium\", \"aquarium\", \"transport\", or \"manufacture\", you are speaking ancient Latin with an English accent!",
    "guidedStep": "Break complex words into Prefix + Latin Root + Suffix. Use the root meaning to deduce the scientific or literary definition.",
    "scaffoldHints": {
      "level1": "Latin root \"portare\" means to carry: transport = carry across, portable = able to be carried.",
      "level2": "Latin root \"credere\" means to believe: incredible = not able to be believed.",
      "level3": "Latin root \"scribere/scriptum\" means to write: manuscript = written by hand, describe = write down."
    },
    "questions": [
      {
        "id": "ks2-mfl-lat-1",
        "prompt": "The Latin root \"cred\" means \"to believe\". Based on this root, what does the word \"incredible\" literally mean?",
        "options": [
          "Not able to be believed because it is so extraordinary (in- = not + cred = believe + -ible = able)",
          "Something that was written down in a sacred ancient book",
          "A person who carries heavy boxes across long distances",
          "An underwater creature that lives in an ocean habitat"
        ],
        "answerKey": 0,
        "hint": "Break it into parts: prefix \"in-\" (not) + root \"cred\" (believe) + suffix \"-ible\" (able).",
        "explanation": "From Latin \"in-\" (not) + \"credere\" (to believe) + \"-ibilis\" (able), \"incredible\" literally means unable to be believed."
      },
      {
        "id": "ks2-mfl-lat-2",
        "prompt": "In Catholic prayer, the statement of foundational Christian beliefs begins with the word \"Creed\" (from Latin \"Credo\"). What does \"Credo\" mean?",
        "options": [
          "\"I believe\" (affirming trust in God Father, Son, and Holy Spirit)",
          "\"We sing together in harmony\"",
          "\"The holy book of ancient laws\"",
          "\"Peace be with all people on earth\""
        ],
        "answerKey": 0,
        "hint": "\"Credo\" is Latin for the first-person declaration of faith.",
        "explanation": "\"Credo\" is Latin for \"I believe\", which is why the profession of Christian faith (Apostles' and Nicene Creed) bears this name."
      },
      {
        "id": "ks2-mfl-lat-3",
        "prompt": "The Latin root \"port\" (from \"portare\") means \"to carry\". What does the adjective \"portable\" describe?",
        "options": [
          "Easily carried or moved by a person from place to place",
          "Made of transparent liquid glass",
          "Able to speak multiple foreign languages",
          "Extremely heavy and permanently anchored into solid stone"
        ],
        "answerKey": 0,
        "hint": "\"Port\" (carry) + \"-able\" (able to be).",
        "explanation": "From \"portare\" (to carry), \"portable\" means able to be carried or transported conveniently."
      },
      {
        "id": "ks2-mfl-lat-4",
        "prompt": "The Latin word \"aqua\" means \"water\". What is an \"aquarium\"?",
        "options": [
          "A water-filled glass tank or building where aquatic creatures and plants are kept and displayed",
          "A dry desert canyon where it never rains",
          "A musical instrument with brass valves and strings",
          "A high stone tower used to look at distant stars"
        ],
        "answerKey": 0,
        "hint": "\"Aqua\" = water; suffix \"-arium\" indicates a place or container for something.",
        "explanation": "From Latin \"aqua\" (water) + \"-arium\" (a place for), an aquarium is an artificial aquatic habitat for fish."
      },
      {
        "id": "ks2-mfl-lat-5",
        "prompt": "The Latin root \"scrib / script\" means \"to write\" and \"manus\" means \"hand\". What is a \"manuscript\"?",
        "options": [
          "A document, book, or piece of music written by hand before modern printing existed",
          "A mechanical steam engine designed to lift mining carts",
          "A protective leather shield worn by Roman soldiers",
          "A medicinal plant used to heal cuts and wounds"
        ],
        "answerKey": 0,
        "hint": "\"Manus\" (hand) + \"scriptum\" (written).",
        "explanation": "A manuscript is literally a text written by hand (\"manu scriptus\"), particularly medieval illuminated texts created by monks."
      },
      {
        "id": "ks2-mfl-lat-6",
        "prompt": "The Latin root \"aud\" (from \"audire\") means \"to hear\". What is the primary purpose of an \"auditorium\"?",
        "options": [
          "A hall or large room designed for an audience to gather and listen to performances, speeches, or music",
          "A swimming pool built for Olympic water racing",
          "A botanical greenhouse where exotic fruit trees grow",
          "A laboratory where chemical compounds are tested"
        ],
        "answerKey": 0,
        "hint": "\"Audire\" (to hear) + \"-orium\" (a place for). Related to \"audio\" and \"audience\".",
        "explanation": "From Latin \"audire\" (to hear), an auditorium is an acoustic hall engineered specifically for an audience to listen."
      }
    ]
  },
  "ks2:english:direct-speech-punctuation": {
    "topicId": "direct-speech-punctuation",
    "title": "Direct Speech Punctuation",
    "keyStage": "Key Stage 2",
    "subject": "English",
    "coreAxiom": "Direct speech quotes the exact words spoken, enclosed within inverted commas (\"...\"). Punctuation (comma, full stop, question mark, or exclamation mark) MUST sit INSIDE the closing quotation mark. Each new speaker begins on a new line.",
    "cognitiveTrap": "Placing the comma or question mark outside the quotation marks (e.g. \"Wait for me\", shouted Tom), or forgetting to start a new paragraph for a new speaker.",
    "socraticPivot": "Why does the comma in \"Hurry up,\" said Mum have to go INSIDE the inverted commas?",
    "hook": "Without speech marks, how can a reader tell whether a character is speaking out loud or just thinking in silence?",
    "guidedStep": "1. Open inverted commas (\"). 2. Capital letter for spoken words. 3. End speech with punctuation (! ? , .). 4. Close inverted commas (\"). 5. Reporting clause (said Jack). 6. New speaker = new line.",
    "scaffoldHints": {
      "level1": "Rule: \"Punctuation before closing inverted commas!\" (e.g. \"Stop!\" cried the policeman).",
      "level2": "Always start what the speaker says with a capital letter inside the quotes: \"We are ready,\" announced Mia.",
      "level3": "New speaker, new line: Whenever someone else begins speaking, hit Enter to start a fresh line."
    },
    "questions": [
      {
        "id": "ks2-eng-speech-1",
        "prompt": "Which sentence is punctuated with correct inverted commas for direct speech?",
        "options": [
          "\"Can we explore the cave today?\" whispered Leo.",
          "\"Can we explore the cave today\"? whispered Leo.",
          "\"can we explore the cave today?\" whispered Leo.",
          "Can we explore the cave today? \"whispered Leo.\""
        ],
        "answerKey": 0,
        "hint": "The question mark MUST be inside the quotation marks, and the spoken sentence must begin with a capital letter.",
        "explanation": "The spoken words begin with a capital letter (\"Can...\") and the question mark sits strictly inside the closing speech mark: \"Can we explore the cave today?\" whispered Leo."
      },
      {
        "id": "ks2-eng-speech-2",
        "prompt": "Where must the punctuation mark go when direct speech is followed by a reporting clause like \"replied Marcus\"?",
        "options": [
          "Inside the closing inverted commas (e.g., \"I know the answer,\" replied Marcus.)",
          "Outside the closing inverted commas (e.g., \"I know the answer\", replied Marcus.)",
          "At the very start of the sentence before the speech marks",
          "Punctuation is completely forbidden when someone replies"
        ],
        "answerKey": 0,
        "hint": "Punctuation always stays tucked inside the speech marks.",
        "explanation": "In English grammar, commas, question marks, and exclamation marks must sit inside the closing quotation marks before the reporting verb."
      },
      {
        "id": "ks2-eng-speech-3",
        "prompt": "What must you always do when writing dialogue whenever a different character begins speaking?",
        "options": [
          "Start a new line (new paragraph)",
          "Change the colour of the ink",
          "Write in all capital letters",
          "Add three question marks"
        ],
        "answerKey": 0,
        "hint": "Remember the classic rule: \"New speaker, new line\".",
        "explanation": "In story writing, whenever dialogue switches to a new speaker, you must begin on a new line to keep the conversation clear for the reader."
      },
      {
        "id": "ks2-eng-speech-4",
        "prompt": "Which sentence correctly punctuates an exclamation in direct speech?",
        "options": [
          "\"Look out for the falling rocks!\" yelled the guide.",
          "\"Look out for the falling rocks\"! yelled the guide.",
          "\"look out for the falling rocks\"! yelled the guide.",
          "Look out for the falling rocks! \"yelled the guide.\""
        ],
        "answerKey": 0,
        "hint": "The exclamation mark goes inside the closing quotation mark.",
        "explanation": "The exclamation mark belongs inside the speech marks: \"Look out for the falling rocks!\" yelled the guide."
      },
      {
        "id": "ks2-eng-speech-5",
        "prompt": "Which sentence correctly splits direct speech around a reporting clause?",
        "options": [
          "\"I would like to go,\" admitted Hannah, \"but I have to finish my chores.\"",
          "\"I would like to go\" admitted Hannah \"but I have to finish my chores.\"",
          "\"I would like to go,\" admitted Hannah, \"But I have to finish my chores.\"",
          "\"I would like to go\", admitted Hannah, \"but I have to finish my chores\""
        ],
        "answerKey": 0,
        "hint": "The comma sits inside the first quote, and the continuation does not need a capital letter if it is the same sentence.",
        "explanation": "When a spoken sentence is interrupted by a reporting clause, use a comma inside the first quote, and resume the sentence with a lowercase letter inside the second quote."
      },
      {
        "id": "ks2-eng-speech-6",
        "prompt": "If a character asks a question in direct speech, which punctuation rule must you follow?",
        "options": [
          "Place the question mark inside the closing quotation marks (e.g. \"Are we nearly there?\" asked Toby)",
          "Place the question mark outside after the reporting verb (e.g. \"Are we nearly there\" asked Toby?)",
          "Use a full stop inside and put the question mark at the very start of the sentence",
          "Replace all quotation marks with question marks"
        ],
        "answerKey": 0,
        "hint": "Punctuation directly spoken by the character always stays inside the speech marks.",
        "explanation": "The question mark belongs to the words spoken by the character, so it must be placed inside the closing inverted commas."
      }
    ]
  },
  "ks2:english:reading-comprehension-inference": {
    "topicId": "reading-comprehension-inference",
    "title": "Reading Comprehension: Inference",
    "keyStage": "Key Stage 2",
    "subject": "English",
    "coreAxiom": "Inference is reading between the lines—combining textual clues with background knowledge to deduce meanings, emotions, or motives that the author has not explicitly stated.",
    "cognitiveTrap": "Guessing wild ideas not supported by evidence in the text, or confusing retrieval (finding literal words) with inference (deducing implied meaning).",
    "socraticPivot": "If a text says \"James slammed the door, kicked his bag across the room, and refused to speak,\" how do we know he is angry if the word \"angry\" never appears?",
    "hook": "Detectives solve mysteries using footprints and clues. Reading comprehension inference turns you into a textual detective!",
    "guidedStep": "1. Read the text clue. 2. Ask: What does this action or detail suggest? 3. Support your deduction with \"because the text says...\".",
    "scaffoldHints": {
      "level1": "Inference = Clues from text + What you already know about human behavior.",
      "level2": "\"Show, don't tell\": authors describe trembling hands to show fear rather than writing \"she was afraid\".",
      "level3": "PEE rule: Point (your inference), Evidence (quote from text), Explanation (how the quote proves your point)."
    },
    "questions": [
      {
        "id": "ks2-eng-inf-1",
        "prompt": "Read the excerpt: \"Sarah pulled her woollen scarf tighter around her neck, tucked her shivering hands into her coat pockets, and hurried towards the glowing porch light.\" What can we infer about the weather?",
        "options": [
          "It is cold and chilly outside",
          "It is a sweltering hot summer afternoon",
          "It is completely pitch black with no light anywhere",
          "Sarah has forgotten where she lives"
        ],
        "answerKey": 0,
        "hint": "Look at Sarah's actions: woollen scarf, shivering hands, thick coat.",
        "explanation": "The details of shivering, a woollen scarf, and hands tucked in pockets allow the reader to infer that the weather is cold, even though the text never uses the word \"cold\"."
      },
      {
        "id": "ks2-eng-inf-2",
        "prompt": "Read the excerpt: \"Daniel stared down at the broken vase on the living room floor, biting his lower lip as the sound of his mother's car pulling into the driveway echoed outside.\" What can we infer about Daniel's feelings?",
        "options": [
          "He is anxious, nervous, or worried about getting into trouble",
          "He is overjoyed and excited to show his mother a surprise",
          "He is completely bored and falling asleep",
          "He is proud of his artistic vase-making skill"
        ],
        "answerKey": 0,
        "hint": "Biting one's lower lip while waiting for parents to arrive after an accident shows tension and fear.",
        "explanation": "Biting his lip and hearing his mother's car arrive right after breaking a vase indicates Daniel is nervous and dreading the consequence."
      },
      {
        "id": "ks2-eng-inf-3",
        "prompt": "What is the main difference between a RETRIEVAL question and an INFERENCE question in a reading exam?",
        "options": [
          "Retrieval finds words directly written in the text; inference uses clues to work out what is implied",
          "Retrieval tests spelling; inference tests handwriting",
          "Retrieval is only used in poetry; inference is only used in newspapers",
          "There is no difference; they mean the exact same thing"
        ],
        "answerKey": 0,
        "hint": "Retrieval is \"finding\" facts; inference is \"figuring out\" implied meanings.",
        "explanation": "Retrieval involves extracting facts stated directly on the page, while inference requires interpreting clues to understand feelings, reasons, or atmosphere."
      },
      {
        "id": "ks2-eng-inf-4",
        "prompt": "Read the excerpt: \"Mrs Jones tapped her foot impatiently, crossed her arms, and glanced repeatedly at the wall clock above the empty classroom door.\" What can we infer about Mrs Jones?",
        "options": [
          "She is waiting for someone who is late and feeling frustrated",
          "She is admiring the modern design of the clock face",
          "She is practicing dance steps for a concert",
          "She has just won a teaching award"
        ],
        "answerKey": 0,
        "hint": "Tapping feet, crossed arms, and looking at the clock are classic body language signs.",
        "explanation": "Foot-tapping, crossed arms, and checking the clock are universal body language signals showing impatience while waiting for someone late."
      },
      {
        "id": "ks2-eng-inf-5",
        "prompt": "Read the excerpt: \"The puppy wagged its tail so fast its entire body wiggled as Liam reached for the red rubber ball.\" What can we infer about the puppy?",
        "options": [
          "It is excited, happy, and eager to play fetch",
          "It is terrified and trying to escape from Liam",
          "It is hungry and wants to eat the ball for lunch",
          "It is fast asleep and dreaming"
        ],
        "answerKey": 0,
        "hint": "Vigorous tail-wagging and body wiggling in dogs signify excitement and eagerness.",
        "explanation": "Vigorous tail wagging and whole-body wiggling when seeing a ball indicate intense canine enthusiasm and playfulness."
      },
      {
        "id": "ks2-eng-inf-6",
        "prompt": "Read the excerpt: \"Maya pushed her untouched bowl of soup away, rested her heavy head in her hands, and let out a weary sigh.\" What can we infer about Maya?",
        "options": [
          "She is feeling exhausted, unwell, or troubled and has lost her appetite",
          "She has just won a marathon race and wants to celebrate",
          "She is delighted with how delicious the hot soup tastes",
          "She is playing an energetic video game"
        ],
        "answerKey": 0,
        "hint": "Leaving food untouched, holding a heavy head, and sighing wearily point to fatigue or sickness.",
        "explanation": "Pushing away untouched food combined with holding her head and sighing allows the reader to deduce that Maya is tired, sad, or sick."
      }
    ]
  },
  "ks2:science:earth-space": {
    "topicId": "earth-space",
    "title": "Earth and Space",
    "keyStage": "Key Stage 2",
    "subject": "Science",
    "coreAxiom": "The Earth is a roughly spherical body that rotates on its axis once every 24 hours (causing day and night) and orbits the Sun once every 365.25 days (causing the year and seasons). The Moon is a natural satellite that orbits the Earth roughly every 28 days.",
    "cognitiveTrap": "Believing that the Sun physically moves across the sky around the Earth, or that the Moon produces its own light like a lightbulb.",
    "socraticPivot": "Why does the Sun appear to rise in the east and set in the west if the Sun is actually stationed at the centre of our Solar System?",
    "hook": "If you stand in London at midday, people on the opposite side of the planet in New Zealand are fast asleep in the dark of night! Why?",
    "guidedStep": "1. Identify the Sun as a star at the centre. 2. Recognise Earth's rotation causes day/night. 3. Moon reflects sunlight and orbits Earth.",
    "scaffoldHints": {
      "level1": "The Sun does not move across the sky; Earth spins like a spinning top (rotation) once every 24 hours.",
      "level2": "Day happens when your side of the Earth faces towards the Sun; Night happens when it faces away.",
      "level3": "Orbit vs Rotation: Rotation = spinning on its axis (24 hours = 1 day). Orbit = travelling around the Sun (365 days = 1 year)."
    },
    "questions": [
      {
        "id": "ks2-sci-space-1",
        "prompt": "What causes day and night on Planet Earth?",
        "options": [
          "The Earth spinning (rotating) on its own axis every 24 hours",
          "The Sun travelling in a circle around the Earth",
          "The Moon blocking the Sun's light every evening",
          "Clouds covering the sky as the temperature drops"
        ],
        "answerKey": 0,
        "hint": "Think about the Earth rotating like a spinning globe.",
        "explanation": "Day and night are caused by Earth's rotation on its axis once every 24 hours. As it turns, half faces the Sun (day) and half faces away into space (night)."
      },
      {
        "id": "ks2-sci-space-2",
        "prompt": "Approximately how long does it take for Planet Earth to complete one full orbit around the Sun?",
        "options": [
          "365 and 1/4 days (one year)",
          "24 hours (one day)",
          "28 days (one month)",
          "100 years (one century)"
        ],
        "answerKey": 0,
        "hint": "This is the time it takes to cycle through all four seasons back to your birthday.",
        "explanation": "Earth orbits the Sun in roughly 365.25 days, which forms our calendar year (with an extra leap day added every 4 years)."
      },
      {
        "id": "ks2-sci-space-3",
        "prompt": "Why does the Moon appear to shine brightly in the night sky?",
        "options": [
          "It reflects light coming from the Sun",
          "It produces its own light through nuclear reactions like a star",
          "It is coated in glowing phosphorus crystals",
          "It absorbs street lighting from cities on Earth"
        ],
        "answerKey": 0,
        "hint": "The Moon is not a star; it is a giant rocky ball that acts like a mirror.",
        "explanation": "The Moon has no light of its own; it shines because its rocky surface reflects sunlight back to our eyes on Earth."
      },
      {
        "id": "ks2-sci-space-4",
        "prompt": "What causes the changing seasons (Spring, Summer, Autumn, Winter) on Earth?",
        "options": [
          "The 23.5-degree tilt of the Earth's axis as it orbits the Sun",
          "The Earth getting physically closer and further from the Sun in an oval",
          "Giant heat waves erupting inside the Earth's core",
          "The Moon casting a giant shadow over the oceans"
        ],
        "answerKey": 0,
        "hint": "When a hemisphere tilts towards the Sun, it experiences summer with more direct rays.",
        "explanation": "Earth's axis is tilted at 23.5 degrees. When a hemisphere leans toward the Sun, solar rays hit more directly, creating longer days and summer."
      },
      {
        "id": "ks2-sci-space-5",
        "prompt": "What is the correct order of the four inner rocky planets in our Solar System starting from the Sun outwards?",
        "options": [
          "Mercury, Venus, Earth, Mars",
          "Earth, Mars, Jupiter, Saturn",
          "Venus, Mercury, Mars, Earth",
          "Mars, Earth, Venus, Mercury"
        ],
        "answerKey": 0,
        "hint": "Remember: My Very Easy Method (Mercury, Venus, Earth, Mars).",
        "explanation": "The four inner terrestrial planets in order from the Sun are Mercury, Venus, Earth, and Mars."
      },
      {
        "id": "ks2-sci-space-6",
        "prompt": "What is the imaginary line running through the centre of the Earth from the North Pole to the South Pole called, around which Earth rotates?",
        "options": [
          "The Axis",
          "The Equator",
          "The Tropic of Capricorn",
          "The Prime Meridian"
        ],
        "answerKey": 0,
        "hint": "Earth spins on its tilted _____ once every 24 hours.",
        "explanation": "The axis is the imaginary line connecting the geographic North and South poles about which the Earth spins in its diurnal rotation."
      }
    ]
  },
  "ks2:history:vikings-anglo-saxons": {
    "topicId": "vikings-anglo-saxons",
    "title": "The Vikings & Anglo-Saxons",
    "keyStage": "Key Stage 2",
    "subject": "History",
    "coreAxiom": "Following the fall of Roman Britain, Anglo-Saxon kingdoms established settlements across England. From 793 AD (raid on Lindisfarne monastery), Scandinavian Norse Vikings raided and later settled, culminating in King Alfred the Great dividing England under Danelaw before ultimate unification.",
    "cognitiveTrap": "Believing Vikings were purely horned-helmeted bloodthirsty raiders rather than skilled farmers, traders, craftspeople, and navigators.",
    "socraticPivot": "Why did Vikings target wealthy Christian monasteries like Lindisfarne rather than defended stone fortresses?",
    "hook": "Many English days of the week are named after Norse gods: Thursday is \"Thor's Day\", and Friday is \"Freya's Day\"!",
    "guidedStep": "1. Map the routes of Anglo-Saxon and Viking settlers across the North Sea. 2. Understand Danelaw and Alfred the Great. 3. Examine Viking everyday village life.",
    "scaffoldHints": {
      "level1": "Vikings came across the North Sea from Scandinavia (Norway, Sweden, Denmark) in fast longships.",
      "level2": "Monasteries held valuable gold chalices and manuscripts and had no armed guards, making them easy targets for early raids.",
      "level3": "King Alfred of Wessex defeated the Great Heathen Army and agreed a treaty establishing Danelaw in the north and east of England."
    },
    "questions": [
      {
        "id": "ks2-hist-vik-1",
        "prompt": "Why were early Christian monasteries (such as Lindisfarne in 793 AD) prime targets for Viking raids?",
        "options": [
          "Monasteries held great wealth in gold and jewels and were undefended by soldiers",
          "Monasteries were large military castles guarding the coast",
          "The Vikings wanted to translate Anglo-Saxon religious books into Old Norse",
          "The monks invited the Vikings to trade with them peacefully"
        ],
        "answerKey": 0,
        "hint": "Monks were peaceful and prayed, but churches held valuable treasures.",
        "explanation": "Monasteries were vulnerable, coastal, and packed with valuable treasures (silver, gold, relics) with no armed soldiers to protect them."
      },
      {
        "id": "ks2-hist-vik-2",
        "prompt": "From which northern European region did the Vikings travel when they crossed the North Sea to raid and settle in Britain?",
        "options": [
          "Scandinavia (modern-day Norway, Sweden, and Denmark)",
          "The Mediterranean (Italy and Greece)",
          "North Africa (Egypt and Morocco)",
          "Eastern Asia (China and Japan)"
        ],
        "answerKey": 0,
        "hint": "The Norse homeland was in the far north of Europe with cold fjords.",
        "explanation": "Vikings came from Scandinavia—Norway, Sweden, and Denmark—navigating across rough northern seas in wooden longships."
      },
      {
        "id": "ks2-hist-vik-3",
        "prompt": "Which Anglo-Saxon King of Wessex successfully defended his kingdom against the Great Heathen Army and established the historical region known as the Danelaw?",
        "options": [
          "King Alfred the Great",
          "King Henry VIII",
          "King Arthur",
          "King William the Conqueror"
        ],
        "answerKey": 0,
        "hint": "He is the only English monarch in history officially given the title \"the Great\".",
        "explanation": "King Alfred the Great defeated the Viking leader Guthrum at the Battle of Edington in 878 AD and agreed a treaty dividing England into Wessex and the Danelaw."
      },
      {
        "id": "ks2-hist-vik-4",
        "prompt": "What was \"Danelaw\" in late 9th-century Anglo-Saxon England?",
        "options": [
          "The northern and eastern territories of England where Danish laws and customs held authority",
          "A royal law banning all Viking longships from sailing on rivers",
          "A tax paid by Vikings to Anglo-Saxon monasteries in gold",
          "The secret runic alphabet used only by Viking chieftains"
        ],
        "answerKey": 0,
        "hint": "It was the area under Danish law established after the Treaty of Wedmore.",
        "explanation": "The Danelaw was the territory in northern and eastern England where Viking law and governance prevailed under treaties with the Anglo-Saxons."
      },
      {
        "id": "ks2-hist-vik-5",
        "prompt": "Which technological innovation allowed Viking longships to sail across deep open oceans and also navigate shallow inland rivers?",
        "options": [
          "A shallow draft (keel design) and symmetrical hull that could row or sail in both directions",
          "Heavy cast-iron steam boilers with paddlewheels",
          "Deep underwater propellers powered by electricity",
          "Giant lead weights attached to the bottom of the boat"
        ],
        "answerKey": 0,
        "hint": "Their shallow bottom allowed Vikings to land directly onto sandy beaches without needing a deep harbour.",
        "explanation": "Longships had a shallow draft, enabling them to navigate shallow rivers right up to inland towns and land easily on flat beaches."
      },
      {
        "id": "ks2-hist-vik-6",
        "prompt": "What defensive military tactic did both Anglo-Saxons and Vikings rely upon to repel cavalry and weapon strikes in open pitched battles?",
        "options": [
          "The Shield Wall (warriors standing shoulder-to-shoulder with overlapping wooden shields)",
          "Digging deep trenches with barbed wire",
          "Riding in armoured chariots drawn by four horses",
          "Firing long-range cannons from high hilltop fortifications"
        ],
        "answerKey": 0,
        "hint": "Warriors locked circular shields together edge-to-edge to form an impenetrable wooden wall.",
        "explanation": "The shield wall was the primary infantry tactic of the Anglo-Saxon and Viking era, locking shields edge-to-edge with spears thrusting through gaps."
      }
    ]
  },
  "ks2:geography:world-biomes": {
    "topicId": "world-biomes",
    "title": "World Biomes & Climate Zones",
    "keyStage": "Key Stage 2",
    "subject": "Geography",
    "coreAxiom": "A biome is a large ecological community of plants and animals adapted to a specific regional climate. Major world biomes include Tropical Rainforests, Deserts, Savannas, Temperate Forests, Taiga (boreal), and Tundra.",
    "cognitiveTrap": "Assuming all deserts are blistering hot sand dunes (Antarctica is technically the world's largest desert because of extremely low precipitation).",
    "socraticPivot": "Why do tropical rainforests grow near the Equator while tundra and polar ice sheets exist at the high latitudes near the poles?",
    "hook": "In a tropical rainforest, it rains almost every single afternoon like clockwork! Why?",
    "guidedStep": "1. Identify latitude (Equator receives most direct solar rays). 2. Correlate temperature and rainfall to biome characteristics. 3. Observe plant/animal adaptations.",
    "scaffoldHints": {
      "level1": "Equator = hot and wet (Tropical Rainforest). Tropics of Cancer & Capricorn = dry and arid (Hot Deserts). Poles = freezing cold (Tundra).",
      "level2": "Definition of a desert: Any area receiving less than 250mm of precipitation per year.",
      "level3": "Rainforest layers: Emergent, Canopy (where most animals live), Understorey, Forest Floor."
    },
    "questions": [
      {
        "id": "ks2-geo-biome-1",
        "prompt": "Which global biome is characterised by warm temperatures year-round, extremely high rainfall, and the greatest biodiversity on Earth?",
        "options": [
          "Tropical Rainforest",
          "Hot Desert",
          "Arctic Tundra",
          "Temperate Deciduous Forest"
        ],
        "answerKey": 0,
        "hint": "Located along the Equator with lush green canopies and species like toucans and jaguars.",
        "explanation": "Tropical rainforests receive direct solar radiation at the Equator and abundant rainfall year-round, supporting over 50% of the world's plant and animal species."
      },
      {
        "id": "ks2-geo-biome-2",
        "prompt": "What is the true geographical definition of a desert biome?",
        "options": [
          "An area that receives less than 250 millimetres of precipitation (rain or snow) per year",
          "A land covered entirely in blistering hot red sand dunes",
          "Any region where the temperature never falls below 40 degrees Celsius",
          "A place where no living organisms or plants can survive"
        ],
        "answerKey": 0,
        "hint": "Desert classification depends on low moisture/rain, not just heat.",
        "explanation": "A desert is defined by dryness: receiving under 250mm of precipitation annually. This includes cold deserts like Antarctica as well as hot deserts like the Sahara."
      },
      {
        "id": "ks2-geo-biome-3",
        "prompt": "Which frigid biome, located around the Arctic Circle, features permanently frozen subsoil known as permafrost and low-growing mosses and lichens?",
        "options": [
          "Tundra",
          "Savanna",
          "Chaparral",
          "Tropical Grassland"
        ],
        "answerKey": 0,
        "hint": "Trees cannot grow because of the frozen permafrost subsoil.",
        "explanation": "The Tundra is characterised by extreme cold, low precipitation, short growing seasons, and a layer of permanently frozen subsoil called permafrost."
      },
      {
        "id": "ks2-geo-biome-4",
        "prompt": "In a tropical rainforest, which structural layer consists of dense overlapping treetops 30 metres above ground where most animals, birds, and insects live?",
        "options": [
          "The Canopy",
          "The Forest Floor",
          "The Understorey",
          "The Subterranean Layer"
        ],
        "answerKey": 0,
        "hint": "This leafy roof acts like a giant green umbrella catching most of the sunlight.",
        "explanation": "The canopy acts like a ceiling over the forest, receiving abundant sunlight and fruit, providing food and shelter for the vast majority of rainforest creatures."
      },
      {
        "id": "ks2-geo-biome-5",
        "prompt": "How have desert plants like cacti adapted to survive long droughts with very little water?",
        "options": [
          "Fleshy thick stems to store water and sharp spines instead of wide leaves to minimize water loss",
          "Broad thin leaves that absorb moisture from passing clouds",
          "Floating hollow air sacs that let them drift across sand dunes",
          "Growing tall thin trunks that reach up into cold mountain air"
        ],
        "answerKey": 0,
        "hint": "Spines protect against thirsty animals and prevent transpiration.",
        "explanation": "Cacti store water in succulent stems, use extensive root networks, and replace leaves with spines to minimize moisture loss through transpiration."
      },
      {
        "id": "ks2-geo-biome-6",
        "prompt": "Which tropical biome is characterised by wide rolling grasslands, scattered acacia trees, and dramatic wet and dry seasons, home to large herbivores like zebras and elephants?",
        "options": [
          "The Savanna",
          "The Taiga (Boreal Forest)",
          "The Alpine Tundra",
          "The Temperate Rainforest"
        ],
        "answerKey": 0,
        "hint": "Think of the African plains shown in the Serengeti.",
        "explanation": "The Savanna is a tropical grassland biome found between deserts and rainforests, featuring warm temperatures and distinct seasonal rainfall supporting grazing herds."
      }
    ]
  },
  "ks2:computing:scratch-block-programming": {
    "topicId": "scratch-block-programming",
    "title": "Scratch Block Programming",
    "keyStage": "Key Stage 2",
    "subject": "Computing",
    "coreAxiom": "Block-based programming environments (like Scratch) execute algorithms using visual syntax blocks. Key constructs include Sequence (order of blocks), Selection (if/then conditional decisions), and Iteration (repeat/forever loops). Sprites respond to events (e.g. \"when green flag clicked\").",
    "cognitiveTrap": "Putting blocks inside a loop when they only need to run once, or omitting the \"when green flag clicked\" hat block so the script never triggers.",
    "socraticPivot": "What would happen in a game if you put a character movement block inside a \"repeat 10\" loop versus a \"forever\" loop?",
    "hook": "Every video game you love—from Minecraft to Mario—is constructed out of the exact same computational building blocks: sequences, loops, and conditional choices!",
    "guidedStep": "1. Start with an Event block (Hat block). 2. Add Motion or Looks blocks in sequence. 3. Use Control blocks (Loops and If/Then) for repeated or conditional behavior.",
    "scaffoldHints": {
      "level1": "Green flag block = Start button for your code.",
      "level2": "Loop (repeat/forever) = runs the code inside over and over without having to rewrite it.",
      "level3": "Condition (if <touching edge?> then <bounce>) = checks if something is true before making a decision."
    },
    "questions": [
      {
        "id": "ks2-comp-scratch-1",
        "prompt": "In Scratch, which block is required to make a sprite continuously check forever if it is touching an obstacle throughout the entire game?",
        "options": [
          "A \"forever\" loop containing an \"if... then\" block",
          "A single \"move 10 steps\" block",
          "A \"wait 1 seconds\" block",
          "A \"say Hello! for 2 secs\" block"
        ],
        "answerKey": 0,
        "hint": "It needs to check without ever stopping while the game is running.",
        "explanation": "A \"forever\" loop combined with an \"if... then\" block ensures the condition is continuously evaluated for the duration of the program."
      },
      {
        "id": "ks2-comp-scratch-2",
        "prompt": "What is the purpose of the yellow \"when green flag clicked\" event block placed at the top of a Scratch script?",
        "options": [
          "It acts as the starting trigger that runs the attached code when the user starts the game",
          "It changes the sprite's colour permanently to green",
          "It deletes the current sprite from the stage",
          "It creates a sound effect of a waving flag"
        ],
        "answerKey": 0,
        "hint": "Clicking the green flag on the stage starts execution.",
        "explanation": "\"When green flag clicked\" is a Hat event block that begins running the script whenever the player presses the green play flag."
      },
      {
        "id": "ks2-comp-scratch-3",
        "prompt": "In computing, what is a \"variable\" used for in a Scratch game project?",
        "options": [
          "To store and update data that can change, such as a player's score, health points, or time",
          "To change the font size of the stage backdrop",
          "To connect the computer directly to a printer",
          "To draw circular vectors using the pen tool"
        ],
        "answerKey": 0,
        "hint": "Think of a container that holds a number like Score = 10, then changes to Score = 11.",
        "explanation": "A variable is a named storage container in memory used to hold data values that can be referenced and modified during program execution."
      },
      {
        "id": "ks2-comp-scratch-4",
        "prompt": "What will happen if a sprite runs the block: \"repeat 4 [ move 100 steps, turn right 90 degrees ]\"?",
        "options": [
          "The sprite will draw or walk along the perimeter of a complete square and face its original direction",
          "The sprite will walk in a straight line forever off the screen",
          "The sprite will spin around in place without moving forward",
          "The sprite will disappear into the backdrop"
        ],
        "answerKey": 0,
        "hint": "4 equal sides of 100 steps with four 90-degree right turns make a familiar polygon.",
        "explanation": "Moving forward and turning 90 degrees four times traces out the four sides and corners of a square."
      },
      {
        "id": "ks2-comp-scratch-5",
        "prompt": "What is the computer science term for finding and fixing errors or mistakes in your program code?",
        "options": [
          "Debugging",
          "Downloading",
          "Encrypting",
          "Compressing"
        ],
        "answerKey": 0,
        "hint": "Grace Hopper famously removed a literal moth from an early relay computer.",
        "explanation": "Debugging is the systematic process of identifying, isolating, and rectifying errors (bugs) in software code."
      },
      {
        "id": "ks2-comp-scratch-6",
        "prompt": "In Scratch, which light-blue block category allows a sprite to detect whether it is touching the edge of the stage, another sprite, or a specific colour?",
        "options": [
          "Sensing blocks (e.g. <touching mouse-pointer?>)",
          "Motion blocks",
          "Sound blocks",
          "Pen blocks"
        ],
        "answerKey": 0,
        "hint": "These blocks act like the senses of eyes and touch for your sprite.",
        "explanation": "Sensing blocks provide input conditions (such as touching objects, distances, mouse clicks, and keyboard presses) to trigger game actions."
      }
    ]
  },
  ...CATHOLIC_KS2_KNOWLEDGE,
  ...CATHOLIC_KS2_DIALOGUE_SCRIPTURE_KNOWLEDGE
};
