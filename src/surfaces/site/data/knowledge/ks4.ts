// src/data/knowledge/ks4.ts
// Lazy-loaded KS4 National Curriculum Knowledge Pack (offline-first)
import type { CurriculumTopicKnowledge } from './types';

export const KS4_CURRICULUM_KNOWLEDGE: Record<string, CurriculumTopicKnowledge> = {
  "ks4:physics:newtonian-mechanics": {
    "topicId": "newtonian-mechanics",
    "title": "Newtonian Mechanics & Force",
    "keyStage": "Key Stage 4 (GCSE)",
    "subject": "Physics",
    "coreAxiom": "Newton's 1st Law: An object remains at rest or constant velocity unless acted upon by a resultant force. Newton's 2nd Law: Resultant Force = mass × acceleration (F = ma). Newton's 3rd Law: Forces always occur in equal and opposite interaction pairs.",
    "cognitiveTrap": "Believing that a continuous forward force is required to keep an object moving at a constant speed.",
    "socraticPivot": "When Voyager 1 flies through deep interstellar space where there is zero friction, why does it travel at 38,000 mph forever without its engines running?",
    "hook": "Why does an astronaut floating outside the International Space Station drift backwards when they throw a heavy wrench forward?",
    "guidedStep": "Draw free-body diagrams, calculate resultant force, and apply F = ma with SI units (N, kg, m/s²).",
    "scaffoldHints": {
      "level1": "Aristotle thought you need a push to keep moving. Newton proved that without friction, things keep moving forever on their own!",
      "level2": "Resultant force is what causes ACCELERATION (changing speed or direction). Zero resultant force = steady speed or stationary.",
      "level3": "F = ma: A 1200 kg car accelerating at 2 m/s² requires a resultant forward force of F = 1200 × 2 = 2400 N."
    },
    "questions": [
      {
        "id": "ks4-phy-newton-1",
        "prompt": "A skydiver is falling through the air at terminal velocity (constant speed of 55 m/s). What is the RESULTANT FORCE acting on the skydiver?",
        "options": [
          "0 N (Zero Newtons)",
          "55 N downwards",
          "Equal to the skydiver's weight",
          "Equal to the air resistance multiplied by speed"
        ],
        "answerKey": 0,
        "hint": "Constant velocity means zero acceleration. By F = ma, if a = 0, what is F?",
        "explanation": "At terminal velocity, downward weight is exactly balanced by upward air resistance. Resultant force is 0 N, so acceleration is zero."
      },
      {
        "id": "ks4-phy-newton-2",
        "prompt": "A resultant force of 60 N acts on a mass of 12 kg. What is the acceleration produced?",
        "options": [
          "5 m/s²",
          "720 m/s²",
          "0.2 m/s²",
          "48 m/s²"
        ],
        "answerKey": 0,
        "hint": "Rearrange F = ma to find a: a = F / m.",
        "explanation": "a = F / m = 60 N / 12 kg = 5 m/s²."
      },
      {
        "id": "ks4-phy-newton-3",
        "prompt": "According to Newton's First Law of Motion, what happens to a deep-space probe travelling at 15,000 m/s when its rocket thrusters are turned off in empty space?",
        "options": [
          "It continues moving at 15,000 m/s in a straight line at constant velocity indefinitely",
          "It gradually slows down to a complete halt because no force keeps it moving",
          "It immediately drops vertically toward the nearest nebula",
          "It starts spinning in circles at increasing speed"
        ],
        "answerKey": 0,
        "hint": "In the vacuum of deep space there is no friction or resultant force to change its state of motion.",
        "explanation": "Newton's First Law states an object remains in uniform motion at constant velocity unless acted upon by an external resultant force."
      },
      {
        "id": "ks4-phy-newton-4",
        "prompt": "A car of mass 1,500 kg accelerates uniformly along a flat road at 2.5 m/s². What resultant force must act on the car?",
        "options": [
          "3,750 N",
          "600 N",
          "1,500 N",
          "375 N"
        ],
        "answerKey": 0,
        "hint": "Use Newton's Second Law: F = m × a.",
        "explanation": "F = m × a = 1,500 kg × 2.5 m/s² = 3,750 N."
      },
      {
        "id": "ks4-phy-newton-5",
        "prompt": "When an astronaut in orbit pushes forward on a 50 kg equipment crate with a force of 100 N, what happens to the astronaut according to Newton's Third Law?",
        "options": [
          "The astronaut experiences an equal and opposite force of 100 N pushing backwards",
          "The astronaut remains completely motionless with zero force acting on them",
          "The astronaut is pulled forward in the same direction as the crate",
          "The force on the astronaut depends only on the temperature of space"
        ],
        "answerKey": 0,
        "hint": "Newton's Third Law: For every action force, there is an equal and opposite reaction force.",
        "explanation": "Forces always occur in matched interaction pairs; pushing forward on the crate generates an equal 100 N reactionary force pushing backward on the astronaut."
      },
      {
        "id": "ks4-phy-newton-6",
        "prompt": "What is the crucial scientific distinction between the MASS of an object and its WEIGHT?",
        "options": [
          "Mass is the quantity of matter (measured in kg, constant anywhere); weight is the gravitational force acting on that mass (measured in Newtons, W = mg)",
          "Mass changes on the Moon, while weight stays identical everywhere",
          "Mass and weight are identical terms measuring volume in litres",
          "Mass is measured with a spring scale in Newtons; weight is measured in kilograms"
        ],
        "answerKey": 0,
        "hint": "Weight is a force caused by gravity (W = mg), measured in Newtons.",
        "explanation": "Mass is an intrinsic measure of matter in kilograms (scalar). Weight is the downward gravitational force acting on mass (vector, measured in Newtons)."
      }
    ]
  },
  "ks4:chemistry:balancing-equations": {
    "topicId": "balancing-equations",
    "title": "Balancing Chemical Equations",
    "keyStage": "Key Stage 4 (GCSE)",
    "subject": "Chemistry",
    "coreAxiom": "Law of Conservation of Mass: Atoms cannot be created or destroyed in a chemical reaction. The number of atoms of each element in the reactants must equal the number in the products; only stoichiometric coefficients (large numbers in front) may be changed.",
    "cognitiveTrap": "Changing the small subscript numbers inside chemical formulas (e.g. changing H₂O to H₂O₂ to balance oxygen).",
    "socraticPivot": "Why does changing a subscript alter the chemical substance itself, whereas changing a coefficient merely changes the number of molecules?",
    "hook": "If you burn 100 grams of wood in a sealed glass box, how much do the ashes, smoke, and gases weigh combined?",
    "guidedStep": "Tally atoms of each element on reactant and product sides; balance metals first, non-metals next, then hydrogen and oxygen last.",
    "scaffoldHints": {
      "level1": "Think of balancing chemical equations like balancing a recipe: 2 slices of bread + 1 slice of cheese = 1 sandwich.",
      "level2": "Never change subscripts! H₂O is water you drink; H₂O₂ is toxic hydrogen peroxide bleach. Only change the big multiplier numbers in front.",
      "level3": "Balancing: H₂ + O₂ -> H₂O. Left has 2 O, right has 1 O. Put 2 in front: H₂ + O₂ -> 2H₂O. Now right has 4 H. Balance left: 2H₂ + O₂ -> 2H₂O."
    },
    "questions": [
      {
        "id": "ks4-chem-bal-1",
        "prompt": "Which set of coefficients correctly balances: ___ Fe + ___ O₂ -> ___ Fe₂O₃ ?",
        "options": [
          "4 Fe + 3 O₂ -> 2 Fe₂O₃",
          "2 Fe + 3 O₂ -> 1 Fe₂O₃",
          "4 Fe + 2 O₂ -> 2 Fe₂O₃",
          "1 Fe + 1 O₂ -> 1 Fe₂O₃"
        ],
        "answerKey": 0,
        "hint": "Right side has 2 Fe and 3 O in each Fe₂O₃. To balance odd and even oxygens, target 6 oxygens.",
        "explanation": "4 Fe + 3 O₂ -> 2 Fe₂O₃ gives 4 Iron atoms and 6 Oxygen atoms on both reactant and product sides."
      },
      {
        "id": "ks4-chem-bal-2",
        "prompt": "Which coefficients correctly balance the complete combustion of methane: ___ CH₄ + ___ O₂ -> ___ CO₂ + ___ H₂O ?",
        "options": [
          "CH₄ + 2 O₂ -> CO₂ + 2 H₂O",
          "CH₄ + O₂ -> CO₂ + H₂O",
          "2 CH₄ + 3 O₂ -> 2 CO₂ + 2 H₂O",
          "CH₄ + 4 O₂ -> CO₂ + 4 H₂O"
        ],
        "answerKey": 0,
        "hint": "Reactants have 4 H, so you need 2 H₂O on the product side. Then tally total oxygen atoms.",
        "explanation": "CH₄ + 2 O₂ -> CO₂ + 2 H₂O gives 1 C, 4 H, and 4 O on both sides."
      },
      {
        "id": "ks4-chem-bal-3",
        "prompt": "Why is it strictly forbidden to alter the subscript numbers inside a chemical formula (e.g. changing CO₂ to CO) when balancing a chemical equation?",
        "options": [
          "Because changing the subscript changes the chemical identity and molecular structure of the substance itself",
          "Because subscripts must always be even numbers",
          "Because the periodic table only allows coefficients of 2 or higher",
          "Because printers cannot reproduce changed subscripts"
        ],
        "answerKey": 0,
        "hint": "CO₂ is carbon dioxide; CO is poisonous carbon monoxide.",
        "explanation": "Subscripts define the fixed chemical composition and bonding ratio of the compound. Altering subscripts invents a completely different substance."
      },
      {
        "id": "ks4-chem-bal-4",
        "prompt": "Which coefficients correctly balance the Haber synthesis of ammonia: ___ N₂ + ___ H₂ -> ___ NH₃ ?",
        "options": [
          "N₂ + 3 H₂ -> 2 NH₃",
          "N₂ + H₂ -> NH₃",
          "2 N₂ + 3 H₂ -> 4 NH₃",
          "N₂ + 2 H₂ -> 2 NH₃"
        ],
        "answerKey": 0,
        "hint": "2 Nitrogen atoms on the left require 2 NH₃ on the right, which gives 2 × 3 = 6 Hydrogen atoms.",
        "explanation": "N₂ + 3 H₂ -> 2 NH₃ gives 2 Nitrogen atoms and 6 Hydrogen atoms on both sides."
      },
      {
        "id": "ks4-chem-bal-5",
        "prompt": "In the reaction 2 Na + Cl₂ -> 2 NaCl, if 46 g of sodium reacts completely with 71 g of chlorine gas, what mass of sodium chloride is produced according to the Law of Conservation of Mass?",
        "options": [
          "117 g",
          "100 g",
          "25 g",
          "46 g"
        ],
        "answerKey": 0,
        "hint": "Conservation of mass: Total mass of reactants = Total mass of products.",
        "explanation": "Total reactant mass = 46 g + 71 g = 117 g. Mass is conserved, so exactly 117 g of NaCl is produced."
      },
      {
        "id": "ks4-chem-bal-6",
        "prompt": "Which set of coefficients correctly balances the reaction between aluminium and hydrochloric acid: ___ Al + ___ HCl -> ___ AlCl₃ + ___ H₂ ?",
        "options": [
          "2 Al + 6 HCl -> 2 AlCl₃ + 3 H₂",
          "Al + 3 HCl -> AlCl₃ + H₂",
          "2 Al + 3 HCl -> 2 AlCl₃ + 3 H₂",
          "Al + 2 HCl -> AlCl₃ + 2 H₂"
        ],
        "answerKey": 0,
        "hint": "Find the lowest common multiple for Cl (3) and H (2), which is 6.",
        "explanation": "2 Al + 6 HCl -> 2 AlCl₃ + 3 H₂ balances 2 Al, 6 H, and 6 Cl on both sides of the equation."
      }
    ]
  },
  "ks4:biology:photosynthesis-transport": {
    "topicId": "photosynthesis-transport",
    "title": "Photosynthesis & Plant Transport",
    "keyStage": "Key Stage 4 (GCSE)",
    "subject": "Biology",
    "coreAxiom": "Photosynthesis is an endothermic reaction where light energy converts carbon dioxide and water into glucose and oxygen: 6CO₂ + 6H₂O -> C₆H₁₂O₆ + 6O₂. Water travels up through xylem; sugars travel bidirectionally through phloem.",
    "cognitiveTrap": "Believing plants only photosynthesize and never respire, or that photosynthesis happens at night.",
    "socraticPivot": "Do plants respire at night when there is no sunlight, and what gas do they take in during the dark?",
    "hook": "Where does the actual solid physical mass of a giant 50-ton oak tree come from: the soil or the air?",
    "guidedStep": "Analyze limiting factors (light intensity, CO₂ concentration, temperature) and contrast xylem (transpiration) with phloem (translocation).",
    "scaffoldHints": {
      "level1": "A tree builds its wood out of thin air! It traps invisible carbon dioxide gas and stitches it into glucose wood.",
      "level2": "Equation: Carbon dioxide + Water (with light and chlorophyll) -> Glucose + Oxygen. It is endothermic (absorbs energy).",
      "level3": "Xylem transports water and mineral ions upwards from roots (dead hollow tubes). Phloem transports sucrose and amino acids up and down (living cells)."
    },
    "questions": [
      {
        "id": "ks4-bio-photo-1",
        "prompt": "What are the two products formed during plant photosynthesis?",
        "options": [
          "Glucose and Oxygen",
          "Carbon dioxide and Water",
          "Lactic acid and Energy",
          "Starch and Carbon monoxide"
        ],
        "answerKey": 0,
        "hint": "Plants produce sugar for energy and release the gas we breathe.",
        "explanation": "Photosynthesis converts carbon dioxide and water into glucose (sugar) and oxygen gas."
      },
      {
        "id": "ks4-bio-photo-2",
        "prompt": "Which tissue in vascular plants is responsible for transporting dissolved sugars (sucrose) from leaves to roots and storage organs?",
        "options": [
          "Phloem",
          "Xylem",
          "Stomata",
          "Epidermis"
        ],
        "answerKey": 0,
        "hint": "Phloem flows food (ph sounds like f). Xylem carries water.",
        "explanation": "Phloem transports dissolved sugars and amino acids throughout the plant via translocation."
      },
      {
        "id": "ks4-bio-photo-3",
        "prompt": "Which environmental factor, when increased beyond its optimum level, causes the rate of photosynthesis to plummet due to enzyme denaturation?",
        "options": [
          "Temperature",
          "Light intensity",
          "Carbon dioxide concentration",
          "Soil mineral levels"
        ],
        "answerKey": 0,
        "hint": "Enzymes like rubisco are proteins that lose their tertiary active-site shape at high heat.",
        "explanation": "Above approximately 45°C, photosynthetic enzymes denature, destroying their active sites and causing the reaction rate to drop to zero."
      },
      {
        "id": "ks4-bio-photo-4",
        "prompt": "By what physical mechanism does water move continuously from plant roots through xylem vessels up to the leaves?",
        "options": [
          "Transpiration stream driven by water evaporation at stomata",
          "Active pumping by heart-like vascular valves",
          "Gravitational hydrostatic pressure from root parenchyma",
          "Phloem osmotic reverse siphonage"
        ],
        "answerKey": 0,
        "hint": "Water evaporates from spongy mesophyll and diffuses out through open stomata, pulling more water up via cohesion.",
        "explanation": "Evaporation of water vapor from leaf surfaces creates negative pressure tension, pulling a continuous column of water up xylem tubes via cohesive hydrogen bonds."
      },
      {
        "id": "ks4-bio-photo-5",
        "prompt": "What is the inverse square law relationship between light intensity and the distance (d) from a light source in a photosynthesis experiment?",
        "options": [
          "Light intensity is inversely proportional to the square of the distance (Light intensity ∝ 1 / d²)",
          "Light intensity decreases linearly as distance increases (Light intensity ∝ 1 / d)",
          "Light intensity is directly proportional to the square of distance (Light intensity ∝ d²)",
          "Distance has no mathematical effect on light intensity"
        ],
        "answerKey": 0,
        "hint": "If you double the distance (×2), light intensity drops to one quarter (1/4 or 1/2²).",
        "explanation": "According to the inverse square law, as distance from the light source increases, light intensity drops proportionally to the square of the distance: Light intensity ∝ 1 / d²."
      },
      {
        "id": "ks4-bio-photo-6",
        "prompt": "What cellular adaptation enables root hair cells to absorb water by osmosis and mineral ions by active transport with maximum efficiency?",
        "options": [
          "A greatly elongated microscopic projection providing an immense surface area-to-volume ratio and abundant mitochondria for active transport ATP",
          "A thick waxy cuticle layer that prevents water from leaking into the surrounding soil",
          "Abundant chloroplasts that carry out photosynthesis underground in the dark",
          "Lignified dead walls that filter out all dissolved mineral ions"
        ],
        "answerKey": 0,
        "hint": "Root hairs have long microscopic fingers to maximize surface area and lots of mitochondria for energy.",
        "explanation": "Root hair cells possess long, thin extensions that dramatically increase surface area for osmosis, along with large numbers of mitochondria providing ATP for active transport of nitrates and other minerals against concentration gradients."
      }
    ]
  },
  "ks4:chemistry:electrolysis": {
    "topicId": "electrolysis",
    "title": "Electrolysis & Electrolytes",
    "keyStage": "Key Stage 4",
    "subject": "Chemistry",
    "coreAxiom": "Electrolysis uses direct electrical current to decompose an ionic compound (electrolyte). Positively charged cations migrate to the negative cathode (gaining electrons: reduction); negatively charged anions migrate to the positive anode (losing electrons: oxidation).",
    "cognitiveTrap": "Mixing up cathode and anode charges, or forgetting OIL RIG (Oxidation Is Loss, Reduction Is Gain of electrons).",
    "socraticPivot": "Why can solid sodium chloride not undergo electrolysis, while molten or aqueous sodium chloride can?",
    "hook": "Did you know aluminium was once more valuable than gold until chemists invented industrial molten cryolite electrolysis?",
    "guidedStep": "Remember: PANIC (Positive Anode, Negative Is Cathode). Write half-equations at each electrode: reduction at cathode, oxidation at anode.",
    "scaffoldHints": {
      "level1": "Ions must be free to move, so the ionic substance must be molten (melted) or dissolved in water (aqueous).",
      "level2": "Cathode = negative electrode. Attracts positive metal ions (+). Metal ions gain electrons (reduction).",
      "level3": "Anode = positive electrode. Attracts negative non-metal ions (-). Non-metal ions lose electrons (oxidation)."
    },
    "questions": [
      {
        "id": "ks4-chem-elec-1",
        "prompt": "In the electrolysis of molten lead(II) bromide (PbBr₂), which half-equation accurately represents the reaction occurring at the negative cathode?",
        "options": [
          "Pb²⁺ + 2e⁻ → Pb (reduction)",
          "2Br⁻ → Br₂ + 2e⁻ (oxidation)",
          "Pb → Pb²⁺ + 2e⁻ (oxidation)",
          "Br₂ + 2e⁻ → 2Br⁻ (reduction)"
        ],
        "answerKey": 0,
        "hint": "Positively charged lead cations (Pb²⁺) are attracted to the negative cathode where they gain electrons (OIL RIG).",
        "explanation": "At the negative cathode, positive lead ions (Pb²⁺) gain 2 electrons each to form neutral lead metal atoms (reduction)."
      },
      {
        "id": "ks4-chem-elec-2",
        "prompt": "In the industrial extraction of aluminium metal by the electrolysis of aluminium oxide (Al₂O₃), why is powdered cryolite added to the mixture?",
        "options": [
          "To lower the melting point from over 2,000°C to around 950°C, substantially saving electrical energy and costs",
          "To prevent the aluminium metal from reacting with atmospheric nitrogen",
          "To turn the cathode positive and the anode negative",
          "To bleach the colour of aluminium to make it silver"
        ],
        "answerKey": 0,
        "hint": "Aluminium oxide has an extraordinarily high melting point; cryolite acts as a solvent.",
        "explanation": "Cryolite dissolves aluminium oxide at ~950°C instead of pure alumina's melting point of 2,072°C, drastically lowering the operating thermal energy costs."
      },
      {
        "id": "ks4-chem-elec-3",
        "prompt": "During the electrolysis of aqueous sodium chloride (brine), which gas is discharged at the negative cathode and why?",
        "options": [
          "Hydrogen gas (H₂), because hydrogen is less reactive than sodium in the electrochemical reactivity series",
          "Sodium metal (Na), because sodium ions are always discharged in preference to water",
          "Chlorine gas (Cl₂), because negative chloride ions are attracted to the cathode",
          "Oxygen gas (O₂), because water always reduces to oxygen at the cathode"
        ],
        "answerKey": 0,
        "hint": "At the cathode in aqueous solution, the less reactive element (hydrogen vs sodium) is discharged.",
        "explanation": "In aqueous electrolysis, H⁺ ions from water are discharged rather than Na⁺ because hydrogen is lower in the reactivity series: 2H⁺ + 2e⁻ → H₂."
      },
      {
        "id": "ks4-chem-elec-4",
        "prompt": "In the electrolysis of brine (aqueous NaCl), what useful chemical compound remains in solution after hydrogen and chlorine gases have evolved?",
        "options": [
          "Sodium hydroxide solution (NaOH)",
          "Hydrochloric acid (HCl)",
          "Pure distilled water",
          "Sodium hypochlorite solid"
        ],
        "answerKey": 0,
        "hint": "Remaining ions in solution are Na⁺ and OH⁻.",
        "explanation": "As H⁺ ions are reduced at the cathode and Cl⁻ ions are oxidised at the anode, Na⁺ and OH⁻ ions remain in solution, forming sodium hydroxide (NaOH)."
      },
      {
        "id": "ks4-chem-elec-5",
        "prompt": "Why do the positive graphite (carbon) anodes need to be replaced periodically during the Hall-Héroult electrolysis of aluminium oxide?",
        "options": [
          "Hot oxygen gas discharged at the anode reacts with the graphite at 950°C to produce carbon dioxide (C + O₂ → CO₂), burning the anodes away",
          "The graphite anodes melt into liquid carbon and drain out of the cell",
          "Aluminium deposits directly onto the anodes and covers them with metal",
          "Electric current dissolves the copper wiring inside the carbon"
        ],
        "answerKey": 0,
        "hint": "Carbon + Oxygen at high temperature burns into carbon dioxide gas.",
        "explanation": "Oxygen released at the positive anode reacts with the carbon blocks at operating temperatures around 950°C to form CO₂ gas, eroding the anodes over time."
      },
      {
        "id": "ks4-chem-elec-6",
        "prompt": "In aqueous electrolysis, when a solution containing sulfate (SO₄²⁻) or nitrate (NO₃⁻) ions is electrolyzed, what product is formed at the positive anode?",
        "options": [
          "Oxygen gas (O₂) and water, formed by the oxidation of hydroxide (OH⁻) ions from water",
          "Pure sulfur solid, formed by the reduction of sulfate ions",
          "Nitrogen dioxide gas, formed by thermal decomposition",
          "Hydrogen gas, formed by the oxidation of hydronium ions"
        ],
        "answerKey": 0,
        "hint": "Halide ions are oxidised if present; otherwise, OH⁻ from water is oxidised to oxygen gas: 4OH⁻ → O₂ + 2H₂O + 4e⁻.",
        "explanation": "Unless halide ions (Cl⁻, Br⁻, I⁻) are present in high concentration, hydroxide ions from water are oxidised at the positive anode: 4OH⁻ → O₂ + 2H₂O + 4e⁻."
      }
    ]
  },
  "ks4:biology:genetics-inheritance": {
    "topicId": "genetics-inheritance",
    "title": "Genetics and Inheritance",
    "keyStage": "Key Stage 4",
    "subject": "Biology",
    "coreAxiom": "Genotype determines phenotype through dominant and recessive alleles inherited from biological parents, represented using monohybrid Punnett square crosses.",
    "cognitiveTrap": "Assuming a 3:1 ratio in a monohybrid cross means exactly 3 out of 4 real offspring must display the dominant trait (it is a statistical probability).",
    "socraticPivot": "If two brown-eyed parents have a blue-eyed child, what must both parents' genotypes be?",
    "hook": "Why can two completely healthy parents who have never been sick in their lives have a baby with cystic fibrosis?",
    "guidedStep": "Identify homozygous dominant (BB), heterozygous (Bb), and homozygous recessive (bb). Cross alleles in a 2x2 Punnett square.",
    "scaffoldHints": {
      "level1": "Dominant alleles (capital letter) always express their phenotype even if only one copy is present (Bb or BB).",
      "level2": "Recessive alleles (lowercase letter) only express when two copies are present (bb).",
      "level3": "Crossing Bb x Bb gives probabilities: 25% BB, 50% Bb, 25% bb (3:1 dominant phenotype ratio)."
    },
    "questions": [
      {
        "id": "ks4-bio-gen-1",
        "prompt": "Cystic fibrosis is caused by a recessive allele (f). If two heterozygous carrier parents (Ff x Ff) have a child, what is the probability that the child will have cystic fibrosis (ff)?",
        "options": [
          "25% (1 in 4)",
          "50% (1 in 2)",
          "75% (3 in 4)",
          "0% (impossible for carriers)"
        ],
        "answerKey": 0,
        "hint": "Construct a 2x2 Punnett square crossing F and f with F and f. Count how many boxes contain \"ff\".",
        "explanation": "A cross between two carriers (Ff x Ff) produces FF (25%), Ff (50%), and ff (25%). Only the homozygous recessive (ff) child has cystic fibrosis."
      },
      {
        "id": "ks4-bio-gen-2",
        "prompt": "What biological term defines an organism that possesses two identical alleles for a particular gene (e.g. BB or bb)?",
        "options": [
          "Homozygous",
          "Heterozygous",
          "Hemizygous",
          "Polygenic"
        ],
        "answerKey": 0,
        "hint": "\"Homo-\" means same; having two identical copies of an allele.",
        "explanation": "Homozygous describes having two matching alleles (either homozygous dominant BB or homozygous recessive bb), whereas heterozygous means having two different alleles (Bb)."
      },
      {
        "id": "ks4-bio-gen-3",
        "prompt": "Polydactyly (extra fingers or toes) is caused by an inherited dominant allele (D). If a heterozygous parent with polydactyly (Dd) has children with a partner with normal digits (dd), what is the probability of each child inheriting polydactyly?",
        "options": [
          "50% (1 in 2)",
          "25% (1 in 4)",
          "75% (3 in 4)",
          "100% (all children)"
        ],
        "answerKey": 0,
        "hint": "Cross Dd with dd: possible offspring genotypes are Dd, Dd, dd, dd.",
        "explanation": "A cross of Dd x dd yields 50% Dd (polydactyly phenotype) and 50% dd (normal phenotype)."
      },
      {
        "id": "ks4-bio-gen-4",
        "prompt": "How many total chromosomes are found in a healthy human diploid somatic body cell compared to a haploid gamete (egg or sperm cell)?",
        "options": [
          "46 chromosomes (23 pairs) in somatic cells; 23 single chromosomes in gametes",
          "23 chromosomes in somatic cells; 46 in gametes",
          "92 chromosomes in somatic cells; 46 in gametes",
          "48 chromosomes in somatic cells; 24 in gametes"
        ],
        "answerKey": 0,
        "hint": "Diploid (2n) = full complement; Haploid (n) = half complement produced by meiosis.",
        "explanation": "Human body cells are diploid with 46 chromosomes (23 homologous pairs). Meiosis halves this number to 23 single chromosomes in gametes (sperm and egg)."
      },
      {
        "id": "ks4-bio-gen-5",
        "prompt": "Which combination of sex chromosomes present in a human zygote typically results in biological female development?",
        "options": [
          "XX",
          "XY",
          "YY",
          "XO"
        ],
        "answerKey": 0,
        "hint": "Human females inherit one X from mother and one X from father.",
        "explanation": "Human biological females have two X chromosomes (XX); human biological males possess one X and one Y chromosome (XY)."
      },
      {
        "id": "ks4-bio-gen-6",
        "prompt": "What groundbreaking conclusion did Gregor Mendel establish from his 19th-century breeding experiments with garden pea plants?",
        "options": [
          "Inheritance is governed by discrete, individual \"units\" (now called genes) that pass unaltered from parents to offspring according to predictable mathematical ratios",
          "Parental traits blend together like liquid paints and cannot be separated in later generations",
          "Acquired physical characteristics gained during a lifetime are inherited by offspring",
          "DNA is organized into a double helix structure with base pairs A-T and C-G"
        ],
        "answerKey": 0,
        "hint": "Mendel proved that traits do not blend into a soup; they remain discrete units that segregate independently.",
        "explanation": "Mendel discovered particulate inheritance: that distinct units of inheritance (genes) are passed down from each parent and remain distinct across generations."
      }
    ]
  },
  "ks4:religious-education-catholic:catholic-social-teaching": {
    "topicId": "catholic-social-teaching",
    "title": "Catholic Social Teaching & Human Dignity",
    "keyStage": "Key Stage 4",
    "subject": "Religious Education (Catholic)",
    "coreAxiom": "Catholic Social Teaching (CST) rests on foundational principles: the Sanctity of Life & Human Dignity (Imago Dei), the Common Good, Subsidiarity, Preferential Option for the Poor, and Stewardship of Creation (Laudato Si').",
    "cognitiveTrap": "Confusing CST with mere secular charity or party political ideologies; CST is rooted in the Gospel and papal encyclicals (from Rerum Novarum to Fratelli Tutti).",
    "socraticPivot": "Why does human dignity, according to Catholic teaching, belong unconditionally to every human being from conception to natural death, regardless of their utility or abilities?",
    "hook": "Pope Francis wrote Laudato Si' urging the world to hear \"both the cry of the earth and the cry of the poor.\" How are they connected?",
    "guidedStep": "Analyze key CST principles and examine how agencies like CAFOD and Caritas apply them globally.",
    "scaffoldHints": {
      "level1": "Imago Dei: Every person is created in the image and likeness of God, giving them infinite, inviolable dignity.",
      "level2": "Preferential Option for the Poor: Christ prioritised the vulnerable and marginalized; society must do the same.",
      "level3": "Stewardship (Laudato Si'): Humanity must care for God's creation, protecting future generations and combating climate injustice."
    },
    "questions": [
      {
        "id": "ks4-re-cst-1",
        "prompt": "What is the foundational theological basis for human dignity in Catholic Social Teaching?",
        "options": [
          "All human beings are created in the image and likeness of God (Imago Dei) and possess inherent, inviolable worth",
          "A person's worth is determined exclusively by their economic productivity and social status",
          "Human dignity is granted as a legal privilege by national governments and can be revoked at any time",
          "Only citizens with university degrees are endowed with moral dignity in the Church"
        ],
        "answerKey": 0,
        "hint": "Genesis 1:26-27 establishes that God created mankind in His own divine image.",
        "explanation": "Because every human person is created in the image of God (Imago Dei), human dignity is universal, inalienable, and unconditional."
      },
      {
        "id": "ks4-re-cst-2",
        "prompt": "What does the Catholic Social Teaching principle of \"Subsidiarity\" stipulate regarding governance and decision-making?",
        "options": [
          "Social and political decisions should be made at the lowest, most local competent level possible, rather than being centralized by higher state authorities",
          "All decisions in a country must be made exclusively by the national prime minister without consulting local communities",
          "Charity should only be distributed through international global corporations",
          "Citizens should never participate in local school boards or parish councils"
        ],
        "answerKey": 0,
        "hint": "Higher authorities should support (\"subsidium\") local communities without taking over functions they can handle themselves.",
        "explanation": "Subsidiarity protects human freedom and community initiative by stating that higher central bodies must not absorb responsibilities that local groups and families can resolve."
      },
      {
        "id": "ks4-re-cst-3",
        "prompt": "What moral obligation does the \"Preferential Option for the Poor\" impose on Catholic social and economic policies?",
        "options": [
          "Society and public policies must give priority attention to the needs, rights, and empowerment of the impoverished, sick, and marginalized",
          "Wealthy individuals should receive all tax relief before the poor receive any medical support",
          "Governments should ignore unemployment and focus solely on military spending",
          "The poor should be blamed for their own suffering without receiving social aid"
        ],
        "answerKey": 0,
        "hint": "Christ consistently identified with the outcast, the hungry, and the stranger (Matthew 25).",
        "explanation": "Following the example of Jesus, the Church teaches that moral health is judged by how the most vulnerable members of society are treated and protected."
      },
      {
        "id": "ks4-re-cst-4",
        "prompt": "In his landmark 2015 encyclical \"Laudato Si'\", how does Pope Francis describe our relationship with planet Earth?",
        "options": [
          "The Earth is our \"Common Home\" requiring integral ecology that listens to both the cry of the earth and the cry of the poor",
          "The Earth is an unlimited commercial resource to be exploited without moral restraint",
          "Environmental issues are purely political matters with zero moral or spiritual dimension",
          "Climate change affects only wealthy nations, so poor countries should ignore it"
        ],
        "answerKey": 0,
        "hint": "Pope Francis subtitles the encyclical \"On Care for Our Common Home\".",
        "explanation": "Pope Francis emphasizes \"integral ecology\", connecting environmental degradation directly to global poverty and calling for responsible stewardship of our Common Home."
      },
      {
        "id": "ks4-re-cst-5",
        "prompt": "Which historic 1891 papal encyclical by Pope Leo XIII is widely recognized as the foundation of modern Catholic Social Teaching?",
        "options": [
          "Rerum Novarum (\"Of Revolutionary Change\")",
          "Pacem in Terris",
          "Evangelium Vitae",
          "Humanae Vitae"
        ],
        "answerKey": 0,
        "hint": "Issued in response to the Industrial Revolution, addressing workers' rights, fair living wages, and private property.",
        "explanation": "Leo XIII's Rerum Novarum defended the dignity of working people, the right to form trade unions, fair wages, and the duties of employers during industrial capitalism."
      },
      {
        "id": "ks4-re-cst-6",
        "prompt": "How does the Catholic concept of the \"Common Good\" differ fundamentally from utilitarianism's \"greatest good for the greatest number\"?",
        "options": [
          "The Common Good insists that societal conditions must allow every single individual and group to flourish, prohibiting the sacrifice of any vulnerable minority",
          "The Common Good encourages sacrificing the elderly to save state healthcare expenses",
          "The Common Good is strictly concerned with maximizing gross national product and corporate dividends",
          "The Common Good only applies to people living within the Vatican City walls"
        ],
        "answerKey": 0,
        "hint": "In CST, the human dignity of every individual person cannot be trampled to benefit the majority.",
        "explanation": "Unlike utilitarianism which may sacrifice minorities for the majority's pleasure, the Catholic Common Good demands conditions enabling all people and each person to achieve fulfillment."
      }
    ]
  },
  "ks4:mfl:spanish-past-future": {
    "topicId": "spanish-past-future",
    "title": "Spanish: Preterite vs Imperfect & Future",
    "keyStage": "Key Stage 4",
    "subject": "Modern Foreign Languages (GCSE)",
    "coreAxiom": "In GCSE Spanish, the past requires distinguishing between the PRETERITE (completed past events with specific start/end times: \"Ayer visité...\") and the IMPERFECT (ongoing past habits, descriptions, weather, and age: \"Cuando era joven, jugaba...\"). The immediate future uses \"ir a + infinitive\" (Voy a estudiar).",
    "cognitiveTrap": "Using the preterite for childhood descriptions or habits (e.g. saying \"Cuando tuve 5 años\" instead of \"Cuando tenía 5 años\").",
    "socraticPivot": "In the sentence \"Mientras caminaba (Imperfect), vi un accidente (Preterite)\", why are two different past tenses used in the same sentence?",
    "hook": "Think of the Imperfect as the background scenery in a film (setting the stage), and the Preterite as the sudden action that interrupts it!",
    "guidedStep": "Ask: Was it a habitual action/description (Imperfect -aba/-ía)? Or a single completed event at a specific moment (Preterite -é, -aste, -ó / -í, -iste, -ió)?",
    "scaffoldHints": {
      "level1": "Imperfect keywords: Siempre (always), todos los días (every day), a menudo (often), cuando era joven (when I was young).",
      "level2": "Preterite keywords: Ayer (yesterday), anoche (last night), el año pasado (last year), de repente (suddenly).",
      "level3": "Interrupting actions: Ongoing background action is Imperfect; interrupting action is Preterite."
    },
    "questions": [
      {
        "id": "ks4-mfl-es-past-1",
        "prompt": "Which Spanish sentence correctly translates: \"When I was younger, I used to swim every Saturday\"?",
        "options": [
          "Cuando era más joven, nadaba todos los sábados (Uses imperfect for habitual past action and description)",
          "Cuando fui más joven, nadé todos los sábados (Mistakenly uses preterite for a recurring habit)",
          "Cuando era más joven, nadé todos los sábados (Mixes imperfect description with preterite habit)",
          "Cuando estaba más joven, nado todos los sábados (Uses present tense and incorrect verb)"
        ],
        "answerKey": 0,
        "hint": "\"Used to\" indicates a recurring habit in the past, which requires the Imperfect tense.",
        "explanation": "Habitual repeated actions in the past (\"used to swim\") and age descriptions (\"when I was younger\") require the Imperfect tense (\"era\" and \"nadaba\")."
      },
      {
        "id": "ks4-mfl-es-past-2",
        "prompt": "Which preterite verb form correctly completes: \"El sábado pasado, yo ____ con mis amigos en el centro comercial\" (Last Saturday, I talked with my friends)?",
        "options": [
          "hablé (Regular preterite 1st person singular ending for -ar verbs)",
          "hablaba (Imperfect ending for a continuous habit)",
          "hablo (Present tense)",
          "hablaré (Future tense)"
        ],
        "answerKey": 0,
        "hint": "\"El sábado pasado\" marks a completed action on a specific day; use the preterite -é ending.",
        "explanation": "For completed past actions at a specific time (el sábado pasado), regular -ar verbs take \"-é\" for \"yo\": \"hablé\"."
      },
      {
        "id": "ks4-mfl-es-past-3",
        "prompt": "How is the immediate \"near future\" (periphrastic future) constructed in Spanish to say \"Tomorrow I am going to study\"?",
        "options": [
          "Mañana voy a estudiar (Formed using conjugated \"ir\" + \"a\" + infinitive verb)",
          "Mañana voy estudiar (Omits the preposition \"a\")",
          "Mañana estudié (Preterite past tense)",
          "Mañana estudio a voy (Incorrect word order)"
        ],
        "answerKey": 0,
        "hint": "The structure is: [present of ir] + [a] + [infinitive].",
        "explanation": "The immediate future requires: ir (conjugated: voy) + a + infinitive (estudiar) = \"Voy a estudiar\"."
      },
      {
        "id": "ks4-mfl-es-past-4",
        "prompt": "In the sentence \"Mientras yo cocinaba la cena, sonó el teléfono\", why is \"sonó\" in the preterite tense while \"cocinaba\" is in the imperfect?",
        "options": [
          "Cooking was the ongoing continuous background action (Imperfect), and the telephone ringing was a sudden interrupting event (Preterite)",
          "Because telephones can only be conjugated in the preterite",
          "Because cooking is always a habit that takes place over twenty years",
          "There is no grammatical difference; Spanish verbs are chosen randomly"
        ],
        "answerKey": 0,
        "hint": "Think of background movie scenery (imperfect) interrupted by a sudden action (preterite).",
        "explanation": "The imperfect (\"cocinaba\") paints the ongoing background scene, while the preterite (\"sonó\") represents the single, completed interrupting event."
      },
      {
        "id": "ks4-mfl-es-past-5",
        "prompt": "What is the irregular preterite form of the verb \"hacer\" (to do/make) for the subject \"yo\" (I did / made)?",
        "options": [
          "hice",
          "hací",
          "hizo",
          "hacía"
        ],
        "answerKey": 0,
        "hint": "Preterite of hacer: hice, hiciste, hizo, hicimos, hicisteis, hicieron.",
        "explanation": "The irregular preterite stem for \"hacer\" is \"hic-\", giving \"yo hice\" and \"él/ella hizo\"."
      },
      {
        "id": "ks4-mfl-es-past-6",
        "prompt": "In the simple future tense in Spanish (e.g. \"hablaremos\", \"comeremos\"), which ending is added to the infinitive for \"nosotros\" (we)?",
        "options": [
          "-emos (added directly to the full infinitive, e.g. hablaremos)",
          "-amos",
          "-íamos",
          "-aron"
        ],
        "answerKey": 0,
        "hint": "Future tense endings are added to the whole infinitive: -é, -ás, -á, -emos, -éis, -án.",
        "explanation": "The simple future endings for all verb groups (-ar, -er, -ir) are identical: -é, -ás, -á, -emos, -éis, -án, appended directly to the infinitive (hablar + emos = hablaremos)."
      }
    ]
  },
  "ks4:mfl:french-complex-opinions": {
    "topicId": "french-complex-opinions",
    "title": "French: Complex Opinions & Subjunctive",
    "keyStage": "Key Stage 4",
    "subject": "Modern Foreign Languages (GCSE)",
    "coreAxiom": "GCSE Grade 7-9 French requires expressing sophisticated opinions with connective clauses and the subjunctive mood. Impersonal structures expressing necessity or emotion trigger the subjunctive (e.g. \"Il faut que je fasse mes devoirs\", \"Bien que ce soit cher\"), whereas indicative is used for factual certainty (\"Je pense que c'est bon\").",
    "cognitiveTrap": "Using the regular present indicative after subjunctive triggers (writing \"Il faut que je fais\" instead of \"Il faut que je fasse\", or \"Bien que c'est\" instead of \"Bien que ce soit\").",
    "socraticPivot": "Why does \"Je pense que c'est utile\" use \"est\" (indicative), but \"Il faut que ce soit utile\" use \"soit\" (subjunctive)?",
    "hook": "Using just one correct subjunctive phrase like \"Bien que ce soit difficile\" can elevate a GCSE writing or speaking response straight into Grade 8/9 territory!",
    "guidedStep": "Identify trigger phrases: Il faut que... (It is necessary that...), Bien que... (Although...), Pour que... (So that...). Conjugate the subjunctive stem (ils-stem in present - ent + e, es, e, ions, iez, ent). Note irregulars: être -> soit, avoir -> ait, faire -> fasse, aller -> aille.",
    "scaffoldHints": {
      "level1": "Memorise the top 2 GCSE subjunctive phrases: \"Bien que ce soit...\" (Although it is...) and \"Il faut que je fasse...\" (I must do...).",
      "level2": "After \"Je pense que\" or \"Je crois que\" in the affirmative, use the normal indicative (c'est).",
      "level3": "Subjunctive of \"faire\": je fasse, tu fasses, il/elle fasse, nous fassions, vous fassiez, ils fassent."
    },
    "questions": [
      {
        "id": "ks4-mfl-fr-sub-1",
        "prompt": "To achieve Grade 9 in GCSE French writing, Luc wants to say: \"Although it is expensive, it is worth it.\" Which phrase correctly employs the subjunctive mood?",
        "options": [
          "Bien que ce soit cher, ça en vaut la peine (Correctly triggers subjunctive \"soit\" of être)",
          "Bien que c'est cher, ça en vaut la peine (Mistakenly uses indicative \"est\")",
          "Bien que c'était cher, ça en vaut la peine (Uses imperfect indicative)",
          "Bien que ce sera cher, ça en vaut la peine (Uses future indicative)"
        ],
        "answerKey": 0,
        "hint": "\"Bien que\" (although) is a conjunction of concession that strictly requires the subjunctive mood (\"soit\").",
        "explanation": "In French, the conjunction \"bien que\" must always be followed by the subjunctive mood. The 3rd person singular subjunctive of \"être\" is \"soit\" (Bien que ce soit cher)."
      },
      {
        "id": "ks4-mfl-fr-sub-2",
        "prompt": "Which sentence correctly uses the subjunctive form of \"faire\" after the impersonal necessity trigger \"Il faut que...\" (It is necessary that)?",
        "options": [
          "Il faut que je fasse mes devoirs (Uses subjunctive \"fasse\")",
          "Il faut que je fais mes devoirs (Mistakenly uses indicative \"fais\")",
          "Il faut que je ferai mes devoirs (Uses future indicative)",
          "Il faut que j'ai fait mes devoirs (Uses past tense)"
        ],
        "answerKey": 0,
        "hint": "\"Faire\" has the irregular subjunctive stem \"fass-\": que je fasse, que tu fasses...",
        "explanation": "\"Il faut que\" demands the subjunctive mood. The subjunctive of \"faire\" for \"je\" is \"fasse\": \"Il faut que je fasse mes devoirs\"."
      },
      {
        "id": "ks4-mfl-fr-sub-3",
        "prompt": "Which connective meaning \"in order that\" or \"so that\" obligatorily requires the subjunctive mood in French?",
        "options": [
          "Pour que (e.g. \"pour que je puisse...\")",
          "Parce que",
          "Pendant que",
          "Tandis que"
        ],
        "answerKey": 0,
        "hint": "\"Pour que\" expresses purpose/aim, triggering subjunctive intent.",
        "explanation": "\"Pour que\" (and \"afin que\") expresses intended purpose and always triggers the subjunctive mood: \"Pour que je puisse réussir mes examens\"."
      },
      {
        "id": "ks4-mfl-fr-sub-4",
        "prompt": "What is the 3rd person singular subjunctive form of \"avoir\" in the sentence: \"Je doute qu'il ____ le temps\" (I doubt that he has the time)?",
        "options": [
          "ait",
          "a",
          "aura",
          "avait"
        ],
        "answerKey": 0,
        "hint": "Subjunctive of avoir: que j'aie, que tu aies, qu'il ait, que nous ayons...",
        "explanation": "Expressions of doubt trigger the subjunctive; the 3rd person singular subjunctive of \"avoir\" is \"ait\" (qu'il ait)."
      },
      {
        "id": "ks4-mfl-fr-sub-5",
        "prompt": "When introducing a personal opinion with \"À mon avis\" (In my opinion) or \"Selon moi\" (According to me), which mood is used in the main clause?",
        "options": [
          "The indicative mood (e.g. \"À mon avis, c'est une excellente solution\")",
          "The subjunctive mood",
          "The imperative command mood",
          "The past infinitive"
        ],
        "answerKey": 0,
        "hint": "\"À mon avis\" is an introductory prepositional phrase expressing personal certainty, not a subjunctive trigger clause.",
        "explanation": "\"À mon avis\" and \"Selon moi\" are followed by standard indicative clauses (\"c'est\", \"il y a\"), because they do not contain a subordinate \"que\" with an obligation/doubt trigger."
      },
      {
        "id": "ks4-mfl-fr-sub-6",
        "prompt": "Which sophisticated discourse marker can be used in a French GCSE essay to introduce a contrasting counter-argument meaning \"On the other hand\" / \"However\"?",
        "options": [
          "D'autre part / En revanche",
          "De plus",
          "En premier lieu",
          "C'est-à-dire"
        ],
        "answerKey": 0,
        "hint": "\"En revanche\" or \"d'autre part\" introduces an opposing viewpoint.",
        "explanation": "\"D'autre part\" (on the other hand) and \"En revanche\" (in contrast) are advanced connectors rewarded at GCSE higher tier for balanced arguments."
      }
    ]
  },
  "ks4:physics:radioactivity": {
    "topicId": "radioactivity",
    "title": "Radioactivity & Half-Life",
    "keyStage": "Key Stage 4 (GCSE)",
    "subject": "Physics",
    "coreAxiom": "Unstable atomic nuclei undergo spontaneous, random radioactive decay to achieve stability, emitting ionising radiation: Alpha (α, helium nucleus, highly ionising, stopped by paper), Beta (β⁻, fast electron, moderately ionising, stopped by aluminium), or Gamma (γ, high-frequency EM wave, weakly ionising, reduced by thick lead). Half-life is the time taken for half the radioactive nuclei in a sample to decay, or for its activity (Bq) to halve.",
    "cognitiveTrap": "Thinking that after two half-lives a substance has completely decayed to zero (after 2 half-lives, 1/4 or 25% remains: 100% -> 50% -> 25%).",
    "socraticPivot": "If radioactive decay is completely random for any single nucleus, why can scientists predict the half-life of a billion nuclei with near-perfect mathematical precision?",
    "hook": "Carbon-14 dating allows archaeologists to determine the exact age of ancient Egyptian mummies and woolly mammoth bones thousands of years after death!",
    "guidedStep": "1. Identify radiation types and penetration powers. 2. Half-life calculations: halve the quantity for each half-life interval elapsed. 3. Assess irradiation vs contamination hazards.",
    "scaffoldHints": {
      "level1": "Penetration order: Alpha stopped by paper/skin. Beta stopped by 3-5mm aluminium. Gamma stopped by thick lead or metres of concrete.",
      "level2": "Half-life calculation: Start = 80 Bq. After 1 half-life = 40 Bq. After 2 half-lives = 20 Bq. After 3 half-lives = 10 Bq.",
      "level3": "Alpha particle = 2 protons + 2 neutrons. When emitted, mass number drops by 4, atomic number drops by 2."
    },
    "questions": [
      {
        "id": "ks4-phys-rad-1",
        "prompt": "A radioactive isotope has an initial activity of 240 Bq and a half-life of 6 hours. What will its activity be after 18 hours have passed?",
        "options": [
          "30 Bq (18 hours is 3 half-lives: 240 -> 120 -> 60 -> 30)",
          "60 Bq (Only 2 half-lives)",
          "80 Bq (Divided by 3 instead of halving 3 times)",
          "0 Bq (Assumed all decayed)"
        ],
        "answerKey": 0,
        "hint": "Step 1: Calculate how many half-lives: 18 ÷ 6 = 3 half-lives. Step 2: Halve 240 three times.",
        "explanation": "Number of half-lives = 18 hours / 6 hours = 3 half-lives. Activity after 1 half-life = 120 Bq; after 2 = 60 Bq; after 3 = 30 Bq."
      },
      {
        "id": "ks4-phys-rad-2",
        "prompt": "Which type of ionising nuclear radiation has the lowest penetration power and can be completely stopped by a single sheet of paper or human skin?",
        "options": [
          "Alpha radiation (α)",
          "Beta radiation (β)",
          "Gamma radiation (γ)",
          "X-ray radiation"
        ],
        "answerKey": 0,
        "hint": "Alpha particles are large and heavy (helium nuclei) and ionise strongly, losing energy rapidly.",
        "explanation": "Alpha particles (two protons and two neutrons) interact strongly with matter due to their +2 charge and large mass, making them easily stopped by a sheet of paper."
      },
      {
        "id": "ks4-phys-rad-3",
        "prompt": "What constitutes an Alpha (α) particle emitted during nuclear decay?",
        "options": [
          "A helium nucleus consisting of 2 protons and 2 neutrons",
          "A high-speed electron ejected from the nucleus",
          "A high-frequency transverse electromagnetic wave",
          "A single isolated neutron with neutral charge"
        ],
        "answerKey": 0,
        "hint": "Alpha decay reduces the mass number by 4 and atomic number by 2.",
        "explanation": "An alpha particle is identical to a helium-4 nucleus: 2 protons and 2 neutrons bound together, carrying a +2 elementary charge."
      },
      {
        "id": "ks4-phys-rad-4",
        "prompt": "In radiological safety, what is the crucial difference between \"irradiation\" and \"contamination\"?",
        "options": [
          "Irradiation is exposure to radiation from an external source without absorbing radioactive material; contamination occurs when radioactive atoms get onto or inside an object or person",
          "Contamination only happens from sunlight; irradiation only occurs in nuclear power stations",
          "Irradiation makes the exposed object permanently radioactive itself; contamination does not",
          "They are identical scientific terms describing the same physical event"
        ],
        "answerKey": 0,
        "hint": "Irradiation is like standing near a lamp (the light hits you); contamination is getting paint on your clothes.",
        "explanation": "Irradiation is exposure to radiation (which ceases when you move away). Contamination means radioactive atoms are physically present on or inside you, continuing to decay."
      },
      {
        "id": "ks4-phys-rad-5",
        "prompt": "Which of the following is the single largest natural contributor to the background radiation dose received by people living in the UK?",
        "options": [
          "Radon gas seeping from radioactive uranium in rocks and soils (especially granite)",
          "Medical X-rays and CT scans in hospitals",
          "Fallout from historic atmospheric nuclear weapons testing",
          "Routine emissions from nuclear power stations"
        ],
        "answerKey": 0,
        "hint": "This radioactive noble gas accumulates in basements in areas like Cornwall and Aberdeenshire.",
        "explanation": "Radon gas naturally emitted from decay of uranium in granitic rocks accounts for approximately 50% of the average UK resident's total background radiation dose."
      },
      {
        "id": "ks4-phys-rad-6",
        "prompt": "During Beta-minus (β⁻) radioactive decay, what fundamental transformation occurs inside an unstable atomic nucleus?",
        "options": [
          "A neutron changes into a proton, emitting a fast-moving electron (beta particle) and an antineutrino",
          "Two protons fuse together to form an alpha particle",
          "The nucleus splits in half by nuclear fission",
          "A proton turns into a neutron and emits a high-energy gamma photon"
        ],
        "answerKey": 0,
        "hint": "Mass number stays the same, but the atomic (proton) number increases by 1.",
        "explanation": "In beta-minus decay, a neutron transforms into a proton, expelling a high-speed electron (the beta particle). This increases the atomic number (Z) by 1 while mass number (A) remains constant."
      }
    ]
  },
  "ks4:religious-studies:christian-practices": {
    "topicId": "christian-practices",
    "title": "Christian Practices & Sacraments",
    "keyStage": "Key Stage 4 (GCSE)",
    "subject": "Religious Studies (General & GCSE)",
    "coreAxiom": "Christian practice expresses faith through worship (liturgical vs non-liturgical), prayer, pilgrimage (e.g. Lourdes, Iona), celebration of festivals (Christmas, Easter), and Sacraments. Catholic and Orthodox Christians recognize 7 Sacraments as outward signs of inward grace instituted by Christ; Protestant traditions recognize 2 (Baptism and Eucharist) as directly commanded in the Gospels.",
    "cognitiveTrap": "Assuming all Christian denominations view the Eucharist identically (Catholic Transubstantiation vs Anglican Real Presence vs Baptist symbolic memorialism).",
    "socraticPivot": "Why do Catholic Christians view Sacraments as imparting actual divine grace (\"ex opere operato\"), whereas many Protestant traditions view ordinances as symbolic memorials?",
    "hook": "Millions of sick pilgrims travel to the remote town of Lourdes in France every year to bathe in spring water. What spiritual conviction drives this pilgrimage?",
    "guidedStep": "1. Define Sacrament (outward visible sign of inward invisible grace). 2. Compare Infant Baptism vs Believers' Baptism. 3. Compare views on Holy Communion. 4. Mission and charity (Tearfund, CAFOD).",
    "scaffoldHints": {
      "level1": "The two sacraments accepted by almost all Christian traditions are Baptism and the Eucharist (Holy Communion).",
      "level2": "Believers' Baptism (Baptist church) requires personal mature confession of faith; Infant Baptism (Catholic/Anglican) welcomes the baby into the Church family.",
      "level3": "Transubstantiation (Catholic doctrine) teaches that the bread and wine become the actual Body and Blood of Christ in substance."
    },
    "questions": [
      {
        "id": "ks4-re-prac-1",
        "prompt": "In Christian theology, what is the classic definition of a \"Sacrament\"?",
        "options": [
          "An outward, visible sign of an inward, invisible divine grace instituted by Jesus Christ",
          "A legal contract signed by church elders before marriage",
          "Any reading taken from the Old Testament prophets",
          "A financial donation given during Sunday collection"
        ],
        "answerKey": 0,
        "hint": "St Augustine defined it as a visible sign of invisible grace.",
        "explanation": "A Sacrament is traditionally defined as an outward and visible sign of an inward and spiritual divine grace, established by Jesus Christ."
      },
      {
        "id": "ks4-re-prac-2",
        "prompt": "Why do Baptist churches practice \"Believers' Baptism\" (Credobaptism) rather than Infant Baptism (Paedobaptism)?",
        "options": [
          "They believe that baptism requires a conscious, mature, personal confession of faith and repentance from sins",
          "They believe infants are incapable of receiving water on their heads",
          "They believe baptism was invented by medieval monks",
          "They only allow people over sixty years old into churches"
        ],
        "answerKey": 0,
        "hint": "Baptists argue Jesus was baptized as an adult in the River Jordan after making his own choice.",
        "explanation": "Baptists uphold Believers' Baptism because they believe baptism is a personal declaration of faith that only a mature individual capable of repentance can make."
      },
      {
        "id": "ks4-re-prac-3",
        "prompt": "What does the Catholic doctrine of \"Transubstantiation\" teach about the bread and wine during the Eucharistic Prayer at Mass?",
        "options": [
          "The underlying substance truly and substantially becomes the Body and Blood of Jesus Christ, while the physical appearances (accidents) of bread and wine remain",
          "The bread and wine are merely symbolic metaphors with no spiritual change whatsoever",
          "The bread turns into physical solid gold on the altar",
          "The bread and wine only become holy if all congregation members are sinless"
        ],
        "answerKey": 0,
        "hint": "Substance changes into Christ's real presence, while the visible appearances (taste, texture) remain.",
        "explanation": "Catholic doctrine teaches Transubstantiation: through the Holy Spirit and words of consecration, the substance becomes the actual Body and Blood of Christ (the Real Presence)."
      },
      {
        "id": "ks4-re-prac-4",
        "prompt": "Why do thousands of Catholic pilgrims, particularly sick and disabled people, travel each year on pilgrimage to the sanctuary of Lourdes in France?",
        "options": [
          "To pray for spiritual healing, bathe in the spring waters where St Bernadette saw visions of Mary, and strengthen their faith",
          "To go hiking in the French Alps for sport",
          "To purchase antique Catholic artwork and gold jewellery",
          "To attend an international sports tournament"
        ],
        "answerKey": 0,
        "hint": "St Bernadette experienced Marian apparitions at the Grotto of Massabielle in 1858.",
        "explanation": "Lourdes is a major Marian shrine where pilgrims seek physical, emotional, and spiritual healing, and celebrate solidarity with the sick through prayer and bathing."
      },
      {
        "id": "ks4-re-prac-5",
        "prompt": "How does the Catholic international aid agency CAFOD (Catholic Agency for Overseas Development) put Christian faith into action around the world?",
        "options": [
          "By providing emergency humanitarian disaster relief and supporting long-term sustainable development to tackle poverty and injustice regardless of religion",
          "By funding political candidates in foreign elections",
          "By building private holiday resorts for church leaders",
          "By forcing communities to convert before delivering clean drinking water"
        ],
        "answerKey": 0,
        "hint": "Faith in action means loving your global neighbour in response to Jesus's Gospel teachings.",
        "explanation": "CAFOD works in over 40 countries tackling global poverty, responding to natural disasters, and campaigning for climate and economic justice inspired by Catholic Social Teaching."
      },
      {
        "id": "ks4-re-prac-6",
        "prompt": "Why is Easter considered the most significant festival in the Christian liturgical calendar?",
        "options": [
          "It celebrates the Resurrection of Jesus Christ from the dead, representing the triumph of divine love over sin and death and offering the promise of eternal life",
          "It marks the beginning of the secular calendar new year",
          "It commemorates the building of the first stone church in Rome",
          "It celebrates the discovery of the Ten Commandments on Mount Sinai"
        ],
        "answerKey": 0,
        "hint": "Easter commemorates Christ conquering death on Easter Sunday.",
        "explanation": "Easter is the pinnacle of the Christian faith because Jesus's Resurrection confirms his divinity, fulfils Scripture, and offers salvation and hope of eternal life to believers."
      }
    ]
  },
  "ks4:religious-studies:gcse-re-trinity": {
    "topicId": "gcse-re-trinity",
    "title": "The Nature of God: The Holy Trinity",
    "keyStage": "Key Stage 4",
    "subject": "Religious Studies (General & GCSE)",
    "coreAxiom": "In GCSE Religious Studies, Catholic belief in the Trinity integrates biblical revelation (Matthew 28:19, 2 Corinthians 13:14), patristic theology (St Augustine's psychological analogy of Lover, Beloved, and Love), and doctrinal definitions (Nicaea 325 AD). The Trinity models perfect relational community, guiding Christian love and social ethics.",
    "cognitiveTrap": "Treating the Trinity as a mathematical puzzle rather than an ontology of love, or failing to substantiate arguments with specific scriptural/magisterial evidence in GCSE 12-mark evaluative questions.",
    "socraticPivot": "How did St Augustine use the human experience of love (the lover, the beloved, and the love itself) to illuminate the mystery of the Trinity in De Trinitate?",
    "hook": "\"God is love\" (1 John 4:8). If God is love, can love exist without an object of love? How does the Trinity explain God's eternal love before creation?",
    "guidedStep": "Link: 1) Biblical foundations (Baptism of Jesus, Great Commission); 2) Philosophical distinctions (Ousia/Substance vs Hypostasis/Person); 3) St Augustine's relational analogy; 4) Contemporary application (how the Trinity inspires Christian community and service).",
    "scaffoldHints": {
      "level1": "At Jesus' baptism: The Son is baptized, the Spirit descends like a dove, and the Father's voice speaks from heaven.",
      "level2": "St Augustine described the Father as the Lover, the Son as the Beloved, and the Holy Spirit as the Love connecting them.",
      "level3": "GCSE exam tip: Always use key vocabulary: monotheism, consubstantial, relational ontology, immanent Trinity, economic Trinity."
    },
    "questions": [
      {
        "id": "ks4-re-trin-1",
        "prompt": "How did St Augustine of Hippo explain the Trinity in his treatise \"De Trinitate\" using human relationship?",
        "options": [
          "He described the Trinity as an eternal community of love: The Father is the Lover, the Son is the Beloved, and the Holy Spirit is the Love between them",
          "He argued that God has three separate brains controlling three distinct bodies in different galaxies",
          "He claimed that humans cannot love unless they reject the Old Testament entirely",
          "He stated that the Trinity is an illusion that disappears once a person achieves philosophical enlightenment"
        ],
        "answerKey": 0,
        "hint": "1 John 4:8 says \"God is love\". St Augustine reasoned that for love to exist, there must be three elements.",
        "explanation": "St Augustine demonstrated that love requires three things: the one who loves (the Father), the one who is loved (the Son), and the love that unites them (the Holy Spirit)."
      },
      {
        "id": "ks4-re-trin-2",
        "prompt": "In a GCSE exam question examining Jesus' baptism in Mark 1:9-11, how is the Trinity manifested simultaneously?",
        "options": [
          "The Son is physically baptized in the water, the Spirit descends like a dove, and the Father's voice declares \"You are my beloved Son\"",
          "Jesus changes His physical form from a man into a bird and then into a thunderstorm",
          "Only God the Father is present, speaking directly through the prophet Isaiah",
          "The disciples vote democratically on what they believe happened to Jesus"
        ],
        "answerKey": 0,
        "hint": "Look for the presence of the voice from heaven, the dove, and Jesus in the Jordan.",
        "explanation": "At Christ's Baptism (a key theophany), all three Divine Persons are revealed at once: the Son in the water, the Holy Spirit descending like a dove, and the Father's voice from heaven."
      },
      {
        "id": "ks4-re-trin-3",
        "prompt": "How does the \"Economic Trinity\" differ from the \"Immanent Trinity\" in Christian systematic theology?",
        "options": [
          "The Immanent Trinity refers to God's eternal inner life and relational nature within Himself; the Economic Trinity refers to God's actions and revelation in human history and creation",
          "The Economic Trinity refers to how churches raise financial tithes and donations",
          "The Immanent Trinity refers only to angels, whereas the Economic Trinity refers to human saints",
          "They are identical terms with no philosophical distinction"
        ],
        "answerKey": 0,
        "hint": "\"Immanent\" looks inward at God's inner essence; \"Economic\" (from oikonomia) looks outward at God's work in salvation history.",
        "explanation": "The Immanent Trinity considers the internal life and eternal relations between Father, Son, and Holy Spirit. The Economic Trinity considers how the Triune God acts outwardly in creation, redemption, and sanctification."
      },
      {
        "id": "ks4-re-trin-4",
        "prompt": "What theological command did the risen Jesus give in the Great Commission (Matthew 28:19) that establishes the Trinitarian baptismal formula?",
        "options": [
          "\"Go therefore and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit\"",
          "\"Go and establish political monarchies throughout the Mediterranean basin\"",
          "\"Baptize believers only in the name of the Prophet Moses\"",
          "\"Refrain from preaching the Gospel to foreign lands\""
        ],
        "answerKey": 0,
        "hint": "Notice Jesus says \"in the NAME\" (singular), not names (plural), affirming one God in three Persons.",
        "explanation": "Matthew 28:19 provides the definitive scriptural mandate for Trinitarian baptism: \"in the name [singular] of the Father and of the Son and of the Holy Spirit\", expressing both the unity of essence and trinity of persons."
      },
      {
        "id": "ks4-re-trin-5",
        "prompt": "In GCSE evaluative theology, how does belief in the Trinity directly influence Catholic social teaching on human community and dignity?",
        "options": [
          "Because humans are made in the image of a Triune God who is an eternal communion of mutual self-giving love, human beings are inherently relational and called to solidarity",
          "It requires all citizens to pursue solitary hermetic isolation without community",
          "It teaches that hierarchical domination of the strong over the weak is divinely ordained",
          "It suggests society should be divided into three strictly segregated social castes"
        ],
        "answerKey": 0,
        "hint": "If God is a community of self-giving love, humans created in His image are made for solidarity and mutual charity.",
        "explanation": "Catholic Social Teaching (e.g. Caritas in Veritate) emphasises that because the Trinity is a communion of persons, human beings find their true fulfilment not in isolated individualism, but in self-giving communion and social solidarity."
      },
      {
        "id": "ks4-re-trin-6",
        "prompt": "What role does the Holy Spirit play in the life of the Church according to John 14:26 and Catholic dogma?",
        "options": [
          "As the Paraclete (Advocate and Counsellor), guiding the Church into all truth, sanctifying believers, and animating the sacraments",
          "As a destructive force that abolishes previous scripture",
          "As an earthly political ruler elected by democratic referendum",
          "As an ancient prophet who died in the Old Testament period"
        ],
        "answerKey": 0,
        "hint": "Jesus promised: \"The Advocate, the Holy Spirit, whom the Father will send in my name, will teach you all things.\"",
        "explanation": "In John 14:26, Jesus designates the Holy Spirit as the Paraclete (Advocate/Comforter) who sanctifies, guides, inspires, and preserves the apostolic Church in theological truth."
      }
    ]
  },
  "ks4:religious-studies:catholic-sources-of-authority": {
    "topicId": "catholic-sources-of-authority",
    "title": "Sources of Authority: Scripture, Tradition & Magisterium",
    "keyStage": "Key Stage 4",
    "subject": "Religious Studies (General & GCSE)",
    "coreAxiom": "Catholic authority rests upon a \"three-legged stool\": Sacred Scripture (written word of God), Sacred Tradition (living transmission of the Gospel through the Apostles), and the Magisterium (teaching authority of the Pope and Bishops in apostolic succession). None can stand alone; all three work harmoniously under the guidance of the Holy Spirit (Dei Verbum 10).",
    "cognitiveTrap": "Assuming Catholics rely on Scripture alone (Sola Scriptura), or conversely believing the Pope can invent brand-new doctrines disconnected from apostolic tradition.",
    "socraticPivot": "Why does the Catholic Church teach that the Magisterium is not superior to the Word of God, but its servant?",
    "hook": "If two people read the same Bible verse and come up with opposite interpretations, who has the authority to decide what it truly means?",
    "guidedStep": "Understand the Ordinary vs Extraordinary Magisterium (Papal Infallibility \"Ex Cathedra\" and Ecumenical Councils). Cite Vatican II's Dogmatic Constitution on Divine Revelation (Dei Verbum).",
    "scaffoldHints": {
      "level1": "Sola Scriptura (Scripture alone) is a Protestant principle; Catholicism holds Scripture and Tradition as one single sacred deposit of faith.",
      "level2": "Papal Infallibility only applies under strict conditions: faith/morals, ex cathedra, binding the whole Church.",
      "level3": "Apostolic Succession means bishops trace an unbroken line of consecration back to the twelve Apostles."
    },
    "questions": [
      {
        "id": "ks4-re-auth-1",
        "prompt": "What constitutes the \"three-legged stool\" of divine authority in the Catholic Church according to Dei Verbum?",
        "options": [
          "Sacred Scripture, Sacred Tradition, and the Magisterium working in mutual harmony",
          "The Bible, the British Parliament, and the United Nations Declaration of Human Rights",
          "The Pope's personal opinions, daily newspapers, and local church councils",
          "Scripture alone, rejecting all historical traditions and ecclesiastical offices"
        ],
        "answerKey": 0,
        "hint": "Catholicism combines the written word, the living tradition of the apostles, and the official teaching office.",
        "explanation": "Dei Verbum 10 teaches that Sacred Tradition, Sacred Scripture, and the Magisterium are so linked together that one cannot stand without the others, each contributing effectively to the salvation of souls."
      },
      {
        "id": "ks4-re-auth-2",
        "prompt": "Under what specific criteria does Papal Infallibility apply according to the First Vatican Council (Pastor Aeternus, 1870)?",
        "options": [
          "When the Pope speaks \"Ex Cathedra\" as supreme shepherd, defining a doctrine concerning faith or morals to be held by the whole Church",
          "Whenever the Pope gives an impromptu press conference or personal interview on an aeroplane",
          "In all political elections, scientific disputes, and national economic policies",
          "Only when the Pope agrees with all world political leaders unanimously"
        ],
        "answerKey": 0,
        "hint": "\"Ex Cathedra\" literally means \"from the chair\" of St Peter.",
        "explanation": "Papal Infallibility is strictly limited: the Pope must speak Ex Cathedra (from the Chair of Peter), explicitly intending to define a dogma regarding faith or morals, to be definitively held by the universal Church."
      },
      {
        "id": "ks4-re-auth-3",
        "prompt": "What is \"Apostolic Succession\" and why is it vital for Catholic episcopal authority?",
        "options": [
          "The continuous, unbroken line of sacramental ordination and authority passed from the original Apostles down to contemporary Catholic bishops through the laying on of hands",
          "A democratic election where parish congregations vote on new biblical interpretations every five years",
          "The inheritance of church property by biological descendants of medieval monarchs",
          "The written chronological history of ancient Roman civil magistrates"
        ],
        "answerKey": 0,
        "hint": "Bishops trace their spiritual lineage through an unbroken chain of episcopal consecrations back to the Apostles.",
        "explanation": "Apostolic Succession guarantees that the authentic teaching, pastoral authority, and sacramental validity of the Apostles are continuously preserved in the Church through episcopal consecration."
      },
      {
        "id": "ks4-re-auth-4",
        "prompt": "What is the Catholic understanding of \"Biblical Inspiration\" regarding the human authors of Sacred Scripture?",
        "options": [
          "God inspired the human authors through the Holy Spirit so that they wrote all that God wanted without error in matters of salvation, using their own human faculties and cultural language",
          "God dictated each word mechanistically like a typewriter while the human author was unconscious",
          "The Bible is purely human folklore with no divine involvement whatsoever",
          "Human authors wrote modern scientific textbooks designed to explain nuclear physics"
        ],
        "answerKey": 0,
        "hint": "Dei Verbum 11 explains that God worked in and through the human authors, acting as true authors themselves.",
        "explanation": "Catholic doctrine teaches dual authorship: the Holy Spirit inspired human authors who actively used their literary styles and contemporary contexts to express the salvific truth God intended without error (inerrancy in matters of faith and morals)."
      },
      {
        "id": "ks4-re-auth-5",
        "prompt": "What is the difference between the Church's \"Ordinary Magisterium\" and \"Extraordinary Magisterium\"?",
        "options": [
          "The Ordinary Magisterium is the day-to-day consistent teaching of the Pope and bishops worldwide; the Extraordinary Magisterium involves solemn ex cathedra papal definitions or declarations of Ecumenical Councils",
          "The Ordinary Magisterium applies only to monks; the Extraordinary Magisterium applies to lay people",
          "The Ordinary Magisterium changes every decade; the Extraordinary Magisterium was abolished at Vatican II",
          "There is no distinction; both refer to parish newsletters"
        ],
        "answerKey": 0,
        "hint": "Extraordinary instances are rare, solemn occasions like an Ecumenical Council (e.g. Vatican II) or Ex Cathedra definition.",
        "explanation": "The Ordinary Magisterium is exercised in routine pastoral encyclicals and daily episcopal preaching. The Extraordinary Magisterium occurs in solemn definitive pronouncements by an Ecumenical Council or when a Pope speaks Ex Cathedra."
      },
      {
        "id": "ks4-re-auth-6",
        "prompt": "How did the Second Vatican Council document \"Dei Verbum\" clarify the relationship between Sacred Scripture and Sacred Tradition?",
        "options": [
          "They flow from the same divine wellspring, form one sacred deposit of the Word of God, and together communicate divine revelation",
          "Sacred Scripture completely replaced and abolished all Sacred Tradition in the 16th century",
          "Sacred Tradition is superior to Scripture and can contradict the Gospels at any time",
          "They are mutually contradictory sources that Catholics must choose between"
        ],
        "answerKey": 0,
        "hint": "Dei Verbum 9 states that both spring from the same divine fountain and tend toward the same goal.",
        "explanation": "Dei Verbum 9 proclaims: \"Sacred Tradition and Sacred Scripture form one sacred deposit of the word of God, committed to the Church,\" mutually interpreting and enriching one another."
      }
    ]
  },
  "ks4:religious-studies:catholic-eschatology": {
    "topicId": "catholic-eschatology",
    "title": "Eschatology: Death, Judgment, Purgatory, Heaven & Hell",
    "keyStage": "Key Stage 4",
    "subject": "Religious Studies (General & GCSE)",
    "coreAxiom": "Catholic eschatology concerns the \"Four Last Things\": Death, Judgment, Heaven, and Hell. Immediately at death, each person undergoes the Particular Judgment. Those dying in God's grace but incompletely purified undergo Purgatory to achieve the holiness required to enter the Beatific Vision of Heaven. Hell is eternal self-exclusion from communion with God resulting from unrepented mortal sin (CCC 1020-1060).",
    "cognitiveTrap": "Viewing Purgatory as a \"second chance\" to change one's mind about God, or viewing Hell as a torture chamber created by God to take revenge, rather than the tragic ultimate consequence of free will rejecting divine love.",
    "socraticPivot": "Why does Catholic theology describe Hell as \"eternal self-exclusion from communion with God\" rather than God actively damning someone against their will?",
    "hook": "If God is infinitely loving, why would Hell exist? How does human free will make the reality of Hell necessary?",
    "guidedStep": "Distinguish: Particular Judgment (at moment of death) vs Final/General Judgment (at the end of time when bodies are resurrected). Explore the biblical basis for Purgatory (2 Maccabees 12:46, 1 Corinthians 3:15) and prayer for the dead.",
    "scaffoldHints": {
      "level1": "The Beatific Vision is seeing God face-to-face in direct, eternal communion in Heaven.",
      "level2": "Purgatory is not a permanent third destination; everyone in Purgatory will eventually enter Heaven.",
      "level3": "Catholics pray for the souls of the departed, especially during the month of November and on All Souls' Day."
    },
    "questions": [
      {
        "id": "ks4-re-esch-1",
        "prompt": "What is the purpose of Purgatory in Catholic theology?",
        "options": [
          "A final purification for those who die in God's grace and friendship, so they may achieve the holiness necessary to enter the joy of Heaven",
          "A punishment realm where souls are tortured forever with no hope of entering Heaven",
          "A reincarnation holding zone where souls wait to be reborn into new earthly animal bodies",
          "A second chance for souls in Hell to take an exam and earn forgiveness"
        ],
        "answerKey": 0,
        "hint": "Think of Purgatory as a spiritual cleansing before entering the pure presence of God (Revelation 21:27).",
        "explanation": "Catechism of the Catholic Church 1030 states that all who die in God's grace, but still imperfectly purified, undergo purification after death to achieve the holiness necessary to enter heaven."
      },
      {
        "id": "ks4-re-esch-2",
        "prompt": "How does the Catechism of the Catholic Church (CCC 1033) define Hell?",
        "options": [
          "The state of definitive, eternal self-exclusion from communion with God and the blessed",
          "A temporary prison managed by the Roman government beneath the Colosseum",
          "A fictional myth invented in the 17th century that Catholics are not required to believe",
          "A physical fire chamber where God forces good people to suffer against their will"
        ],
        "answerKey": 0,
        "hint": "God does not force anyone to reject Him; Hell is the chosen refusal of divine love.",
        "explanation": "Hell is defined as eternal separation from God, freely chosen by a person who obstinately persists in mortal sin and refuses God's merciful love until death."
      },
      {
        "id": "ks4-re-esch-3",
        "prompt": "What is the theological distinction between the \"Particular Judgment\" and the \"General (Last) Judgment\" in Catholic eschatology?",
        "options": [
          "Particular Judgment occurs immediately at the individual's physical death; General Judgment occurs at the end of time when Christ returns in glory and all dead are resurrected bodily",
          "Particular Judgment is conducted by local parish priests; General Judgment is conducted by the Pope",
          "Particular Judgment applies only to saints; General Judgment applies only to sinners",
          "They are two names for the same event that took place in 70 AD"
        ],
        "answerKey": 0,
        "hint": "One happens at individual death (Particular); the other happens at the Parousia/Resurrection of the dead for all humanity (General).",
        "explanation": "At death, the soul faces the Particular Judgment determining heaven, purgatory, or hell (CCC 1021-1022). At the Parousia, the General Judgment reveals the full moral ripple of all human history alongside bodily resurrection."
      },
      {
        "id": "ks4-re-esch-4",
        "prompt": "What does the \"Beatific Vision\" describe in Catholic doctrine regarding the life of Heaven?",
        "options": [
          "The ultimate, eternal, direct contemplation of God face-to-face in His infinite truth, beauty, and love, bringing supreme human happiness",
          "A temporary dream experienced by disciples on Mount Tabor",
          "An earthly political paradise built by human technological advancement",
          "The physical view from the dome of St Peter's Basilica in Rome"
        ],
        "answerKey": 0,
        "hint": "1 Corinthians 13:12: \"For now we see in a mirror dimly, but then face to face.\"",
        "explanation": "The Beatific Vision (CCC 1028) is the direct, unmediated encounter with God as He is, satisfying the deepest longing of the human heart in eternal communion."
      },
      {
        "id": "ks4-re-esch-5",
        "prompt": "Why do Catholics offer Masses and recite prayers (such as the Requiem) for the faithful departed?",
        "options": [
          "To assist souls undergoing purification in Purgatory so they may be swiftly comforted and admitted into the fullness of heavenly joy",
          "To change God's mind and rescue souls from Hell",
          "Because deceased souls have no memory of their earthly lives unless reminded by prayer",
          "To ward off ghosts and supernatural phantoms from church buildings"
        ],
        "answerKey": 0,
        "hint": "2 Maccabees 12:46: \"It is a holy and wholesome thought to pray for the dead, that they may be loosed from sins.\"",
        "explanation": "Through the Communion of Saints, prayers, almsgiving, and especially the Holy Sacrifice of the Mass offered on behalf of the dead assist holy souls in Purgatory during their purification (CCC 1032)."
      },
      {
        "id": "ks4-re-esch-6",
        "prompt": "How does the Catholic Church understand the \"Resurrection of the Body\" at the end of time professed in the Apostles' Creed?",
        "options": [
          "Our mortal bodies will be reunited with our immortal souls and transformed into glorified, incorruptible bodies, sharing in Christ's Resurrection",
          "Human souls will inhabit mechanical robot bodies in outer space",
          "Souls will be reincarnated into new infant bodies on Earth repeatedly",
          "Human bodies remain in the grave forever while souls become disembodied clouds"
        ],
        "answerKey": 0,
        "hint": "St Paul writes in 1 Corinthians 15: \"It is sown a perishable body, it is raised an imperishable body.\"",
        "explanation": "Catholics believe that at Christ's second coming, our bodies will be raised incorruptible and reunited with our souls, mirroring the physical, glorified Resurrection of Jesus (CCC 997-1004)."
      }
    ]
  },
  "ks4:religious-studies:ethics-peace-conflict": {
    "topicId": "ethics-peace-conflict",
    "title": "Ethics: Peace, Conflict and Justice",
    "keyStage": "Key Stage 4",
    "subject": "Religious Studies (General & GCSE)",
    "coreAxiom": "Catholic teaching on warfare is grounded in the Just War Theory (originated by St Augustine and developed by St Thomas Aquinas), establishing strict criteria under which military force may be morally justifiable: legitimate authority, just cause, right intention, last resort, proportionality, and probability of success. Pacifism also has deep roots in the Gospel of peace and early Christian martyrdom (CCC 2302-2317).",
    "cognitiveTrap": "Assuming Just War Theory gives countries permission to attack for wealth or revenge, or ignoring the strict contemporary requirements of proportionality regarding nuclear, biological, and chemical weapons.",
    "socraticPivot": "In modern warfare with weapons of mass destruction, can the criteria of \"proportionality\" and \"protecting non-combatants\" ever truly be satisfied?",
    "hook": "Jesus said in the Sermon on the Mount: \"Blessed are the peacemakers, for they shall be called children of God.\" Does this mean a Christian can never serve in the military?",
    "guidedStep": "Examine Jus ad Bellum (conditions before war: just cause, legitimate authority, last resort) and Jus in Bello (conduct during war: non-combatant immunity, proportionality). Contrast with Christian Pacifism (Quakers, early Church).",
    "scaffoldHints": {
      "level1": "Just cause means resisting grave, certain, lasting aggression; wars for national pride or territory are never just.",
      "level2": "Non-combatant immunity means civilians must never be targeted intentionally under any circumstances.",
      "level3": "Recent Popes (St John Paul II, Francis in Fratelli Tutti) have warned that modern weapons make the \"just war\" criteria almost impossible to meet."
    },
    "questions": [
      {
        "id": "ks4-re-war-1",
        "prompt": "Which condition is a fundamental requirement of \"Jus ad Bellum\" in Catholic Just War Theory?",
        "options": [
          "Last Resort: all peaceful diplomatic negotiations must have been completely tried and failed",
          "First Strike: launching surprise attacks to gain sudden economic and territorial advantage",
          "Complete Annihilation: eliminating the entire civilian population of the opposing nation",
          "Financial Profit: ensuring the military campaign yields substantial gold and mineral wealth"
        ],
        "answerKey": 0,
        "hint": "War is only considered when every non-violent method has been exhausted.",
        "explanation": "According to CCC 2309, all other means of putting an end to the grave injustice must have been shown to be impractical or ineffective before armed force may be considered."
      },
      {
        "id": "ks4-re-war-2",
        "prompt": "What does the principle of \"Non-Combatant Immunity\" strictly demand during warfare?",
        "options": [
          "Civilians, hospitals, and unarmed populations must never be deliberately targeted or attacked",
          "Soldiers must never surrender even if defeated",
          "Soldiers are permitted to target anyone in enemy territory without distinction",
          "Only volunteer soldiers may be paid during wartime"
        ],
        "answerKey": 0,
        "hint": "Combatants are active soldiers; non-combatants are innocent citizens, doctors, children, and elders.",
        "explanation": "Just War Theory and international humanitarian law strictly forbid the intentional targeting of non-combatants (civilians). Attacking innocent lives is intrinsically evil."
      },
      {
        "id": "ks4-re-war-3",
        "prompt": "What does the Just War criterion of \"Proportionality\" require regarding military action?",
        "options": [
          "The destruction, loss of life, and damage inflicted by military force must not be greater than the evil being averted",
          "Both opposing armies must deploy exactly identical numbers of rifles and tanks",
          "A military conflict must last for an equal amount of days on each side",
          "Military victories must result in equal financial restitution to all participating companies"
        ],
        "answerKey": 0,
        "hint": "You cannot drop a weapon of mass destruction to stop a minor border skirmish.",
        "explanation": "Proportionality (CCC 2309) demands that the anticipated destruction and harm caused by military intervention must not outweigh the evil being resisted."
      },
      {
        "id": "ks4-re-war-4",
        "prompt": "Why does the Catholic Church support \"Conscientious Objection\" for individuals in military service?",
        "options": [
          "Because Catholic moral theology upholds the supremacy of conscience, recognizing an individual's moral duty to refuse orders that violate God's law or involve unjust war crimes",
          "Because soldiers should be allowed to go on holiday whenever they dislike cold weather",
          "Because the Church opposes all forms of civil government and civic laws",
          "Because conscientious objection exempts citizens from paying all national taxes"
        ],
        "answerKey": 0,
        "hint": "Gaudium et Spes 79: Conscience must never be forced to commit atrocities or unjust killing.",
        "explanation": "Vatican II (Gaudium et Spes 79) and CCC 2311 teach that public authorities should make equitable provision for those who, for reasons of conscience, refuse to bear arms, while serving the community in other ways."
      },
      {
        "id": "ks4-re-war-5",
        "prompt": "What did Pope Francis declare in his encyclical \"Fratelli Tutti\" (2020) regarding modern nuclear, chemical, and biological weapons and the concept of \"Just War\"?",
        "options": [
          "Modern weapons of mass destruction make it exceedingly difficult to invoke the rational criteria of \"just war\" today, meaning war can no longer be seen as a solution",
          "Nuclear weapons should be distributed equally to every sovereign nation",
          "Just War Theory justifies the preemptive use of nuclear weapons during trade disputes",
          "Wars fought with drones and missiles are completely free from moral examination"
        ],
        "answerKey": 0,
        "hint": "Fratelli Tutti warns that modern high-tech weaponry creates catastrophic, uncontrollable collateral civilian slaughter.",
        "explanation": "In Fratelli Tutti (258), Pope Francis stated that given chemical, nuclear, and biological technology, the risks will always outweigh the hypothetical utility, declaring \"it is very difficult nowadays to invoke the rational criteria elaborated in other centuries to speak of the possibility of a 'just war.'\""
      },
      {
        "id": "ks4-re-war-6",
        "prompt": "Which of the following describes \"Christian Pacifism\" as practiced by groups like the early Christian martyrs, Quakers, and the Catholic Worker Movement?",
        "options": [
          "The absolute moral conviction that all violence, warfare, and killing are fundamentally incompatible with Jesus's teachings to turn the other cheek and love one's enemies",
          "The belief that war is acceptable only if fought using medieval swords and shields",
          "The policy of passively submitting to evil without taking any nonviolent action or protest",
          "The military strategy of fighting wars exclusively at sea rather than on land"
        ],
        "answerKey": 0,
        "hint": "Rooted in the Beatitudes: \"Blessed are the peacemakers\" and Christ's command to put away the sword (Matthew 26:52).",
        "explanation": "Christian Pacifism rejects armed combat as a violation of the Gospel command to love enemies, practicing active nonviolent resistance and reconciliation following the example of Christ."
      }
    ]
  },
  "ks4:maths:quadratic-equations": {
    "topicId": "quadratic-equations",
    "title": "Quadratic Equations & Graphs",
    "keyStage": "Key Stage 4",
    "subject": "Mathematics",
    "coreAxiom": "A quadratic equation has the general form ax^2 + bx + c = 0 (where a ≠ 0). Solutions (roots) represent the x-intercepts of a parabola graph. Quadratics can be solved by factorising into double brackets, completing the square, or using the quadratic formula: x = (-b ± √(b^2 - 4ac)) / (2a).",
    "cognitiveTrap": "Forgetting that quadratic equations usually have TWO solutions (±), or dividing both sides by x (e.g. turning x^2 = 5x into x = 5, losing the root x = 0).",
    "socraticPivot": "When factorising x^2 + 5x + 6 = 0 into (x + p)(x + q) = 0, what must p and q multiply to, and what must they add to?",
    "hook": "The trajectory of an arrow, a basketball shot, and water from a fountain all follow parabolic curves described by quadratic equations!",
    "guidedStep": "Find two numbers that multiply to c and add to b. Set each bracket equal to zero: if (x + 2)(x + 3) = 0, then x = -2 or x = -3.",
    "scaffoldHints": {
      "level1": "Zero Product Property: If A * B = 0, then either A = 0 or B = 0.",
      "level2": "For x^2 - 9 = 0, notice the Difference of Two Squares: (x - 3)(x + 3) = 0, so x = 3 or x = -3.",
      "level3": "The discriminant (b^2 - 4ac) reveals the number of real roots: > 0 (two distinct roots), = 0 (one repeated root), < 0 (no real roots)."
    },
    "questions": [
      {
        "id": "ks4-mat-quad-1",
        "prompt": "Solve the quadratic equation by factorising: x^2 - 7x + 12 = 0",
        "options": [
          "x = 3 and x = 4",
          "x = -3 and x = -4",
          "x = 2 and x = 6",
          "x = 1 and x = 12"
        ],
        "answerKey": 0,
        "hint": "Find two numbers that multiply to +12 and add to -7, then set brackets (x - p)(x - q) = 0.",
        "explanation": "The factors of +12 that add to -7 are -3 and -4: (x - 3)(x - 4) = 0. Therefore x = 3 or x = 4."
      },
      {
        "id": "ks4-mat-quad-2",
        "prompt": "What are the solutions to x^2 - 25 = 0 using the Difference of Two Squares?",
        "options": [
          "x = 5 and x = -5",
          "x = 5 only (Mistakenly neglected the negative root)",
          "x = 25 and x = -25",
          "x = 0 and x = 5"
        ],
        "answerKey": 0,
        "hint": "Remember that (-5)^2 is also equal to +25.",
        "explanation": "x^2 - 25 factors into (x - 5)(x + 5) = 0, giving two valid real roots: x = 5 and x = -5."
      },
      {
        "id": "ks4-mat-quad-3",
        "prompt": "What is the Quadratic Formula used to find the roots of any equation in the form ax^2 + bx + c = 0?",
        "options": [
          "x = (-b ± √(b^2 - 4ac)) / (2a)",
          "x = (b ± √(b^2 + 4ac)) / (2a)",
          "x = (-b ± √(b^2 - 4ac)) / 2",
          "x = -b / (2a)"
        ],
        "answerKey": 0,
        "hint": "Remember the -b at the front, minus 4ac inside the square root, and dividing the ENTIRE expression by 2a.",
        "explanation": "The standard quadratic formula is x = (-b ± √(b^2 - 4ac)) / (2a), derived by completing the square on the general quadratic equation."
      },
      {
        "id": "ks4-mat-quad-4",
        "prompt": "What does a negative discriminant (b^2 - 4ac < 0) tell you about the roots of a quadratic equation and its graph?",
        "options": [
          "The quadratic equation has no real roots, and its parabola graph never touches or crosses the x-axis",
          "The parabola has two identical positive integer roots",
          "The parabola is a straight horizontal line",
          "The quadratic formula produces two rational integer solutions"
        ],
        "answerKey": 0,
        "hint": "You cannot take the square root of a negative number in real numbers (√negative is non-real).",
        "explanation": "Because √(b^2 - 4ac) cannot be evaluated within the real number system when the discriminant is negative, there are no real solutions, and the parabola does not intersect the x-axis."
      },
      {
        "id": "ks4-mat-quad-5",
        "prompt": "By completing the square, write the expression x^2 - 6x + 11 in completed square form:",
        "options": [
          "(x - 3)^2 + 2",
          "(x - 3)^2 + 11",
          "(x - 6)^2 + 2",
          "(x + 3)^2 - 2"
        ],
        "answerKey": 0,
        "hint": "Halve the middle coefficient (-6 / 2 = -3), square it (9), subtract it, and add 11: (x - 3)^2 - 9 + 11.",
        "explanation": "Completed square form: (x + b/2)^2 - (b/2)^2 + c. Here: (x - 3)^2 - 9 + 11 = (x - 3)^2 + 2."
      },
      {
        "id": "ks4-mat-quad-6",
        "prompt": "What are the coordinates of the turning point (minimum vertex) of the parabola y = (x - 4)^2 + 7?",
        "options": [
          "(4, 7)",
          "(-4, 7)",
          "(4, -7)",
          "(-4, -7)"
        ],
        "answerKey": 0,
        "hint": "The bracket squared is minimized when x - 4 = 0 (x = 4), which leaves y = 7.",
        "explanation": "For any quadratic in completed square form y = (x - p)^2 + q, the minimum turning point occurs when the squared term is zero, giving vertex coordinates (p, q), so here (4, 7)."
      }
    ]
  },
  "ks4:maths:trigonometry": {
    "topicId": "trigonometry",
    "title": "Trigonometry (SOH CAH TOA)",
    "keyStage": "Key Stage 4",
    "subject": "Mathematics",
    "coreAxiom": "In any right-angled triangle, the trigonometric ratios relate the angles to ratios of side lengths: sin(θ) = Opposite / Hypotenuse; cos(θ) = Adjacent / Hypotenuse; tan(θ) = Opposite / Adjacent (mnemonic: SOH CAH TOA). The hypotenuse is always the longest side opposite the 90° right angle.",
    "cognitiveTrap": "Misidentifying the Opposite and Adjacent sides relative to the chosen reference angle θ, or using trigonometry on triangles that do not contain a 90° right angle without the Sine/Cosine Rule.",
    "socraticPivot": "If you stand at angle θ, which side is across the room from you (Opposite) and which side forms part of the angle next to you (Adjacent)?",
    "hook": "Ancient Greek astronomers and modern GPS satellites calculate distances across planets and oceans using right-angled trigonometry!",
    "guidedStep": "1. Label Hypotenuse (opposite 90°). 2. Label Opposite (opposite angle θ). 3. Label Adjacent (between θ and 90°). 4. Pick ratio using SOH CAH TOA. 5. Rearrange and solve.",
    "scaffoldHints": {
      "level1": "SOH: sin = Opp/Hyp; CAH: cos = Adj/Hyp; TOA: tan = Opp/Adj.",
      "level2": "To find an angle when sides are known, use the inverse functions: sin^-1, cos^-1, or tan^-1.",
      "level3": "Check your calculator is in DEG (degrees) mode, not RAD (radians)."
    },
    "questions": [
      {
        "id": "ks4-mat-trig-1",
        "prompt": "In a right-angled triangle, the side opposite angle θ is 6 cm and the hypotenuse is 10 cm. What is sin(θ)?",
        "options": [
          "0.6 (sin = Opposite / Hypotenuse = 6 / 10)",
          "0.8 (cos = Adjacent / Hypotenuse)",
          "1.67 (Inverted ratio)",
          "0.75 (tan ratio)"
        ],
        "answerKey": 0,
        "hint": "Recall SOH from SOH CAH TOA: sin(θ) = Opposite / Hypotenuse.",
        "explanation": "sin(θ) = Opposite / Hypotenuse = 6 / 10 = 0.6."
      },
      {
        "id": "ks4-mat-trig-2",
        "prompt": "Which trigonometric ratio should be used to find the adjacent side when an angle θ and the opposite side are given?",
        "options": [
          "tan(θ) = Opposite / Adjacent (Rearranged to Adjacent = Opposite / tan(θ))",
          "sin(θ) = Opposite / Hypotenuse",
          "cos(θ) = Adjacent / Hypotenuse",
          "Pythagoras theorem alone without the angle"
        ],
        "answerKey": 0,
        "hint": "Look for the ratio that links Opposite and Adjacent (TOA).",
        "explanation": "TOA in SOH CAH TOA states tan(θ) = Opposite / Adjacent. When Opposite and θ are known, Adjacent = Opposite / tan(θ)."
      },
      {
        "id": "ks4-mat-trig-3",
        "prompt": "In a right-angled triangle, the angle θ is 30° and the hypotenuse is 12 cm. Given that sin(30°) = 0.5, what is the length of the opposite side?",
        "options": [
          "6 cm (Opposite = Hypotenuse * sin(30°) = 12 * 0.5)",
          "24 cm (Divided instead of multiplying)",
          "10 cm",
          "8.5 cm"
        ],
        "answerKey": 0,
        "hint": "Rearrange sin(θ) = Opposite / Hypotenuse to: Opposite = Hypotenuse * sin(θ).",
        "explanation": "Opposite = Hypotenuse × sin(30°) = 12 cm × 0.5 = 6 cm."
      },
      {
        "id": "ks4-mat-trig-4",
        "prompt": "What is the exact value of cos(60°) and sin(30°) from the standard special right-angled triangle (equilateral triangle split in half)?",
        "options": [
          "1/2 (or 0.5)",
          "√3 / 2",
          "1 / √2",
          "1"
        ],
        "answerKey": 0,
        "hint": "Remember that complementary angles have sin(θ) = cos(90° - θ). Both equal 1/2.",
        "explanation": "In a 30-60-90 special triangle with hypotenuse 2 and short side 1, cos(60°) = adjacent / hypotenuse = 1/2, and sin(30°) = opposite / hypotenuse = 1/2."
      },
      {
        "id": "ks4-mat-trig-5",
        "prompt": "In a non-right-angled triangle, which formula should you use to find an unknown side when you are given two sides and the included angle between them?",
        "options": [
          "The Cosine Rule: a^2 = b^2 + c^2 - 2bc * cos(A)",
          "Pythagoras' Theorem directly without modification",
          "The Tangent ratio from SOH CAH TOA",
          "The Circumference formula: C = 2πr"
        ],
        "answerKey": 0,
        "hint": "When SAS (Side-Angle-Side) is known, use the rule that generalizes Pythagoras with a -2bc*cos(A) term.",
        "explanation": "The Cosine Rule (a^2 = b^2 + c^2 - 2bc*cos(A)) applies to any triangle when two sides and the included angle (SAS) are known."
      },
      {
        "id": "ks4-mat-trig-6",
        "prompt": "What is the formula for calculating the area of any non-right-angled triangle given two sides a and b and their included angle C?",
        "options": [
          "Area = 1/2 * a * b * sin(C)",
          "Area = 1/2 * a * b * cos(C)",
          "Area = a * b * tan(C)",
          "Area = (a + b + C) / 2"
        ],
        "answerKey": 0,
        "hint": "Standard triangle area is 1/2 * base * height, where vertical height h = b * sin(C).",
        "explanation": "The trigonometric area of a triangle formula is Area = 1/2 ab sin(C), where C is the angle enclosed between sides a and b."
      }
    ]
  },
  "ks4:physics:em-spectrum": {
    "topicId": "em-spectrum",
    "title": "Waves and Electromagnetic Spectrum",
    "keyStage": "Key Stage 4",
    "subject": "Physics",
    "coreAxiom": "The Electromagnetic (EM) Spectrum consists of continuous transverse waves that travel at the speed of light (3 x 10^8 m/s in vacuum): Radio waves, Microwaves, Infrared, Visible light, Ultraviolet, X-rays, Gamma rays (mnemonic: Real Men In Venice Use X-ray Guns). Wavelength decreases and frequency/energy increases from Radio to Gamma. Higher frequencies (UV, X-ray, Gamma) are ionising and can cause cellular DNA damage.",
    "cognitiveTrap": "Confusing the speed of light with sound (sound is a longitudinal wave requiring a medium; EM waves are transverse and travel through a vacuum), or thinking radio waves are sound waves.",
    "socraticPivot": "Why can sunlight reach Earth across the vast vacuum of space, but the roaring sound of the Sun's nuclear fusion cannot?",
    "hook": "Your mobile phone, microwave oven, dentist's X-ray, and TV remote all use the exact same type of wave—just at different frequencies and wavelengths!",
    "guidedStep": "Wave speed formula: v = f * λ (Wave speed = frequency * wavelength). As frequency increases, wavelength must decrease because speed v is constant.",
    "scaffoldHints": {
      "level1": "All EM waves travel at the same speed in a vacuum: 300,000,000 m/s.",
      "level2": "Radio waves have longest wavelength and lowest frequency; Gamma rays have shortest wavelength and highest frequency.",
      "level3": "Ionising radiation: Ultraviolet, X-rays, Gamma rays. They have enough photon energy to knock electrons off atoms."
    },
    "questions": [
      {
        "id": "ks4-phy-em-1",
        "prompt": "Which electromagnetic wave has the highest frequency, highest photon energy, and shortest wavelength?",
        "options": [
          "Gamma rays",
          "Radio waves",
          "Visible light",
          "Infrared radiation"
        ],
        "answerKey": 0,
        "hint": "Think of the high-energy radiation emitted by radioactive atomic nuclei.",
        "explanation": "Gamma rays sit at the extreme high-frequency end of the EM spectrum, possessing the shortest wavelengths and greatest photon energy."
      },
      {
        "id": "ks4-phy-em-2",
        "prompt": "Why are Ultraviolet, X-rays, and Gamma rays classified as \"ionising radiation\" while Radio and Microwaves are not?",
        "options": [
          "Their frequencies are high enough to carry sufficient energy to knock electrons off atoms, damaging biological DNA and cells",
          "They travel faster than the speed of light",
          "They are longitudinal sound waves that cause eardrum damage",
          "They only exist inside nuclear reactors on Earth"
        ],
        "answerKey": 0,
        "hint": "Ionisation means removing an electron from an atom or molecule.",
        "explanation": "High-frequency EM waves carry sufficient quantum energy per photon to remove tightly bound electrons from atoms (ionisation), creating free radicals that can mutate DNA."
      },
      {
        "id": "ks4-phy-em-3",
        "prompt": "What is the speed of ALL electromagnetic waves when travelling through a vacuum (such as outer space)?",
        "options": [
          "3.0 x 10^8 m/s (300,000,000 m/s)",
          "330 m/s (the speed of sound in air)",
          "3.0 x 10^6 m/s",
          "Their speeds vary widely from 100 m/s to infinite speed depending on frequency"
        ],
        "answerKey": 0,
        "hint": "All EM waves travel at the universal cosmic speed of light \"c\" in a vacuum.",
        "explanation": "In a vacuum, every wave on the EM spectrum—from low-frequency radio waves to high-energy gamma rays—travels at the constant speed of light: approximately 3.0 × 10^8 m/s."
      },
      {
        "id": "ks4-phy-em-4",
        "prompt": "A radio transmitter emits radio waves with a frequency of 1.5 x 10^6 Hz. Using the wave equation v = f * λ and the speed of light (3.0 x 10^8 m/s), what is the wavelength λ?",
        "options": [
          "200 m (3.0 x 10^8 / 1.5 x 10^6)",
          "0.005 m (Inverted division)",
          "4.5 x 10^14 m (Multiplied instead of dividing)",
          "50 m"
        ],
        "answerKey": 0,
        "hint": "Rearrange v = f * λ to find wavelength: λ = v / f.",
        "explanation": "λ = v / f = (3.0 × 10^8 m/s) / (1.5 × 10^6 Hz) = 200 metres."
      },
      {
        "id": "ks4-phy-em-5",
        "prompt": "Why are microwaves with specific frequencies used for satellite telecommunications to transmit signals between Earth and orbiting satellites?",
        "options": [
          "They can penetrate through the Earth's atmosphere and ionosphere without being reflected or absorbed",
          "They are longitudinal waves that bounce off ocean surfaces",
          "They travel twice as fast as other light waves",
          "They are completely invisible to human eyes only at night"
        ],
        "answerKey": 0,
        "hint": "Radio waves of certain low frequencies bounce off the ionosphere, but satellite microwaves pass straight through it.",
        "explanation": "Microwaves used for satellite communication have wavelengths that pass directly through the Earth's watery atmosphere and ionosphere into space without significant absorption."
      },
      {
        "id": "ks4-phy-em-6",
        "prompt": "What property of infrared radiation makes it essential for thermal imaging cameras and night-vision equipment?",
        "options": [
          "All objects emit infrared radiation, and the intensity and wavelength distribution increase with the object's temperature",
          "Infrared radiation turns cold objects into radioactive isotopes",
          "Infrared radiation is only emitted by living human skin and no inanimate objects",
          "Infrared waves can only travel through solid lead barriers"
        ],
        "answerKey": 0,
        "hint": "Hotter objects radiate more thermal infrared energy than cooler surroundings.",
        "explanation": "Every object above absolute zero emits thermal infrared radiation. Thermal imaging sensors detect this radiated heat and convert temperature gradients into visible images."
      }
    ]
  },
  "ks4:chemistry:quantitative-chemistry": {
    "topicId": "quantitative-chemistry",
    "title": "Quantitative Chemistry & Moles",
    "keyStage": "Key Stage 4",
    "subject": "Chemistry",
    "coreAxiom": "The mole is the unit for amount of substance: 1 mole contains Avogadro's constant of particles (6.02 x 10^23). Mass, moles, and relative formula mass (Mr) are linked by the fundamental equation: Moles = Mass (g) / Mr. In chemical reactions, mass is conserved: total mass of reactants equals total mass of products.",
    "cognitiveTrap": "Thinking 1 mole of carbon has the same mass as 1 mole of uranium (they have the same NUMBER of atoms, but different atomic masses), or forgetting to calculate Mr by multiplying atomic masses by formula subscripts.",
    "socraticPivot": "A baker counts donuts in dozens (12). Why do chemists count atoms in moles (6.02 x 10^23) instead of individual atoms?",
    "hook": "Atoms are so tiny that a single drop of water contains approximately 1.5 sextillion (1,500,000,000,000,000,000,000) water molecules!",
    "guidedStep": "Formula: Moles = Mass / Mr. Example: Water (H2O) has Mr = (2 * 1) + 16 = 18 g/mol. Therefore 36 g of water is 36 / 18 = 2 moles.",
    "scaffoldHints": {
      "level1": "Find Mr by adding the relative atomic masses (Ar) of all atoms in the formula from the Periodic Table.",
      "level2": "Moles = Mass in grams divided by Mr. Mass = Moles * Mr.",
      "level3": "Avogadro's constant = 6.02 x 10^23 particles per mole."
    },
    "questions": [
      {
        "id": "ks4-chm-mol-1",
        "prompt": "What is the relative formula mass (Mr) of Calcium Carbonate (CaCO3)? (Ar: Ca = 40, C = 12, O = 16)",
        "options": [
          "100 (40 + 12 + (16 * 3))",
          "68 (Forgot to multiply oxygen by 3)",
          "401216",
          "52"
        ],
        "answerKey": 0,
        "hint": "Multiply the mass of oxygen (16) by its subscript 3, then add Calcium (40) and Carbon (12).",
        "explanation": "Mr of CaCO3 = 40 + 12 + (3 * 16) = 40 + 12 + 48 = 100 g/mol."
      },
      {
        "id": "ks4-chm-mol-2",
        "prompt": "How many moles of carbon dioxide (CO2, Mr = 44) are present in 88 grams of CO2 gas?",
        "options": [
          "2 moles (88 g / 44 g/mol)",
          "0.5 moles (Inverted formula)",
          "44 moles",
          "3872 moles"
        ],
        "answerKey": 0,
        "hint": "Use the formula: Moles = Mass / Mr.",
        "explanation": "Moles = Mass / Mr = 88 g / 44 g/mol = 2 moles."
      },
      {
        "id": "ks4-chm-mol-3",
        "prompt": "What is the percentage by mass of Carbon in Methane (CH4)? (Relative atomic masses: C = 12, H = 1)",
        "options": [
          "75% ((12 / 16) * 100%)",
          "25% ((4 / 16) * 100%)",
          "12%",
          "80%"
        ],
        "answerKey": 0,
        "hint": "Total Mr of CH4 is 12 + 4 = 16. Percentage = (Mass of Carbon / Total Mr) * 100%.",
        "explanation": "Mr of CH4 = 12 + (4 × 1) = 16. Percentage of carbon = (12 / 16) × 100% = 0.75 × 100% = 75%."
      },
      {
        "id": "ks4-chm-mol-4",
        "prompt": "Under standard room temperature and pressure (rtp: 20°C and 1 atm), what volume does 1 mole of any ideal gas occupy?",
        "options": [
          "24 dm^3 (or 24,000 cm^3)",
          "1 dm^3",
          "100 dm^3",
          "22.4 cm^3"
        ],
        "answerKey": 0,
        "hint": "Avogadro's Law states equal volumes of gases under identical conditions contain equal numbers of molecules; 1 mole at rtp occupies 24 dm³.",
        "explanation": "At standard room temperature and pressure (rtp), the molar gas volume is 24 dm³ (or 24 litres / 24,000 cm³)."
      },
      {
        "id": "ks4-chm-mol-5",
        "prompt": "What is meant by the \"Limiting Reactant\" in a chemical reaction?",
        "options": [
          "The reactant that is completely consumed first, thereby determining and limiting the maximum amount of product that can form",
          "The reactant that is left over in excess when the reaction stops",
          "The catalyst that speeds up the reaction without being used up",
          "The product that evaporates during heating"
        ],
        "answerKey": 0,
        "hint": "Once this reactant runs out, the reaction cannot continue producing any more product.",
        "explanation": "The limiting reactant is the substance completely used up first in a reaction. All other reactants are in excess, and the theoretical yield depends solely on the moles of limiting reactant."
      },
      {
        "id": "ks4-chm-mol-6",
        "prompt": "A chemist synthesises aspirin. The theoretical yield calculated from the balanced equation is 50.0 g, but the actual mass collected after purification is 40.0 g. What is the percentage yield?",
        "options": [
          "80.0% ((40.0 / 50.0) * 100%)",
          "125.0% ((50.0 / 40.0) * 100%)",
          "90.0%",
          "10.0%"
        ],
        "answerKey": 0,
        "hint": "Percentage Yield = (Actual Yield / Theoretical Yield) * 100%.",
        "explanation": "Percentage Yield = (Actual Yield / Theoretical Yield) × 100% = (40.0 g / 50.0 g) × 100% = 80.0%."
      }
    ]
  },
  "ks4:biology:homeostasis-response": {
    "topicId": "homeostasis-response",
    "title": "Homeostasis and Response",
    "keyStage": "Key Stage 4",
    "subject": "Biology",
    "coreAxiom": "Homeostasis is the regulation of internal conditions of a cell or organism to maintain optimum conditions for enzyme function and cell survival in response to internal and external changes. In humans, automatic negative feedback control systems regulate blood glucose concentration (insulin and glucagon), body temperature (vasodilation, sweating, shivering), and water levels (ADH from pituitary gland).",
    "cognitiveTrap": "Confusing insulin and glucagon (insulin lowers blood glucose by moving it into cells and storing it as glycogen in liver; glucagon raises blood glucose by converting glycogen back to glucose).",
    "socraticPivot": "Why does human body temperature need to be tightly controlled around 37°C? What happens to enzymes if temperature rises to 45°C?",
    "hook": "Whether you are in freezing snow or a baking desert, your core body temperature stays at precisely ~37°C. How does your body maintain this delicate balance without you even thinking about it?",
    "guidedStep": "Negative Feedback Loop: Receptor detects change -> Coordination Centre (brain/pancreas) processes -> Effector (muscle/gland) produces response to restore normal optimum level.",
    "scaffoldHints": {
      "level1": "Insulin is released when blood sugar is high (after eating); glucagon is released when blood sugar is low (when glucose is GONE).",
      "level2": "When hot: vasodilation (blood vessels dilate near skin surface to radiate heat) and sweating.",
      "level3": "Enzymes denature at high temperatures, changing their active site shape permanently."
    },
    "questions": [
      {
        "id": "ks4-bio-hom-1",
        "prompt": "How does the hormone insulin restore normal blood glucose levels when blood sugar rises after a meal?",
        "options": [
          "It stimulates cells to absorb glucose from blood, and causes liver and muscle cells to store excess glucose as glycogen",
          "It breaks down liver glycogen into free glucose molecules to increase blood sugar",
          "It causes the kidneys to excrete all blood proteins into the urine",
          "It signals the stomach to immediately stop digesting food"
        ],
        "answerKey": 0,
        "hint": "Insulin moves glucose IN to cells, lowering glucose in the bloodstream.",
        "explanation": "Insulin produced by the pancreas allows body cells to take up glucose and directs the liver to convert glucose into stored glycogen, reducing blood glucose levels back to normal."
      },
      {
        "id": "ks4-bio-hom-2",
        "prompt": "Why do blood capillaries near the skin surface dilate (vasodilation) when body temperature rises?",
        "options": [
          "It increases blood flow near the skin surface, transferring more thermal energy to the surroundings by radiation",
          "It stops blood from flowing so the body cools down instantly",
          "It thickens the skin to prevent sunlight entering the body",
          "It redirects all blood to the liver to warm up the core"
        ],
        "answerKey": 0,
        "hint": "When warm, your skin turns flushed pink because blood vessels widen near the surface.",
        "explanation": "During vasodilation, arterioles dilate so more warm blood flows through skin capillaries, radiating excess thermal energy away from the body to cool down."
      },
      {
        "id": "ks4-bio-hom-3",
        "prompt": "What hormone is released by the pituitary gland to increase water reabsorption in the kidney nephrons when the body is dehydrated?",
        "options": [
          "Anti-diuretic Hormone (ADH)",
          "Insulin",
          "Adrenaline",
          "Thyroxine"
        ],
        "answerKey": 0,
        "hint": "\"Diuresis\" means producing watery urine. \"Anti-diuretic\" prevents water loss so kidneys reabsorb more water back into the blood.",
        "explanation": "When blood water concentration falls, the brain's hypothalamus detects it and stimulates the pituitary gland to release ADH, making kidney collecting ducts more permeable to water."
      },
      {
        "id": "ks4-bio-hom-4",
        "prompt": "How does Type 1 diabetes differ fundamentally from Type 2 diabetes?",
        "options": [
          "Type 1 is an autoimmune disorder where the pancreas produces little or no insulin; Type 2 is characterized by body cells becoming resistant to insulin",
          "Type 1 is caused exclusively by eating too much sugar; Type 2 is a bacterial infection",
          "Type 1 occurs only in elderly patients; Type 2 only occurs in newborn infants",
          "There is no difference; they are treated with identical vitamin pills"
        ],
        "answerKey": 0,
        "hint": "Type 1 requires daily insulin injections because the pancreatic beta cells are destroyed. Type 2 is cellular insulin resistance often linked to lifestyle/obesity.",
        "explanation": "Type 1 diabetes is an autoimmune condition where the pancreas fails to produce insulin. In Type 2 diabetes, the pancreas may produce insulin, but body cells no longer respond effectively to it (insulin resistance)."
      },
      {
        "id": "ks4-bio-hom-5",
        "prompt": "How do shivering and vasoconstriction work together to conserve and generate heat when core body temperature drops?",
        "options": [
          "Shivering causes rapid muscle contractions releasing thermal energy from respiration, while vasoconstriction reduces blood flow to surface capillaries to minimise heat radiation",
          "Shivering stops breathing to store air, while vasoconstriction bursts capillaries to release sweat",
          "Shivering pumps cool blood to the brain, while vasoconstriction expands skin surface area",
          "Both processes cool the body down to induce hibernation"
        ],
        "answerKey": 0,
        "hint": "Muscle contraction requires ATP respiration which generates heat as a byproduct. Constricting surface vessels keeps warm blood deep inside vital organs.",
        "explanation": "When cold, shivering uses skeletal muscle contractions that increase cellular respiration, liberating heat. Simultaneously, vasoconstriction narrows surface arterioles, conserving thermal energy in core organs."
      },
      {
        "id": "ks4-bio-hom-6",
        "prompt": "In the human nervous system reflex arc, why does a reflex response (such as pulling your hand away from a hot stove) occur without prior conscious thought?",
        "options": [
          "The impulse travels directly from sensory neurone through a relay neurone in the spinal cord to an effector motor neurone, bypassing conscious brain processing",
          "The skin muscles make their own conscious decisions independently of neurones",
          "Motor neurones fire before sensory receptors even detect the heat",
          "Reflexes rely entirely on blood hormone circulation rather than electrical impulses"
        ],
        "answerKey": 0,
        "hint": "Reflex arcs are involuntary and rapid because the neural pathway routes through the spinal cord before the brain registers pain.",
        "explanation": "A reflex arc bypasses the conscious areas of the brain: Receptor -> Sensory Neurone -> Relay Neurone in Spinal Cord -> Motor Neurone -> Effector. This minimal synaptic delay protects tissue from severe damage."
      }
    ]
  },
  "ks4:maths:circle-theorems": {
    "topicId": "circle-theorems",
    "title": "Circle Theorems",
    "keyStage": "Key Stage 4 (GCSE)",
    "subject": "Mathematics",
    "coreAxiom": "Circle theorems state invariant geometric angle properties: 1. Angle at the centre is twice the angle at the circumference subtended by the same arc. 2. Angle in a semicircle is 90°. 3. Angles in the same segment subtended by the same arc are equal. 4. Opposite angles of a cyclic quadrilateral sum to 180°. 5. Tangent meets radius at 90°. 6. Alternate Segment Theorem.",
    "cognitiveTrap": "Assuming opposite angles in any four-sided shape in a circle sum to 180° even when all four vertices do NOT lie on the circumference (cyclic quadrilateral condition).",
    "socraticPivot": "Why does an angle inscribed in a semicircle always equal 90°, regardless of where along the circumference you place the vertex?",
    "hook": "Why are circular gears, radar rings, and camera lenses governed by exact invariant angle relationships discovered over 2,000 years ago?",
    "guidedStep": "1. Check if all vertices touch the circumference. 2. Look for diameter (creates 90° angle). 3. Look for arrowhead (centre angle = 2 × circumference angle). 4. Look for cyclic quadrilateral (opposite angles add to 180°).",
    "scaffoldHints": {
      "level1": "Angle at centre is 2 × angle at circumference (the \"arrowhead\" theorem).",
      "level2": "A diameter subtends a 90° right angle at the circumference (the semicircle theorem).",
      "level3": "Cyclic quadrilateral: all 4 corners must touch the circle. Opposite angles add up to 180°."
    },
    "questions": [
      {
        "id": "ks4-mat-circ-1",
        "prompt": "An arc subtends an angle of 84° at the centre of a circle. What angle does the same arc subtend at the circumference?",
        "options": [
          "42° (The angle at the circumference is half the angle at the centre)",
          "168° (Double the angle at the centre)",
          "84° (Equal angles)",
          "96° (Angles sum to 180°)"
        ],
        "answerKey": 0,
        "hint": "The angle subtended at the centre is TWICE the angle subtended at the circumference.",
        "explanation": "By the circle theorem \"the angle at the centre is twice the angle at the circumference\", angle at circumference = 84° / 2 = 42°."
      },
      {
        "id": "ks4-mat-circ-2",
        "prompt": "In a cyclic quadrilateral ABCD, angle A = 75°. What is the size of the opposite angle C?",
        "options": [
          "105° (Opposite angles in a cyclic quadrilateral sum to 180°)",
          "75° (Opposite angles are equal)",
          "150° (Double angle A)",
          "285° (Sum to 360°)"
        ],
        "answerKey": 0,
        "hint": "Opposite angles of a cyclic quadrilateral always sum to 180°: Angle C = 180° - 75°.",
        "explanation": "Opposite angles in a cyclic quadrilateral sum to 180°. Therefore, angle C = 180° - 75° = 105°."
      },
      {
        "id": "ks4-mat-circ-3",
        "prompt": "What angle is formed between a tangent to a circle and the radius drawn to the point of contact?",
        "options": [
          "90° (A right angle)",
          "45°",
          "60°",
          "180°"
        ],
        "answerKey": 0,
        "hint": "A tangent touches the circle at one point and is always perpendicular to the radius at that point.",
        "explanation": "A fundamental circle theorem states that the angle between a tangent and the radius at the point of contact is exactly 90° (perpendicular)."
      },
      {
        "id": "ks4-mat-circ-4",
        "prompt": "Triangle ABC is inscribed in a circle where side AB is the diameter of the circle. What is the size of angle ACB at the circumference?",
        "options": [
          "90° (The angle subtended in a semicircle is a right angle)",
          "60°",
          "45°",
          "120°"
        ],
        "answerKey": 0,
        "hint": "A diameter subtends a right angle at any point on the circumference.",
        "explanation": "The semicircle circle theorem (Thales's theorem) states that the angle subtended by a diameter at the circumference is always 90°."
      },
      {
        "id": "ks4-mat-circ-5",
        "prompt": "What does the Alternate Segment Theorem state regarding a tangent and a chord meeting at a point on a circle?",
        "options": [
          "The angle between the tangent and the chord is equal to the angle subtended by the chord in the alternate segment",
          "The tangent is always twice the length of the chord",
          "The angle in the alternate segment is always 90°",
          "The chord bisects the tangent into two equal halves"
        ],
        "answerKey": 0,
        "hint": "Look at the angle between the tangent line and chord: it equals the opposite interior angle inside the triangle.",
        "explanation": "The Alternate Segment Theorem states that the angle between a tangent and a chord through the point of contact equals the angle subtended by that chord in the opposite (alternate) segment."
      },
      {
        "id": "ks4-mat-circ-6",
        "prompt": "Two tangents are drawn to a circle from the same external point P, touching the circle at points A and B. What is the geometric relationship between lengths PA and PB?",
        "options": [
          "PA = PB (Tangents from an external point to a circle are equal in length)",
          "PA is twice as long as PB",
          "PA + PB = 360 cm",
          "Their lengths depend on the time of day"
        ],
        "answerKey": 0,
        "hint": "Joining P to the centre creates two congruent right-angled triangles with a shared hypotenuse and equal radii.",
        "explanation": "By congruent triangle symmetry (RHS congruence using radii and shared line to centre), two tangents drawn to a circle from the same exterior point are always equal in length (PA = PB)."
      }
    ]
  },
  "ks4:maths:simultaneous-equations": {
    "topicId": "simultaneous-equations",
    "title": "Simultaneous Equations",
    "keyStage": "Key Stage 4 (GCSE)",
    "subject": "Mathematics",
    "coreAxiom": "Simultaneous linear equations represent two or more conditions that must be satisfied by the same set of variables at the same time. Graphically, the solution corresponds to the exact coordinate point (x, y) where the lines intersect. Analytically, they are solved via elimination (making coefficients equal and adding/subtracting) or substitution.",
    "cognitiveTrap": "Adding the equations when the coefficients have the same sign (e.g. adding +2y and +2y makes 4y instead of eliminating y), or forgetting to multiply EVERY term including the right-hand constant.",
    "socraticPivot": "If two lines are parallel and never cross, how many simultaneous solutions do they have?",
    "hook": "If 2 coffees and 3 croissants cost £12, but 3 coffees and 2 croissants cost £13, how can you determine the exact individual price of each item?",
    "guidedStep": "1. Label equations (1) and (2). 2. Multiply to match coefficients of x or y. 3. Signs same -> Subtract; Signs opposite -> Add. 4. Solve for 1st variable, then substitute back to find 2nd.",
    "scaffoldHints": {
      "level1": "Elimination rule: Same signs subtract; opposite signs add.",
      "level2": "When multiplying an equation by 3, remember to multiply the number after the equals sign too!",
      "level3": "Always check your answers by substituting both x and y into the OTHER original equation."
    },
    "questions": [
      {
        "id": "ks4-mat-sim-1",
        "prompt": "Solve the simultaneous equations: \n2x + y = 11 \nx - y = 1",
        "options": [
          "x = 4, y = 3",
          "x = 5, y = 1",
          "x = 3, y = 5",
          "x = 6, y = -1"
        ],
        "answerKey": 0,
        "hint": "The y coefficients have opposite signs (+y and -y): add the two equations together: (2x + x) = 11 + 1.",
        "explanation": "Adding the two equations: (2x + x) + (y - y) = 11 + 1 -> 3x = 12 -> x = 4. Substitute x = 4 into x - y = 1 -> 4 - y = 1 -> y = 3."
      },
      {
        "id": "ks4-mat-sim-2",
        "prompt": "On a graph, what does the algebraic solution to a pair of simultaneous linear equations represent?",
        "options": [
          "The exact coordinate point (x, y) where the two straight lines intersect",
          "The point where both lines cross the x-axis",
          "The distance between the y-intercepts of both lines",
          "The gradient of the steeper line"
        ],
        "answerKey": 0,
        "hint": "At what point do both equations have the same x and y values at the same time?",
        "explanation": "The solution (x, y) to a pair of simultaneous equations is the single geometric point where the two lines intersect on a Cartesian plane."
      },
      {
        "id": "ks4-mat-sim-3",
        "prompt": "Solve the simultaneous equations by elimination: \n3x + 2y = 16 \n2x - 2y = 4",
        "options": [
          "x = 4, y = 2",
          "x = 2, y = 5",
          "x = 3, y = 3",
          "x = 5, y = 0.5"
        ],
        "answerKey": 0,
        "hint": "The y coefficients have opposite signs (+2y and -2y): add the equations together: (3x + 2x) = 16 + 4.",
        "explanation": "Adding the equations: 5x = 20 -> x = 4. Substitute into 2(4) - 2y = 4 -> 8 - 2y = 4 -> 2y = 4 -> y = 2."
      },
      {
        "id": "ks4-mat-sim-4",
        "prompt": "Solve the linear simultaneous equations: \nx + 3y = 11 \n4x - y = 5",
        "options": [
          "x = 2, y = 3",
          "x = 5, y = 2",
          "x = 3, y = 2",
          "x = 1, y = 4"
        ],
        "answerKey": 0,
        "hint": "From equation 1, x = 11 - 3y. Substitute into equation 2: 4(11 - 3y) - y = 5 -> 44 - 12y - y = 5.",
        "explanation": "44 - 13y = 5 -> 13y = 39 -> y = 3. Then x = 11 - 3(3) = 11 - 9 = 2. So x = 2, y = 3."
      },
      {
        "id": "ks4-mat-sim-5",
        "prompt": "How many points of intersection (and therefore solutions) can a linear equation and a quadratic circle equation (such as y = x + 1 and x^2 + y^2 = 25) have at most?",
        "options": [
          "Up to 2 solutions (the straight line can cross the circle at two points, touch as a tangent at one point, or not intersect at all)",
          "Always exactly 4 solutions",
          "Infinite solutions in all cases",
          "Only 1 solution under all circumstances"
        ],
        "answerKey": 0,
        "hint": "Substituting a linear equation into a quadratic yields a quadratic in one variable, which can have at most 2 real roots.",
        "explanation": "When substituting a linear expression into a quadratic equation, the resulting equation is a quadratic with degree 2. Hence, by the discriminant, there can be 2, 1 (tangent), or 0 real solutions."
      },
      {
        "id": "ks4-mat-sim-6",
        "prompt": "If two linear equations in a simultaneous system produce parallel lines with identical gradients but different y-intercepts (e.g. y = 2x + 3 and y = 2x - 5), how many solutions exist?",
        "options": [
          "Zero solutions (No solution, because parallel lines never intersect)",
          "One unique solution",
          "Two distinct solutions",
          "Infinitely many solutions"
        ],
        "answerKey": 0,
        "hint": "A solution is a point of intersection. Do parallel lines ever cross?",
        "explanation": "Parallel lines with equal gradients and different intercepts never meet anywhere in the plane; hence there are no values of (x, y) that satisfy both equations simultaneously."
      }
    ]
  }
};
