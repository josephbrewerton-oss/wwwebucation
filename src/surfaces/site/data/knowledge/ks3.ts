// src/data/knowledge/ks3.ts
// Lazy-loaded KS3 National Curriculum Knowledge Pack (offline-first)
import type { CurriculumTopicKnowledge } from './types';
import { CATHOLIC_KS3_KNOWLEDGE } from '../catholic/reKs3CurriculumKnowledge';
import { CATHOLIC_KS3_DIALOGUE_SCRIPTURE_KNOWLEDGE } from '../catholic/reDialogueScriptureKnowledge';

export const KS3_CURRICULUM_KNOWLEDGE: Record<string, CurriculumTopicKnowledge> = {
  "ks3:science:atomic-structure": {
    "topicId": "atomic-structure",
    "title": "Atomic Structure & Periodic Table",
    "keyStage": "Key Stage 3",
    "subject": "Science",
    "coreAxiom": "Atoms consist of a dense central nucleus containing protons (charge +1, mass 1) and neutrons (charge 0, mass 1), surrounded by electrons (charge -1, mass ~1/1840) in energy shells.",
    "cognitiveTrap": "Assuming an atom is a solid sphere or that electrons carry most of the atom's mass.",
    "socraticPivot": "Where is 99.9% of an atom's mass concentrated, and why is most of an atom empty space?",
    "hook": "If the nucleus of an atom were the size of a marble in the center of a football stadium, where would the electrons be?",
    "guidedStep": "Calculate subatomic particles: Atomic number = number of protons. Mass number = protons + neutrons. In neutral atom, electrons = protons.",
    "scaffoldHints": {
      "level1": "The nucleus is the heavy bowling ball in the middle. The electrons are tiny gnats buzzing in the distant stands.",
      "level2": "Protons: +1 (mass 1). Neutrons: 0 (mass 1). Electrons: -1 (negligible mass). Number of protons defines which element it is.",
      "level3": "For Carbon-12: Atomic number = 6 (6 protons, 6 electrons). Mass number = 12 (12 - 6 = 6 neutrons)."
    },
    "questions": [
      {
        "id": "ks3-sci-atom-1",
        "prompt": "Which subatomic particle has a relative charge of -1 and negligible mass orbiting the nucleus?",
        "options": [
          "Electron",
          "Proton",
          "Neutron",
          "Positron"
        ],
        "answerKey": 0,
        "hint": "It orbits in outer energy levels/shells and carries a negative charge.",
        "explanation": "Electrons carry a negative charge (-1) and orbit the nucleus in electron shells with negligible mass (~1/1840 of a proton)."
      },
      {
        "id": "ks3-sci-atom-2",
        "prompt": "An atom has 11 protons, 12 neutrons, and 11 electrons. What is its MASS NUMBER?",
        "options": [
          "23",
          "11",
          "12",
          "34"
        ],
        "answerKey": 0,
        "hint": "Mass number = Protons + Neutrons.",
        "explanation": "Mass number is the total number of protons and neutrons in the nucleus: 11 + 12 = 23 (Sodium)."
      },
      {
        "id": "ks3-sci-atom-3",
        "prompt": "Which two subatomic particles are located together inside the central nucleus of an atom?",
        "options": [
          "Protons and neutrons",
          "Electrons and protons",
          "Neutrons and electrons",
          "Only electrons"
        ],
        "answerKey": 0,
        "hint": "They both have a relative mass of 1 and form the heavy core.",
        "explanation": "The atomic nucleus consists of positively charged protons and uncharged neutrons tightly bound together."
      },
      {
        "id": "ks3-sci-atom-4",
        "prompt": "Why do neutral, uncharged atoms have NO overall electric charge?",
        "options": [
          "The number of positive protons exactly equals the number of negative electrons",
          "Neutrons cancel out all magnetic and electrical fields",
          "Atoms only produce charge when heated above 10,000°C",
          "Electrons and protons have zero mass and zero charge"
        ],
        "answerKey": 0,
        "hint": "Compare the number of +1 charges to -1 charges in a stable neutral atom.",
        "explanation": "In any neutral atom, the number of positive protons in the nucleus equals the number of negative electrons orbiting it (+1 and -1 balance to 0)."
      },
      {
        "id": "ks3-sci-atom-5",
        "prompt": "What is the maximum number of electrons that can occupy the first (innermost) energy shell in an atom?",
        "options": [
          "2",
          "8",
          "18",
          "32"
        ],
        "answerKey": 0,
        "hint": "Hydrogen has 1 and Helium fills this first shell with 2.",
        "explanation": "The innermost shell can hold a maximum of 2 electrons, while the second and third shells can hold up to 8 electrons each."
      },
      {
        "id": "ks3-sci-atom-6",
        "prompt": "Which fundamental property determines which chemical element an atom is on the Periodic Table?",
        "options": [
          "The atomic number (number of protons in its nucleus)",
          "The number of neutrons in its outer shell",
          "The overall physical weight in grams",
          "The temperature at which it was formed"
        ],
        "answerKey": 0,
        "hint": "Every Carbon atom has 6 of these, and every Oxygen atom has 8.",
        "explanation": "An element's identity is defined strictly by its atomic number (number of protons). If proton number changes, it becomes a different element."
      }
    ]
  },
  "ks3:science:cell-biology": {
    "topicId": "cell-biology",
    "title": "Cell Biology & Microscopy",
    "keyStage": "Key Stage 3",
    "subject": "Science",
    "coreAxiom": "Cells are the fundamental building blocks of all living organisms. Plant cells contain a cell wall, chloroplasts, and permanent vacuole, which animal cells lack.",
    "cognitiveTrap": "Confusing cell membrane (controls what enters/exits) with cell wall (provides rigid structural support).",
    "socraticPivot": "Why can animal cells change shape and move flexibly, while plant cells remain rigid like wooden blocks?",
    "hook": "Why do plants stand upright without having a bony skeleton like humans?",
    "guidedStep": "Distinguish shared organelles (nucleus, cytoplasm, cell membrane, mitochondria, ribosomes) from plant-only organelles (cellulose cell wall, permanent vacuole, chloroplasts).",
    "scaffoldHints": {
      "level1": "Plant cells have a cardboard box around them (cell wall) and mini solar panels (chloroplasts) to make food from light.",
      "level2": "Both plant and animal cells have: nucleus (controls cell), cytoplasm (chemical reactions occur), cell membrane (gatekeeper), mitochondria (respiration).",
      "level3": "Plant cells uniquely have: cellulose cell wall (strength/turgor), permanent vacuole (cell sap), and chloroplasts (chlorophyll for photosynthesis)."
    },
    "questions": [
      {
        "id": "ks3-sci-cell-1",
        "prompt": "Which organelle is found in plant cells to absorb light for photosynthesis, but is NEVER found in animal cells?",
        "options": [
          "Chloroplast",
          "Mitochondria",
          "Nucleus",
          "Cell membrane"
        ],
        "answerKey": 0,
        "hint": "Contains green chlorophyll to trap sunlight.",
        "explanation": "Chloroplasts contain green chlorophyll which absorbs sunlight for photosynthesis; animal cells do not photosynthesize."
      },
      {
        "id": "ks3-sci-cell-2",
        "prompt": "What is the function of the cell membrane in both plant and animal cells?",
        "options": [
          "It regulates what substances enter and leave the cell",
          "It provides rigid structural support to keep the plant upright",
          "It stores the genetic DNA in the center",
          "It produces food using sunlight"
        ],
        "answerKey": 0,
        "hint": "It acts like a security guard or semi-permeable boundary.",
        "explanation": "The cell membrane is a selectively permeable barrier controlling the movement of substances into and out of the cell."
      },
      {
        "id": "ks3-sci-cell-3",
        "prompt": "What vital biological process occurs inside the mitochondria of plant and animal cells?",
        "options": [
          "Aerobic cellular respiration to release usable energy (ATP)",
          "Photosynthesis using green chlorophyll pigments",
          "Storing solid food waste indefinitely",
          "Replicating the cell wall during mitosis"
        ],
        "answerKey": 0,
        "hint": "Mitochondria are often referred to as the \"powerhouses\" of the cell.",
        "explanation": "Mitochondria are the sites of aerobic respiration, combining glucose with oxygen to release energy for cellular processes."
      },
      {
        "id": "ks3-sci-cell-4",
        "prompt": "Which organelle acts as the control center of the cell and encloses the genetic DNA chromosomes?",
        "options": [
          "The nucleus",
          "The vacuole",
          "The ribosome",
          "The cytoplasm"
        ],
        "answerKey": 0,
        "hint": "Found in eukaryotic cells holding hereditary information.",
        "explanation": "The nucleus contains genetic material (DNA) organized into chromosomes, directing enzyme production and cellular division."
      },
      {
        "id": "ks3-sci-cell-5",
        "prompt": "If a student uses a microscope with a 10× eyepiece lens and a 40× objective lens, what is the TOTAL MAGNIFICATION of the specimen?",
        "options": [
          "400×",
          "50×",
          "40×",
          "4000×"
        ],
        "answerKey": 0,
        "hint": "Total magnification = Eyepiece lens magnification × Objective lens magnification.",
        "explanation": "Total magnification is calculated by multiplying: 10 × 40 = 400×."
      },
      {
        "id": "ks3-sci-cell-6",
        "prompt": "What is the essential function of ribosomes in living cells?",
        "options": [
          "Synthesizing proteins by assembling amino acids",
          "Pumping water out of the cell through osmosis",
          "Digesting toxic chemicals into carbon gas",
          "Reflecting ultraviolet light away from the nucleus"
        ],
        "answerKey": 0,
        "hint": "Ribosomes read mRNA instructions to build vital structural molecules and enzymes.",
        "explanation": "Ribosomes are the cellular factories responsible for protein synthesis according to the genetic code."
      }
    ]
  },
  "ks3:maths:linear-equations": {
    "topicId": "linear-equations",
    "title": "Linear Equations",
    "keyStage": "Key Stage 3",
    "subject": "Mathematics",
    "coreAxiom": "An algebraic equation is balanced like scales; whatever operation is applied to one side must be applied equally to the other side to isolate the unknown variable.",
    "cognitiveTrap": "Moving numbers across the equals sign without reversing their operation (e.g. changing +5 to +5 instead of -5).",
    "socraticPivot": "If 3x + 7 = 22, what inverse operations must you perform to leave x completely on its own?",
    "hook": "Think of an old-fashioned balance scale: if you take 5 grams off the left side, what happens unless you take 5 grams off the right side?",
    "guidedStep": "Isolate the variable by applying inverse operations in reverse BIDMAS order (undo addition/subtraction first, then multiplication/division).",
    "scaffoldHints": {
      "level1": "Equation = balance scale. To isolate x, peel away surrounding numbers by doing the exact opposite operation to both sides.",
      "level2": "Inverse pairs: + pairs with - ; × pairs with ÷. If 2x + 4 = 16: subtract 4 from both sides (2x = 12), then divide by 2 (x = 6).",
      "level3": "Always check your answer: substitute x = 6 back into original equation: 2(6) + 4 = 12 + 4 = 16. Correct!"
    },
    "questions": [
      {
        "id": "ks3-mat-eq-1",
        "prompt": "Solve for x: 4x + 7 = 31",
        "options": [
          "x = 6",
          "x = 8",
          "x = 5",
          "x = 9.5"
        ],
        "answerKey": 0,
        "hint": "Step 1: Subtract 7 from both sides. Step 2: Divide both sides by 4.",
        "explanation": "4x + 7 = 31 -> 4x = 31 - 7 = 24 -> x = 24 / 4 = 6."
      },
      {
        "id": "ks3-mat-eq-2",
        "prompt": "Solve for y: 2(y - 3) = 14",
        "options": [
          "y = 10",
          "y = 4",
          "y = 7",
          "y = 8.5"
        ],
        "answerKey": 0,
        "hint": "Divide both sides by 2 first: y - 3 = 7, then add 3.",
        "explanation": "Divide both sides by 2: y - 3 = 7. Add 3 to both sides: y = 10. (Alternatively expand: 2y - 6 = 14 -> 2y = 20 -> y = 10)."
      },
      {
        "id": "ks3-mat-eq-3",
        "prompt": "Solve for x: 5x - 8 = 3x + 12",
        "options": [
          "x = 10",
          "x = 2",
          "x = 5",
          "x = 8"
        ],
        "answerKey": 0,
        "hint": "Subtract 3x from both sides first to get 2x - 8 = 12, then add 8.",
        "explanation": "5x - 3x = 12 + 8 -> 2x = 20 -> x = 10."
      },
      {
        "id": "ks3-mat-eq-4",
        "prompt": "Solve for x: (x + 4) / 3 = 5",
        "options": [
          "x = 11",
          "x = 19",
          "x = 15",
          "x = 7"
        ],
        "answerKey": 0,
        "hint": "Multiply both sides by 3 to clear the denominator, then subtract 4.",
        "explanation": "(x + 4) = 5 × 3 = 15 -> x = 15 - 4 = 11."
      },
      {
        "id": "ks3-mat-eq-5",
        "prompt": "Solve for x: 18 - 2x = 6",
        "options": [
          "x = 6",
          "x = 12",
          "x = -6",
          "x = 4"
        ],
        "answerKey": 0,
        "hint": "Subtract 18 from both sides (-2x = -12), then divide by -2.",
        "explanation": "-2x = 6 - 18 = -12 -> x = -12 / -2 = 6."
      },
      {
        "id": "ks3-mat-eq-6",
        "prompt": "Sam thinks of a secret number n, multiplies it by 4, and adds 3. If the final answer is 27, what is the value of n?",
        "options": [
          "n = 6",
          "n = 7",
          "n = 8",
          "n = 5"
        ],
        "answerKey": 0,
        "hint": "Form the equation 4n + 3 = 27, subtract 3, then divide by 4.",
        "explanation": "4n + 3 = 27 -> 4n = 24 -> n = 6. Checking: 4(6) + 3 = 24 + 3 = 27."
      }
    ]
  },
  "ks3:maths:pythagoras-theorem": {
    "topicId": "pythagoras-theorem",
    "title": "Pythagoras Theorem",
    "keyStage": "Key Stage 3",
    "subject": "Mathematics",
    "coreAxiom": "In any right-angled triangle, the area of the square on the hypotenuse (longest side opposite the right angle) equals the sum of the areas of the squares on the other two sides: a² + b² = c².",
    "cognitiveTrap": "Applying Pythagoras theorem to non-right-angled triangles, or forgetting to take the square root at the final step.",
    "socraticPivot": "Why must you always identify the hypotenuse first before substituting numbers into a² + b² = c²?",
    "hook": "If you walk 3 miles North and then 4 miles East, how far are you from where you started in a direct straight line?",
    "guidedStep": "1. Identify right angle and hypotenuse c. 2. Calculate a² and b². 3. Add to find c². 4. Square root to find c.",
    "scaffoldHints": {
      "level1": "The hypotenuse is always the longest side, directly opposite the 90-degree right angle.",
      "level2": "Formula: a² + b² = c². If legs are 3 and 4: 3² = 9, 4² = 16. 9 + 16 = 25. c = √25 = 5.",
      "level3": "If finding a shorter leg a: rearrange to a² = c² - b². Always subtract from the hypotenuse squared!"
    },
    "questions": [
      {
        "id": "ks3-mat-pyth-1",
        "prompt": "In a right-angled triangle, the two shorter sides are 6 cm and 8 cm. What is the length of the hypotenuse?",
        "options": [
          "10 cm",
          "14 cm",
          "100 cm",
          "12 cm"
        ],
        "answerKey": 0,
        "hint": "6² + 8² = 36 + 64 = 100. Now take the square root of 100.",
        "explanation": "a² + b² = c² -> 6² + 8² = 36 + 64 = 100 -> c = √100 = 10 cm."
      },
      {
        "id": "ks3-mat-pyth-2",
        "prompt": "In a right-angled triangle, the hypotenuse is 13 cm and one of the shorter legs is 5 cm. What is the length of the third side?",
        "options": [
          "12 cm",
          "8 cm",
          "144 cm",
          "18 cm"
        ],
        "answerKey": 0,
        "hint": "Rearrange formula: a² = c² - b² = 13² - 5² = 169 - 25 = 144.",
        "explanation": "a² = 13² - 5² = 169 - 25 = 144 -> a = √144 = 12 cm."
      },
      {
        "id": "ks3-mat-pyth-3",
        "prompt": "A right-angled triangle has perpendicular legs of length 9 m and 12 m. What is the hypotenuse length?",
        "options": [
          "15 m",
          "21 m",
          "225 m",
          "18 m"
        ],
        "answerKey": 0,
        "hint": "9² = 81, 12² = 144. 81 + 144 = 225.",
        "explanation": "c² = 9² + 12² = 81 + 144 = 225 -> c = √225 = 15 m."
      },
      {
        "id": "ks3-mat-pyth-4",
        "prompt": "A 5-metre ladder leans against a vertical wall. The base of the ladder is placed 3 metres away from the wall on level ground. How high up the wall does the ladder reach?",
        "options": [
          "4 metres",
          "2 metres",
          "8 metres",
          "3.5 metres"
        ],
        "answerKey": 0,
        "hint": "The ladder is the hypotenuse (5 m). Height² = 5² - 3² = 25 - 9 = 16.",
        "explanation": "Height² = 5² - 3² = 25 - 9 = 16 -> Height = √16 = 4 metres."
      },
      {
        "id": "ks3-mat-pyth-5",
        "prompt": "Which set of three side lengths forms a valid right-angled triangle (a Pythagorean triple)?",
        "options": [
          "7 cm, 24 cm, 25 cm",
          "5 cm, 6 cm, 7 cm",
          "4 cm, 5 cm, 6 cm",
          "8 cm, 10 cm, 12 cm"
        ],
        "answerKey": 0,
        "hint": "Test if a² + b² = c²: 7² + 24² = 49 + 576 = 625 = 25².",
        "explanation": "7² + 24² = 49 + 576 = 625, and 25² = 625. Since 625 = 625, this is a right-angled triangle."
      },
      {
        "id": "ks3-mat-pyth-6",
        "prompt": "In any right-angled triangle, where is the hypotenuse always located?",
        "options": [
          "Directly opposite the 90-degree right angle (and it is always the longest side)",
          "Adjacent to the smallest acute angle",
          "Along the horizontal bottom edge only",
          "It can be any of the three sides at random"
        ],
        "answerKey": 0,
        "hint": "Look directly across from the square right-angle corner box.",
        "explanation": "The hypotenuse is defined geometrically as the longest side of a right-angled triangle, always situated directly opposite the right angle."
      }
    ]
  },
  "ks3:maths:probability-venn": {
    "topicId": "probability-venn",
    "title": "Probability & Venn Diagrams",
    "keyStage": "Key Stage 3",
    "subject": "Mathematics",
    "coreAxiom": "Probability of a single event is P(E) = (number of favourable outcomes) / (total number of possible outcomes), always bounded between 0 and 1. For complementary events, P(not E) = 1 - P(E). In Venn diagrams, the intersection (A ∩ B) represents elements in BOTH sets, and the union (A ∪ B) represents elements in EITHER or BOTH sets.",
    "cognitiveTrap": "Expressing probability as a ratio of favourable to unfavourable outcomes (odds) rather than over the total, or double-counting the intersection in Venn diagram unions.",
    "socraticPivot": "If there are 3 red balls and 7 blue balls in a bag, why is the probability of picking red 3/10 and NOT 3/7?",
    "hook": "Why do weather forecasters say there is a \"30% chance of rain\", and what is the exact probability that it will NOT rain?",
    "guidedStep": "1. Count total elements in the sample space. 2. Count favourable outcomes. 3. Form fraction favourable/total. 4. In Venn diagrams, fill the intersection first to prevent double-counting.",
    "scaffoldHints": {
      "level1": "Probabilities are always fractions between 0 (impossible) and 1 (certain). The denominator must ALWAYS be the TOTAL count.",
      "level2": "P(not happening) = 1 - P(happening). If P(win) = 2/5, then P(lose) = 1 - 2/5 = 3/5.",
      "level3": "Intersection (∩) = overlap of both circles. Union (∪) = everything inside either circle: n(A ∪ B) = n(A) + n(B) - n(A ∩ B)."
    },
    "questions": [
      {
        "id": "ks3-mat-prob-1",
        "prompt": "A standard fair 6-sided die is rolled once. What is the probability of rolling a prime number (2, 3, or 5)?",
        "options": [
          "1/2 (or 3/6)",
          "1/3",
          "3/3",
          "2/6"
        ],
        "answerKey": 0,
        "hint": "There are 3 prime numbers (2, 3, 5) out of 6 possible numbers on the die.",
        "explanation": "Favourable outcomes = 3 (numbers 2, 3, 5). Total outcomes = 6. Probability = 3/6 = 1/2."
      },
      {
        "id": "ks3-mat-prob-2",
        "prompt": "In a class of 30 students, 18 play football and 12 play rugby, while 5 play both sports. How many students play football OR rugby (the union)?",
        "options": [
          "25 students",
          "30 students",
          "5 students",
          "15 students"
        ],
        "answerKey": 0,
        "hint": "Remember to subtract the 5 students who play both so they are not counted twice: 18 + 12 - 5.",
        "explanation": "Union = Football + Rugby - Both = 18 + 12 - 5 = 25 students."
      },
      {
        "id": "ks3-mat-prob-3",
        "prompt": "If the probability of a commuter train arriving on time tomorrow is 0.82, what is the probability that it arrives late (complementary event)?",
        "options": [
          "0.18",
          "0.82",
          "0.28",
          "0.08"
        ],
        "answerKey": 0,
        "hint": "The sum of an event happening and not happening is always 1: P(late) = 1 - 0.82.",
        "explanation": "Complementary rule: P(not E) = 1 - P(E) = 1 - 0.82 = 0.18."
      },
      {
        "id": "ks3-mat-prob-4",
        "prompt": "A bag contains 4 red, 5 green, and 11 yellow marbles. If one marble is drawn at random, what is the probability of selecting a green marble?",
        "options": [
          "1/4 (or 5/20)",
          "5/15",
          "1/5",
          "5/16"
        ],
        "answerKey": 0,
        "hint": "Total marbles = 4 + 5 + 11 = 20. Favourable = 5.",
        "explanation": "Probability = favourable / total = 5 / 20 = 1/4 (or 0.25)."
      },
      {
        "id": "ks3-mat-prob-5",
        "prompt": "In Venn diagram set notation, what does the intersection symbol ∩ (e.g. A ∩ B) represent?",
        "options": [
          "Elements that belong to BOTH set A and set B simultaneously",
          "Elements that belong to set A OR set B or both",
          "Elements that do not belong to either set",
          "The total number of elements in the universal set"
        ],
        "answerKey": 0,
        "hint": "The overlapping central section where both sets meet.",
        "explanation": "Intersection (A ∩ B) denotes the set of elements common to both sets."
      },
      {
        "id": "ks3-mat-prob-6",
        "prompt": "A card is drawn from a standard shuffled deck of 52 playing cards. What is the probability of drawing an Ace?",
        "options": [
          "1/13 (or 4/52)",
          "1/52",
          "1/4",
          "4/13"
        ],
        "answerKey": 0,
        "hint": "There are 4 Aces in a 52-card deck (one in each suit).",
        "explanation": "Probability = 4 / 52 = 1 / 13."
      }
    ]
  },
  "ks3:spanish:present-tense-regular-verbs": {
    "topicId": "present-tense-regular-verbs",
    "title": "Spanish Present Tense: Regular Verbs (-ar, -er, -ir)",
    "keyStage": "Key Stage 3",
    "subject": "Spanish",
    "coreAxiom": "Spanish verbs are grouped into three conjugation paradigms (-ar, -er, -ir). To conjugate in the present tense, remove the infinitive ending and append person-specific endings (e.g., -o, -as/-es, -a/-e, -amos/-emos/-imos, -áis/-éis/-ís, -an/-en). Subject pronouns (yo, tú) are frequently omitted because the verb ending indicates the subject.",
    "cognitiveTrap": "Always writing subject pronouns (e.g., \"Yo hablo\" every time) or applying -ar verb endings to -er/-ir verbs (e.g., writing \"yo comas\" instead of \"tú comes\").",
    "socraticPivot": "Why is \"Hablo español\" completely understood without needing to say \"Yo\"?",
    "hook": "Why do Spanish verbs look like secret codes that tell you WHO is doing the action in just the last two letters?",
    "guidedStep": "1. Identify the stem (habl-). 2. Check the verb ending class (-ar). 3. Append the correct personal ending (-o, -as, -a, -amos, -áis, -an).",
    "scaffoldHints": {
      "level1": "The ending changes depending on who does it: -o is always \"I\" (yo).",
      "level2": "For -ar verbs (hablar): hablo (I speak), hablas (you speak), habla (he/she speaks), hablamos (we speak), hablan (they speak).",
      "level3": "For -er (comer): como, comes, come, comemos, coméis, comen. For -ir (vivir): vivo, vives, vive, vivimos, vivís, viven."
    },
    "questions": [
      {
        "id": "ks3-spa-verb-1",
        "prompt": "Which is the correct form of the verb \"hablar\" for \"We speak\" (nosotros)?",
        "options": [
          "Hablamos",
          "Hablan",
          "Hablas",
          "Hablo"
        ],
        "answerKey": 0,
        "hint": "-amos is the first-person plural ending for regular -ar verbs.",
        "explanation": "For regular -ar verbs, the \"nosotros\" (we) ending is -amos: hablar -> nosotros hablamos."
      },
      {
        "id": "ks3-spa-verb-2",
        "prompt": "How do you say \"They eat\" using the regular verb \"comer\"?",
        "options": [
          "Comen",
          "Comemos",
          "Comes",
          "Coman"
        ],
        "answerKey": 0,
        "hint": "For -er verbs, the third-person plural (\"ellos/ellas\") ending is -en.",
        "explanation": "For regular -er verbs in the present indicative, the \"ellos/ellas\" ending is -en: comer -> comen."
      },
      {
        "id": "ks3-spa-verb-3",
        "prompt": "How do you conjugate the regular verb \"vivir\" (to live) for \"I live\" (yo)?",
        "options": [
          "Vivo",
          "Vives",
          "Viven",
          "Vivimos"
        ],
        "answerKey": 0,
        "hint": "Almost all regular verbs take -o for the first-person singular \"yo\" in the present tense.",
        "explanation": "Remove the -ir ending from vivir to find the stem \"viv-\", then append -o to get \"vivo\" (I live)."
      },
      {
        "id": "ks3-spa-verb-4",
        "prompt": "How do you say \"You speak\" when addressing a friend informally (tú) with \"hablar\"?",
        "options": [
          "Hablas",
          "Habla",
          "Hablo",
          "Hablamos"
        ],
        "answerKey": 0,
        "hint": "The informal \"tú\" ending for -ar verbs ends in -as.",
        "explanation": "For regular -ar verbs, the \"tú\" form takes -as: hablar -> tú hablas."
      },
      {
        "id": "ks3-spa-verb-5",
        "prompt": "What is the correct present tense form of \"escribir\" (to write) for \"We write\" (nosotros)?",
        "options": [
          "Escribimos",
          "Escribemos",
          "Escriban",
          "Escribo"
        ],
        "answerKey": 0,
        "hint": "For regular -ir verbs, the \"nosotros\" ending retains the letter i (-imos).",
        "explanation": "Regular -ir verbs use -imos for the nosotros form: escribir -> escribimos."
      },
      {
        "id": "ks3-spa-verb-6",
        "prompt": "Why do Spanish speakers often say \"Hablo inglés\" instead of \"Yo hablo inglés\"?",
        "options": [
          "Because the verb ending \"-o\" already makes it 100% clear that the subject is \"yo\" (I)",
          "Because Spanish grammar completely forbids the use of the word \"yo\"",
          "Because \"yo\" can only be spoken by kings and teachers",
          "Because subject pronouns slow down the internet in Spain"
        ],
        "answerKey": 0,
        "hint": "Spanish is a pro-drop (pronoun-dropping) language because verb conjugations encode the person.",
        "explanation": "Since the inflectional ending \"-o\" uniquely signals the first person singular, the subject pronoun \"yo\" is redundant and usually omitted."
      }
    ]
  },
  "ks3:history:industrial-revolution": {
    "topicId": "industrial-revolution",
    "title": "The Industrial Revolution",
    "keyStage": "Key Stage 3",
    "subject": "History",
    "coreAxiom": "The Industrial Revolution (c. 1760-1840) transformed Britain from an agrarian economy to an industrial powerhouse through steam power (James Watt), mechanized textile manufacture, coal mining, railways, and rapid urban migration.",
    "cognitiveTrap": "Believing industrialization benefited everyone equally from the start, ignoring child labour, pollution, and slum conditions.",
    "socraticPivot": "How did the steam engine change not just factories, but where people lived and how time itself was organized?",
    "hook": "Before 1750, nearly 80% of Britons worked in farming. Within 100 years, most lived in crowded industrial cities!",
    "guidedStep": "Analyze the causes (coal deposits, capital, empire raw materials, technology) and human consequences (Factory Acts, trade unions).",
    "scaffoldHints": {
      "level1": "Steam power replaced human and animal muscle, allowing factories to run continuously anywhere near coal and water.",
      "level2": "Cities grew rapidly (urbanisation), creating severe public health crises like cholera epidemics and child labour abuses.",
      "level3": "The 1833 Factory Act began state regulation by banning textile work for children under nine."
    },
    "questions": [
      {
        "id": "ks3-hist-ind-1",
        "prompt": "How did James Watt's rotary steam engine revolutionize factory production during the Industrial Revolution?",
        "options": [
          "It enabled continuous mechanical rotary motion anywhere, freeing factories from having to locate beside fast-flowing rivers",
          "It eliminated the need for coal and powered machines entirely using natural solar energy",
          "It stopped all urban migration by guaranteeing equal farmland for every peasant",
          "It made all manufacturing completely automated so no human workers were needed"
        ],
        "answerKey": 0,
        "hint": "Early factories used waterwheels and had to sit by rivers. Steam engines changed that location requirement.",
        "explanation": "Watt's improved steam engine converted reciprocal piston motion into rotary power, allowing mills to be built in urban centres near coalfields."
      },
      {
        "id": "ks3-hist-ind-2",
        "prompt": "Why did the British Parliament pass the 1833 Factory Act during the height of industrialization?",
        "options": [
          "To curb severe child labour abuses by banning textile employment for children under nine and setting maximum working hours",
          "To ban steam engines and return all manufacturing to rural domestic cottages",
          "To force every British factory to double adult working hours to eighteen hours daily",
          "To make trade unions legally mandatory for all factory managers"
        ],
        "answerKey": 0,
        "hint": "Campaigners like Lord Shaftesbury exposed the terrible working conditions of young children in textile mills.",
        "explanation": "The 1833 Factory Act was Britain's first major piece of labour welfare legislation, prohibiting employment of children under nine and establishing factory inspectors."
      },
      {
        "id": "ks3-hist-ind-3",
        "prompt": "What was the primary cause of rapid urbanisation in British cities like Manchester and Birmingham between 1780 and 1850?",
        "options": [
          "Enclosure of common land and mechanized textile factories drew hundreds of thousands of rural agricultural workers to seek wage labour",
          "A royal decree forced all farmers to vacate the countryside to make room for royal parks",
          "Epidemics in rural villages made agriculture impossible, leaving cities as the only habitable places",
          "Foreign invasion along coastal ports forced all citizens to retreat to inland manufacturing towns"
        ],
        "answerKey": 0,
        "hint": "Think about where jobs moved when cottage industries were replaced by massive mechanized steam-powered mills.",
        "explanation": "Agricultural changes (enclosure) and the concentration of steam-powered machinery in urban mills created an enormous migration of labour into industrial cities."
      },
      {
        "id": "ks3-hist-ind-4",
        "prompt": "How did George Stephenson's \"Rocket\" and the development of passenger railways alter British economic life?",
        "options": [
          "Railways drastically reduced transport costs and transit times for raw coal, heavy manufactured goods, and workers across Britain",
          "Railways caused Britain to abandon maritime overseas trade completely in favor of local train travel",
          "Trains could only transport luxury goods for royalty and had zero effect on industrial coal movement",
          "Railways were banned in commercial cities because horses were deemed faster and safer"
        ],
        "answerKey": 0,
        "hint": "Before railways, heavy goods like coal had to crawl along canals or horse-drawn wagons.",
        "explanation": "The railway boom linked industrial centres directly to ports and coal deposits, standardizing time and driving economic growth nationwide."
      },
      {
        "id": "ks3-hist-ind-5",
        "prompt": "Who were the \"Luddites\" and why did they protest violently in northern England between 1811 and 1816?",
        "options": [
          "Skilled textile craft workers who smashed mechanized shearing frames and power looms that were destroying their wages and livelihoods",
          "Coal miners demanding that all steam train lines be shut down",
          "Factory owners petitioning Parliament for lower import tariffs",
          "A religious movement that refused to use any metal tools"
        ],
        "answerKey": 0,
        "hint": "Named after the mythical leader Ned Ludd; they attacked mechanical power looms.",
        "explanation": "Luddites were skilled hand-weavers and artisans who destroyed mechanized factory frames in secret raids because machines undercut their artisan status and pay."
      },
      {
        "id": "ks3-hist-ind-6",
        "prompt": "What geological advantage was fundamental in enabling Britain to become the \"Workshop of the World\" during the Industrial Revolution?",
        "options": [
          "Rich, accessible domestic seams of coal and iron ore located near fast transport waterways and coastal ports",
          "Vast deposits of raw gold and diamond mines across the Scottish Highlands",
          "Tropical climate conditions that allowed rubber trees to grow in Yorkshire",
          "Extensive natural oil wells bubbling to the surface in the Midlands"
        ],
        "answerKey": 0,
        "hint": "Fossil fuel to fire steam engine boilers and smelt iron for locomotives and machinery.",
        "explanation": "Britain possessed abundant, easily accessible coalfields (e.g. South Wales, Yorkshire, Newcastle) and iron ore, providing the essential fuel and material for steam power and heavy industry."
      }
    ]
  },
  "ks3:geography:plate-tectonics": {
    "topicId": "plate-tectonics",
    "title": "Plate Tectonics & Hazards",
    "keyStage": "Key Stage 3",
    "subject": "Geography",
    "coreAxiom": "The lithosphere is divided into tectonic plates driven by mantle convection currents, slab pull, and ridge push, generating earthquakes, tsunamis, and volcanic arcs along constructive, destructive, conservative, and collision boundaries.",
    "cognitiveTrap": "Thinking continental drift is fast or that conservative boundaries generate explosive volcanoes.",
    "socraticPivot": "Why do earthquakes occur at conservative boundaries like the San Andreas Fault, but explosive composite volcanoes do not?",
    "hook": "The Himalayas are still growing taller every year because India is crashing into Asia at the speed of human hair growth!",
    "guidedStep": "Classify plate margins: Destructive (subduction, ocean trench, stratovolcanoes), Constructive (mid-ocean ridges), Conservative (friction, strike-slip earthquakes).",
    "scaffoldHints": {
      "level1": "Destructive margins = dense oceanic plate subducts beneath lighter continental plate and melts.",
      "level2": "Conservative margins = plates grind past each other horizontally; no crust created or destroyed, so no volcanoes.",
      "level3": "Collision zones = two continental plates of equal density collide, crumpling upward into fold mountains (Himalayas)."
    },
    "questions": [
      {
        "id": "ks3-geo-tec-1",
        "prompt": "Why do conservative (transform) plate boundaries (e.g. the San Andreas Fault) produce severe earthquakes but NO volcanoes?",
        "options": [
          "Plates slide past each other horizontally without subduction or mantle magma rising to the surface",
          "The crust is too cold for any tectonic activity to occur along the boundary",
          "Conservative boundaries only occur deep under ice sheets where lava cannot melt through",
          "The friction between the plates completely dissolves all molten rock into water"
        ],
        "answerKey": 0,
        "hint": "To get a volcano, you need magma rising through a gap or melting from a subducted plate.",
        "explanation": "Conservative boundaries involve horizontal shearing. Stress builds up as plates stick, then releases as an earthquake. Since no plate subducts or pulls apart, no magma rises."
      },
      {
        "id": "ks3-geo-tec-2",
        "prompt": "At a destructive (convergent) plate margin between oceanic and continental crust, why does the oceanic plate subduct beneath the continental plate?",
        "options": [
          "The oceanic plate is denser and heavier than the buoyant continental crust",
          "The continental crust is submerged deeper in the mantle",
          "Ocean water pushes the continental crust upward like a boat",
          "Tectonic plates always move strictly from east to west due to Earth rotation"
        ],
        "answerKey": 0,
        "hint": "Consider the mineral composition and density of basaltic oceanic crust vs granitic continental crust.",
        "explanation": "Dense, basaltic oceanic crust sinks beneath the lighter, granitic continental crust into the subduction zone, where partial melting generates explosive composite volcanoes."
      },
      {
        "id": "ks3-geo-tec-3",
        "prompt": "What geologic feature is characteristically formed along a constructive (divergent) plate boundary such as the Mid-Atlantic Ridge?",
        "options": [
          "New oceanic lithosphere formed by magma rising to fill the separating rift valley",
          "Fold mountain ranges created by two continental landmasses crumpling",
          "Deep ocean trenches where one plate plunges into the asthenosphere",
          "Completely flat plains with no volcanic or seismic activity whatsoever"
        ],
        "answerKey": 0,
        "hint": "Constructive means new crust is being built as plates pull apart.",
        "explanation": "As plates diverge at constructive margins, basaltic magma wells up from the mantle, cools against seawater, and creates brand-new seafloor along a mid-ocean ridge."
      },
      {
        "id": "ks3-geo-tec-4",
        "prompt": "Which tectonic plate margin type formed the massive Himalayan mountain range?",
        "options": [
          "A collision boundary where two continental plates of equal buoyancy crumple upwards",
          "A conservative strike-slip fault sliding horizontally",
          "A constructive oceanic divergent ridge pulling apart",
          "A volcanic hotspot plume deep beneath the sea floor"
        ],
        "answerKey": 0,
        "hint": "The Indo-Australian plate crashed into the Eurasian plate, crumpling continental crust into fold mountains.",
        "explanation": "Collision margins occur when two continental plates meet; neither can subduct due to equal low density, forcing the rock crust to crumple upwards into towering fold mountain ranges."
      },
      {
        "id": "ks3-geo-tec-5",
        "prompt": "What is the geographic term for the location on the Earth's surface situated directly above where an earthquake rupture initiates underground?",
        "options": [
          "The Epicentre",
          "The Focus (Hypocentre)",
          "The Caldera",
          "The Rift Valley"
        ],
        "answerKey": 0,
        "hint": "The underground rupture point is the focus; the surface point directly overhead is the epi-...",
        "explanation": "The epicentre is the point on Earth's surface vertically directly above the hypocentre (focus) where seismic energy is first released."
      },
      {
        "id": "ks3-geo-tec-6",
        "prompt": "How does an undersea megathrust earthquake at a subduction zone trigger a devastating tsunami wave?",
        "options": [
          "Sudden vertical displacement of the seafloor shifts the entire water column above, radiating high-velocity ocean waves",
          "The heat from underwater lava boils all the sea into steam waves",
          "Hurricane winds generated underground push surface water ashore",
          "Tsunamis are caused entirely by gravitational tidal pulls from Jupiter"
        ],
        "answerKey": 0,
        "hint": "When the overriding plate springs upward, it lifts millions of tons of seawater.",
        "explanation": "During a megathrust subduction quake, the ocean floor suddenly thrusts upwards or drops, displacing massive volumes of ocean water that race across the sea as tsunami waves."
      }
    ]
  },
  "ks3:geography:urbanisation-mega-cities": {
    "topicId": "urbanisation-mega-cities",
    "title": "Urbanisation & Mega Cities",
    "keyStage": "Key Stage 3",
    "subject": "Geography",
    "coreAxiom": "Urbanisation is the increasing proportion of a country's population living in towns and cities, driven by rural-to-urban migration (push and pull factors) and high rates of natural increase, resulting in the rapid emergence of megacities (populations over 10 million).",
    "cognitiveTrap": "Confusing the absolute growth of a city with urbanisation (which is the proportion of total population living in urban areas), or assuming push factors attract migrants.",
    "socraticPivot": "Why are the fastest-growing megacities today located primarily in Low-Income Countries (LICs) and Newly Emerging Economies (NEEs) rather than High-Income Countries (HICs)?",
    "hook": "In 1950 there were only two megacities in the entire world (Tokyo and New York); today there are over 30, with cities like Lagos adding thousands of new residents every single day!",
    "guidedStep": "Distinguish push factors (drought, lack of rural jobs, famine) from pull factors (higher wages, healthcare, education), and examine urban challenges such as squatter settlements (favelas) and traffic congestion.",
    "scaffoldHints": {
      "level1": "Push factors drive people away from rural countryside; pull factors attract people toward urban cities.",
      "level2": "Megacities have populations exceeding 10 million people (e.g. Tokyo, Mumbai, São Paulo, Lagos).",
      "level3": "In HICs, urbanisation rates have slowed down or stabilized, whereas LICs/NEEs experience rapid urban growth due to rural-to-urban migration combined with high birth rates."
    },
    "questions": [
      {
        "id": "ks3-geo-urb-1",
        "prompt": "What is the standard geographical definition of a \"Megacity\"?",
        "options": [
          "A continuous urban metropolitan area with a total population exceeding 10 million people",
          "Any capital city that contains more than 1 million residents",
          "A city that covers a geographic area larger than 5,000 square kilometers",
          "A financial district that generates at least 50% of a nation's gross domestic product"
        ],
        "answerKey": 0,
        "hint": "The threshold is based on population size, in the tens of millions.",
        "explanation": "By international demographic convention (UN Habitat), a megacity is an urban agglomeration with a population of over 10 million residents (e.g. Tokyo, Delhi, Shanghai, São Paulo)."
      },
      {
        "id": "ks3-geo-urb-2",
        "prompt": "Which of the following represents an authentic \"push factor\" driving rural-to-urban migration in Low-Income Countries (LICs)?",
        "options": [
          "Prolonged agricultural drought, desertification, and crop failure in rural farming communities",
          "Better tertiary education opportunities and specialized university hospitals in the capital city",
          "Higher formal wages and reliable electricity grids in central commercial districts",
          "Exciting cultural entertainment and modern public transport systems"
        ],
        "answerKey": 0,
        "hint": "Push factors are negative pressures that force people away from their rural origin.",
        "explanation": "Push factors are negative conditions (drought, conflict, poverty, lack of rural services) that compel people to leave rural areas. Better services and jobs in the city are pull factors."
      },
      {
        "id": "ks3-geo-urb-3",
        "prompt": "Why do squatter settlements (such as favelas in Brazil or slums in Mumbai) frequently form on steep hillsides or flood-prone marshes on the urban periphery?",
        "options": [
          "Migrants lack capital and build on marginal, hazardous land that developers and government cannot commercially use",
          "Municipal governments officially zone steep hillsides specifically for luxury residential developments",
          "Steep terrain provides natural cooling that prevents tropical diseases from spreading",
          "Building on steep slopes eliminates the legal need to install foundations or structural supports"
        ],
        "answerKey": 0,
        "hint": "Consider land value, affordability, and the vulnerability of un-regulated terrain.",
        "explanation": "New rural migrants arriving with little or no money are forced onto marginal land unsuitable for formal construction—such as unstable steep slopes prone to deadly landslides or contaminated marshes."
      },
      {
        "id": "ks3-geo-urb-4",
        "prompt": "Which sustainable urban management strategy was pioneered in Curitiba (Brazil) to curb vehicle congestion and reduce air emissions?",
        "options": [
          "A high-capacity Bus Rapid Transit (BRT) network with dedicated bus lanes and pre-boarding tube stations",
          "Banning all motorized vehicles across the entire city and requiring residents to walk",
          "Paving over city parks to construct twelve-lane elevated motorways through every neighborhood",
          "Relocating the entire municipal population to rural agricultural communes"
        ],
        "answerKey": 0,
        "hint": "Curitiba designed an innovative, low-cost public transport system using dedicated bus corridors.",
        "explanation": "Curitiba's Bus Rapid Transit (BRT) system introduced dedicated arterial bus corridors and raised cylindrical boarding tubes, moving millions of passengers daily at a fraction of the cost of a subway."
      },
      {
        "id": "ks3-geo-urb-5",
        "prompt": "Besides rural-to-urban migration, what other primary demographic mechanism drives rapid urban population growth in LIC megacities?",
        "options": [
          "High rates of natural increase (birth rates significantly exceeding death rates among young migrant populations)",
          "Elderly retirees moving from abroad into urban centre nursing homes",
          "Massive migration of city dwellers moving outwards into rural villages",
          "Lower life expectancy combined with falling fertility rates"
        ],
        "answerKey": 0,
        "hint": "Rural migrants are predominantly young adults who marry and start families in the city.",
        "explanation": "Because rural-to-urban migrants are mostly young adults in their prime reproductive years, high birth rates outpace mortality, generating high natural increase."
      },
      {
        "id": "ks3-geo-urb-6",
        "prompt": "What is the \"Urban Heat Island\" effect observed in dense modern metropolises?",
        "options": [
          "Urban areas experience significantly warmer surface and atmospheric temperatures than surrounding rural areas due to dark asphalt, concrete thermal mass, and artificial heat emissions",
          "Cities are naturally closer to volcanic hotspots than rural farmland",
          "Air conditioning units create warm clouds that hover permanently over suburbs",
          "City buildings reflect 100% of solar radiation back into deep outer space"
        ],
        "answerKey": 0,
        "hint": "Concrete and tarmac absorb solar radiation during the day and re-radiate it slowly at night.",
        "explanation": "Building materials (concrete, tarmac) absorb heat, combined with reduced vegetation evapotranspiration and vehicular exhaust, creating an urban microclimate several degrees warmer than rural environs."
      }
    ]
  },
  "ks3:geography:glacial-landscapes": {
    "topicId": "glacial-landscapes",
    "title": "Glacial Landscapes",
    "keyStage": "Key Stage 3",
    "subject": "Geography",
    "coreAxiom": "Glaciers shape upland landscapes through freeze-thaw weathering, plucking, and abrasion, carving distinctive erosional landforms (corries, arêtes, pyramidal peaks, and U-shaped glacial troughs) and depositing unsorted till to form moraines.",
    "cognitiveTrap": "Confusing V-shaped river valleys (carved by vertical river erosion) with U-shaped glacial troughs (carved by valley glaciers with steep sides and wide flat floors).",
    "socraticPivot": "How does the cross-profile of a glacial trough (U-shaped valley) visually reveal that ice eroded both the valley sides and floor simultaneously?",
    "hook": "During the last Ice Age, an ice sheet over a kilometer thick completely covered Scotland and Northern England, grinding solid mountain granite into powder!",
    "guidedStep": "Identify processes: freeze-thaw weathering, plucking (meltwater freezes around rock and tears it away), abrasion (sandpapering bedrock with embedded stones).",
    "scaffoldHints": {
      "level1": "Plucking tears rocks from the valley floor; abrasion scratches and polishes the rock like sandpaper.",
      "level2": "A corrie (or cirque) is an armchair-shaped hollow on a mountainside where glacial snow accumulates.",
      "level3": "A U-shaped valley (glacial trough) has steep, sheer cliff sides and a wide, flat valley floor."
    },
    "questions": [
      {
        "id": "ks3-geo-gla-1",
        "prompt": "How does glacial \"plucking\" operate to detach bedrock from an upland mountain slope?",
        "options": [
          "Subglacial meltwater freezes into bedrock cracks and tears blocks away as the glacier slides downhill",
          "Rocks carried on the glacier surface melt the mountain through chemical friction",
          "Winds blowing off the glacier blast loose sand grains against exposed cliffs",
          "Gravity alone causes mountains to instantly collapse whenever ice melts"
        ],
        "answerKey": 0,
        "hint": "Think about meltwater freezing in cracks and adhering to the moving glacier.",
        "explanation": "As a glacier moves, basal meltwater penetrates bedrock fractures, freezes, and bonds rock to the base of the ice. As the glacier continues downhill, it plucks the shattered blocks away."
      },
      {
        "id": "ks3-geo-gla-2",
        "prompt": "What knife-edge mountain ridge is formed when two adjacent corries (cirques) erode backwards into each other on opposite sides of a mountain?",
        "options": [
          "An arête (e.g. Striding Edge in the Lake District)",
          "A drumlin",
          "A kettle lake",
          "A terminal moraine"
        ],
        "answerKey": 0,
        "hint": "French for \"fishbone\" or edge; a sharp, steep-sided ridge between two hollows.",
        "explanation": "An arête is a narrow, steep-sided, knife-like ridge formed when two neighbouring corries erode back-to-back through plucking and freeze-thaw weathering."
      },
      {
        "id": "ks3-geo-gla-3",
        "prompt": "What sharp, pyramid-shaped mountain summit (such as the Matterhorn in the Alps) forms when three or more corries erode backwards towards a single central point?",
        "options": [
          "A Pyramidal Peak",
          "An Esker",
          "A Hanging Valley",
          "A Roche Moutonnée"
        ],
        "answerKey": 0,
        "hint": "Three or more cirques backing into one another sculpt a pointed pyramid.",
        "explanation": "When three or more corries erode back-to-back on a mountain summit, freeze-thaw weathering and plucking carve steep, triangular arêtes meeting at a central pyramidal peak."
      },
      {
        "id": "ks3-geo-gla-4",
        "prompt": "What distinctive cross-sectional valley shape is carved out when a powerful valley glacier bulldozes and widens a pre-existing V-shaped river valley?",
        "options": [
          "A wide, flat-bottomed U-shaped valley (glacial trough) with steep, sheer rock sides",
          "A narrow V-shaped gorge with interlocking spurs",
          "A perfectly circular crater basin",
          "A multi-tiered canyon carved by subterranean winds"
        ],
        "answerKey": 0,
        "hint": "Glacial ice carves both the valley floor and valley walls simultaneously.",
        "explanation": "A glacier possesses enormous mass and erosive power, shearing away interlocking spurs and gouging a broad, flat valley floor bounded by steep vertical rock walls (a U-shaped glacial trough)."
      },
      {
        "id": "ks3-geo-gla-5",
        "prompt": "What is the geological name for the unsorted, angular mixture of boulders, clay, and gravel dumped directly by a glacier as it melts?",
        "options": [
          "Glacial Till (or Boulder Clay)",
          "Alluvial silt",
          "Sorted river shingle",
          "Volcanic tephra"
        ],
        "answerKey": 0,
        "hint": "Unlike river deposits which are sorted by size, glacial deposits are completely unsorted and angular.",
        "explanation": "Glacial till (boulder clay) is deposited directly by melting ice; because ice does not sort by weight, sediment ranges from microscopic rock flour to car-sized boulders."
      },
      {
        "id": "ks3-geo-gla-6",
        "prompt": "What type of moraine ridge marks the furthest maximum forward advance of a valley glacier down a mountain valley?",
        "options": [
          "A Terminal Moraine",
          "A Medial Moraine",
          "A Lateral Moraine",
          "A Ground Moraine"
        ],
        "answerKey": 0,
        "hint": "Marks the \"terminus\" or end snout of the ice sheet at its maximum extent.",
        "explanation": "A terminal moraine is a high curved ridge of unsorted glacial debris deposited across the valley floor at the glacier's snout, recording its maximum historical advance."
      }
    ]
  },
  "ks3:english:gothic-literature": {
    "topicId": "gothic-literature",
    "title": "Gothic Literature",
    "keyStage": "Key Stage 3",
    "subject": "English",
    "coreAxiom": "Gothic literature explores themes of terror, the supernatural, isolation, psychological dread, uncanny doubles (doppelgängers), and transgression, often set in ruined castles, decaying estates, or sublime wild landscapes.",
    "cognitiveTrap": "Confusing generic horror (jump scares/blood) with Gothic literature (sublime awe, psychological decay, atmospheric dread).",
    "socraticPivot": "How do 19th-century Gothic texts like \"Frankenstein\" and \"Jekyll and Hyde\" reflect Victorian anxieties about unchecked scientific power?",
    "hook": "Why are Gothic stories almost always set in crumbling castles, midnight storms, or dark foggy alleyways?",
    "guidedStep": "Identify key Gothic conventions: the sublime, pathetic fallacy, the uncanny (unheimlich), framing narratives, and taboo.",
    "scaffoldHints": {
      "level1": "Gothic settings create atmospheric dread: isolated mansions, crypts, violent weather, and shadows.",
      "level2": "The sublime is a feeling of overwhelming awe and terror when confronting vast nature or immense danger.",
      "level3": "Pathetic fallacy reflects the characters' psychological turmoil through external weather (e.g. raging storms)."
    },
    "questions": [
      {
        "id": "ks3-eng-got-1",
        "prompt": "In Gothic literature, what does the literary concept of \"the sublime\" describe?",
        "options": [
          "A simultaneous feeling of breathtaking awe, insignificance, and terrifying grandeur when confronting vast nature or the unknown",
          "A humorous comic relief scene designed to make the audience laugh after a scare",
          "The simple physical feeling of comfort beside a warm domestic fireplace",
          "A strict grammatical rhyming pattern used exclusively in Victorian poetry"
        ],
        "answerKey": 0,
        "hint": "Think of Edmund Burke's philosophy: being amazed and frightened at the same time by towering mountains or violent storms.",
        "explanation": "The sublime refers to an aesthetic experience that inspires awe, wonder, and deep terror at nature's overwhelming scale, a cornerstone of Gothic literature."
      },
      {
        "id": "ks3-eng-got-2",
        "prompt": "Which literary device is employed when an author uses stormy, violent weather and howling wind to mirror a character's internal madness or grief?",
        "options": [
          "Pathetic fallacy",
          "Alliteration",
          "Onomatopoeia",
          "Rhyming couplet"
        ],
        "answerKey": 0,
        "hint": "Attributing human emotions and moods to nature and external atmospheric elements.",
        "explanation": "Pathetic fallacy projects human emotions onto nature and weather, a classic convention used in Gothic novels to build psychological tension and foreboding."
      },
      {
        "id": "ks3-eng-got-3",
        "prompt": "In Mary Shelley's classic 1818 Gothic novel \"Frankenstein\", what timeless archetype does Victor Frankenstein represent?",
        "options": [
          "The tragic overreacher whose hubris leads him to transgress natural and divine laws",
          "A brave medieval knight fighting mythical dragons for gold",
          "An innocent pastoral shepherd content with a simple country life",
          "A comic servant who solves mysteries with common sense"
        ],
        "answerKey": 0,
        "hint": "Victor tries to conquer death and create life without considering the moral consequences.",
        "explanation": "Victor Frankenstein is the classic Gothic overreacher whose scientific arrogance and desire for god-like power result in catastrophe and isolation."
      },
      {
        "id": "ks3-eng-got-4",
        "prompt": "What German psychological concept (popularized by Sigmund Freud and used in Gothic analysis) describes something that is familiar yet strangely, terrifyingly foreign?",
        "options": [
          "The Uncanny (Das Unheimliche)",
          "Zeitgeist",
          "Weltschmerz",
          "Bildungsroman"
        ],
        "answerKey": 0,
        "hint": "Translates literally as \"un-homely\"; something that should have remained secret but has come to light.",
        "explanation": "The uncanny (das Unheimliche) describes the psychological terror provoked by things that are eerily familiar yet distorted or alien (such as wax figures, ghosts, or doppelgängers)."
      },
      {
        "id": "ks3-eng-got-5",
        "prompt": "In Robert Louis Stevenson's \"The Strange Case of Dr Jekyll and Mr Hyde\", what central Gothic theme is explored through the relationship between Jekyll and Hyde?",
        "options": [
          "The duality of human nature and the dark, repressed impulses lurking beneath Victorian respectability",
          "The triumph of modern industrial machinery over traditional craftsmanship",
          "The importance of international maritime trade routes to the British Empire",
          "A romantic comedy celebrating rural family courtship"
        ],
        "answerKey": 0,
        "hint": "One respectable public gentleman hiding a sinister, uninhibited alter ego.",
        "explanation": "Jekyll and Hyde embodies the Doppelgänger motif, exposing Victorian societal hypocrisy and the dual nature of man torn between moral duty and primitive desires."
      },
      {
        "id": "ks3-eng-got-6",
        "prompt": "Which typical architectural and geographic settings are most emblematic of traditional Gothic fiction?",
        "options": [
          "Isolated ruined medieval castles, subterranean vaults, decaying ancestral estates, and windswept moors",
          "Sunlit modern suburban shopping centres and cheerful amusement parks",
          "Clean, minimalist hospital laboratories with bright fluorescent lighting",
          "Busy international airport terminals during daytime rush hour"
        ],
        "answerKey": 0,
        "hint": "Settings that evoke claustrophobia, past family sins, decay, and physical isolation.",
        "explanation": "Gothic fiction relies on settings of decay, isolation, and antiquity—ruined abbeys, castles, and labyrinths—which manifest psychological entrapment and ancestral guilt."
      }
    ]
  },
  "ks3:mfl:french-present-routine": {
    "topicId": "french-present-routine",
    "title": "French: Present Tense & Daily Routine",
    "keyStage": "Key Stage 3",
    "subject": "Modern Foreign Languages",
    "coreAxiom": "Describing daily routines in French requires reflexive verbs (verbes pronominaux) such as \"se réveiller\" (to wake up) and \"se doucher\" (to shower). The reflexive pronoun (me, te, se, nous, vous, se) must be placed directly BEFORE the conjugated verb in the present tense.",
    "cognitiveTrap": "Applying English word order by placing the pronoun after the verb (e.g., writing \"Je réveille me\" or omitting the reflexive pronoun altogether: \"Je lève à 7h\").",
    "socraticPivot": "Why does French require \"je ME réveille\" (I wake MYSELF) when English just says \"I wake up\"?",
    "hook": "In French, you don't just brush teeth—you brush *to yourself* the teeth: \"Je me brosse les dents\"!",
    "guidedStep": "Match the subject to its reflexive pronoun: Je -> me, Tu -> te, Il/Elle -> se, Nous -> nous, Vous -> vous, Ils/Elles -> se. Conjugate regular -er verb endings (-e, -es, -e, -ons, -ez, -ent).",
    "scaffoldHints": {
      "level1": "Reflexive pronouns: Je me, Tu te, Il/Elle se, Nous nous, Vous vous, Ils/Elles se.",
      "level2": "The pronoun sits directly in front of the verb: \"Je me lève\" (I get up).",
      "level3": "Before a vowel or silent h, \"me/te/se\" elide to \"m'/t'/s'\": \"Je m'habille\" (I get dressed)."
    },
    "questions": [
      {
        "id": "ks3-mfl-fr-rout-1",
        "prompt": "Which sentence correctly expresses \"I wake up at seven o'clock\" in French with proper reflexive syntax?",
        "options": [
          "Je me réveille à sept heures",
          "Je réveille me à sept heures",
          "Je réveille à sept heures",
          "Me réveille je à sept heures"
        ],
        "answerKey": 0,
        "hint": "The reflexive pronoun \"me\" must stand directly before the conjugated verb \"réveille\".",
        "explanation": "In French present tense, reflexive pronouns precede the conjugated verb: \"Je me réveille à sept heures\"."
      },
      {
        "id": "ks3-mfl-fr-rout-2",
        "prompt": "Which reflexive pronoun correctly completes the sentence: \"Nous ____ couchons à dix heures du soir\" (We go to bed at 10 PM)?",
        "options": [
          "nous (\"Nous nous couchons\")",
          "vous",
          "se",
          "me"
        ],
        "answerKey": 0,
        "hint": "The reflexive pronoun for the subject pronoun \"nous\" is also \"nous\".",
        "explanation": "For the first person plural \"nous\", the reflexive pronoun is \"nous\", resulting in the double form: \"Nous nous couchons\"."
      },
      {
        "id": "ks3-mfl-fr-rout-3",
        "prompt": "How do you correctly say \"I brush my teeth\" in French using the reflexive verb \"se brosser\"?",
        "options": [
          "Je me brosse les dents",
          "Je brosse mes dents",
          "Je me brosse mes dents",
          "Moi brosse les dents"
        ],
        "answerKey": 0,
        "hint": "In French reflexive body part expressions, use \"le/la/les\", not possessive adjectives: \"Je me brosse les dents\".",
        "explanation": "French uses reflexive pronouns with definite articles for body parts: \"Je me brosse les dents\" (literally, \"I brush to myself the teeth\")."
      },
      {
        "id": "ks3-mfl-fr-rout-4",
        "prompt": "How does the reflexive pronoun \"se\" behave before a vowel sound in \"Elle s'habille\" (She gets dressed)?",
        "options": [
          "It elides to \"s'\" before the silent 'h' of \"habiller\"",
          "It stays \"se\" without elision",
          "It changes to \"sa\"",
          "It moves behind the verb"
        ],
        "answerKey": 0,
        "hint": "Silent 'h' and vowels trigger elision with an apostrophe in French.",
        "explanation": "\"Me\", \"te\", and \"se\" elide to \"m'\", \"t'\", and \"s'\" before vowels and silent h: \"Elle s'habille\"."
      },
      {
        "id": "ks3-mfl-fr-rout-5",
        "prompt": "How is a reflexive verb made negative in the present tense, such as \"I do not get up early\"?",
        "options": [
          "Je ne me lève pas tôt (\"ne ... pas\" surrounds both the reflexive pronoun and conjugated verb)",
          "Je me ne lève pas tôt",
          "Je lève me pas tôt",
          "Je pas me lève tôt"
        ],
        "answerKey": 0,
        "hint": "\"Ne\" comes before the pronoun; \"pas\" comes after the verb.",
        "explanation": "Negative brackets \"ne ... pas\" enclose the reflexive pronoun and conjugated verb together: \"Je ne me lève pas tôt\"."
      },
      {
        "id": "ks3-mfl-fr-rout-6",
        "prompt": "Which reflexive French verb means \"to hurry up\" when you are late for school?",
        "options": [
          "Se dépêcher (e.g. \"Dépêche-toi!\")",
          "Se promener",
          "Se reposer",
          "Se coucher"
        ],
        "answerKey": 0,
        "hint": "Think of the imperative \"Dépêche-toi!\" (Hurry up!).",
        "explanation": "\"Se dépêcher\" means to hurry up; \"se promener\" is to go for a walk, \"se reposer\" is to rest."
      }
    ]
  },
  "ks3:mfl:french-passe-compose": {
    "topicId": "french-passe-compose",
    "title": "French: Passé Composé with Avoir & Être",
    "keyStage": "Key Stage 3",
    "subject": "Modern Foreign Languages",
    "coreAxiom": "The Passé Composé narrates completed past actions. Most verbs take \"avoir\" as the auxiliary (J'ai mangé), but 16 specific movement/state-change verbs (DR & MRS VANDERTRAMP) plus all reflexive verbs require \"être\" and their past participles MUST agree in gender (-e) and number (-s) with the subject.",
    "cognitiveTrap": "Using \"avoir\" for verbs of movement (e.g. \"J'ai allé au cinéma\" instead of \"Je suis allé(e) au cinéma\") and forgetting to add \"-e\" or \"-s\" for feminine or plural subjects with \"être\".",
    "socraticPivot": "If Marie says \"Je suis allée\", why did she add an extra \"e\" at the end of the participle?",
    "hook": "The mnemonic DR & MRS VANDERTRAMP remembers the 16 elite French verbs that use \"être\" in the past tense!",
    "guidedStep": "Step 1: Choose auxiliary (avoir for most verbs, être for DR & MRS VANDERTRAMP + reflexives). Step 2: Form past participle (-er -> -é, -ir -> -i, -re -> -u). Step 3: If using être, add agreement.",
    "scaffoldHints": {
      "level1": "DR & MRS VANDERTRAMP: Devenir, Revenir, Monter, Rester, Sortir, Venir, Aller, Naître, Descendre, Entrer, Rentrer, Tomber, Retourner, Arriver, Mourir, Partir.",
      "level2": "With \"être\", the participle acts like an adjective: \"Elle est allée\" (add -e for feminine), \"Ils sont allés\" (add -s for plural).",
      "level3": "With \"avoir\", the past participle does NOT agree with the subject: \"Elle a mangé une pomme\"."
    },
    "questions": [
      {
        "id": "ks3-mfl-fr-pass-1",
        "prompt": "Claire is writing in her diary about yesterday: \"Hier, je ____ au parc.\" Which option correctly completes her sentence using the verb \"aller\"?",
        "options": [
          "suis allée (Uses \"être\" because \"aller\" is a movement verb, with \"-e\" for feminine Claire)",
          "ai allé (Uses \"avoir\" without agreement)",
          "suis allé (Uses \"être\" but forgets feminine agreement for Claire)",
          "ai allée (Confuses auxiliary \"avoir\" with agreement)"
        ],
        "answerKey": 0,
        "hint": "\"Aller\" is in DR & MRS VANDERTRAMP, so it takes \"être\" and agrees with feminine subject Claire.",
        "explanation": "\"Aller\" takes the auxiliary \"être\" (Je suis) and Claire is feminine singular, so the participle takes an extra \"-e\" (allée)."
      },
      {
        "id": "ks3-mfl-fr-pass-2",
        "prompt": "Which option correctly translates \"We ate a pizza yesterday\" into French?",
        "options": [
          "Hier, nous avons mangé une pizza",
          "Hier, nous sommes mangé une pizza",
          "Hier, nous avons mangés une pizza",
          "Hier, nous sommes mangeant une pizza"
        ],
        "answerKey": 0,
        "hint": "\"Manger\" is a normal non-movement verb and uses the auxiliary \"avoir\" without subject agreement.",
        "explanation": "Regular verbs like \"manger\" take \"avoir\" (nous avons) and a regular past participle ending in -é (mangé)."
      },
      {
        "id": "ks3-mfl-fr-pass-3",
        "prompt": "In the sentence \"Mes soeurs sont arrivées à l'école\", why is the past participle spelled \"arrivées\" with both an \"e\" and an \"s\"?",
        "options": [
          "Because \"arriver\" uses the auxiliary \"être\", so the participle must agree with the feminine plural subject \"Mes soeurs\"",
          "Because all French past participles must end in -ées",
          "Because the school building is feminine",
          "Because the sentence is in the future tense"
        ],
        "answerKey": 0,
        "hint": "With \"être\", add -e for feminine and -s for plural: feminine plural = -ées.",
        "explanation": "With auxiliary \"être\", the participle behaves like an adjective and agrees with the subject: \"Mes soeurs\" is feminine plural, adding \"-e\" (fem) and \"-s\" (plural)."
      },
      {
        "id": "ks3-mfl-fr-pass-4",
        "prompt": "What is the irregular past participle of the common French verb \"faire\" (to do / make) in \"J'ai ____ mes devoirs\"?",
        "options": [
          "fait",
          "faisé",
          "faision",
          "fart"
        ],
        "answerKey": 0,
        "hint": "Irregular past participle ending in -t: \"J'ai fait\".",
        "explanation": "The past participle of \"faire\" is irregular: \"fait\" (e.g. J'ai fait mes devoirs = I did my homework)."
      },
      {
        "id": "ks3-mfl-fr-pass-5",
        "prompt": "What is the irregular past participle of the verb \"prendre\" (to take) in \"Il a ____ le bus\"?",
        "options": [
          "pris",
          "prendu",
          "prené",
          "praint"
        ],
        "answerKey": 0,
        "hint": "Similar to \"compris\" (understood); ends in -s.",
        "explanation": "The past participle of \"prendre\" is \"pris\" (Il a pris le bus = He took the bus)."
      },
      {
        "id": "ks3-mfl-fr-pass-6",
        "prompt": "In the DR & MRS VANDERTRAMP rule, which verb means \"to fall\", taking \"être\" in the passé composé?",
        "options": [
          "Tomber (e.g. \"Il est tombé\")",
          "Tourner",
          "Travailler",
          "Trouver"
        ],
        "answerKey": 0,
        "hint": "T in VANDERTRAMP: Tomber = to fall.",
        "explanation": "\"Tomber\" (to fall) belongs to the 16 DR & MRS VANDERTRAMP verbs and uses \"être\": \"Il est tombé dans l'escalier\"."
      }
    ]
  },
  "ks3:mfl:spanish-free-time": {
    "topicId": "spanish-free-time",
    "title": "Spanish: Free Time & Hobbies",
    "keyStage": "Key Stage 3",
    "subject": "Modern Foreign Languages",
    "coreAxiom": "The verb \"gustar\" (to like) functions differently than English: the liked object or activity is the grammatical subject. Use \"me gusta\" + singular noun or infinitive verb (Me gusta jugar), and \"me gustan\" + plural noun (Me gustan los deportes).",
    "cognitiveTrap": "Saying \"Yo gusto el fútbol\" by translating English \"I like\" directly, or using \"me gusta\" before plural nouns (\"Me gusta los videojuegos\").",
    "socraticPivot": "Why does Spanish say \"Me gustan los libros\" with an \"n\" at the end when talking about books, but \"Me gusta el libro\" for one book?",
    "hook": "In Spanish, you don't like things; things are pleasing *to you*!",
    "guidedStep": "Determine if what follows is singular or plural. Singular or infinitive = \"me gusta\". Plural = \"me gustan\". Precede with indirect object pronoun (me, te, le, nos, os, les).",
    "scaffoldHints": {
      "level1": "Me gusta + 1 thing or verb: \"Me gusta bailar\", \"Me gusta la música\".",
      "level2": "Me gustan + plural things: \"Me gustan las películas\", \"Me gustan los deportes\".",
      "level3": "Never say \"Yo gusto\". The pronouns are: Me gusta(n), Te gusta(n), Le gusta(n), Nos gusta(n)."
    },
    "questions": [
      {
        "id": "ks3-mfl-es-free-1",
        "prompt": "Which Spanish sentence correctly translates: \"I like video games\" (los videojuegos)?",
        "options": [
          "Me gustan los videojuegos (Uses \"gustan\" because \"videojuegos\" is plural)",
          "Me gusta los videojuegos (Fails plural agreement)",
          "Yo gusto los videojuegos (Incorrect literal translation from English)",
          "Me gusto los videojuegos (Incorrect verb conjugation)"
        ],
        "answerKey": 0,
        "hint": "\"Los videojuegos\" is plural, so the verb must be plural.",
        "explanation": "Because \"los videojuegos\" is plural, the verb \"gustar\" must take the plural ending: \"Me gustan los videojuegos\"."
      },
      {
        "id": "ks3-mfl-es-free-2",
        "prompt": "How do you say \"We like to read books\" in Spanish?",
        "options": [
          "Nos gusta leer libros (Uses \"gusta\" because the grammatical subject is the singular infinitive verb \"leer\")",
          "Nos gustan leer libros (Incorrectly makes verb plural before an infinitive)",
          "Nosotros gustamos leer libros (Literal error)",
          "Nos gustamos los libros (Reflexive mistake)"
        ],
        "answerKey": 0,
        "hint": "When \"gustar\" is followed by an infinitive action verb, always use the singular form \"gusta\".",
        "explanation": "Infinitive verbs acting as subjects take the singular verb form: \"Nos gusta leer libros\" (Reading books pleases us)."
      },
      {
        "id": "ks3-mfl-es-free-3",
        "prompt": "Which Spanish phrase translates \"I play football\" in the present tense?",
        "options": [
          "Juego al fútbol",
          "Hago el fútbol",
          "Toco el fútbol",
          "Juegas el fútbol"
        ],
        "answerKey": 0,
        "hint": "Sport ball games use \"jugar a + definite article\": juego al fútbol.",
        "explanation": "In Spanish, sports involving balls or teams use \"jugar a + el\" = \"jugar al\" (Juego al fútbol)."
      },
      {
        "id": "ks3-mfl-es-free-4",
        "prompt": "Which verb is typically paired with non-team athletic activities like swimming (\"natación\") or gymnastics (\"gimnasia\")?",
        "options": [
          "Hacer (e.g. \"Hago natación\", \"Hago gimnasia\")",
          "Jugar",
          "Tocar",
          "Mirar"
        ],
        "answerKey": 0,
        "hint": "\"Hacer\" means to do / practice.",
        "explanation": "Individual sports without balls use the verb \"hacer\": \"Hago natación\" (I do swimming), \"Hago ciclismo\" (I do cycling)."
      },
      {
        "id": "ks3-mfl-es-free-5",
        "prompt": "How do you ask a friend informally: \"Do you like pop music?\" in Spanish?",
        "options": [
          "¿Te gusta la música pop?",
          "¿Te gustan la música pop?",
          "¿Tú gustas la música pop?",
          "¿Le gusta tú música pop?"
        ],
        "answerKey": 0,
        "hint": "Use the informal 2nd-person indirect pronoun \"te\".",
        "explanation": "To ask an informal friend (\"tú\"), the indirect object pronoun is \"te\": \"¿Te gusta la música pop?\"."
      },
      {
        "id": "ks3-mfl-es-free-6",
        "prompt": "Which Spanish verb means \"to hate\" when expressing strong dislike for an activity (e.g. \"I hate doing homework\")?",
        "options": [
          "Odiar (\"Odio hacer los deberes\")",
          "Encantar",
          "Preferir",
          "Esperar"
        ],
        "answerKey": 0,
        "hint": "\"Odio\" comes from \"odiar\" (to hate).",
        "explanation": "\"Odiar\" conjugates like a regular verb: \"Odio hacer los deberes\" (I hate doing homework)."
      }
    ]
  },
  "ks3:mfl:spanish-ser-estar": {
    "topicId": "spanish-ser-estar",
    "title": "Spanish: Ser vs Estar & Adjective Agreement",
    "keyStage": "Key Stage 3",
    "subject": "Modern Foreign Languages",
    "coreAxiom": "Spanish has two distinct verbs for \"to be\": \"SER\" is used for permanent characteristics, identity, origin, time, and occupation (DOCTOR mnemonic); \"ESTAR\" is used for temporary states, physical locations, and changing emotions (PLACE mnemonic). Some adjectives change meaning completely depending on whether they are paired with Ser or Estar.",
    "cognitiveTrap": "Using \"ser\" to describe current location or temporary feelings (e.g. saying \"Soy en Madrid\" or \"Soy triste\"), or confusing \"ser aburrido\" (to be boring) with \"estar aburrido\" (to be bored).",
    "socraticPivot": "What is the dramatic difference in meaning between \"El profesor es aburrido\" and \"El profesor está aburrido\"?",
    "hook": "If you tell someone \"Eres aburrido\" you are insulting their personality (you are boring); if you say \"Estás aburrido\", you are just asking if they are bored right now!",
    "guidedStep": "Apply DOCTOR (Description, Occupation, Characteristic, Time, Origin, Relationship) for SER. Apply PLACE (Position, Location, Action, Condition, Emotion) for ESTAR.",
    "scaffoldHints": {
      "level1": "SER = who/what you are permanently (Soy estudiante, Madrid es grande). ESTAR = how/where you are right now (Estoy cansado, Estoy en el aula).",
      "level2": "Adjectives with dual meaning: \"Ser listo\" = to be clever; \"Estar listo\" = to be ready.",
      "level3": "\"Ser rico\" = to be wealthy; \"Estar rico\" = delicious (tasting good right now)."
    },
    "questions": [
      {
        "id": "ks3-mfl-es-ser-1",
        "prompt": "Elena wants to say that she is ready to leave for school. Which Spanish sentence must she use?",
        "options": [
          "Estoy lista (Uses \"estar\" for a temporary state of readiness)",
          "Soy lista (Means \"I am clever/smart\", a permanent trait with \"ser\")",
          "Estoy listo (Fails gender agreement for Elena)",
          "Soy listo (Fails both verb choice and gender agreement)"
        ],
        "answerKey": 0,
        "hint": "Readiness is a temporary condition (PLACE mnemonic), so use \"estar\" with feminine agreement \"-a\".",
        "explanation": "\"Estar lista\" means to be ready (temporary state). \"Ser lista\" means to be clever/brainy (permanent characteristic)."
      },
      {
        "id": "ks3-mfl-es-ser-2",
        "prompt": "Which verb correctly completes: \"La Sagrada Familia ____ en Barcelona\" (The Sagrada Familia is in Barcelona)?",
        "options": [
          "está (Locations always take \"estar\", even for permanent monuments)",
          "es (Mistakenly used because the building cannot move)",
          "hay (Means \"there is/are\", not \"is located\")",
          "tiene (Means \"to have\")"
        ],
        "answerKey": 0,
        "hint": "Physical location on a map always uses the verb \"estar\" (PLACE mnemonic).",
        "explanation": "Geographic and physical location always requires \"estar\", regardless of whether the building is permanent (La Sagrada Familia está en Barcelona)."
      },
      {
        "id": "ks3-mfl-es-ser-3",
        "prompt": "Which sentence correctly expresses \"I am tired today\" in Spanish?",
        "options": [
          "Hoy estoy cansado / cansada (Tiredness is a temporary physical condition requiring \"estar\")",
          "Hoy soy cansado / cansada (Incorrectly uses \"ser\" for a temporary state)",
          "Hoy tengo cansado (Uses \"tener\" incorrectly)",
          "Hoy hago cansado (Uses \"hacer\" incorrectly)"
        ],
        "answerKey": 0,
        "hint": "Tiredness is a temporary feeling/condition (PLACE: Condition).",
        "explanation": "Temporary physical states and emotions use \"estar\": \"Estoy cansado/a\"."
      },
      {
        "id": "ks3-mfl-es-ser-4",
        "prompt": "Which verb is used in Spanish to describe someone's permanent profession or job: \"Mi madre ____ médica\" (My mother is a doctor)?",
        "options": [
          "es (Occupations always use \"ser\" under the DOCTOR mnemonic)",
          "está (Mistakenly treated as a temporary daily location)",
          "tiene (Means \"to have\")",
          "hace (Means \"she does\")"
        ],
        "answerKey": 0,
        "hint": "Remember DOCTOR: Description, Occupation, Characteristic, Time, Origin, Relationship.",
        "explanation": "Professions and occupations always take \"ser\": \"Mi madre es médica\"."
      },
      {
        "id": "ks3-mfl-es-ser-5",
        "prompt": "What does the adjective \"rico\" mean when paired with \"ESTAR\" (\"La paella está muy rica\") versus \"SER\" (\"Carlos es muy rico\")?",
        "options": [
          "With \"estar\" it means delicious to taste right now; with \"ser\" it means financially wealthy",
          "With \"estar\" it means wealthy; with \"ser\" it means delicious",
          "Both mean spicy with chili peppers",
          "Both mean extremely ancient"
        ],
        "answerKey": 0,
        "hint": "\"Estar rico\" applies to food tasting good right now.",
        "explanation": "\"Estar rico\" means delicious (temporary taste condition); \"ser rico\" means wealthy/rich (permanent financial state)."
      },
      {
        "id": "ks3-mfl-es-ser-6",
        "prompt": "Which verb is used to tell the time in Spanish: \"____ las tres y media\" (It is half past three)?",
        "options": [
          "Son (From \"ser\", because time expressions use \"ser\")",
          "Están",
          "Tienen",
          "Hacen"
        ],
        "answerKey": 0,
        "hint": "Time uses \"Es la una\" (singular for 1 o'clock) and \"Son las...\" (plural for 2-12).",
        "explanation": "Telling time is an application of \"ser\": \"Es la una\" (1:00) or \"Son las tres y media\" (3:30)."
      }
    ]
  },
  "ks3:science:energy-transfers": {
    "topicId": "energy-transfers",
    "title": "Energy Transfers & Conservation",
    "keyStage": "Key Stage 3",
    "subject": "Science",
    "coreAxiom": "The Law of Conservation of Energy states that energy cannot be created or destroyed, only transferred between stores (Kinetic, Gravitational Potential, Chemical, Thermal, Elastic, Nuclear). Transfers occur via mechanical work, electrical work, heating, or radiation (light/sound). In any non-ideal transfer, some energy is dissipated (wasted) into thermal stores.",
    "cognitiveTrap": "Believing energy is \"used up\" or disappears when a battery runs out, rather than being dissipated into thermal energy in the surroundings.",
    "socraticPivot": "When a roller coaster car rolls to a stop at the end of the track, where did its huge kinetic and gravitational potential energy go?",
    "hook": "A bouncing ball never bounces back as high as where you dropped it from. Has physics broken, or where did the missing height go?",
    "guidedStep": "1. Identify the initial energy store. 2. Identify the transfer mechanism. 3. Identify the final useful and wasted (dissipated) energy stores. Initial Energy = Total Final Energy.",
    "scaffoldHints": {
      "level1": "Conservation rule: Total Energy In = Total Energy Out (always!).",
      "level2": "Dissipated energy: When friction acts, kinetic energy transfers to thermal energy, heating the air and surfaces.",
      "level3": "Efficiency = (Useful energy output / Total energy input) × 100%."
    },
    "questions": [
      {
        "id": "ks3-sci-energy-1",
        "prompt": "When an archer pulls back a bowstring and releases an arrow, what is the primary energy transfer taking place?",
        "options": [
          "Elastic potential energy stored in the bow transfers to kinetic energy of the flying arrow",
          "Gravitational potential energy transfers into nuclear energy",
          "Chemical energy in the arrow transfers into magnetic energy",
          "Thermal energy in the air creates new kinetic energy from nothing"
        ],
        "answerKey": 0,
        "hint": "The stretched bowstring stores elastic energy; the moving arrow has kinetic energy.",
        "explanation": "Stretching the bow stores elastic potential energy. Upon release, mechanical work transfers this into the kinetic energy store of the moving arrow."
      },
      {
        "id": "ks3-sci-energy-2",
        "prompt": "As a roller coaster cart plunges down from the highest summit of a hill, which energy store conversion occurs?",
        "options": [
          "Gravitational potential energy decreases as it converts into kinetic energy",
          "Chemical energy increases while kinetic energy decreases",
          "Nuclear energy converts into gravitational potential energy",
          "Thermal energy converts into magnetic potential energy"
        ],
        "answerKey": 0,
        "hint": "Height corresponds to gravitational potential energy; speed corresponds to kinetic energy.",
        "explanation": "As height decreases, gravitational potential energy is transferred mechanically into the cart's kinetic energy store, increasing speed."
      },
      {
        "id": "ks3-sci-energy-3",
        "prompt": "What does the universal Law of Conservation of Energy state?",
        "options": [
          "Energy cannot be created or destroyed, only transferred from one store to another",
          "Energy is slowly destroyed whenever friction acts in machines",
          "Total energy in the universe decreases by 10% every century",
          "Cold objects produce energy spontaneously without any source"
        ],
        "answerKey": 0,
        "hint": "Total energy before a transfer is always equal to total energy after.",
        "explanation": "The Law of Conservation of Energy states that the total energy of an isolated system remains constant; it can never be created or destroyed."
      },
      {
        "id": "ks3-sci-energy-4",
        "prompt": "When a mechanical machine operates, what usually happens to the \"wasted\" (dissipated) energy?",
        "options": [
          "It is transferred to thermal stores of the surroundings and machine parts due to friction",
          "It turns into solid lead particles inside the gears",
          "It vanishes completely from the universe",
          "It travels directly into outer space as cosmic rays"
        ],
        "answerKey": 0,
        "hint": "Feel a motor or bicycle tyre after heavy use—what does it feel like?",
        "explanation": "Frictional resistance and air resistance cause mechanical energy to dissipate into thermal energy, heating the machinery and surrounding air."
      },
      {
        "id": "ks3-sci-energy-5",
        "prompt": "An electric lightbulb receives 100 Joules of electrical energy. It produces 20 Joules of useful light energy and 80 Joules of thermal energy. What is its percentage efficiency?",
        "options": [
          "20% (Efficiency = [Useful Energy Output / Total Energy Input] × 100)",
          "80%",
          "100%",
          "5%"
        ],
        "answerKey": 0,
        "hint": "Efficiency = (Useful output / Total input) × 100.",
        "explanation": "Efficiency = (20 J useful light / 100 J total input) × 100 = 20%. The remaining 80% is dissipated as heat."
      },
      {
        "id": "ks3-sci-energy-6",
        "prompt": "Through which process of thermal energy transfer does heat travel across empty vacuum space from the Sun to Planet Earth?",
        "options": [
          "Thermal radiation (Infrared electromagnetic waves that require no particle medium)",
          "Thermal conduction (Vibrating particles passing energy through touch)",
          "Thermal convection (Circulating fluid density currents)",
          "Electrical resistance in space"
        ],
        "answerKey": 0,
        "hint": "Space is a vacuum with no particles, so only electromagnetic waves can travel through it.",
        "explanation": "Radiation travels as infrared electromagnetic waves at the speed of light, requiring no medium or matter, unlike conduction and convection."
      }
    ]
  },
  "ks3:english:shakespeare-themes": {
    "topicId": "shakespeare-themes",
    "title": "Shakespeare: Key Themes",
    "keyStage": "Key Stage 3",
    "subject": "English",
    "coreAxiom": "Shakespearean drama explores enduring universal human conflicts: Ambition vs Morality (Macbeth), Love vs Family Feud (Romeo and Juliet), Appearance vs Reality (Much Ado / Hamlet), and Power and Order vs Chaos (The Tempest / Julius Caesar). Dramatic irony, soliloquies, and iambic pentameter reveal characters' hidden psychology.",
    "cognitiveTrap": "Reading Shakespearean soliloquies as dialogue spoken to other characters rather than an unfiltered private window into a character's psychological conscience.",
    "socraticPivot": "In Macbeth, why does Shakespeare have Macbeth hallucinate a bloody dagger floating in the air right before he murders King Duncan?",
    "hook": "Why are stories written over 400 years ago still remade today into modern films like The Lion King (Hamlet) and West Side Story (Romeo & Juliet)?",
    "guidedStep": "1. Identify character desires and fatal flaws (hamartia). 2. Track motif imagery (light/dark, blood, disease). 3. Connect the speech to the central universal theme.",
    "scaffoldHints": {
      "level1": "Soliloquy: A speech where a character is alone on stage speaking their private thoughts to the audience.",
      "level2": "Dramatic Irony: When the audience knows a crucial secret that the characters on stage do not know yet.",
      "level3": "Theme of Ambition in Macbeth: Unchecked ambition causes moral downfall and destroys the natural order."
    },
    "questions": [
      {
        "id": "ks3-eng-shak-1",
        "prompt": "In Shakespearean drama, what is a \"soliloquy\"?",
        "options": [
          "A speech delivered by a character alone on stage that reveals their inner thoughts and motives to the audience",
          "A rhyming argument between two rival characters on stage",
          "The musical song played at the start of every Shakespeare play",
          "A comedy scene performed by the lower-class characters"
        ],
        "answerKey": 0,
        "hint": "The root \"soli-\" means alone (like solo).",
        "explanation": "A soliloquy is a dramatic device where a character speaks their private inner thoughts directly to the audience while alone on stage."
      },
      {
        "id": "ks3-eng-shak-2",
        "prompt": "In dramatic literature, what is the definition of \"Dramatic Irony\"?",
        "options": [
          "When the audience knows important information that a character on stage is unaware of",
          "When an actor forgets their lines during a live performance",
          "When a character tells an intentional joke to make someone laugh",
          "When the play ends with all characters celebrating together"
        ],
        "answerKey": 0,
        "hint": "Think of Romeo believing Juliet is truly dead in the tomb when the audience knows she is only asleep.",
        "explanation": "Dramatic irony occurs when the audience possesses knowledge of events, secrets, or traps that the characters on stage do not yet realise."
      },
      {
        "id": "ks3-eng-shak-3",
        "prompt": "In Shakespeare's tragedy \"Macbeth\", what is Macbeth's fatal character flaw (hamartia) that leads to his downfall?",
        "options": [
          "Unchecked, ruthlessly vaulting ambition that overpowers his moral conscience",
          "Cowardice in battle and fear of sword fighting",
          "Extreme generosity with royal gold coins",
          "Refusing to listen to prophecies or superstitious omens"
        ],
        "answerKey": 0,
        "hint": "Macbeth himself speaks of his \"vaulting ambition which o'erleaps itself\".",
        "explanation": "Macbeth's hamartia is vaulting ambition: his desire for supreme royal power leads him to commit regicide and descend into tyrannical brutality."
      },
      {
        "id": "ks3-eng-shak-4",
        "prompt": "In \"Romeo and Juliet\", what is the primary societal conflict that thwarts the two young lovers?",
        "options": [
          "An ancient, bitter family feud between the noble houses of Montague and Capulet",
          "A war between England and Renaissance Verona",
          "A pirate invasion that closes the city gates of Mantua",
          "A legal ban on theatre performances ordered by the Duke"
        ],
        "answerKey": 0,
        "hint": "The prologue opens: \"Two households, both alike in dignity, In fair Verona... From ancient grudge break to new mutiny.\"",
        "explanation": "The ancient hatred and unresolved feud between the Montagues and Capulets prevents Romeo and Juliet from being together openly, driving the tragedy."
      },
      {
        "id": "ks3-eng-shak-5",
        "prompt": "Which rhythmic poetic meter did Shakespeare predominantly use for noble characters' speeches, consisting of 10 syllables per line in alternating unstressed and stressed beats?",
        "options": [
          "Iambic Pentameter (da-DUM da-DUM da-DUM da-DUM da-DUM)",
          "Dactylic Hexameter",
          "Trochaic Monometer",
          "Free Verse with no meter"
        ],
        "answerKey": 0,
        "hint": "\"Penta\" means five pairs (10 beats) mimicking a human heartbeat.",
        "explanation": "Iambic pentameter consists of five metrical feet (iambs), each with an unstressed followed by a stressed syllable, mirroring the natural rhythm of English speech."
      },
      {
        "id": "ks3-eng-shak-6",
        "prompt": "In Shakespeare's romance \"The Tempest\", what overarching moral theme is resolved when Prospero chooses to forgive his treacherous brother and break his magic staff?",
        "options": [
          "Reconciliation and forgiveness over vengeance and retribution",
          "The superiority of royal tyranny over democracy",
          "The pursuit of material wealth above friendship",
          "The inevitable destruction of all human love"
        ],
        "answerKey": 0,
        "hint": "Prospero famously declares: \"The rarer action is in virtue than in vengeance.\"",
        "explanation": "Prospero renounces his magical powers and chooses mercy and forgiveness over revenge, embodying the central Shakespearean theme of reconciliation and restoration of natural order."
      }
    ]
  },
  "ks3:english:persuasive-writing": {
    "topicId": "persuasive-writing",
    "title": "Persuasive Writing & Rhetoric",
    "keyStage": "Key Stage 3",
    "subject": "English",
    "coreAxiom": "Rhetorical persuasion crafts arguments to influence an audience using Aristotle's classical modes: Ethos (credibility/authority), Pathos (emotional appeal), and Logos (logic/evidence). Linguistic techniques are remembered via DAFOREST (Direct address, Alliteration, Facts, Opinions, Rhetorical questions, Emotive language, Statistics, Triples).",
    "cognitiveTrap": "Using only emotive exclamation marks without providing logical evidence (Logos) or addressing counter-arguments.",
    "socraticPivot": "Why is a speech that uses the \"Rule of Three\" (e.g. \"blood, sweat, and tears\") significantly more memorable to the human brain than a list of two or four items?",
    "hook": "From Martin Luther King Jr's \"I Have a Dream\" to modern climate activists, what makes certain speeches spark global revolutions?",
    "guidedStep": "1. Hook the audience with a bold assertion. 2. Establish credibility. 3. Provide statistical evidence and real-world example. 4. Anticipate and refute the opposing view. 5. Call to action.",
    "scaffoldHints": {
      "level1": "Rule of Three (Tricolon): Grouping 3 words or phrases creates musical rhythm and emphasis.",
      "level2": "Rhetorical question: A question asked for dramatic effect where the answer is already implied.",
      "level3": "Ethos = credibility; Pathos = empathy/emotion; Logos = facts and statistics."
    },
    "questions": [
      {
        "id": "ks3-eng-rhet-1",
        "prompt": "Which sentence demonstrates the rhetorical technique of \"Direct Address\"?",
        "options": [
          "\"You have the power in your hands to change this school today.\"",
          "\"Many people around the country think uniform is traditional.\"",
          "\"Statistics show that 75% of students prefer reading books.\"",
          "\"The wind wailed and whispered through the cold trees.\""
        ],
        "answerKey": 0,
        "hint": "Direct address speaks straight to the reader or listener using second-person pronouns.",
        "explanation": "Direct address uses the pronouns \"you\" and \"your\" to speak directly to the audience, creating an immediate personal connection and responsibility."
      },
      {
        "id": "ks3-eng-rhet-2",
        "prompt": "What is the persuasive purpose of including a \"Rhetorical Question\" in a campaigning speech?",
        "options": [
          "To prompt the audience to reflect deeply on an idea where the desired answer is obvious and implied",
          "To gather poll numbers from listeners by raising their hands",
          "To show that the speaker does not know the facts of the topic",
          "To invite audience members to shout out answers during the presentation"
        ],
        "answerKey": 0,
        "hint": "Rhetorical questions don't require a spoken answer; they guide the listener's thought.",
        "explanation": "A rhetorical question engages the listener's conscience, subtly nudging them toward the speaker's conclusion without expecting a verbal reply."
      },
      {
        "id": "ks3-eng-rhet-3",
        "prompt": "Which sentence illustrates the \"Rule of Three\" (tricolon) for rhetorical emphasis?",
        "options": [
          "\"Together we can build a community that is safer, stronger, and fairer for everyone.\"",
          "\"Together we can build a community that is safer.\"",
          "\"Together we might build something or perhaps leave things unchanged.\"",
          "\"Building communities requires bricklayers, cement mixers, scaffolding, architects, and permits.\""
        ],
        "answerKey": 0,
        "hint": "Look for three parallel adjectives delivering rhythmic impact.",
        "explanation": "Grouping words in triads (\"safer, stronger, and fairer\") creates rhythmic resonance that is proven to be more memorable and persuasive."
      },
      {
        "id": "ks3-eng-rhet-4",
        "prompt": "In Aristotle's classic rhetorical triangle, what is \"Logos\"?",
        "options": [
          "Appealing to reason and intellect through logical arguments, verified facts, and statistical data",
          "Appealing to raw emotion, pity, anger, or empathy",
          "Establishing the speaker's moral character, qualification, and credibility",
          "The graphic trademark symbol printed on an organization's letterhead"
        ],
        "answerKey": 0,
        "hint": "Ethos = character/credibility, Pathos = passion/emotion, Logos = logic/facts.",
        "explanation": "Logos relies on rational logic, structured syllogisms, evidence, and statistics to convince an audience through sound reason."
      },
      {
        "id": "ks3-eng-rhet-5",
        "prompt": "Which phrase is an example of \"Emotive Language\" intended to stir deep sympathy in the reader?",
        "options": [
          "\"Heartbroken and shivering in the freezing mud, the abandoned puppy whimpered for help.\"",
          "\"The domestic canine was located at coordinates 51.5 degrees north.\"",
          "\"On Tuesday morning at 8:00 AM, the animal shelter opened its doors.\"",
          "\"The average four-legged pet requires approximately 400 grams of food daily.\""
        ],
        "answerKey": 0,
        "hint": "Look for strong evocative words like \"heartbroken\", \"shivering\", and \"whimpered\".",
        "explanation": "Emotive language deliberately selects loaded vocabulary (\"heartbroken\", \"whimpered\", \"abandoned\") to trigger emotional responses like compassion or outrage."
      },
      {
        "id": "ks3-eng-rhet-6",
        "prompt": "In a persuasive essay or debate, what is the purpose of acknowledging a \"Counter-argument\" and then providing a \"Rebuttal\"?",
        "options": [
          "To demonstrate balanced critical thinking by anticipating the opponent's view and then disproving it with superior evidence",
          "To admit that the opposing side is completely correct and abandon your argument",
          "To insult the opposing speaker personally without using facts",
          "To double the length of the essay with unrelated opinions"
        ],
        "answerKey": 0,
        "hint": "Addressing the other side's objection strengthens your credibility.",
        "explanation": "A counter-argument shows you understand opposing perspectives, and a rebuttal systematically explains why that objection is flawed, making your thesis more persuasive."
      }
    ]
  },
  "ks3:history:norman-conquest": {
    "topicId": "norman-conquest",
    "title": "The Norman Conquest (1066)",
    "keyStage": "Key Stage 3",
    "subject": "History",
    "coreAxiom": "In 1066, the death of Edward the Confessor triggered a succession crisis between Harold Godwinson, Harald Hardrada, and William Duke of Normandy. Following the Battle of Stamford Bridge, William defeated Harold at the Battle of Hastings on 14 October 1066, fundamentally transforming England through the Feudal System, motte-and-bailey castles, and the Domesday Book.",
    "cognitiveTrap": "Believing the Norman Conquest was simply a military battle rather than a complete social, linguistic, and land-ownership revolution that replaced the Anglo-Saxon elite.",
    "socraticPivot": "Why did William order the creation of the Domesday Book in 1086, recording every cow, acre, and mill across England?",
    "hook": "Why do English speakers use Germanic words for living farm animals (cow, pig, sheep) but French words for the meat on the dinner plate (beef, pork, mutton)?",
    "guidedStep": "1. Succession crisis of 1066. 2. Tactical advantages at Hastings (feigned retreat, cavalry vs shield wall). 3. Instruments of Norman control: Motte-and-Bailey castles, Harrying of the North, Feudal System, Domesday Book.",
    "scaffoldHints": {
      "level1": "Battle of Hastings: 14 October 1066. William of Normandy defeated Harold Godwinson.",
      "level2": "Feigned retreat: Norman cavalry pretended to run away, tricking the Saxon shield wall into breaking ranks down Senlac Hill.",
      "level3": "The Domesday Book was a comprehensive census to ensure William could tax every manor and know who owned what land."
    },
    "questions": [
      {
        "id": "ks3-hist-norm-1",
        "prompt": "What was the primary purpose of William the Conqueror commissioning the Domesday Book in 1086?",
        "options": [
          "To record every piece of land, wealth, and livestock in England to calculate exact feudal taxes and military service",
          "To write a religious prayer book for all English churches",
          "To teach the Anglo-Saxon population how to speak French",
          "To list names of soldiers who died at the Battle of Hastings"
        ],
        "answerKey": 0,
        "hint": "William needed money to pay his knights and secure his kingdom.",
        "explanation": "The Domesday Book was an exhaustive kingdom-wide survey detailing landholders, resources, and livestock so William could accurately assess taxation and feudal obligations."
      },
      {
        "id": "ks3-hist-norm-2",
        "prompt": "Which tactical manoeuvre did Norman cavalry famously use at the Battle of Hastings to break King Harold's solid Anglo-Saxon shield wall?",
        "options": [
          "A feigned retreat: pretending to panic and flee, tricking Saxon warriors into chasing them down the hill",
          "Digging deep underground tunnels beneath Senlac Hill",
          "Setting fire to the surrounding forest with burning arrows",
          "Waiting until nightfall to attack while the Saxons were sleeping"
        ],
        "answerKey": 0,
        "hint": "By pretending to run away, the Normans enticed the undisciplined Saxons to leave their high defensive formation.",
        "explanation": "William's cavalry feigned retreat, causing Saxon fyrd soldiers to break formation and run downhill in pursuit, where Norman horsemen surrounded and cut them down."
      },
      {
        "id": "ks3-hist-norm-3",
        "prompt": "Why did the Normans rapidly construct hundreds of wooden \"Motte-and-Bailey\" castles immediately after invading England?",
        "options": [
          "They could be built in a matter of weeks using earth and timber to intimidate hostile local populations and house garrisons",
          "They were permanent luxury pleasure palaces for French artists",
          "They were designed solely to store grain during winter snowstorms",
          "They were used as public hospitals to treat injured Anglo-Saxon civilians"
        ],
        "answerKey": 0,
        "hint": "The Normans were heavily outnumbered and needed rapid defensive fortifications.",
        "explanation": "Motte-and-bailey castles were cheap, quick to erect (using earth mounds and timber palisades), and allowed a small garrison of Norman knights to dominate large local areas."
      },
      {
        "id": "ks3-hist-norm-4",
        "prompt": "How did the \"Feudal System\" introduced by William the Conqueror organize land ownership and military loyalty in England?",
        "options": [
          "All land belonged to the King, who leased vast estates to Barons in exchange for loyalty, taxes, and knights",
          "Land was distributed equally among all peasant farmers through annual democratic elections",
          "The Church owned 100% of all land and appointed all local village mayors",
          "Merchants bought land using foreign paper bank currency"
        ],
        "answerKey": 0,
        "hint": "Think of the feudal pyramid: King at the top, Barons/Tenants-in-chief, Knights, and Peasants/Serfs at the bottom.",
        "explanation": "Under feudalism, the monarch owned all land and granted fiefs to loyal barons in return for military service (providing knights) and taxation."
      },
      {
        "id": "ks3-hist-norm-5",
        "prompt": "What was the \"Harrying of the North\" (1069-1070) carried out by William the Conqueror?",
        "options": [
          "A brutal scorched-earth campaign in northern England, burning crops, slaughtering livestock, and causing catastrophic famine to crush Saxon rebellions",
          "A grand national festival celebrating Anglo-Saxon and Norman cultural unity",
          "The construction of a vast stone wall along the Scottish border",
          "A trade agreement opening trade between York and Scandinavian merchants"
        ],
        "answerKey": 0,
        "hint": "William systematically devastated Yorkshire and the north so no rebellion could ever be fed there again.",
        "explanation": "In the winter of 1069-1070, William crushed northern revolts by burning villages, salting fields, and destroying food stocks, leading to widespread famine and depopulation."
      },
      {
        "id": "ks3-hist-norm-6",
        "prompt": "Which famous 70-metre-long embroidered textile provides historians with an invaluable contemporary visual narrative of the Norman Conquest of 1066?",
        "options": [
          "The Bayeux Tapestry",
          "The Magna Carta",
          "The Lindisfarne Gospels",
          "The Book of Kells"
        ],
        "answerKey": 0,
        "hint": "Commissioned by Bishop Odo of Bayeux, it depicts ships, knights, and the death of Harold.",
        "explanation": "The Bayeux Tapestry is a historic embroidered linen cloth illustrating scenes leading up to and including the Battle of Hastings in October 1066."
      }
    ]
  },
  "ks3:history:transatlantic-slave-trade": {
    "topicId": "transatlantic-slave-trade",
    "title": "The Transatlantic Slave Trade",
    "keyStage": "Key Stage 3",
    "subject": "History",
    "coreAxiom": "Between the 16th and 19th centuries, European colonial powers operated the \"Triangular Trade\": manufactured goods from Europe to West Africa; enslaved African human beings transported across the catastrophic \"Middle Passage\" to the Americas; and slave-produced commodities (sugar, tobacco, cotton) transported back to Europe. Resistance, rebellion, and abolitionist campaigning eventually brought legal abolition.",
    "cognitiveTrap": "Viewing enslaved Africans as passive victims rather than recognising active everyday resistance, maritime rebellions, Maroon communities, and the Haitian Revolution.",
    "socraticPivot": "Why was the abolition of the British slave trade in 1807 achieved through a combination of enslaved rebellions in the Caribbean and grassroots public boycotts in Britain?",
    "hook": "Every spoonful of sugar in 18th-century British tea was tied directly to the brutality of Caribbean plantation labor and the Triangular Trade.",
    "guidedStep": "1. Map the 3 legs of the Triangular Trade. 2. Understand the conditions of the Middle Passage. 3. Analyze plantation economy and resistance. 4. Study the abolition movement (Olaudah Equiano, Thomas Clarkson).",
    "scaffoldHints": {
      "level1": "Triangular Trade: 1. Europe -> Africa (guns/cloth). 2. Africa -> Americas (enslaved people / Middle Passage). 3. Americas -> Europe (sugar/tobacco).",
      "level2": "The Middle Passage was the horrific transatlantic journey where millions endured malnutrition, disease, and brutality in ship holds.",
      "level3": "Abolitionists like Olaudah Equiano published first-hand autobiographies exposing the true brutality of enslavement to the British public."
    },
    "questions": [
      {
        "id": "ks3-hist-slave-1",
        "prompt": "In the 18th-century \"Triangular Trade\", what was transported along the second leg (the \"Middle Passage\") from West Africa to the Americas?",
        "options": [
          "Enslaved African men, women, and children forced onto merchant slave ships",
          "Manufactured guns, metal pots, and textiles from British factories",
          "Refined white sugar and tobacco shipped to London markets",
          "Spices, silk, and tea from the East India Company"
        ],
        "answerKey": 0,
        "hint": "The Middle Passage refers to the horrific voyage of human beings across the Atlantic Ocean.",
        "explanation": "The Middle Passage was the transatlantic voyage of the Triangular Trade in which millions of enslaved Africans were forcibly transported to plantation colonies in the Americas."
      },
      {
        "id": "ks3-hist-slave-2",
        "prompt": "Which commodities produced by enslaved labour on Caribbean and American plantations were shipped back to Britain on the third leg of the Triangular Trade?",
        "options": [
          "Raw sugar, tobacco, rum, and cotton",
          "Iron steam locomotives and steel tracks",
          "Horses and woollen blankets from Europe",
          "Tea, porcelain, and silk from China"
        ],
        "answerKey": 0,
        "hint": "These were cash crops grown in tropical climates that fuelled European consumer luxury.",
        "explanation": "The final leg carried cash crops produced under brutal forced plantation labour—predominantly sugarcane, tobacco, coffee, and cotton—back to European markets."
      },
      {
        "id": "ks3-hist-slave-3",
        "prompt": "Who was Olaudah Equiano and how did his work contribute to the abolition movement in Britain?",
        "options": [
          "A formerly enslaved African author whose best-selling autobiography exposed the horrific realities of enslavement to the British public",
          "A wealthy Liverpool merchant who financed the construction of slave ships",
          "The British Prime Minister who signed the 1833 Emancipation Act",
          "A sea captain who navigated the first voyage of the Triangular Trade"
        ],
        "answerKey": 0,
        "hint": "His 1789 book \"The Interesting Narrative\" became a powerful bestseller that humanised the struggle.",
        "explanation": "Olaudah Equiano purchased his freedom and wrote his vivid 1789 autobiography, touring Britain to mobilise public moral outrage against the slave trade."
      },
      {
        "id": "ks3-hist-slave-4",
        "prompt": "How did enslaved Africans actively resist their captivity on plantation colonies?",
        "options": [
          "Through armed rebellions, escaping to form free Maroon communities, sabotage of tools, and preserving cultural traditions",
          "By filing formal legal lawsuits in colonial courts of law",
          "By organizing strikes through modern trade unions",
          "Enslaved people never resisted because they accepted their status"
        ],
        "answerKey": 0,
        "hint": "Resistance occurred on many levels: daily passive resistance, cultural survival, and major revolts like the Baptist War.",
        "explanation": "Enslaved people fought back continually through rebellions (e.g. Sam Sharpe's 1831 revolt), escapes to form Maroon societies, slowing work, breaking machinery, and keeping African culture alive."
      },
      {
        "id": "ks3-hist-slave-5",
        "prompt": "In what year did the British Parliament pass the landmark Act that made the transatlantic trading of enslaved human beings illegal throughout the British Empire?",
        "options": [
          "1807 (Abolition of the Slave Trade Act)",
          "1066",
          "1914",
          "1707"
        ],
        "answerKey": 0,
        "hint": "The trade was abolished in 1807; full emancipation of enslaved people in colonies followed in 1833.",
        "explanation": "The Slave Trade Act of 1807 prohibited British ships from participating in the slave trade, though full emancipation of enslaved people in British territories came with the 1833 Act."
      },
      {
        "id": "ks3-hist-slave-6",
        "prompt": "What was the name given to formerly enslaved people who escaped Caribbean and South American plantations to form autonomous, fortified mountain communities (such as in Jamaica)?",
        "options": [
          "Maroons (such as Queen Nanny and the Jamaican Maroons)",
          "Abolitionists",
          "Privateers",
          "Indentured servants"
        ],
        "answerKey": 0,
        "hint": "Led by heroic figures like Queen Nanny, they fought British forces to a standstill.",
        "explanation": "Maroons were self-liberated Africans who established independent settlements in remote mountains, repelling colonial armies and securing peace treaties."
      }
    ]
  },
  "ks3:maths:algebraic-expressions": {
    "topicId": "algebraic-expressions",
    "title": "Algebraic Expressions & Indices",
    "keyStage": "Key Stage 3",
    "subject": "Mathematics",
    "coreAxiom": "Algebra generalizes arithmetic using variables. When simplifying expressions, only LIKE TERMS (terms with identical variable powers) can be added or subtracted. Index laws dictate that when multiplying like bases we add indices (a^m * a^n = a^(m+n)), and when dividing we subtract indices (a^m / a^n = a^(m-n)).",
    "cognitiveTrap": "Adding unlike terms (e.g. thinking 3x + 2y = 5xy, or 2x + 3x^2 = 5x^3), or multiplying indices instead of adding them when multiplying bases (e.g. thinking x^2 * x^3 = x^6).",
    "socraticPivot": "If x represents an apple and y represents a banana, what does 3x + 2y represent? Can you turn it into 5 \"apple-bananas\"?",
    "hook": "Why do computer programmers and aerospace engineers use algebra instead of calculating everything by hand with specific numbers?",
    "guidedStep": "Group like terms with their preceding signs: (3x - 5) + (2x + 7) = (3x + 2x) + (-5 + 7) = 5x + 2. For index laws: x^3 * x^4 = (x*x*x) * (x*x*x*x) = x^7.",
    "scaffoldHints": {
      "level1": "Circle terms with the same variable and sign before combining.",
      "level2": "x * x = x^2, but x + x = 2x. Never confuse multiplication with addition.",
      "level3": "Any non-zero base raised to the power 0 equals 1 (a^0 = 1)."
    },
    "questions": [
      {
        "id": "ks3-mat-alg-1",
        "prompt": "Simplify the algebraic expression: 4x + 7y - 2x + 3y",
        "options": [
          "2x + 10y",
          "12xy",
          "6x + 10y",
          "2x - 4y"
        ],
        "answerKey": 0,
        "hint": "Combine the x terms (4x - 2x) and then combine the y terms (7y + 3y).",
        "explanation": "Group like terms: 4x - 2x = 2x, and 7y + 3y = 10y. The simplified expression is 2x + 10y."
      },
      {
        "id": "ks3-mat-alg-2",
        "prompt": "Simplify using the laws of indices: (x^4) * (x^5)",
        "options": [
          "x^9 (Add the powers because the bases are identical)",
          "x^20 (Mistakenly multiplied the powers)",
          "2x^9 (Mistakenly added the bases)",
          "x^1 (Mistakenly subtracted the powers)"
        ],
        "answerKey": 0,
        "hint": "When multiplying powers with the same base, add the exponents: a^m * a^n = a^(m+n).",
        "explanation": "According to index laws, x^4 * x^5 = x^(4+5) = x^9."
      },
      {
        "id": "ks3-mat-alg-3",
        "prompt": "What is the value of 7^0?",
        "options": [
          "1 (Any non-zero number to power 0 equals 1)",
          "0",
          "7",
          "70"
        ],
        "answerKey": 0,
        "hint": "Think of index division: 7^3 / 7^3 = 7^(3-3) = 7^0. What is any number divided by itself?",
        "explanation": "Any non-zero number raised to the power of zero equals 1 because a^n / a^n = a^(n-n) = a^0 = 1."
      },
      {
        "id": "ks3-mat-alg-4",
        "prompt": "Expand and simplify the single bracket expression: 3(2x - 5) + 4(x + 2)",
        "options": [
          "10x - 7",
          "10x - 23",
          "7x - 3",
          "10x + 23"
        ],
        "answerKey": 0,
        "hint": "Expand each bracket first: 3 * 2x = 6x, 3 * (-5) = -15, 4 * x = 4x, 4 * 2 = 8. Then collect like terms.",
        "explanation": "Expanding gives: 6x - 15 + 4x + 8. Collecting like terms: (6x + 4x) + (-15 + 8) = 10x - 7."
      },
      {
        "id": "ks3-mat-alg-5",
        "prompt": "Simplify the power of a power index expression: (y^3)^4",
        "options": [
          "y^12 (Multiply the exponents: 3 * 4 = 12)",
          "y^7 (Mistakenly added the exponents)",
          "y^81 (Calculated 3^4 in the power)",
          "4y^3"
        ],
        "answerKey": 0,
        "hint": "When raising a power to another power, multiply the indices: (a^m)^n = a^(m*n).",
        "explanation": "By the third law of indices, (y^3)^4 = y^(3*4) = y^12."
      },
      {
        "id": "ks3-mat-alg-6",
        "prompt": "Factorise fully by taking out the highest common factor: 12x^2 + 18x",
        "options": [
          "6x(2x + 3)",
          "6(2x^2 + 3x) (Partially factorised, missed the common x variable)",
          "2x(6x + 9) (Missed the highest numeric factor 6)",
          "x(12x + 18)"
        ],
        "answerKey": 0,
        "hint": "The highest common numerical factor of 12 and 18 is 6, and both terms share the variable x.",
        "explanation": "The highest common factor of 12x^2 and 18x is 6x. Dividing each term by 6x yields: 6x(2x + 3)."
      }
    ]
  },
  ...CATHOLIC_KS3_KNOWLEDGE,
  ...CATHOLIC_KS3_DIALOGUE_SCRIPTURE_KNOWLEDGE
};
