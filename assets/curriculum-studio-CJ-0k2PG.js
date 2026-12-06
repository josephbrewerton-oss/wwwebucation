import{b as e,u as t}from"./cartridge-vault-CMQMl2yH.js";import{clearNominatedFolder as n,compileDuoToArtifact as r,downloadAstbBinary as i,isFileSystemAccessSupported as a,mountBuiltArtifactToVault as o,n as s,nominateLocalFolder as c,r as l,restoreNominatedFolder as u,runLocalFolderBuild as d,scanFileListForSources as f}from"./localCartridgeBuilder-Dgna6GcJ.js";import{a as p,i as m,s as h}from"./nanoSiteManager-l1bEiyI1.js";import{a as g,i as _,n as v,r as y,s as b}from"./index-CbN9Rdqr.js";import{n as x}from"./curriculumMesh-DcZRpBS6.js";import{B as S,I as C,L as w,R as T,V as E,a as D,n as O,o as ee,s as k,z as A}from"./bsl-engine-DSjmjX9F.js";function j(e){let t=v().find(e=>e.id===`teacher-custom-anchors`),n=e=>(e||``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/(^-|-$)/g,``),r=n(e.keyStage)||`ks3`,i=n(e.subject)||`general-studies`,a=n(e.topic)||`lesson`,o=e.questions&&e.questions.length>0?e.questions:[{questionText:`Which statement accurately represents the foundational curriculum truth of "${e.topic}"?`,correctAnswer:[e.axiom],hint:`Focus on the primary truth: ${e.axiom.slice(0,60)}...`,explanation:`Correct! ${e.axiom}`,distractors:[{answerText:e.trap,feedback:`Common trap: ${e.trap}`},{answerText:`It operates inversely, causing the opposite outcome for ${e.topic}.`,feedback:`This inverts the essential cause-and-effect relationship.`},{answerText:`It remains completely static and has no observable effect on surrounding conditions.`,feedback:`This assumes isolation without interaction.`}]},{questionText:`When analyzing "${e.topic}", which common misconception or error must be identified and avoided?`,correctAnswer:[e.trap],hint:`Look out for the intuitive misconception that leads students into error.`,explanation:`Correct! A widespread error is: "${e.trap}". The verified curriculum axiom is: "${e.axiom}"`,distractors:[{answerText:e.axiom,feedback:`This is actually the correct curriculum axiom, not a misconception!`},{answerText:`Carefully evaluating empirical evidence and logical definitions.`,feedback:`Careful evaluation is the right methodology.`},{answerText:`Applying standard domain definitions systematically.`,feedback:`Systematic application is standard good practice.`}]}],s={id:`${r}-${i}-${a}`,stageTitle:e.keyStage,subjectTitle:e.subject,topicTitle:e.topic,unitTitle:e.subject,axiom:e.axiom,trap:e.trap,hook:e.hook||`How does ${e.topic} apply in real-world scenarios?`,guidedStep:e.guidedStep||`Examine the core components of ${e.topic} and verify with evidence.`,socraticCheck:e.socraticPivot||`How would you explain the core rule of ${e.topic} in your own words?`,questions:o};if(!t)t={id:`teacher-custom-anchors`,title:`Teacher Custom Anchor Bank`,countryOrRegion:`Local School / Custom`,authorOrMinistry:`Classroom Teacher / Department`,description:`Locally authored axiomatic curriculum anchors (Truth + Trap backward design).`,version:`1.0.0`,installedAt:Date.now(),stages:{[r]:{id:r,title:e.keyStage,subjects:[{id:i,title:e.subject,topics:[{id:a,title:e.topic}]}]}},lessons:[s]};else{t={...t,stages:{...t.stages},lessons:[...t.lessons]},t.stages[r]?t.stages[r]={...t.stages[r],subjects:[...t.stages[r].subjects]}:t.stages[r]={id:r,title:e.keyStage,subjects:[]};let n=t.stages[r].subjects.find(e=>e.id===i);if(!n)n={id:i,title:e.subject,topics:[]},t.stages[r].subjects.push(n);else{let e=t.stages[r].subjects.findIndex(e=>e.id===i);n={...n,topics:[...n.topics]},t.stages[r].subjects[e]=n}n.topics.find(e=>e.id===a)||n.topics.push({id:a,title:e.topic}),t.lessons=t.lessons.filter(e=>e.id!==s.id),t.lessons.push(s),t.installedAt=Date.now()}return g(t),t}function M(e){let t=v().find(e=>e.id===`teacher-custom-anchors`);if(!t)return;let n=t.lessons.filter(t=>t.id!==e);if(n.length===0){_(`teacher-custom-anchors`);return}let r={...t,lessons:n,installedAt:Date.now()};g(r)}function N(){return`Grade or Stage,Subject,Topic or Lesson Title,Core Axiom (The Rule),Cognitive Trap (Common Mistake),Question,Correct Answer,Distractor 1,Distractor 1 Feedback,Distractor 2,Distractor 2 Feedback,Distractor 3,Distractor 3 Feedback,Hint,Explanation
Grade 7 (JSS),Integrated Science,Separation of Soil Mixtures,Filtration separates insoluble solids from liquids via a porous medium.,Confusing evaporation (which evaporates liquid) with filtration (which catches solid).,Which method is best to separate muddy sand from water while keeping both?,filtration,evaporation,Evaporation turns the water into vapor rather than collecting it as liquid.,magnetic separation,Sand and water are not magnetic substances.,dissolution,Dissolving will not separate an insoluble solid from liquid.,Think about using a porous filter that holds back solid sand particles.,Filtration allows the liquid filtrate to pass through while retaining the solid residue.
Grade 7 (JSS),Agriculture & Nutrition,Soil Water Conservation,Mulching preserves soil moisture and suppresses weed germination.,Believing mulching deprives crops of sunlight or air.,What is the primary benefit of organic mulching around crop beds?,conserving soil moisture,attracting harmful insects,Mulch helps soil health and does not primarily serve to attract pests.,reducing root growth,Mulch keeps the soil cool and moist which promotes healthy root growth.,increasing soil erosion,Mulching protects topsoil from wind and rain runoff.,Think about covering the soil with organic matter to prevent evaporation.,Organic mulches reduce evaporation from the soil surface and moderate soil temperatures.
Grade 8 (JSS),Social Studies,Water Resources in Africa,Sustainable water management balances agricultural irrigation and community access.,Assuming river water is limitless and never needs rationing.,Why is drip irrigation preferred over flood irrigation in arid zones?,it delivers water directly to plant roots with minimal evaporation,it is much noisier,Noise has no relation to water conservation benefits.,it requires flooding the entire field,That is flood irrigation which wastes water through high evaporation.,it only works in winter,Drip systems operate year-round to deliver precise moisture.,Consider how delivering water droplet by droplet prevents surface loss.,Drip irrigation targets crop roots directly, cutting evaporation waste by up to 60%.`}function te(){return JSON.stringify({id:`kenya-kicd-jss-sample`,title:`Kenya Junior Secondary Curriculum (KICD Sample)`,countryOrRegion:`Kenya`,authorOrMinistry:`Ministry of Education / KICD`,description:`Grade 7-8 Competency-Based Curriculum for Integrated Science and Agriculture.`,version:`1.0.0`,stages:{"grade-7":{id:`grade-7`,title:`Junior Secondary (Grade 7)`,subjects:[{id:`integrated-science`,title:`Integrated Science`,topics:[{id:`separation-of-mixtures`,title:`Separation of Soil Mixtures`}]},{id:`agriculture`,title:`Agriculture & Nutrition`,topics:[{id:`soil-water-conservation`,title:`Soil Water Conservation`}]}]}},lessons:[{id:`separation-of-mixtures`,stageTitle:`Junior Secondary (Grade 7)`,subjectTitle:`Integrated Science`,topicTitle:`Separation of Soil Mixtures`,axiom:`Filtration separates insoluble solids from liquids via a porous medium.`,trap:`Confusing evaporation with filtration.`,hook:`How can we turn muddy river water into clear water for filtering?`,guidedStep:`Identify insoluble particulate matter, set up filter funnel, and collect filtrate.`,socraticCheck:`What physical property allows filtration to separate sand from water?`,questions:[{questionText:`Which method is best to separate muddy sand from water while keeping both?`,correctAnswer:[`filtration`,`filtering`],hint:`Think about using a porous filter that holds back solid sand particles.`,explanation:`Filtration allows the liquid filtrate to pass through while retaining the solid residue.`,distractors:[{answerText:`evaporation`,feedback:`Evaporation turns the water into vapor rather than collecting it as liquid.`},{answerText:`magnetic separation`,feedback:`Sand and water are not magnetic substances.`},{answerText:`freezing`,feedback:`Freezing solidifies both without separating the particles.`}]}]}]},null,2)}function ne(e,t){let n=e.split(/\r?\n/).filter(e=>e.trim().length>0);if(n.length<2)throw Error(`CSV file must have a header row and at least one data row.`);let r=e=>{let t=[],n=``,r=!1;for(let i=0;i<e.length;i++){let a=e[i];a===`"`?r=!r:a===`,`&&!r?(t.push(n.trim().replace(/^"|"$/g,``).replace(/""/g,`"`)),n=``):n+=a}return t.push(n.trim().replace(/^"|"$/g,``).replace(/""/g,`"`)),t},i=r(n[0]).map(e=>e.toLowerCase().trim()),a=(...e)=>{for(let t of e){let e=i.findIndex(e=>e.includes(t));if(e!==-1)return e}return-1},o=a(`grade`,`stage`,`year`,`level`),s=a(`subject`,`discipline`),c=a(`topic`,`title`,`lesson`,`unit`),l=a(`axiom`,`rule`,`concept`,`summary`),u=a(`trap`,`mistake`,`misconception`),d=a(`question`,`prompt`),f=a(`correct`,`answer`),p=a(`distractor 1`,`wrong 1`,`incorrect 1`),m=a(`distractor 1 feed`,`feedback 1`,`mistake 1 explanation`),h=a(`distractor 2`,`wrong 2`,`incorrect 2`),g=a(`distractor 2 feed`,`feedback 2`,`mistake 2 explanation`),_=a(`distractor 3`,`wrong 3`,`incorrect 3`),v=a(`distractor 3 feed`,`feedback 3`,`mistake 3 explanation`),y=a(`hint`,`clue`),b=a(`explanation`,`reason`);if(d===-1||f===-1)throw Error(`CSV must contain columns for "Question" and "Correct Answer".`);let x={},S=new Map;for(let e=1;e<n.length;e++){let t=r(n[e]);if(t.length<=Math.max(d,f))continue;let i=o!==-1&&t[o]?t[o]:`General Stage`,a=s!==-1&&t[s]?t[s]:`General Studies`,C=c!==-1&&t[c]?t[c]:`Lesson ${e}`,w=l!==-1&&t[l]?t[l]:`Core principles of ${C}.`,T=u!==-1&&t[u]?t[u]:`Common confusion regarding ${C}.`,E=t[d],D=t[f],O=y!==-1&&t[y]?t[y]:`Review the fundamental concept.`,ee=b!==-1&&t[b]?t[b]:`Review the underlying rule.`;if(!E||!D)continue;let k=[];p!==-1&&t[p]&&k.push({answerText:t[p],feedback:m!==-1&&t[m]?t[m]:`This is a common misconception.`}),h!==-1&&t[h]&&k.push({answerText:t[h],feedback:g!==-1&&t[g]?t[g]:`Incorrect based on foundational definitions.`}),_!==-1&&t[_]&&k.push({answerText:t[_],feedback:v!==-1&&t[v]?t[v]:`Does not satisfy the requirements.`});let A=e=>e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/(^-|-$)/g,``),j=A(i),M=A(a),N=A(C);x[j]||(x[j]={id:j,title:i,subjects:new Map});let te=x[j].subjects;te.has(M)||te.set(M,{id:M,title:a,topics:new Map});let ne=te.get(M).topics;ne.has(N)||ne.set(N,{id:N,title:C});let P=`${j}_${M}_${N}`,F=S.get(P),I={questionText:E,correctAnswer:[D],hint:O,explanation:ee,distractors:k};F?F.questions.push(I):S.set(P,{id:N,stageTitle:i,subjectTitle:a,topicTitle:C,axiom:w,trap:T,hook:`How does ${C} apply in real life?`,guidedStep:`Carefully examine the definitions and practical applications of ${C}.`,socraticCheck:`What is the key takeaway of ${C}?`,questions:[I]})}let C={};for(let[e,t]of Object.entries(x))C[e]={id:t.id,title:t.title,subjects:Array.from(t.subjects.values()).map(e=>({id:e.id,title:e.title,topics:Array.from(e.topics.values())}))};return{id:t.packId||`custom-${Date.now()}`,title:t.packTitle||`Imported Curriculum Pack`,countryOrRegion:t.countryOrRegion||`International / Regional`,authorOrMinistry:t.authorOrMinistry||`Local School / Ministry of Education`,description:t.description||`Custom imported educational curriculum pack for offline learning.`,version:`1.0.0`,installedAt:Date.now(),stages:C,lessons:Array.from(S.values())}}var P=[{id:`kenya-kicd-jss`,title:`Kenya Junior Secondary School (CBC / KICD Standards)`,countryOrRegion:`Kenya`,authorOrMinistry:`Kenya Institute of Curriculum Development (KICD)`,description:`Aligned with the Kenyan Competency-Based Curriculum (CBC) for Grade 7 & 8 in Integrated Science, Agriculture, and Social Studies.`,version:`2026.1`,installedAt:Date.now(),stages:{"kenya-grade-7":{id:`kenya-grade-7`,title:`Grade 7 (Kenya Junior Secondary)`,subjects:[{id:`integrated-science`,title:`Integrated Science`,topics:[{id:`separation-of-mixtures`,title:`Separation of Soil Mixtures`},{id:`human-circulatory-system`,title:`The Human Circulatory System`}]},{id:`agriculture-nutrition`,title:`Agriculture & Nutrition`,topics:[{id:`soil-water-conservation`,title:`Soil Water Conservation & Mulching`},{id:`indigenous-food-crops`,title:`Nutritional Value of Indigenous Vegetables`}]}]},"kenya-grade-8":{id:`kenya-grade-8`,title:`Grade 8 (Kenya Junior Secondary)`,subjects:[{id:`social-studies`,title:`Social Studies`,topics:[{id:`african-physical-environment`,title:`The Great Rift Valley & Drainage Systems`},{id:`sustainable-water-management`,title:`Water Resource Stewardship in Arid Lands`}]}]}},lessons:[{id:`separation-of-mixtures`,stageTitle:`Grade 7 (Kenya Junior Secondary)`,subjectTitle:`Integrated Science`,topicTitle:`Separation of Soil Mixtures`,axiom:`Filtration separates insoluble solids from liquids via a porous medium.`,trap:`Confusing evaporation with filtration.`,hook:`How can communities purify water collected from turbid seasonal rivers?`,guidedStep:`Assemble filter paper, funnel, and collection beaker. Pour the suspended solution carefully.`,socraticCheck:`Why does filtration leave clear water in the flask while trapping sand on the paper?`,questions:[{questionText:`Which separation method is most suitable for recovering both water and clean sand from a river silt mixture?`,correctAnswer:[`filtration`,`filtering`],hint:`Think of using a porous barrier that blocks sand grains while letting water pass.`,explanation:`Filtration retains the solid residue on the filter while the liquid filtrate collects in the beaker.`,distractors:[{answerText:`evaporation to dryness`,feedback:`Evaporation vaporizes water into the atmosphere, so the water liquid is lost unless complex condensing equipment is used.`},{answerText:`magnetic extraction`,feedback:`Soil sand and water are non-magnetic substances.`},{answerText:`chemical neutralization`,feedback:`Neutralization is for acid-base reactions, not separating insoluble suspended solids.`}]}]},{id:`soil-water-conservation`,stageTitle:`Grade 7 (Kenya Junior Secondary)`,subjectTitle:`Agriculture & Nutrition`,topicTitle:`Soil Water Conservation & Mulching`,axiom:`Mulching minimizes moisture evaporation, regulates soil temperature, and enriches soil organic matter upon decay.`,trap:`Believing that mulching suffocates plant roots.`,hook:`Why do farms with dry maize stalks spread across their beds survive long dry spells better?`,guidedStep:`Spread dry organic matter evenly around crop stems without piling directly against the plant crown.`,socraticCheck:`How does a layer of organic mulch reduce the rate of capillary water loss from topsoil?`,questions:[{questionText:`What is the primary agronomic benefit of applying organic grass mulch to kitchen garden beds during drought?`,correctAnswer:[`conserving soil moisture and reducing evaporation`,`soil moisture conservation`,`reducing water evaporation`],hint:`Consider how shielding the bare ground from the tropical sun prevents moisture loss.`,explanation:`Mulch forms an insulating barrier that shields the soil surface from direct solar radiation, drastically curbing evaporation.`,distractors:[{answerText:`attracting foraging rodents to the garden`,feedback:`Rodents are a pest concern; the primary intended agricultural purpose of mulching is moisture retention and weed control.`},{answerText:`accelerating soil compaction by rain`,feedback:`Mulch actually cushions the soil against torrential rain impact, reducing compaction.`}]}]},{id:`sustainable-water-management`,stageTitle:`Grade 8 (Kenya Junior Secondary)`,subjectTitle:`Social Studies`,topicTitle:`Water Resource Stewardship in Arid Lands`,axiom:`Micro-irrigation and sand dams capture seasonal runoff to provide drought-resilient community water supply.`,trap:`Assuming groundwater in arid regions is infinite and automatically replenished.`,hook:`How do dry sand riverbeds retain fresh drinkable water months after the rains stop?`,guidedStep:`Map catchment areas, construct low concrete weirs to trap coarse sand, and extract water via sub-surface wells.`,socraticCheck:`Why do sand dams prevent evaporation better than open surface reservoirs in tropical climates?`,questions:[{questionText:`Why are sand dams particularly effective for community water security in arid and semi-arid lands (ASALs)?`,correctAnswer:[`water is stored beneath the sand, which protects it from extreme evaporation and mosquito breeding`,`sub-surface storage prevents evaporation`,`it protects water under sand from evaporation`],hint:`Think about what happens to open water under 35°C equatorial sun compared to water buried in deep coarse sand.`,explanation:`By holding water beneath coarse sand, sand dams prevent high evaporative loss and eliminate open breeding grounds for malaria-carrying mosquitoes.`,distractors:[{answerText:`they generate hydroelectric power for the national grid`,feedback:`Sand dams are small seasonal community water-storage weirs, not large hydroelectric facilities.`},{answerText:`they make riverbeds completely dry permanently`,feedback:`Sand dams actually elevate the local water table, recharging surrounding vegetation and boreholes.`}]}]}]},{id:`india-cbse-middle-school`,title:`India National Curriculum (CBSE / NCERT Standards Class 6–8)`,countryOrRegion:`India`,authorOrMinistry:`NCERT / Central Board of Secondary Education (CBSE)`,description:`Standardized modules for Class 6–8 in General Science, Mathematics (Algebraic Equations & Vedic Geometry), and Environmental Studies.`,version:`2026.2`,installedAt:Date.now(),stages:{"cbse-class-7":{id:`cbse-class-7`,title:`Class 7 (CBSE / NCERT)`,subjects:[{id:`science`,title:`Science`,topics:[{id:`nutrition-in-plants`,title:`Nutrition in Plants: Autotrophs & Photosynthesis`},{id:`acids-bases-salts`,title:`Acids, Bases & Indicators: Litmus & Turmeric`}]},{id:`mathematics`,title:`Mathematics`,topics:[{id:`algebraic-expressions`,title:`Algebraic Expressions & Like Terms`},{id:`lines-and-angles`,title:`Parallel Lines & Transversals: Angle Relationships`}]}]},"cbse-class-8":{id:`cbse-class-8`,title:`Class 8 (CBSE / NCERT)`,subjects:[{id:`science`,title:`Science`,topics:[{id:`crop-production-management`,title:`Crop Production & Kharif/Rabi Crops`},{id:`conservation-plants-animals`,title:`Biodiversity & Wildlife Sanctuaries`}]}]}},lessons:[{id:`nutrition-in-plants`,stageTitle:`Class 7 (CBSE / NCERT)`,subjectTitle:`Science`,topicTitle:`Nutrition in Plants: Autotrophs & Photosynthesis`,axiom:`Autotrophic nutrition utilizes chlorophyll, sunlight, carbon dioxide, and water to synthesize glucose and release oxygen (6CO2 + 6H2O -> C6H12O6 + 6O2).`,trap:`Believing plants take in food directly from soil rather than manufacturing it in leaves.`,hook:`Why do non-green plants like Cuscuta (Amarbel) have to cling onto host trees to survive?`,guidedStep:`Observe stomatal pore function, chloroplast pigments, and test starch formation using iodine solution.`,socraticCheck:`What happens to the rate of photosynthesis if stomata are blocked by heavy road dust?`,questions:[{questionText:`What are the essential raw materials required by green leaves to synthesize carbohydrates during photosynthesis?`,correctAnswer:[`carbon dioxide, water, sunlight, and chlorophyll`,`carbon dioxide water and sunlight`,`co2 h2o sunlight chlorophyll`],hint:`Recall the gas absorbed from air, liquid absorbed by roots, and solar energy captured by leaf pigments.`,explanation:`Leaves absorb CO2 through stomata, draw water via xylem vessels, and capture sunlight with chlorophyll to produce glucose and oxygen (NCERT Class 7 Ch. 1).`,distractors:[{answerText:`oxygen, glucose, and soil fertilizer only`,feedback:`Oxygen and glucose are the products of photosynthesis, not the initial reactants.`},{answerText:`nitrogen gas and mineral oils`,feedback:`Plants cannot directly fix atmospheric nitrogen through leaves for photosynthesis; they require carbon dioxide.`}]}]},{id:`acids-bases-salts`,stageTitle:`Class 7 (CBSE / NCERT)`,subjectTitle:`Science`,topicTitle:`Acids, Bases & Indicators: Litmus & Turmeric`,axiom:`Acids turn blue litmus red; bases turn red litmus blue; turmeric turns reddish-brown in basic solutions.`,trap:`Thinking all acids are dangerous poisons (lemon juice and curd contain edible citric and lactic acids).`,hook:`Why does a yellow curry stain on a white shirt turn reddish-brown when washed with soap?`,guidedStep:`Apply soap solution (a base) to turmeric indicator and observe the rapid chromic shift.`,socraticCheck:`What is formed when hydrochloric acid is precisely neutralized with sodium hydroxide?`,questions:[{questionText:`When a piece of turmeric paper indicator comes into contact with a basic cleaning solution (like soap or lime water), what color change occurs?`,correctAnswer:[`it turns reddish-brown`,`reddish brown`,`turns red`],hint:`Turmeric is a natural indicator that remains yellow in acids, but shifts in bases.`,explanation:`Turmeric paper is yellow in acidic and neutral media, but turns reddish-brown in the presence of basic substances like soap (NCERT Class 7 Ch. 5).`,distractors:[{answerText:`it turns bright blue`,feedback:`Litmus turns blue in bases, but turmeric turns reddish-brown.`},{answerText:`it becomes completely colorless`,feedback:`Phenolphthalein is colorless in acids, not turmeric in bases.`}]}]}]},{id:`ghana-ges-basic`,title:`Ghana National Curriculum (GES / NaCCA Basic 7–9)`,countryOrRegion:`Ghana`,authorOrMinistry:`Ghana Education Service (GES) / NaCCA`,description:`Standards-based syllabus for Junior High School (Basic 7 to 9) in Integrated Science, Computing, and Religious & Moral Education (RME).`,version:`2026.1`,installedAt:Date.now(),stages:{"ghana-basic-7":{id:`ghana-basic-7`,title:`Basic 7 (JHS 1 - Ghana)`,subjects:[{id:`integrated-science`,title:`Integrated Science`,topics:[{id:`water-pollution-galamsey`,title:`Water Body Conservation & River Siltation`},{id:`cells-and-living-systems`,title:`Plant and Animal Cell Structures`}]},{id:`computing-ict`,title:`Computing & ICT`,topics:[{id:`data-security-privacy`,title:`Computer Hardware, Malware & Data Safety`}]}]},"ghana-basic-8":{id:`ghana-basic-8`,title:`Basic 8 (JHS 2 - Ghana)`,subjects:[{id:`religious-moral-education`,title:`Religious & Moral Education (RME)`,topics:[{id:`stewardship-creation`,title:`God as Creator & Human Stewardship in Indigenous Traditions`}]}]}},lessons:[{id:`water-pollution-galamsey`,stageTitle:`Basic 7 (JHS 1 - Ghana)`,subjectTitle:`Integrated Science`,topicTitle:`Water Body Conservation & River Siltation`,axiom:`Illegal alluvial mining and industrial effluent contaminate rivers with heavy metals (mercury and lead) and excessive suspended solids, destroying aquatic ecosystems.`,trap:`Believing that settling turbid water in a bucket makes heavy metal contaminants safe to drink.`,hook:`Why have historical rivers like the Pra, Ankobra, and Birim become turbid and yellow-brown?`,guidedStep:`Examine turbidity samples, distinguish between physical silt suspension and chemical toxicity, and review watershed reclamation.`,socraticCheck:`Can boiling remove toxic dissolved heavy metals like mercury from contaminated river water?`,questions:[{questionText:`Why is boiling water insufficient to make river water contaminated by illegal alluvial mining safe for drinking?`,correctAnswer:[`boiling kills biological microbes but does not remove toxic dissolved heavy metals like mercury or arsenic`,`boiling cannot remove heavy metals`,`heavy metals remain in water after boiling`],hint:`Consider the difference between living bacteria and dissolved chemical elements.`,explanation:`Boiling disinfects water by eliminating pathogenic bacteria, but heavy metals like mercury and lead do not boil off; boiling actually concentrates them as water evaporates (GES Basic 7 Science).`,distractors:[{answerText:`boiling turns pure water into dangerous poison`,feedback:`Boiling pure water is safe; the issue is that it does not neutralize chemical toxins already present.`},{answerText:`heavy metals are living creatures that thrive in boiling water`,feedback:`Heavy metals are chemical elements, not biological organisms.`}]}]}]},{id:`philippines-deped-matatag`,title:`Philippines Basic Education (DepEd MATATAG Curriculum)`,countryOrRegion:`Philippines`,authorOrMinistry:`Department of Education (DepEd Philippines)`,description:`MATATAG Curriculum for Junior High School in General Science (Disaster Preparedness & Typhoon Meteorology), Mathematics, and Values Education.`,version:`2026.1`,installedAt:Date.now(),stages:{"deped-grade-7":{id:`deped-grade-7`,title:`Grade 7 (DepEd Philippines)`,subjects:[{id:`science`,title:`Science`,topics:[{id:`typhoons-weather-systems`,title:`Typhoons, Tropical Cyclones & PAGASA Warning Signals`},{id:`philippine-fault-systems`,title:`Earthquakes & Active Fault Lines along the Ring of Fire`}]},{id:`values-education`,title:`Values Education (Edukasyon sa Pagpapakatao)`,topics:[{id:`bayanihan-community-solidarity`,title:`Bayanihan & Disaster Risk Reduction in Communities`}]}]}},lessons:[{id:`typhoons-weather-systems`,stageTitle:`Grade 7 (DepEd Philippines)`,subjectTitle:`Science`,topicTitle:`Typhoons, Tropical Cyclones & PAGASA Warning Signals`,axiom:`Tropical cyclones gain energy from warm ocean waters (26.5°C or higher) and lose strength when making landfall over mountainous terrain.`,trap:`Thinking the eye of the typhoon is the most violent part of the storm (the eye is calm; the eye wall has the strongest winds).`,hook:`Why do typhoons that form over the warm Philippine Sea weaken significantly after crossing the Sierra Madre mountain range?`,guidedStep:`Track typhoon coordinates on the Philippine Area of Responsibility (PAR) map and correlate barometric pressure with wind intensity.`,socraticCheck:`What weather conditions characterize the eye of a tropical cyclone compared to its eyewall?`,questions:[{questionText:`What causes a powerful tropical cyclone (bagyo) to rapidly lose strength after making landfall over large landmasses like Luzon or Mindanao?`,correctAnswer:[`loss of warm ocean moisture that fuels the storm and increased surface friction from terrain`,`loss of warm ocean water and land friction`,`cutting off the warm moisture source`],hint:`Think about what heat engine powers tropical storms and what happens when they leave the open ocean.`,explanation:`Typhoons are fueled by latent heat released from warm ocean water; upon landfall, they are cut off from moisture and experience intense friction from mountains and trees (DepEd Grade 7 Science).`,distractors:[{answerText:`land masses are colder than the stratosphere`,feedback:`Surface temperature contrast is not the main reason; loss of evaporating ocean water and friction are the key factors.`},{answerText:`the moon pushes the typhoon backward into the sea`,feedback:`Lunar gravity causes ocean tides, but does not extinguish atmospheric cyclone vorticity.`}]}]}]}],F=[`#38bdf8`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`,`#facc15`,`#22d3ee`,`#4ade80`];function I(e,t){let n=String(e||``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,38);return n?/^(?:cw|xword|sort|order|book|reader|it)-/.test(n)?n:`${t}-${n}`:`${t}-${Date.now().toString(36)}`}function L(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function R(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/"/g,`\\"`).replace(/\r?\n/g,` `).trim()}function z(e){return String(e||``).replace(/\\/g,`\\\\`).replace(/'/g,``).replace(/\r?\n/g,` `).trim()}function B(e){let t=new Set,n=[];for(let r of e||[]){let e=String(r?.word||``).toUpperCase().replace(/[^A-Z]/g,``),i=String(r?.clue||``).trim();e.length<2||e.length>12||!i||t.has(e)||(t.add(e),n.push({word:e,clue:i}))}n.length===0&&n.push({word:`ATOM`,clue:`Basic building block of matter`},{word:`MASS`,clue:`Amount of matter in an object`},{word:`STAR`,clue:`Luminous ball of glowing gas in space`},{word:`WAVE`,clue:`Transfers energy without transferring matter`});let r=n.slice(0,12).sort((e,t)=>t.word.length-e.word.length),i=Array.from({length:25},()=>Array(25).fill(``)),a=[],o=(e,t)=>e>=0&&e<25&&t>=0&&t<25,s=(e,t,n,r)=>{let a=+(r===`down`),s=+(r===`across`),c=t+a*(e.length-1),l=n+s*(e.length-1);if(!o(t,n)||!o(c,l))return-1;let u=t-a,d=n-s;if(o(u,d)&&i[u][d])return-1;let f=c+a,p=l+s;if(o(f,p)&&i[f][p])return-1;let m=0;for(let r=0;r<e.length;r++){let c=t+a*r,l=n+s*r,u=e[r],d=i[c][l];if(d){if(d!==u)return-1;m++}else{let e=c+s,t=l+a,n=c-s,r=l-a;if(o(e,t)&&i[e][t]||o(n,r)&&i[n][r])return-1}}return m},c=(e,t,n,r,o)=>{let s=+(o===`down`),c=+(o===`across`);for(let t=0;t<e.length;t++)i[n+s*t][r+c*t]=e[t];a.push({word:e,clue:t,row:n,col:r,dir:o})},l=r[0],u=Math.max(1,Math.floor((25-l.word.length)/2));c(l.word,l.clue,12,u,`across`);let d=()=>{let e=25,t=0,n=25,r=0;for(let a=0;a<25;a++)for(let o=0;o<25;o++)i[a][o]&&(a<e&&(e=a),a>t&&(t=a),o<n&&(n=o),o>r&&(r=o));return{minR:e,maxR:t,minC:n,maxC:r}};for(let e=1;e<r.length;e++){let{word:t,clue:n}=r[e],a=d(),o=null;for(let e=0;e<25;e++)for(let n=0;n<25;n++){let r=i[e][n];if(r){for(let i=0;i<t.length;i++)if(t[i]===r)for(let r of[`across`,`down`]){let c=r===`down`?e-i:e,l=r===`across`?n-i:n,u=s(t,c,l,r);if(u<=0)continue;let d=r===`down`?c+t.length-1:c,f=r===`across`?l+t.length-1:l,p=Math.min(a.minR,c),m=Math.max(a.maxR,d),h=Math.min(a.minC,l),g=Math.max(a.maxC,f),_=m-p+1,v=g-h+1;if(_>13||v>13)continue;let y=u*120-_*v-Math.abs(_-v)*4;(!o||y>o.score)&&(o={row:c,col:l,dir:r,score:y})}}}if(o)c(t,n,o.row,o.col,o.dir);else{let e=Math.min(23,a.maxR+2),r=Math.max(1,a.minC);s(t,e,r,`across`)>=0&&c(t,n,e,r,`across`)}}let f=d(),p=Math.max(1,f.maxR-f.minR+1),m=Math.max(1,f.maxC-f.minC+1),h=a.map(e=>({...e,row:e.row-f.minR,col:e.col-f.minC})),g=new Map,_=1;for(let e=0;e<p;e++)for(let t=0;t<m;t++)h.some(n=>n.row===e&&n.col===t)&&g.set(`${e},${t}`,_++);return{cols:m,rows:p,clues:h.map(e=>({num:g.get(`${e.row},${e.col}`)||1,dir:e.dir,row:e.row,col:e.col,answer:e.word,hint:e.clue})).sort((e,t)=>e.dir===t.dir?e.num-t.num:e.dir===`across`?-1:1)}}function re(){let e=[{keys:`QWERTYUIOP`.split(``),x0:16,y:358},{keys:`ASDFGHJKL`.split(``),x0:32,y:387},{keys:`ZXCVBNM`.split(``),x0:48,y:416}],t=[];for(let n of e)n.keys.forEach((e,r)=>{let i=n.x0+r*34;t.push(`    <g class="cw-key" data-key="${e}" role="button" tabindex="0" style="cursor:pointer"><rect x="${i}" y="${n.y}" width="31" height="25" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1.2"/><text x="${i+15.5}" y="${n.y+17}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#f8fafc" pointer-events="none">${e}</text></g>`)});return t.push(`    <g id="cw-btn-back" role="button" tabindex="0" style="cursor:pointer"><rect x="286" y="416" width="67" height="25" rx="5" fill="#7f1d1d" stroke="#f87171" stroke-width="1.2"/><text x="319.5" y="433" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#fecaca" pointer-events="none">⌫ DEL</text></g>`),t.join(`
`)}function ie(e){let t=e.id?I(e.id,`cw`):I(e.title,`cw`),n=`${t}-grid`,r=(e.title||`Interactive Crossword`).trim().slice(0,72),i=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),a=B(e.words),o=Math.floor((332-(a.cols-1)*2)/Math.max(1,a.cols)),s=Math.floor((278-(a.rows-1)*2)/Math.max(1,a.rows)),c=Math.max(18,Math.min(34,o,s)),l=a.cols*c+(a.cols-1)*2,u=a.rows*c+(a.rows-1)*2,d=Math.round(16+(340-l)*.5),f=Math.round(62+(284-u)*.5),p=a.clues.map(e=>`    (:clue :num ${e.num} :dir "${e.dir}" :row ${e.row} :col ${e.col} :answer "${e.answer}" :hint "${R(e.hint)}")`).join(`
`);return{id:t,title:r,stage:i,kind:`crossword`,astText:`;; ${R(r)} — Generated Zero-JS Declarative Crossword Cartridge
(:scene :id "${R(t)}"
  :title "${R(r)}"
  :stage "${R(i)}"
  :type "App"
  :duration 12

  (:use-skill "crossword-puzzle" :cw "${R(n)}" :prefix "cw")

  (:crossword :id "${R(n)}"
    :target "#cw-grid-root"
    :clues-target "#cw-clues-root"
    :prefix "cw"
    :cols ${a.cols}
    :rows ${a.rows}
    :cell-size ${c}
    :x ${d}
    :y ${f}
    :gap 2
    :rx 4
${p})

  (:bindings
    (:target "#cw-progress-text" :text "(concat cwSolvedWords ' / ' cwTotalWords ' Words (' cwPercent '%)')")
    (:target "#cw-progress-bar"  :attr "width" :expr "(* (/ (max 0 cwSolvedCells) (max 1 cwTotalCells)) 220)")
    (:target "#cw-active-badge"  :text "(concat cwActiveNum ' ' cwActiveDir ' • ' cwActiveLen ' letters')")
    (:target "#cw-active-hint"   :text "(str cwActiveHint)")
    (:target "#cw-status-text"   :text "(str cwStatus)"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${L(r)}">
  <defs>
    <linearGradient id="bg-cw-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-cw-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="16" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${L(r.toUpperCase())}</text>
  <text x="16" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="700" fill="#94a3b8">${L(i)} • Type A–Z, use Arrows/Space/Tab, or tap the touch keyboard</text>

  <text id="cw-progress-text" x="784" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${a.clues.length} Words (0%)</text>
  <rect x="564" y="27" width="220" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="cw-progress-bar" x="564" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Left Grid Panel -->
  <rect x="14" y="56" width="344" height="296" rx="10" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
  <g id="cw-grid-root"/>

  <!-- On-Screen QWERTY Keyboard -->
  <g id="cw-keyboard">
${re()}
  </g>

  <!-- Right Panel: Active Clue Card + Interactive Clue List -->
  <rect x="372" y="56" width="414" height="62" rx="9" fill="#0c2440" stroke="#38bdf8" stroke-width="1.4"/>
  <text id="cw-active-badge" x="384" y="75" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="900" fill="#38bdf8" letter-spacing="0.5">1 ACROSS</text>
  <text id="cw-active-hint" x="384" y="96" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="700" fill="#f8fafc">Select any clue or square to begin.</text>
  <g id="cw-btn-speak" role="button" tabindex="0" style="cursor:pointer">
    <rect x="650" y="62" width="60" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1"/>
    <text x="680" y="76.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read</text>
  </g>
  <g id="cw-btn-dir" role="button" tabindex="0" style="cursor:pointer">
    <rect x="716" y="62" width="60" height="22" rx="5" fill="#334155" stroke="#64748b" stroke-width="1"/>
    <text x="746" y="76.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="800" fill="#f8fafc" pointer-events="none">⇄ Dir</text>
  </g>

  <!-- Auto-Rendered Interactive Clues List -->
  <rect x="372" y="126" width="414" height="312" rx="9" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/>
  <g id="cw-clues-root" transform="translate(381 134)"/>

  <!-- Footer Status & Action Toolbar -->
  <rect x="0" y="446" width="800" height="34" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="cw-status-text" x="16" y="467" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0">Tap any white square or clue, then type letters!</text>

  <g id="cw-btn-check" role="button" tabindex="0" style="cursor:pointer">
    <rect x="478" y="451" width="70" height="24" rx="5" fill="#059669" stroke="#34d399" stroke-width="1.1"/>
    <text x="513" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">✓ Check</text>
  </g>
  <g id="cw-btn-hint" role="button" tabindex="0" style="cursor:pointer">
    <rect x="554" y="451" width="70" height="24" rx="5" fill="#6d28d9" stroke="#a78bfa" stroke-width="1.1"/>
    <text x="589" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
  </g>
  <g id="cw-btn-reveal" role="button" tabindex="0" style="cursor:pointer">
    <rect x="630" y="451" width="72" height="24" rx="5" fill="#b45309" stroke="#fbbf24" stroke-width="1.1"/>
    <text x="666" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" pointer-events="none">📖 Reveal</text>
  </g>
  <g id="cw-btn-reset" role="button" tabindex="0" style="cursor:pointer">
    <rect x="708" y="451" width="72" height="24" rx="5" fill="#334155" stroke="#64748b" stroke-width="1.1"/>
    <text x="744" y="466.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`,stats:`${a.clues.length} interlocking words • ${a.cols}×${a.rows} grid`}}function ae(e){let t=e.kind===`drag-bucket`,n=e.id?I(e.id,t?`sort`:`order`):I(e.title,t?`sort`:`order`),r=`${n}-board`,i=(e.title||(t?`Category Sorting Lab`:`Sequencing Drag-and-Drop Lab`)).trim().slice(0,72),a=(e.stage||`KS3 CURRICULUM`).trim().toUpperCase().slice(0,32),o=(e.subtitle||(t?`Drag each card into the right category bucket — or tap a card, then tap a bucket`:`Drag each step into the right numbered slot — or tap a card, then tap a slot`)).trim(),s=(e.zones||[]).slice(0,t?3:6),c=(e.items||[]).slice(0,t?9:6),l=c.map((e,t)=>({it:e,idx:t}));if(l.length>2){let e=Math.ceil(l.length/2),t=[];for(let n=0;n<e;n++)n+e<l.length&&t.push(l[n+e]),t.push(l[n]);l.splice(0,l.length,...t)}let u=[],d=[],f=166,p=28;if(t){let e=Math.max(2,Math.min(3,s.length)),t=Math.floor((764-(e-1)*16)/e);f=Math.min(200,t-22),p=28,s.slice(0,e).forEach((e,n)=>{let r=18+n*(t+16),i=e.color||F[n%F.length];u.push(`    (:zone :id "${R(e.id)}" :label "${R(e.label)}" :accept "${R(e.accept)}" :x ${r} :y 60 :w ${t} :h 232 :capacity 6 :color "${i}" :hint "${R(e.hint||`Items belonging to ${e.label}`)}")`),d.push(`  <rect x="${r}" y="60" width="${t}" height="24" rx="6" fill="${i}" fill-opacity="0.16" pointer-events="none"/>`)})}else{let e=Math.max(2,Math.min(6,s.length)),t=e>4,n=Math.ceil(e/(t?2:1)),r=t?364:680,i=n<=3?52:44,a=n<=3?18:12,o=Math.round(64+(226-(n*i+(n-1)*a))*.5);f=t?228:340,p=30,s.slice(0,e).forEach((e,s)=>{let c=t?Math.floor(s/n):0,l=t?s%n:s,m=t?c===0?22:414:60,h=o+l*(i+a),g=e.color||F[s%F.length],_=m+(r-f-8),v=h+Math.round((i-(p+6))*.5);u.push(`    (:zone :id "${R(e.id)}" :label "${R(e.label||`Slot ${s+1}`)}" :accept "${R(e.accept)}" :x ${_} :y ${v} :w ${f+6} :h ${p+6} :capacity 1 :color "${g}" :hint "${R(e.hint||e.label)}")`),d.push(`  <g pointer-events="none"><rect x="${m}" y="${h}" width="${r}" height="${i}" rx="8" fill="#0b1526" stroke="#1e293b" stroke-width="1.2"/><circle cx="${m+20}" cy="${h+i*.5}" r="12" fill="${g}" fill-opacity="0.22" stroke="${g}" stroke-width="1.5"/><text x="${m+20}" y="${h+i*.5+4}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="900" fill="${g}">${s+1}</text><text x="${m+40}" y="${h+i*.5+4}" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="700" fill="#cbd5e1">${L((e.label||`Step ${s+1}`).slice(0,t?19:46))}</text></g>`)})}let m=l.length<=4?l.length:Math.min(4,Math.ceil(l.length/2)),h=Math.ceil(l.length/Math.max(1,m)),g=Math.min(f,Math.floor((740-(m-1)*12)/Math.max(1,m))),_=h<=2?28:22,v=h<=2?6:3,y=h<=2?364:356,b=[];l.forEach(({it:e,idx:t},n)=>{let r=Math.floor(n/m),i=n%m,a=Math.min(m,l.length-r*m),o=a*g+(a-1)*12,s=Math.round(18+(764-o)*.5)+i*(g+12),c=y+r*(_+v),u=e.id?I(e.id,`it`):`item-${t+1}`,d=e.color||F[t%F.length];b.push(`    (:item :id "${R(u)}" :label "${R(e.label)}" :group "${R(e.group)}" :x ${s} :y ${c} :w ${g} :h ${_} :color "${d}" :hint "${R(e.hint||e.label)}")`)});let x=`;; ${R(i)} — Generated Zero-JS Drag-and-Drop Cartridge
(:scene :id "${R(n)}"
  :title "${R(i)}"
  :stage "${R(a)}"
  :type "App"
  :duration 12

  (:use-skill "drag-match" :board "${R(r)}" :prefix "mb")

  (:match-board :id "${R(r)}"
    :zones-target "#mb-zones-root"
    :tray-target "#mb-tray-root"
    :prefix "mb"
    :mode "${t?`bucket`:`order`}"
    :instant-check ${e.instantCheck?`true`:`false`}
    :snap-back true
    :item-w ${g}
    :item-h ${_}
    :rx 7
${u.join(`
`)}
${b.join(`
`)})

  (:bindings
    (:target "#mb-score-text"  :text "(concat mbCorrect ' / ' mbTotal ' Matched (' mbPercent '%)')")
    (:target "#mb-prog-bar"    :attr "width" :expr "(* (/ (max 0 mbCorrect) (max 1 mbTotal)) 222)")
    (:target "#mb-hint-text"   :text "(str mbSelectedHint)")
    (:target "#mb-status-text" :text "(str mbStatus)"))
)
`,S=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${L(i)}">
  <defs>
    <linearGradient id="bg-mb-gen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="800" height="480" fill="url(#bg-mb-gen)"/>
  <rect x="0" y="0" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="900" fill="#f8fafc" letter-spacing="0.5">${L(i.toUpperCase())}</text>
  <text x="18" y="38" font-family="system-ui,-apple-system,sans-serif" font-size="10" font-weight="600" fill="#94a3b8">${L(a)} • ${L(o.slice(0,86))}</text>

  <text id="mb-score-text" x="782" y="19" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800" fill="#34d399">0 / ${c.length} Matched (0%)</text>
  <rect x="560" y="27" width="222" height="9" rx="4.5" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <rect id="mb-prog-bar" x="560" y="27" width="0" height="9" rx="4.5" fill="#10b981"/>

  <!-- Zone Backdrop Decorations -->
${d.join(`
`)}

  <!-- Active Hint / Read-Aloud Strip -->
  <rect x="18" y="304" width="764" height="30" rx="7" fill="#0f172a" stroke="#334155" stroke-width="1.2"/>
  <text id="mb-hint-text" x="30" y="323" font-family="system-ui,-apple-system,sans-serif" font-size="10.8" font-weight="600" fill="#cbd5e1">Drag any label onto its matching target, or tap a label then tap a target.</text>
  <g id="mb-btn-speak" role="button" tabindex="0" style="cursor:pointer">
    <rect x="698" y="308" width="78" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1.1"/>
    <text x="737" y="322.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.2" font-weight="800" fill="#f8fafc" pointer-events="none">🔊 Hint</text>
  </g>

  <!-- Bottom Draggable Card Tray -->
  <rect id="mb-tray-bg" x="18" y="342" width="764" height="90" rx="9" fill="#0b1526" stroke="#334155" stroke-width="1.3" style="cursor:pointer"/>
  <text x="30" y="354" font-family="system-ui,-apple-system,sans-serif" font-size="9" font-weight="800" fill="#64748b" letter-spacing="0.8" pointer-events="none">LABEL TRAY — DRAG CARDS UP TO TARGETS (OR TAP TO PICK &amp; PLACE)</text>

  <g id="mb-zones-root"/>
  <g id="mb-tray-root"/>

  <!-- Footer Toolbar -->
  <rect x="0" y="438" width="800" height="42" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="mb-status-text" x="18" y="463" font-family="system-ui,-apple-system,sans-serif" font-size="11.2" font-weight="700" fill="#e2e8f0">Drag a card onto a target — or tap a card, then tap a target.</text>
  <g id="mb-btn-check" role="button" tabindex="0" style="cursor:pointer">
    <rect x="462" y="446" width="74" height="26" rx="6" fill="#059669" stroke="#34d399" stroke-width="1.2"/>
    <text x="499" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">✓ Check</text>
  </g>
  <g id="mb-btn-hint" role="button" tabindex="0" style="cursor:pointer">
    <rect x="544" y="446" width="72" height="26" rx="6" fill="#6d28d9" stroke="#a78bfa" stroke-width="1.2"/>
    <text x="580" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
  </g>
  <g id="mb-btn-reveal" role="button" tabindex="0" style="cursor:pointer">
    <rect x="624" y="446" width="74" height="26" rx="6" fill="#b45309" stroke="#fbbf24" stroke-width="1.2"/>
    <text x="661" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">📖 Reveal</text>
  </g>
  <g id="mb-btn-reset" role="button" tabindex="0" style="cursor:pointer">
    <rect x="706" y="446" width="74" height="26" rx="6" fill="#334155" stroke="#64748b" stroke-width="1.2"/>
    <text x="743" y="463" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
  </g>
</svg>
`;return{id:n,title:i,stage:a,kind:e.kind,astText:x,svgText:S,stats:`${s.length} target ${t?`buckets`:`slots`} • ${c.length} draggable cards`}}function oe(e){let t=e.replace(/[^a-zA-Z']/g,``),n=t.toLowerCase(),r=[`igh`,`ear`,`air`,`ure`,`sh`,`ch`,`th`,`ng`,`ai`,`ee`,`oa`,`oo`,`ar`,`or`,`ur`,`ow`,`oi`,`er`,`qu`,`ck`,`ff`,`ll`,`ss`,`zz`],i=[],a=0;for(;a<n.length;){let e=``;for(let t of r)if(n.startsWith(t,a)){e=t;break}e?(i.push(e),a+=e.length):(i.push(n[a]),a+=1)}return{clean:t||e,phonemes:i.length>0?i:[n]}}function V(e){let t=e.id?I(e.id,`book`):I(e.title,`book`),n=(e.title||`Decodable Phonics Storybook`).trim().slice(0,72),r=(e.stage||`EYFS/KS1 PHONICS`).trim().toUpperCase().slice(0,32),i=(e.focusSound||`Phonics Blending`).trim(),a=(e.pages||[]).slice(0,6);a.length===0&&a.push({heading:`Page 1`,text:`Sam can run in the bright sun.`,emoji:`☀️`},{heading:`Page 2`,text:`A big red ship is on the sea.`,emoji:`🚢`},{heading:`Page 3`,text:`Sam sits on a log by the pond.`,emoji:`🐸`});let o=a.length,s=`'${z(a[o-1].text)}'`;for(let e=o-2;e>=0;e--)s=`(if (= (round page) ${e}) '${z(a[e].text)}' ${s})`;let c=[],l=[],u=[],d=[],f=[];for(let e=0;e<o;e++){let t=a[e],n=(e/o).toFixed(2),r=((e+1)/o).toFixed(2),s=o>1?(e/(o-1)).toFixed(2):`0.00`;l.push(`    (:start ${n} :end ${r} :en "${R(t.text)}")`),u.push(`    (:t ${s} :title "${R(t.heading||`Page ${e+1}`)}" :rule "${R(t.text)}")`),c.push(`    (:target "#book-page-${e}" :attr "display" :expr "(if (= (round page) ${e}) 'inline' 'none')")`,`    (:target "#sb-page-${e}"   :attr "opacity" :expr "(if showButtons '1' '0')")`,`    (:target "#page-dot-${e}"  :attr "fill"    :expr "(if (= (round page) ${e}) '#0284c7' '#cbd5e1')")`);let p=Math.round(400-(o-1)*26/2+e*26);f.push(`  <circle id="page-dot-${e}" class="page-dot" data-page="${e}" cx="${p}" cy="442" r="7" fill="${e===0?`#0284c7`:`#cbd5e1`}" stroke="#0f172a" stroke-width="1.2" role="button" tabindex="0" style="cursor:pointer"/>`);let m=t.text.split(/\s+/).filter(Boolean).slice(0,14),h=[],g=[],_=64,v=236;for(let e of m){let t=oe(e),n=Math.max(54,e.length*16+22);_+n>736&&(_=64,v+=66);let r=t.phonemes.join(` - `),i=`${t.clean}  →  ${r}`;h.push(`      <g class="book-word" data-word="${L(t.clean)}" data-phonemes="${L(t.phonemes.join(` `))}" data-hint="${L(i)}" role="button" tabindex="0" style="cursor:pointer"><rect x="${_}" y="${v}" width="${n}" height="44" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/><text x="${_+n*.5}" y="${v+29}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="800" fill="#0f172a" pointer-events="none">${L(e)}</text></g>`);let a=t.phonemes.length,o=(n-16)/Math.max(1,a);t.phonemes.forEach((e,t)=>{let n=_+8+t*o+o*.5;e.length>1?g.push(`      <line x1="${(n-Math.min(10,o*.36)).toFixed(1)}" y1="${v+53}" x2="${(n+Math.min(10,o*.36)).toFixed(1)}" y2="${v+53}" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>`):g.push(`      <circle cx="${n.toFixed(1)}" cy="${v+53}" r="3.4" fill="#0284c7"/>`)}),_+=n+12}let y=F[e%F.length];d.push(`  <g id="book-page-${e}" display="${e===0?`inline`:`none`}">
    <rect x="44" y="64" width="712" height="142" rx="14" fill="#f8fafc" stroke="${y}" stroke-width="2.2"/>
    <circle cx="122" cy="135" r="44" fill="${y}" fill-opacity="0.18"/>
    <text x="122" y="152" text-anchor="middle" font-size="48">${L(t.emoji||`📖`)}</text>
    <text x="190" y="112" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#0369a1" letter-spacing="0.6">${L((t.heading||`PAGE ${e+1}`).toUpperCase())}</text>
    <text x="190" y="144" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="800" fill="#0f172a">${L(t.text.slice(0,48))}</text>
    <text x="190" y="170" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#475569">Focus: ${L(i)} • Tap any word tile below to hear &amp; blend its sounds</text>
    <g>
${h.join(`
`)}
    </g>
    <g id="sb-page-${e}" opacity="1" pointer-events="none">
${g.join(`
`)}
    </g>
  </g>`)}return{id:t,title:n,stage:r,kind:`storybook`,astText:`;; ${R(n)} — Generated Zero-JS Decodable Phonics Storybook
(:scene :id "${R(t)}"
  :title "${R(n)}"
  :stage "${R(r)}"
  :type "Slide"
  :duration ${o*4}

  (:use-skill "storybook-reader" :pages ${o})

  (:vars
    (:var :name "page" :val 0 :min 0 :max ${o-1} :step 1 :label "Story Page")
    (:var :name "showButtons" :val true :label "Show Sound Buttons")
    (:var :name "activeWord" :val "Tap any word above to see & hear its sounds" :label "Selected Word Helper")
    (:var :name "activePhonemes" :val "" :label "Selected Word Phonemes"))

  (:computed
    (:name "pageText" :expr "${s}"))

  (:subtitles
${l.join(`
`)})

  (:keyframes
${u.join(`
`)})

  (:bindings
${c.join(`
`)}
    (:target "#book-page-num"     :text "(concat 'Page ' (+ (round page) 1) ' of ${o}')")
    (:target "#decoder-hint-txt"  :text "(str activeWord)")
    (:target "#btn-toggle-sb-txt" :text "(if showButtons '● Sound Buttons: ON' '○ Sound Buttons: OFF')"))
)
`,svgText:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${L(n)}">
  <rect x="0" y="0" width="800" height="480" fill="#f1f5f9"/>
  <rect x="0" y="0" width="800" height="50" fill="#0f172a"/>
  <text x="20" y="24" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="900" fill="#ffffff">${L(n)}</text>
  <text x="20" y="40" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="700" fill="#94a3b8">${L(r)} • ${L(i)}</text>
  <text id="book-page-num" x="780" y="31" text-anchor="end" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#38bdf8">Page 1 of ${o}</text>

${d.join(`
`)}

  <!-- Decoder Helper Bar -->
  <rect x="44" y="376" width="712" height="36" rx="9" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.4"/>
  <text id="decoder-hint-txt" x="60" y="399" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="800" fill="#075985">Tap any word above to see &amp; hear its sounds</text>
  <g id="btn-sound-out" role="button" tabindex="0" style="cursor:pointer">
    <rect x="634" y="381" width="114" height="26" rx="6" fill="#0284c7"/>
    <text x="691" y="398" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Sound Out</text>
  </g>

  <!-- Navigation & Controls Footer -->
  <g id="btn-prev-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="44" y="426" width="106" height="34" rx="8" fill="#1e293b"/>
    <text x="97" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">◀ Prev</text>
  </g>
  <g id="btn-read-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="160" y="426" width="126" height="34" rx="8" fill="#059669"/>
    <text x="223" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read Page</text>
  </g>
${f.join(`
`)}
  <g id="btn-toggle-sb" role="button" tabindex="0" style="cursor:pointer">
    <rect x="502" y="426" width="144" height="34" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="1.4"/>
    <text id="btn-toggle-sb-txt" x="574" y="447" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="800" fill="#0f172a" pointer-events="none">● Sound Buttons: ON</text>
  </g>
  <g id="btn-next-page" role="button" tabindex="0" style="cursor:pointer">
    <rect x="656" y="426" width="100" height="34" rx="8" fill="#0284c7"/>
    <text x="706" y="448" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="800" fill="#ffffff" pointer-events="none">Next ▶</text>
  </g>
</svg>
`,stats:`${o} interactive pages • clickable phonics sound buttons`}}function se(e){return e.kind===`crossword`?ie(e):e.kind===`storybook`?V(e):ae(e)}var ce={type:`object`,properties:{title:{type:`string`},words:{type:`array`,minItems:5,maxItems:8,items:{type:`object`,properties:{word:{type:`string`},clue:{type:`string`}},required:[`word`,`clue`]}}},required:[`title`,`words`]},le={type:`object`,properties:{title:{type:`string`},subtitle:{type:`string`},buckets:{type:`array`,minItems:2,maxItems:3,items:{type:`object`,properties:{label:{type:`string`},items:{type:`array`,minItems:2,maxItems:4,items:{type:`string`}}},required:[`label`,`items`]}}},required:[`title`,`buckets`]},ue={type:`object`,properties:{title:{type:`string`},subtitle:{type:`string`},steps:{type:`array`,minItems:4,maxItems:6,items:{type:`object`,properties:{label:{type:`string`},hint:{type:`string`}},required:[`label`]}}},required:[`title`,`steps`]},de={type:`object`,properties:{title:{type:`string`},focusSound:{type:`string`},pages:{type:`array`,minItems:4,maxItems:5,items:{type:`object`,properties:{heading:{type:`string`},text:{type:`string`},emoji:{type:`string`}},required:[`text`]}}},required:[`title`,`pages`]};function fe(e){let t=String(e||``).replace(/^```(?:json)?\s*/im,``).replace(/\s*```\s*$/im,``).trim();try{return JSON.parse(t)}catch{let e=t.indexOf(`{`);if(e<0)return null;let n=0,r=!1,i=!1;for(let a=e;a<t.length;a++){let o=t[a];if(i)i=!1;else if(o===`\\`&&r)i=!0;else if(o===`"`)r=!r;else if(!r){if(o===`{`)n++;else if(o===`}`&&(n--,n===0))try{return JSON.parse(t.slice(e,a+1))}catch{return null}}}return null}}function H(e,t=40){return ee(String(e||``)).replace(/[\r\n\t]+/g,` `).replace(/\s+/g,` `).trim().slice(0,t)}function U(e,t,n){if(!e||!Array.isArray(e.words))return null;let r=new Set,i=[];for(let t of e.words){let e=String(t?.word||``).toUpperCase().replace(/[^A-Z]/g,``),n=H(t?.clue||``,90);if(!(e.length<3||e.length>12||!n||r.has(e))&&(r.add(e),i.push({word:e,clue:n}),i.length>=8))break}if(i.length<3)return null;let a=H(e.title||`${t} Crossword`,52);return{kind:`crossword`,id:I(a,`xword`),title:a,stage:n,words:i}}function W(e,t,n){if(!e||!Array.isArray(e.buckets))return null;let r=[],i=[],a=[`#38bdf8`,`#10b981`,`#a78bfa`];if(e.buckets.slice(0,3).forEach((e,t)=>{let n=H(e?.label||`Group ${t+1}`,26),o=`g${t+1}`,s=Array.isArray(e?.items)?e.items:[],c=[];for(let e of s){let n=H(typeof e==`string`?e:e?.label||``,24);if(n&&!c.includes(n.toLowerCase())&&(c.push(n.toLowerCase()),i.push({label:n,group:o,color:a[t%a.length]}),c.length>=4))break}c.length>0&&r.push({id:`zone-${o}`,label:n,accept:o,color:a[t%a.length]})}),r.length<2||i.length<4)return null;let o=H(e.title||`${t} Sorting Lab`,52),s=H(e.subtitle||`Drag each tile into the matching category bucket`,76);return{kind:`drag-bucket`,id:I(o,`sort`),title:o,stage:n,subtitle:s,zones:r,items:i.slice(0,10)}}function pe(e,t,n){if(!e||!Array.isArray(e.steps))return null;let r=[],i=[],a=[`#38bdf8`,`#22d3ee`,`#10b981`,`#a78bfa`,`#fb923c`,`#f472b6`];if(e.steps.slice(0,6).forEach((e,t)=>{let n=H(typeof e==`string`?e:e?.label||``,26);if(!n)return;let o=H(typeof e==`object`&&e?.hint||``,60),s=`step-${t+1}`,c=a[t%a.length];r.push({id:`slot-${t+1}`,label:`Step ${t+1}`,accept:s,hint:o||`Place step ${t+1} in sequence`,color:c}),i.push({label:n,group:s,hint:o||`${n} belongs at step ${t+1}`,color:c})}),r.length<3)return null;let o=H(e.title||`${t} Sequence Lab`,52),s=H(e.subtitle||`Drag the tiles into the exact chronological or logical order`,76);return{kind:`drag-order`,id:I(o,`order`),title:o,stage:n,subtitle:s,zones:r,items:i}}function me(e,t,n){if(!e||!Array.isArray(e.pages))return null;let r=[],i=[`📖`,`🌟`,`🔎`,`🌿`,`🎉`];if(e.pages.slice(0,5).forEach((e,t)=>{let n=H(typeof e==`string`?e:e?.text||``,120);n&&r.push({heading:H(e?.heading||`Page ${t+1}`,26),text:n,emoji:H(e?.emoji||i[t%i.length],4)})}),r.length<2)return null;let a=H(e.title||`${t} Reader`,48);return{kind:`storybook`,id:I(a,`reader`),title:a,stage:n,focusSound:H(e.focusSound||`Phonics Focus`,28),pages:r}}function he(e,t,n,r){let i=String(r||``).split(/\r?\n/).map(e=>e.trim()).filter(Boolean);if(i.length===0)return null;let a=H(t||`Custom Classroom Lesson`,50);if(e===`crossword`){let e=[],t=new Set;for(let n of i){let r=n.match(/^([A-Za-z][A-Za-z\s-]{1,16})\s*[:\-–|]\s*(.+)$/),i=r?r[1]:n.split(/\s+/)[0],o=r?r[2]:`Key term from ${a}`,s=i.toUpperCase().replace(/[^A-Z]/g,``);if(s.length>=2&&s.length<=12&&!t.has(s)&&(t.add(s),e.push({word:s,clue:H(o,90)})),e.length>=8)break}return e.length>=2?{kind:`crossword`,id:I(a,`xword`),title:`${a} Crossword`,stage:n,words:e}:null}if(e===`drag-bucket`){let e=[];for(let t of i){let n=t.indexOf(`:`);if(n<=0)continue;let r=H(t.slice(0,n),26),i=t.slice(n+1).split(/[,;|]/).map(e=>H(e,24)).filter(Boolean);if(r&&i.length>0&&e.push({label:r,items:i}),e.length>=3)break}return e.length>=2?W({title:`${a} Sort`,buckets:e},a,n):null}if(e===`drag-order`){let e=i.slice(0,6).map(e=>{let t=e.replace(/^\d+[\).\s-]+/,``).trim(),[n,r]=t.split(/\s*[:\-–|]\s*/);return{label:H(n||t,26),hint:H(r||``,60)}}).filter(e=>e.label.length>0);return e.length>=2?pe({title:`${a} Sequence`,steps:e},a,n):null}let o=[`📖`,`✨`,`🌱`,`🔎`,`🎉`],s=i.slice(0,5).map((e,t)=>{let n=e.replace(/^(?:page\s*\d+[:.\s-]*|\d+[\).\s-]+)/i,``).trim();return{heading:`Page ${t+1}`,text:H(n,120),emoji:o[t%o.length]}});return s.length>=1?{kind:`storybook`,id:I(a,`reader`),title:a,stage:n,focusSound:`Teacher Reader`,pages:s}:null}var ge=[{keywords:[`tudor`,`henry`,`elizabeth`,`history`,`monarch`,`king`,`queen`,`armada`],spec:{title:`The Tudors Crossword`,words:[{word:`TUDOR`,clue:`Royal dynasty that ruled England from 1485 to 1603`},{word:`ARMADA`,clue:`Spanish fleet defeated by England in 1588`},{word:`CROWN`,clue:`Golden symbol worn by a king or queen`},{word:`TOWER`,clue:`London fortress where royal prisoners were held`},{word:`ROSE`,clue:`Red and white flower emblem of the Tudor family`},{word:`HENRY`,clue:`Tudor king famous for having six wives`}]}},{keywords:[`space`,`planet`,`solar`,`orbit`,`moon`,`star`,`gravity`,`astronomy`],spec:{title:`Solar System Crossword`,words:[{word:`PLANET`,clue:`Large body that orbits a star such as the Sun`},{word:`ORBIT`,clue:`Curved path a moon or planet follows in space`},{word:`SATURN`,clue:`Gas giant famous for its bright icy rings`},{word:`COMET`,clue:`Icy space traveller that grows a glowing tail near the Sun`},{word:`STAR`,clue:`Giant burning ball of gas like our Sun`},{word:`MARS`,clue:`Dusty red planet fourth from the Sun`}]}},{keywords:[`water`,`river`,`rain`,`weather`,`geography`,`climate`,`ocean`,`cloud`],spec:{title:`Water Cycle & Rivers Crossword`,words:[{word:`RIVER`,clue:`Flowing channel of fresh water heading to the sea`},{word:`VAPOUR`,clue:`Invisible water gas rising into the warm air`},{word:`CLOUD`,clue:`Cluster of tiny cooled water droplets in the sky`},{word:`DELTA`,clue:`Fan-shaped landform where a river meets the ocean`},{word:`RAIN`,clue:`Liquid water falling back to Earth from clouds`},{word:`EROSION`,clue:`Gradual wearing away of rock and soil by water`}]}},{keywords:[`math`,`maths`,`fraction`,`geometry`,`angle`,`shape`,`algebra`,`number`],spec:{title:`Maths & Geometry Crossword`,words:[{word:`ANGLE`,clue:`Amount of turn measured in degrees between two lines`},{word:`PRIME`,clue:`Whole number greater than 1 with exactly two factors`},{word:`RATIO`,clue:`Comparison showing how much of one quantity to another`},{word:`AREA`,clue:`Amount of flat surface enclosed inside a 2D shape`},{word:`MEDIAN`,clue:`Middle value when data is arranged in order`},{word:`CHORD`,clue:`Straight line segment joining two points on a circle`}]}},{keywords:[`re`,`religion`,`catholic`,`mass`,`sacrament`,`bible`,`faith`,`church`,`gospel`],spec:{title:`Catholic Faith & Liturgy Crossword`,words:[{word:`GOSPEL`,clue:`Good News of Jesus Christ proclaimed at Mass`},{word:`ALTAR`,clue:`Sacred table at the heart of the sanctuary`},{word:`GRACE`,clue:`Free gift of God’s life and love in our souls`},{word:`PSALM`,clue:`Sacred song of praise from the Old Testament`},{word:`ADVENT`,clue:`Four-week season preparing for the birth of Christ`},{word:`AMEN`,clue:`Hebrew word meaning truly or so be it`}]}},{keywords:[`grammar`,`english`,`verb`,`noun`,`poetry`,`shakespeare`,`writing`,`literacy`],spec:{title:`English Grammar & Poetry Crossword`,words:[{word:`SIMILE`,clue:`Comparison using the words like or as`},{word:`VERB`,clue:`Action or state-of-being word in a sentence`},{word:`STANZA`,clue:`Grouped block of lines forming a verse in a poem`},{word:`NOUN`,clue:`Naming word for a person, place, thing, or idea`},{word:`SONNET`,clue:`Classic fourteen-line poem used by Shakespeare`},{word:`ADVERB`,clue:`Word that describes how, when, or where a verb happens`}]}},{keywords:[`french`,`spanish`,`language`,`mfl`,`vocab`,`hola`,`bonjour`],spec:{title:`French Vocabulary Crossword`,words:[{word:`MERCI`,clue:`Polite French word meaning thank you`},{word:`ECOLE`,clue:`French word for school`},{word:`LIVRE`,clue:`French word for a book you read`},{word:`SOLEIL`,clue:`Bright yellow star in the sky — the sun in French`},{word:`CHAT`,clue:`Purring household pet — cat in French`},{word:`PAIN`,clue:`Freshly baked bread in French`}]}},{keywords:[`science`,`biology`,`chemistry`,`physics`,`cell`,`atom`,`plant`,`force`,`energy`],spec:{title:`Core Science Vocabulary Crossword`,words:[{word:`ENERGY`,clue:`Capacity to do work or cause physical change`},{word:`PROTON`,clue:`Positively charged particle inside an atomic nucleus`},{word:`OSMOSIS`,clue:`Movement of water across a partially permeable membrane`},{word:`FORCE`,clue:`Push or pull measured in newtons`},{word:`ATOM`,clue:`Smallest unit of an element that keeps its properties`},{word:`CELL`,clue:`Basic living building block of all organisms`}]}}],_e=[{keywords:[`matter`,`solid`,`liquid`,`gas`,`state`,`chemistry`,`particle`],spec:{title:`States of Matter Sort`,subtitle:`Sort each material into Solid, Liquid, or Gas`,zones:[{id:`z-solid`,label:`Solid`,accept:`solid`,color:`#38bdf8`},{id:`z-liquid`,label:`Liquid`,accept:`liquid`,color:`#10b981`},{id:`z-gas`,label:`Gas`,accept:`gas`,color:`#a78bfa`}],items:[{label:`Ice Cube`,group:`solid`,color:`#38bdf8`},{label:`Iron Nail`,group:`solid`,color:`#38bdf8`},{label:`Granite Rock`,group:`solid`,color:`#38bdf8`},{label:`Rainwater`,group:`liquid`,color:`#10b981`},{label:`Olive Oil`,group:`liquid`,color:`#10b981`},{label:`Milk`,group:`liquid`,color:`#10b981`},{label:`Oxygen`,group:`gas`,color:`#a78bfa`},{label:`Steam`,group:`gas`,color:`#a78bfa`},{label:`Helium`,group:`gas`,color:`#a78bfa`}]}},{keywords:[`energy`,`renewable`,`fossil`,`solar`,`wind`,`climate`,`physics`,`geography`],spec:{title:`Renewable vs Non-Renewable Energy`,subtitle:`Sort each energy source into the correct sustainability bucket`,zones:[{id:`z-ren`,label:`Renewable`,accept:`ren`,color:`#10b981`},{id:`z-non`,label:`Non-Renewable`,accept:`non`,color:`#fb923c`}],items:[{label:`Solar Panels`,group:`ren`,color:`#10b981`},{label:`Wind Turbine`,group:`ren`,color:`#10b981`},{label:`Hydroelectric`,group:`ren`,color:`#10b981`},{label:`Geothermal`,group:`ren`,color:`#10b981`},{label:`Coal Seam`,group:`non`,color:`#fb923c`},{label:`Crude Oil`,group:`non`,color:`#fb923c`},{label:`Natural Gas`,group:`non`,color:`#fb923c`},{label:`Uranium Ore`,group:`non`,color:`#fb923c`}]}},{keywords:[`grammar`,`noun`,`verb`,`adjective`,`english`,`word`,`class`,`literacy`],spec:{title:`Word Classes Sorting Lab`,subtitle:`Sort each word into Noun, Verb, or Adjective`,zones:[{id:`z-noun`,label:`Noun`,accept:`noun`,color:`#38bdf8`},{id:`z-verb`,label:`Verb`,accept:`verb`,color:`#10b981`},{id:`z-adj`,label:`Adjective`,accept:`adj`,color:`#a78bfa`}],items:[{label:`Cathedral`,group:`noun`,color:`#38bdf8`},{label:`Compass`,group:`noun`,color:`#38bdf8`},{label:`Volcano`,group:`noun`,color:`#38bdf8`},{label:`Sprint`,group:`verb`,color:`#10b981`},{label:`Discover`,group:`verb`,color:`#10b981`},{label:`Whisper`,group:`verb`,color:`#10b981`},{label:`Brilliant`,group:`adj`,color:`#a78bfa`},{label:`Ancient`,group:`adj`,color:`#a78bfa`},{label:`Gentle`,group:`adj`,color:`#a78bfa`}]}},{keywords:[`conductor`,`insulator`,`circuit`,`electric`,`metal`,`wire`],spec:{title:`Electrical Conductors & Insulators`,subtitle:`Sort each everyday material by whether it conducts electricity`,zones:[{id:`z-cond`,label:`Conductors`,accept:`cond`,color:`#38bdf8`},{id:`z-ins`,label:`Insulators`,accept:`ins`,color:`#f472b6`}],items:[{label:`Copper Wire`,group:`cond`,color:`#38bdf8`},{label:`Silver Coin`,group:`cond`,color:`#38bdf8`},{label:`Aluminium Foil`,group:`cond`,color:`#38bdf8`},{label:`Graphite Rod`,group:`cond`,color:`#38bdf8`},{label:`Rubber Glove`,group:`ins`,color:`#f472b6`},{label:`Glass Jar`,group:`ins`,color:`#f472b6`},{label:`Dry Wood`,group:`ins`,color:`#f472b6`},{label:`Plastic Ruler`,group:`ins`,color:`#f472b6`}]}},{keywords:[`sacrament`,`re`,`catholic`,`church`,`initiation`,`healing`,`service`],spec:{title:`The Seven Sacraments Sort`,subtitle:`Group the Sacraments into Initiation, Healing, or Service`,zones:[{id:`z-init`,label:`Initiation`,accept:`init`,color:`#38bdf8`},{id:`z-heal`,label:`Healing`,accept:`heal`,color:`#10b981`},{id:`z-serv`,label:`Service`,accept:`serv`,color:`#a78bfa`}],items:[{label:`Baptism`,group:`init`,color:`#38bdf8`},{label:`Confirmation`,group:`init`,color:`#38bdf8`},{label:`Eucharist`,group:`init`,color:`#38bdf8`},{label:`Reconciliation`,group:`heal`,color:`#10b981`},{label:`Anointing Sick`,group:`heal`,color:`#10b981`},{label:`Holy Orders`,group:`serv`,color:`#a78bfa`},{label:`Matrimony`,group:`serv`,color:`#a78bfa`}]}},{keywords:[`animal`,`vertebrate`,`mammal`,`reptile`,`bird`,`biology`,`living`,`cell`],spec:{title:`Vertebrate Classes Sort`,subtitle:`Sort each animal into Mammal, Bird, or Reptile`,zones:[{id:`z-mam`,label:`Mammals`,accept:`mam`,color:`#38bdf8`},{id:`z-bird`,label:`Birds`,accept:`bird`,color:`#10b981`},{id:`z-rep`,label:`Reptiles`,accept:`rep`,color:`#fb923c`}],items:[{label:`Dolphin`,group:`mam`,color:`#38bdf8`},{label:`Hedgehog`,group:`mam`,color:`#38bdf8`},{label:`Bat`,group:`mam`,color:`#38bdf8`},{label:`Kingfisher`,group:`bird`,color:`#10b981`},{label:`Penguin`,group:`bird`,color:`#10b981`},{label:`Barn Owl`,group:`bird`,color:`#10b981`},{label:`Chameleon`,group:`rep`,color:`#fb923c`},{label:`Sea Turtle`,group:`rep`,color:`#fb923c`},{label:`Adder Snake`,group:`rep`,color:`#fb923c`}]}}],ve=[{keywords:[`water`,`cycle`,`rain`,`evaporation`,`geography`,`cloud`],spec:{title:`Order the Water Cycle`,subtitle:`Place the four stages of the water cycle in exact order`,zones:[{id:`slot-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`slot-2`,label:`Step 2`,accept:`s2`,color:`#22d3ee`},{id:`slot-3`,label:`Step 3`,accept:`s3`,color:`#10b981`},{id:`slot-4`,label:`Step 4`,accept:`s4`,color:`#a78bfa`}],items:[{label:`Evaporation`,group:`s1`,hint:`Sun warms ocean water into rising vapour`,color:`#38bdf8`},{label:`Condensation`,group:`s2`,hint:`Cooling vapour forms clouds high in the sky`,color:`#22d3ee`},{label:`Precipitation`,group:`s3`,hint:`Heavy droplets fall as rain, hail, or snow`,color:`#10b981`},{label:`Collection`,group:`s4`,hint:`Rivers return water back to lakes and seas`,color:`#a78bfa`}]}},{keywords:[`tudor`,`monarch`,`history`,`king`,`queen`,`henry`,`timeline`],spec:{title:`Tudor Monarchs Timeline`,subtitle:`Arrange the five Tudor monarchs from 1485 to 1603`,zones:[{id:`slot-1`,label:`1485`,accept:`s1`,color:`#38bdf8`},{id:`slot-2`,label:`1509`,accept:`s2`,color:`#22d3ee`},{id:`slot-3`,label:`1547`,accept:`s3`,color:`#10b981`},{id:`slot-4`,label:`1553`,accept:`s4`,color:`#a78bfa`},{id:`slot-5`,label:`1558`,accept:`s5`,color:`#fb923c`}],items:[{label:`Henry VII`,group:`s1`,hint:`Won the Battle of Bosworth in 1485`,color:`#38bdf8`},{label:`Henry VIII`,group:`s2`,hint:`Crowned in 1509; famous for six wives`,color:`#22d3ee`},{label:`Edward VI`,group:`s3`,hint:`Became boy king at age nine in 1547`,color:`#10b981`},{label:`Mary I`,group:`s4`,hint:`First crowned queen regnant in 1553`,color:`#a78bfa`},{label:`Elizabeth I`,group:`s5`,hint:`Ruled during the Golden Age from 1558`,color:`#fb923c`}]}},{keywords:[`digest`,`digestion`,`food`,`stomach`,`biology`,`body`,`human`],spec:{title:`Journey Through Digestion`,subtitle:`Order the organs food travels through during digestion`,zones:[{id:`slot-1`,label:`Start`,accept:`s1`,color:`#38bdf8`},{id:`slot-2`,label:`Step 2`,accept:`s2`,color:`#22d3ee`},{id:`slot-3`,label:`Step 3`,accept:`s3`,color:`#10b981`},{id:`slot-4`,label:`Step 4`,accept:`s4`,color:`#a78bfa`},{id:`slot-5`,label:`Finish`,accept:`s5`,color:`#fb923c`}],items:[{label:`Mouth`,group:`s1`,hint:`Teeth chew food and saliva begins starch digestion`,color:`#38bdf8`},{label:`Oesophagus`,group:`s2`,hint:`Muscular tube pushes food down by peristalsis`,color:`#22d3ee`},{label:`Stomach`,group:`s3`,hint:`Acid and enzymes churn food into liquid chyme`,color:`#10b981`},{label:`Small Intestine`,group:`s4`,hint:`Villi absorb nutrients into the bloodstream`,color:`#a78bfa`},{label:`Large Intestine`,group:`s5`,hint:`Absorbs remaining water before waste leaves`,color:`#fb923c`}]}},{keywords:[`mass`,`liturgy`,`re`,`catholic`,`eucharist`,`church`],spec:{title:`Order of the Mass`,subtitle:`Arrange the four main parts of the Catholic Mass in order`,zones:[{id:`slot-1`,label:`Part 1`,accept:`s1`,color:`#38bdf8`},{id:`slot-2`,label:`Part 2`,accept:`s2`,color:`#10b981`},{id:`slot-3`,label:`Part 3`,accept:`s3`,color:`#a78bfa`},{id:`slot-4`,label:`Part 4`,accept:`s4`,color:`#fb923c`}],items:[{label:`Introductory Rites`,group:`s1`,hint:`Gathering, Sign of the Cross, and Gloria`,color:`#38bdf8`},{label:`Liturgy of the Word`,group:`s2`,hint:`Scripture readings, Psalm, Gospel, and Creed`,color:`#10b981`},{label:`Liturgy of Eucharist`,group:`s3`,hint:`Offertory, Consecration, and Holy Communion`,color:`#a78bfa`},{label:`Concluding Rites`,group:`s4`,hint:`Final Blessing and dismissal to serve in peace`,color:`#fb923c`}]}},{keywords:[`scientific`,`method`,`experiment`,`science`,`hypothesis`,`plant`,`life`],spec:{title:`The Scientific Method`,subtitle:`Place the five steps of a fair scientific investigation in order`,zones:[{id:`slot-1`,label:`Step 1`,accept:`s1`,color:`#38bdf8`},{id:`slot-2`,label:`Step 2`,accept:`s2`,color:`#22d3ee`},{id:`slot-3`,label:`Step 3`,accept:`s3`,color:`#10b981`},{id:`slot-4`,label:`Step 4`,accept:`s4`,color:`#a78bfa`},{id:`slot-5`,label:`Step 5`,accept:`s5`,color:`#fb923c`}],items:[{label:`Ask a Question`,group:`s1`,hint:`Observe the world and define what to test`,color:`#38bdf8`},{label:`Form Hypothesis`,group:`s2`,hint:`Make a testable scientific prediction`,color:`#22d3ee`},{label:`Run Fair Test`,group:`s3`,hint:`Change one variable and control all others`,color:`#10b981`},{label:`Analyse Results`,group:`s4`,hint:`Check measurements, averages, and graphs`,color:`#a78bfa`},{label:`Draw Conclusion`,group:`s5`,hint:`Explain whether evidence supports your prediction`,color:`#fb923c`}]}}],ye=[{keywords:[`space`,`moon`,`star`,`rocket`,`planet`,`night`],spec:{title:`Moon Trip in a Zoom Ship`,focusSound:`oo / ar Digraphs`,pages:[{heading:`Ready to Zoom`,emoji:`🚀`,text:`Sam got in the big red ship to zoom up to the moon.`},{heading:`Up Past the Stars`,emoji:`✨`,text:`The ship went far up into the dark night sky.`},{heading:`Soft Moon Dust`,emoji:`🌕`,text:`Sam put on his moon boots and stepped on soft grey dust.`},{heading:`A Bright Star`,emoji:`🔭`,text:`He saw a sharp bright star spark in the deep dark sky.`},{heading:`Back Home Soon`,emoji:`🏡`,text:`Soon Sam zoomed back home to tell his mum all he saw.`}]}},{keywords:[`garden`,`seed`,`plant`,`rain`,`sun`,`tree`,`bee`,`nature`,`spring`],spec:{title:`The Green Seed in the Rain`,focusSound:`ee / ai Digraphs`,pages:[{heading:`A Tiny Seed`,emoji:`🌱`,text:`Pip dug a deep spot in the damp soil for a tiny seed.`},{heading:`Soft Spring Rain`,emoji:`🌧️`,text:`Cool rain fell from a grey cloud and gave the seed a drink.`},{heading:`Warm Sunbeams`,emoji:`☀️`,text:`Bright sunbeams warmed the soil and a green shoot popped up.`},{heading:`A Busy Bee`,emoji:`🐝`,text:`Soon a sweet yellow bloom opened and a bee came to feed.`},{heading:`Tall and Strong`,emoji:`🌻`,text:`Pip smiled to see the tall green plant sway in the breeze.`}]}},{keywords:[`kind`,`friend`,`help`,`faith`,`share`,`virtue`,`school`,`re`],spec:{title:`Ben Shares His Red Coat`,focusSound:`sh / ch / oa Digraphs`,pages:[{heading:`A Chilly Walk`,emoji:`🌬️`,text:`Ben walked down the chill lane in his thick red coat.`},{heading:`A Sad Friend`,emoji:`🧒`,text:`He saw Max shiver on a bench by the oak tree.`},{heading:`Kind Hands`,emoji:`🤝`,text:`Ben ran up and gave Max his warm wool scarf to share.`},{heading:`Warm Tea Together`,emoji:`☕`,text:`They walked back to school and sat by the bright hall.`},{heading:`A Happy Heart`,emoji:`💛`,text:`Small acts of kindness make each day shine bright.`}]}},{keywords:[`cat`,`dog`,`fox`,`fish`,`ship`,`phonics`,`cvc`,`pet`,`animal`],spec:{title:`Chip the Pup at the Beach`,focusSound:`ch / sh / ea Digraphs`,pages:[{heading:`Off to the Sea`,emoji:`🐕`,text:`Chip the pup ran fast down the soft sand to the sea.`},{heading:`A Big Shell`,emoji:`🐚`,text:`He dug by a rock and found a pink shell with a shine.`},{heading:`Splash in Waves`,emoji:`🌊`,text:`A cool wave came in with a loud splash on his paws.`},{heading:`Lunch on a Rug`,emoji:`🧺`,text:`Chip sat on a clean rug and munched a crisp dog treat.`},{heading:`Nap Time`,emoji:`🌅`,text:`At dusk Chip curled up and had a sweet dream of the beach.`}]}}];function be(e,t){let n=0;for(let r of t)e.includes(r)&&(n+=r.length>=5?3:2);return n}function xe(e,t,n){let r=H(t||`Classroom Lesson`,46),i=r.toLowerCase();if(e===`crossword`){let e=null,t=0;for(let n of ge){let r=be(i,n.keywords);r>t&&(t=r,e=n)}let a=e||ge[ge.length-1],o=t>0?a.spec.title:`${r} Crossword`;return{matchedBank:t>0,spec:{kind:`crossword`,id:I(o,`xword`),title:o,stage:n,words:a.spec.words.map(e=>({...e}))}}}if(e===`drag-bucket`){let e=null,t=0;for(let n of _e){let r=be(i,n.keywords);r>t&&(t=r,e=n)}let a=e||_e[0],o=t>0?a.spec.title:`${r} Sorting Lab`;return{matchedBank:t>0,spec:{kind:`drag-bucket`,id:I(o,`sort`),title:o,stage:n,subtitle:a.spec.subtitle,zones:a.spec.zones.map(e=>({...e})),items:a.spec.items.map(e=>({...e}))}}}if(e===`drag-order`){let e=null,t=0;for(let n of ve){let r=be(i,n.keywords);r>t&&(t=r,e=n)}let a=e||ve[0],o=t>0?a.spec.title:`${r} Sequence Lab`;return{matchedBank:t>0,spec:{kind:`drag-order`,id:I(o,`order`),title:o,stage:n,subtitle:a.spec.subtitle,zones:a.spec.zones.map(e=>({...e})),items:a.spec.items.map(e=>({...e}))}}}let a=null,o=0;for(let e of ye){let t=be(i,e.keywords);t>o&&(o=t,a=e)}let s=a||ye[1],c=o>0?s.spec.title:`${r} Reader`;return{matchedBank:o>0,spec:{kind:`storybook`,id:I(c,`reader`),title:c,stage:n,focusSound:s.spec.focusSound,pages:s.spec.pages.map(e=>({...e}))}}}function G(e,t,n){return e===`crossword`?{schema:ce,prompt:`Create a classroom crossword JSON for topic "${t}" at level "${n}". Provide 6 single-word uppercase English answers (4 to 9 letters each, letters A-Z only, sharing common vowels so they interlock) and clear, concise clues under 75 characters. Output ONLY valid JSON.`}:e===`drag-bucket`?{schema:le,prompt:`Create a drag-and-drop category sorting game JSON for topic "${t}" at level "${n}". Provide 2 or 3 clear category buckets, each with 3 short distinct items (1 to 3 words each). Output ONLY valid JSON.`}:e===`drag-order`?{schema:ue,prompt:`Create a drag-and-drop sequencing puzzle JSON for topic "${t}" at level "${n}". Provide 4 or 5 chronological or logical steps in exact order, each with a short label (2 to 4 words) and a 1-sentence hint. Output ONLY valid JSON.`}:{schema:de,prompt:`Create a 5-page children's decodable phonics storybook JSON about "${t}" for "${n}". Each page must have a short heading, one simple decodable sentence (7 to 13 words, age-appropriate), and one relevant emoji. Output ONLY valid JSON.`}}async function Se(e){let t=typeof performance<`u`?performance.now():Date.now(),n=H(e.topic||`Science Vocabulary`,80),r=H(e.stage||`KS2 / KS3`,32);if(!k(`${n} ${e.customLines||``}`).isSafe){let n=xe(e.kind,`Core Science`,r),i=se(n.spec);return{spec:n.spec,compiled:i,engineUsed:`eco-offline-bank`,elapsedMs:Math.max(1,Math.round((typeof performance<`u`?performance.now():Date.now())-t)),note:`Adjusted topic to a school-safe curriculum preset.`}}if(e.customLines&&e.customLines.trim().length>0){let i=he(e.kind,n,r,e.customLines);if(i)return{spec:i,compiled:se(i),engineUsed:`teacher-custom-list`,elapsedMs:Math.max(1,Math.round((typeof performance<`u`?performance.now():Date.now())-t)),note:`Compiled directly from your pasted teacher list into a zero-JS .ast + .svg Duo.`}}if(!e.preferEco&&S())try{A().lastCheckedAt===null&&await E();let i=O.getActiveEngineType();if(i===`chrome-builtin-nano`||i===`webgpu-webllm`){let{prompt:a,schema:o}=G(e.kind,n,r),s=fe(await O.promptText({prompt:a,systemPrompt:`${D}\nYou are a UK qualified curriculum author. Respond ONLY with strict JSON matching the requested schema.`,temperature:.3,timeoutMs:14e3,responseConstraint:o,omitResponseConstraintInput:!0})),c=null;if(c=e.kind===`crossword`?U(s,n,r):e.kind===`drag-bucket`?W(s,n,r):e.kind===`drag-order`?pe(s,n,r):me(s,n,r),c){let e=se(c),n=Math.max(1,Math.round((typeof performance<`u`?performance.now():Date.now())-t));return{spec:c,compiled:e,engineUsed:i,elapsedMs:n,note:i===`chrome-builtin-nano`?`Generated privately on-device by Chrome Gemini Nano in ${n} ms and compiled into deterministic zero-JS AST.`:`Generated privately on-device by WebGPU WebLLM in ${n} ms and compiled into deterministic zero-JS AST.`}}}}catch(e){console.warn(`[NanoCartridgeGenerator] On-device LLM generation fell back to Eco Mode:`,e)}let{spec:i,matchedBank:a}=xe(e.kind,n,r),o=se(i),s=Math.max(1,Math.round((typeof performance<`u`?performance.now():Date.now())-t));return{spec:i,compiled:o,engineUsed:`eco-offline-bank`,elapsedMs:s,note:a?`Compiled instantly in 0-watt Eco Mode (${s} ms). Edit any text below or enable Gemini Nano for unlimited custom topics.`:`Loaded an editable Eco Mode starter template (${s} ms). Customize the items below, paste your own list, or enable on-device Gemini Nano.`}}var K=[{kind:`crossword`,icon:`🧩`,label:`Crossword Puzzle`,skill:`crossword-puzzle`,desc:`Auto-interlocking grid, Across & Down clues, keyboard/touch input, Hints & Reset.`,placeholderTopic:`e.g. The Tudors, Solar System, Water Cycle, Catholic Sacraments...`,customPlaceholder:`One WORD: clue per line (optional)
TUDOR: Royal dynasty from 1485 to 1603
ARMADA: Spanish fleet defeated in 1588
CROWN: Golden emblem worn by a monarch`,examples:[{label:`👑 The Tudors (KS2)`,topic:`The Tudors`,stage:`KS2 HISTORY`},{label:`🪐 Solar System (KS2)`,topic:`Solar System & Planets`,stage:`KS2 SCIENCE`},{label:`💧 Rivers & Water Cycle`,topic:`Rivers and the Water Cycle`,stage:`KS3 GEOGRAPHY`},{label:`✝️ Catholic Faith & Liturgy`,topic:`Catholic Faith and Liturgy`,stage:`KS2 / KS3 RE`},{label:`🇫🇷 French Vocabulary`,topic:`French Classroom Vocabulary`,stage:`KS3 FRENCH`}]},{kind:`drag-bucket`,icon:`🗂️`,label:`Category Sorting`,skill:`drag-match`,desc:`Drag-and-drop tiles into 2–3 category buckets with tap-to-place & instant feedback.`,placeholderTopic:`e.g. States of Matter, Renewable Energy, Parts of Speech, Vertebrates...`,customPlaceholder:`One Category: item 1, item 2, item 3 per line (optional)
Solid: Ice Cube, Iron Nail, Granite
Liquid: Rainwater, Olive Oil, Milk
Gas: Oxygen, Steam, Helium`,examples:[{label:`🧊 States of Matter`,topic:`States of Matter (Solid, Liquid, Gas)`,stage:`KS2 SCIENCE`},{label:`⚡ Renewable vs Fossil`,topic:`Renewable vs Non-Renewable Energy`,stage:`KS3 PHYSICS`},{label:`📝 Nouns, Verbs, Adjectives`,topic:`English Word Classes Grammar`,stage:`KS2 ENGLISH`},{label:`🔌 Conductors & Insulators`,topic:`Electrical Conductors and Insulators`,stage:`KS2 SCIENCE`},{label:`⛪ Seven Sacraments`,topic:`The Seven Sacraments`,stage:`KS3 RE`}]},{kind:`drag-order`,icon:`🔢`,label:`Step Sequencing`,skill:`drag-match`,desc:`Scrambled tiles students drag into exact chronological, biological, or logical order.`,placeholderTopic:`e.g. The Water Cycle, Tudor Monarchs Timeline, Digestion, Scientific Method...`,customPlaceholder:`One step per line in the correct order (optional)
1. Evaporation: Sun warms ocean water into vapour
2. Condensation: Cooling vapour forms clouds
3. Precipitation: Rain or snow falls back to Earth
4. Collection: Rivers carry water back to the sea`,examples:[{label:`🌧️ Order the Water Cycle`,topic:`The Water Cycle Stages`,stage:`KS2 GEOGRAPHY`},{label:`👑 Tudor Monarchs Timeline`,topic:`Tudor Monarchs Timeline`,stage:`KS2 HISTORY`},{label:`🫁 Journey of Digestion`,topic:`Human Digestion Journey`,stage:`KS3 BIOLOGY`},{label:`🔬 Scientific Method`,topic:`The Scientific Method`,stage:`KS3 SCIENCE`},{label:`⛪ Order of the Mass`,topic:`Order of the Catholic Mass`,stage:`KS2 / KS3 RE`}]},{kind:`storybook`,icon:`📖`,label:`Phonics Storybook`,skill:`storybook-reader`,desc:`Illustrated 5-page decodable book with clickable words, DfE sound buttons & TTS.`,placeholderTopic:`e.g. Moon Rocket Adventure, Green Seed in the Rain, Kind Friend Story...`,customPlaceholder:`One short decodable sentence per page (up to 5 lines, optional)
Sam got in the big red ship to zoom to the moon.
The ship went far up into the dark night sky.
Sam stepped out onto the soft grey moon dust.`,examples:[{label:`🚀 Moon Trip (oo / ar)`,topic:`Space Moon Rocket Adventure`,stage:`KS1 PHONICS`},{label:`🌱 Green Seed (ee / ai)`,topic:`Garden Seed in the Spring Rain`,stage:`KS1 PHONICS`},{label:`🤝 Kind Friend (sh / ch)`,topic:`Sharing and Kindness at School`,stage:`EYFS / KS1`},{label:`🐕 Pup at the Beach`,topic:`Chip the Pup at the Beach`,stage:`KS1 PHONICS`}]}];function q(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function Ce(e,t,n){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,a.style.display=`none`,document.body.appendChild(a),a.click(),setTimeout(()=>{URL.revokeObjectURL(i),a.remove()},500)}function we(e){return e.kind===`crossword`?e.words.map(e=>`${e.word}: ${e.clue}`).join(`
`):e.kind===`drag-bucket`?e.zones.map(t=>{let n=e.items.filter(e=>e.group===t.accept).map(e=>e.label).join(`, `);return`${t.label}: ${n}`}).join(`
`):e.kind===`drag-order`?e.items.map((e,t)=>`${t+1}. ${e.label}${e.hint?`: ${e.hint}`:``}`).join(`
`):e.kind===`storybook`?e.pages.map(e=>e.text).join(`
`):``}function Te(e){return e===`chrome-builtin-nano`?`⚡ Chrome Gemini Nano (On-Device)`:e===`webgpu-webllm`?`🧠 Local WebLLM (WebGPU)`:e===`teacher-custom-list`?`✍️ Teacher Custom List (0 ms)`:`🌿 Offline Eco Mode Bank (0 W)`}function Ee(){let t=e(),n=document.createElement(`div`),a=`crossword`,s=!1,c=null,l=null,u=!1,d=()=>K.find(e=>e.kind===a)||K[0];n.innerHTML=`
    <!-- Top On-Device AI / Eco Status Bar -->
    <div id="gen-nano-bar" style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:12px 16px; margin-bottom:1.25rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <span id="gen-nano-badge" style="font-size:0.78rem; font-weight:800; padding:4px 10px; border-radius:999px; background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0;">
          🌿 0-Watt Offline Eco Mode
        </span>
        <span id="gen-nano-desc" style="font-size:0.82rem; color:#475569;">
          100% private &amp; local. Zero cloud APIs — uses Chrome Gemini Nano (when enabled) or instant offline curriculum synthesis.
        </span>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; font-weight:700; color:#334155; cursor:pointer;">
          <input type="checkbox" id="gen-force-eco" />
          Force Eco Mode (0 W)
        </label>
        <button type="button" id="gen-enable-nano-btn" style="display:none; padding:6px 12px; border-radius:8px; border:1px solid #0284c7; background:#0284c7; color:#ffffff; font-weight:700; font-size:0.78rem; cursor:pointer;">
          ⚡ Enable On-Device Gemini Nano
        </button>
      </div>
    </div>

    <!-- Step 1: Reusable Skill Format Picker -->
    <section style="margin-bottom:1.25rem;">
      <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0369a1; margin-bottom:8px;">
        1. Choose an Engine Skill Cartridge Format
      </div>
      <div id="gen-format-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;"></div>
    </section>

    <!-- Step 2: Topic Prompt & Optional Teacher List -->
    <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.25rem; margin-bottom:1.25rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
      <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0369a1; margin-bottom:8px;">
        2. Describe Your Lesson Topic (or Paste Your Own List)
      </div>
      <div style="display:grid; grid-template-columns:1fr 190px auto; gap:10px; align-items:end; margin-bottom:10px;">
        <div>
          <label for="gen-topic-input" style="display:block; font-size:0.78rem; font-weight:700; color:#334155; margin-bottom:4px;">
            Lesson Topic or Prompt
          </label>
          <input id="gen-topic-input" type="text" value="The Tudors" style="width:100%; box-sizing:border-box; padding:9px 12px; border-radius:8px; border:1px solid #94a3b8; font-size:0.9rem; color:#0f172a; background:#ffffff;" />
        </div>
        <div>
          <label for="gen-stage-select" style="display:block; font-size:0.78rem; font-weight:700; color:#334155; margin-bottom:4px;">
            Key Stage / Level
          </label>
          <select id="gen-stage-select" style="width:100%; box-sizing:border-box; padding:9px 10px; border-radius:8px; border:1px solid #94a3b8; font-size:0.86rem; color:#0f172a; background:#ffffff;">
            <option value="EYFS / KS1">EYFS / KS1</option>
            <option value="KS1 PHONICS">KS1 Phonics</option>
            <option value="KS2" selected>KS2 (Years 3–6)</option>
            <option value="KS3">KS3 (Years 7–9)</option>
            <option value="KS4 / GCSE">KS4 / GCSE</option>
          </select>
        </div>
        <button type="button" id="gen-submit-btn" style="padding:10px 18px; border-radius:8px; border:none; background:#0284c7; color:#ffffff; font-weight:800; font-size:0.88rem; cursor:pointer; white-space:nowrap;">
          ✨ Generate Cartridge
        </button>
      </div>

      <!-- Quick Example Chips -->
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
        <span style="font-size:0.74rem; font-weight:700; color:#64748b;">Quick try:</span>
        <div id="gen-example-chips" style="display:flex; gap:6px; flex-wrap:wrap;"></div>
      </div>

      <!-- Optional Direct Teacher List -->
      <details id="gen-custom-details" style="margin-top:8px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 12px;">
        <summary style="font-size:0.8rem; font-weight:700; color:#334155; cursor:pointer;">
          📝 Or paste your own exact words / buckets / steps / sentences (compiles in 0 ms)
        </summary>
        <div style="margin-top:8px;">
          <textarea id="gen-custom-lines" rows="4" style="width:100%; box-sizing:border-box; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.82rem; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; color:#0f172a; background:#ffffff;"></textarea>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; gap:8px; flex-wrap:wrap;">
            <span style="font-size:0.74rem; color:#64748b;">Leave blank to let Gemini Nano / Eco Mode generate the content automatically.</span>
            <button type="button" id="gen-clear-custom-btn" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-size:0.74rem; font-weight:700; cursor:pointer;">
              Clear Pasted List
            </button>
          </div>
        </div>
      </details>
    </section>

    <!-- Status / Result Banner -->
    <div id="gen-status-banner" role="status" style="display:none; background:#f0f9ff; border:1px solid #bae6fd; color:#075985; border-radius:10px; padding:10px 14px; font-size:0.84rem; font-weight:600; margin-bottom:1.25rem;"></div>

    <!-- Step 3: Live Editable Preview + SVG Stage + Launch Controls -->
    <section id="gen-preview-section" style="display:none; background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.25rem; box-shadow:0 4px 16px rgba(15,23,42,0.05);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid #e2e8f0;">
        <div>
          <div style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#065f46;">
            3. Compiled Zero-JS Cartridge Ready
          </div>
          <h2 id="gen-preview-title" style="font-size:1.2rem; font-weight:800; color:#0f172a; margin:2px 0 0 0;"></h2>
        </div>
        <div id="gen-telemetry-pills" style="display:flex; gap:6px; flex-wrap:wrap;"></div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:18px; align-items:start;">
        <!-- Left: Live SVG Stage Preview + Launch Buttons -->
        <div>
          <div style="background:#0f172a; border-radius:12px; border:1px solid #334155; overflow:hidden; aspect-ratio:800 / 480; display:flex; align-items:center; justify-content:center; margin-bottom:12px;">
            <img id="gen-svg-preview-img" alt="Generated Pure-SVG Cartridge Preview" style="width:100%; height:100%; object-fit:contain; display:block;" />
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" id="gen-play-now-btn" style="flex:1; min-width:190px; padding:11px 16px; border-radius:9px; border:none; background:#059669; color:#ffffff; font-weight:800; font-size:0.9rem; cursor:pointer;">
              🚀 Save to Vault &amp; Play Now
            </button>
            <button type="button" id="gen-dl-astb-btn" style="padding:11px 14px; border-radius:9px; border:1px solid #0284c7; background:#f0f9ff; color:#0369a1; font-weight:800; font-size:0.84rem; cursor:pointer;">
              ⬇️ Download .astb
            </button>
            <button type="button" id="gen-dl-duo-btn" style="padding:11px 12px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:700; font-size:0.82rem; cursor:pointer;">
              ⬇️ .ast + .svg
            </button>
          </div>
        </div>

        <!-- Right: Inline Teacher Spec Editor + Zero-JS AST Inspector -->
        <div>
          <div style="margin-bottom:8px;">
            <label for="gen-edit-title" style="display:block; font-size:0.76rem; font-weight:700; color:#334155; margin-bottom:3px;">
              Cartridge Title (Editable)
            </label>
            <input id="gen-edit-title" type="text" style="width:100%; box-sizing:border-box; padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.86rem; font-weight:700; color:#0f172a; background:#ffffff;" />
          </div>
          <div style="margin-bottom:8px;">
            <label for="gen-edit-lines" id="gen-edit-lines-label" style="display:block; font-size:0.76rem; font-weight:700; color:#334155; margin-bottom:3px;">
              Structured Content (Edit any line &amp; click Recompile)
            </label>
            <textarea id="gen-edit-lines" rows="8" style="width:100%; box-sizing:border-box; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.82rem; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; color:#0f172a; background:#f8fafc; line-height:1.45;"></textarea>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
            <span style="font-size:0.74rem; color:#64748b;">Instant deterministic recompilation (&lt; 2 ms, zero AI drift).</span>
            <button type="button" id="gen-recompile-btn" style="padding:7px 14px; border-radius:8px; border:1px solid #0f172a; background:#0f172a; color:#ffffff; font-weight:700; font-size:0.8rem; cursor:pointer;">
              🔄 Update &amp; Recompile
            </button>
          </div>

          <details style="background:#0f172a; color:#e2e8f0; border-radius:10px; padding:8px 12px;">
            <summary style="font-size:0.78rem; font-weight:700; color:#7dd3fc; cursor:pointer;">
              📄 Inspect Generated Zero-JS .ast Source (<span id="gen-ast-line-count">0</span> lines)
            </summary>
            <pre id="gen-ast-source-pre" style="margin:8px 0 0 0; max-height:220px; overflow:auto; font-size:0.73rem; line-height:1.4; white-space:pre-wrap; word-break:break-word; color:#cbd5e1;"></pre>
          </details>
        </div>
      </div>
    </section>
  `;let f=n.querySelector(`#gen-nano-badge`),p=n.querySelector(`#gen-nano-desc`),m=n.querySelector(`#gen-force-eco`),h=n.querySelector(`#gen-enable-nano-btn`),g=n.querySelector(`#gen-format-grid`),_=n.querySelector(`#gen-topic-input`),v=n.querySelector(`#gen-stage-select`),y=n.querySelector(`#gen-submit-btn`),x=n.querySelector(`#gen-example-chips`),S=n.querySelector(`#gen-custom-lines`),D=n.querySelector(`#gen-clear-custom-btn`),O=n.querySelector(`#gen-status-banner`),ee=n.querySelector(`#gen-preview-section`),k=n.querySelector(`#gen-preview-title`),j=n.querySelector(`#gen-telemetry-pills`),M=n.querySelector(`#gen-svg-preview-img`),N=n.querySelector(`#gen-play-now-btn`),te=n.querySelector(`#gen-dl-astb-btn`),ne=n.querySelector(`#gen-dl-duo-btn`),P=n.querySelector(`#gen-edit-title`),F=n.querySelector(`#gen-edit-lines`),I=n.querySelector(`#gen-recompile-btn`),L=n.querySelector(`#gen-ast-line-count`),R=n.querySelector(`#gen-ast-source-pre`),z=(e,t=!1)=>{O.style.display=`block`,O.textContent=e,t?(O.style.background=`#fef2f2`,O.style.borderColor=`#fecaca`,O.style.color=`#991b1b`):(O.style.background=`#f0f9ff`,O.style.borderColor=`#bae6fd`,O.style.color=`#075985`)},B=e=>{if(s||e.ecoMode)e.nanoStatus===`available`||e.nanoStatus===`downloadable`?(f.textContent=`🌿 Eco Mode Active (Nano Detected)`,f.style.background=`#ecfdf5`,f.style.color=`#065f46`,f.style.borderColor=`#a7f3d0`,p.textContent=`Chrome Gemini Nano is available on this device. Stay in 0-watt Eco Mode or enable on-device Nano for unlimited custom topics.`,h.style.display=`inline-block`,h.textContent=e.nanoStatus===`downloadable`?`⚡ Download & Enable Gemini Nano`:`⚡ Enable On-Device Gemini Nano`):(f.textContent=`🌿 0-Watt Offline Eco Mode`,f.style.background=`#ecfdf5`,f.style.color=`#065f46`,f.style.borderColor=`#a7f3d0`,p.textContent=`Running offline curriculum synthesis & instant teacher list compilation (0 cloud calls, 0 bytes network).`,h.style.display=`none`);else if(e.nanoStatus===`downloading`){let t=e.downloadProgress??0;f.textContent=`⬇️ Downloading Gemini Nano (${t}%)`,f.style.background=`#eff6ff`,f.style.color=`#1d4ed8`,f.style.borderColor=`#93c5fd`,p.textContent=`Downloading Chrome built-in Gemini Nano weights locally. Eco Mode handles generation until ready.`,h.style.display=`none`}else e.nanoStatus===`available`?(f.textContent=`⚡ Chrome Gemini Nano Ready (On-Device)`,f.style.background=`#eff6ff`,f.style.color=`#1d4ed8`,f.style.borderColor=`#93c5fd`,p.textContent=`Private on-device JSON-Schema generation active via window.LanguageModel — zero cloud egress.`,h.style.display=`none`):e.webGpuEligible?(f.textContent=`🧠 On-Device WebGPU Ready (+ Eco Fallback)`,f.style.background=`#f5f3ff`,f.style.color=`#6d28d9`,f.style.borderColor=`#c4b5fd`,p.textContent=`Chrome Gemini Nano not exposed here; using local WebGPU / instant Eco Mode synthesis.`,h.style.display=`none`):(f.textContent=`🌿 0-Watt Offline Eco Mode`,f.style.background=`#ecfdf5`,f.style.color=`#065f46`,f.style.borderColor=`#a7f3d0`,p.textContent=`Deterministic offline generator & custom teacher list compiler active (works on any device without GPU).`,h.style.display=`none`)},re=()=>{g.innerHTML=K.map(e=>{let t=e.kind===a;return`
        <button type="button" data-gen-format="${e.kind}" style="text-align:left; padding:12px 14px; border-radius:12px; cursor:pointer; border:2px solid ${t?`#0284c7`:`#cbd5e1`}; background:${t?`#f0f9ff`:`#ffffff`}; transition:border-color 0.15s;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <span style="font-size:0.95rem; font-weight:800; color:#0f172a;">${e.icon} ${q(e.label)}</span>
            <span style="font-size:0.66rem; font-weight:800; color:${t?`#0369a1`:`#64748b`}; background:${t?`#e0f2fe`:`#f1f5f9`}; padding:2px 6px; border-radius:999px;">
              ${q(e.skill)}
            </span>
          </div>
          <div style="font-size:0.76rem; color:#475569; line-height:1.4;">
            ${q(e.desc)}
          </div>
        </button>
      `}).join(``);let e=d();_.placeholder=e.placeholderTopic,S.placeholder=e.customPlaceholder,x.innerHTML=e.examples.map((e,t)=>`
          <button type="button" data-gen-example="${t}" style="padding:4px 10px; border-radius:999px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.74rem; font-weight:700; cursor:pointer;">
            ${q(e.label)}
          </button>
        `).join(``)},ie=async e=>{c=e;let{compiled:t,spec:n}=e,i=await r({id:t.id,astText:t.astText,svgText:t.svgText});l=i,ee.style.display=`block`,k.textContent=`${t.title} (${t.stage})`;let a=(i.bytecodeBytes/1024).toFixed(2);j.innerHTML=`
      <span style="font-size:0.72rem; font-weight:800; background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; padding:3px 9px; border-radius:999px;">
        ${a} KB .astb Binary
      </span>
      <span style="font-size:0.72rem; font-weight:800; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; padding:3px 9px; border-radius:999px;">
        ${q(t.stats)}
      </span>
      <span style="font-size:0.72rem; font-weight:800; background:#f8fafc; color:#334155; border:1px solid #cbd5e1; padding:3px 9px; border-radius:999px;">
        ${q(Te(e.engineUsed))}
      </span>
      <span style="font-size:0.72rem; font-weight:800; background:#fefce8; color:#854d0e; border:1px solid #fde68a; padding:3px 9px; border-radius:999px;">
        0 JS &bull; Pure SVG
      </span>
    `,M.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(t.svgText)}`,P.value=t.title,F.value=we(n),R.textContent=t.astText,L.textContent=String(t.astText.split(`
`).length),z(e.note,!1)},ae=async()=>{if(!u){u=!0,y.disabled=!0,y.textContent=`⏳ Generating...`,z(`Generating structured curriculum data & compiling zero-JS .astb cartridge...`);try{let e=await Se({kind:a,topic:_.value.trim()||d().examples[0].topic,stage:v.value||`KS2`,customLines:S.value.trim()||void 0,preferEco:s});await ie(e)}catch(e){z(`Generation failed: ${e?.message||e}`,!0)}finally{u=!1,y.disabled=!1,y.textContent=`✨ Generate Cartridge`}}};return g.addEventListener(`click`,e=>{let t=e.target.closest(`button[data-gen-format]`);if(!t)return;let n=t.getAttribute(`data-gen-format`);if(!n)return;a=n;let r=d();_.value=r.examples[0].topic,re()}),x.addEventListener(`click`,e=>{let t=e.target.closest(`button[data-gen-example]`);if(!t)return;let n=Number(t.getAttribute(`data-gen-example`)),r=d().examples[n];r&&(_.value=r.topic,S.value=``,ae())}),y.addEventListener(`click`,()=>{ae()}),_.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),ae())}),D.addEventListener(`click`,()=>{S.value=``}),m.addEventListener(`change`,()=>{s=m.checked,s&&T(),B(A())}),h.addEventListener(`click`,()=>{s=!1,m.checked=!1,h.disabled=!0,h.textContent=`⏳ Initializing Nano...`,w(()=>{B(A())}).finally(()=>{h.disabled=!1,B(A())})}),I.addEventListener(`click`,async()=>{let e=P.value.trim()||_.value.trim()||`Custom Lesson`,t=c?.spec.stage||v.value||`KS2`,n=he(a,e,t,F.value);if(!n){z(`Could not parse your edited lines — check the format (e.g. WORD: clue or Category: a, b, c).`,!0);return}n.title=e;let r=performance.now(),i=se(n),o=Math.max(1,Math.round(performance.now()-r));await ie({spec:n,compiled:i,engineUsed:`teacher-custom-list`,elapsedMs:o,note:`Recompiled your custom edits into a fresh zero-JS .astb cartridge in ${o} ms.`})}),N.addEventListener(`click`,async()=>{if(l){N.disabled=!0,N.textContent=`💾 Mounting to Offline Vault...`;try{await o(l),b(`${t}player?preset=${encodeURIComponent(l.id)}`)}catch(e){z(`Failed to mount cartridge to Vault: ${e?.message||e}`,!0),N.disabled=!1,N.textContent=`🚀 Save to Vault & Play Now`}}}),te.addEventListener(`click`,()=>{l&&(i(l.id,l.astbData),z(`Downloaded ${l.id}.astb (${l.bytecodeBytes} bytes).`))}),ne.addEventListener(`click`,()=>{if(!c)return;let{id:e,astText:t,svgText:n}=c.compiled;Ce(`${e}.ast`,t,`text/plain;charset=utf-8`),setTimeout(()=>{Ce(`${e}.svg`,n,`image/svg+xml;charset=utf-8`)},150),z(`Downloaded ${e}.ast + ${e}.svg source Duo.`)}),re(),B(A()),E().then(e=>B(e)),window.addEventListener(C,()=>{B(A())}),n}var De={Kenya:`🇰🇪`,India:`🇮🇳`,Ghana:`🇬🇭`,Philippines:`🇵🇭`};function Oe(e,t,n){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,a.style.display=`none`,document.body.appendChild(a),a.click(),setTimeout(()=>{URL.revokeObjectURL(i),a.remove()},500)}function J(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function Y(){let b=e(),S=document.createElement(`div`);S.className=`curriculum-studio-stage`,S.style.cssText=`max-width: 1160px; margin: 0 auto; padding: 2rem 1rem 4rem; color: #0f172a;`;let C=null,w=``,T=`none`,E=!0,D=null,O=null,ee=`Ready for offline .ast + .svg Duo compilation & local folder builds.`,k=(new URLSearchParams(window.location.search).get(`tab`)||``).toLowerCase(),A=window.location.pathname.toLowerCase(),F=k===`packager`||k===`astb`||k===`duo`?`packager`:k===`overseas`||k===`import`||A.includes(`overseas`)||A.includes(`import`)||A.includes(`international`)?`overseas`:`generator`,I=`Install 1-click overseas Ministry packs (Kenya, India, Ghana, Philippines) or import your own school CSV / JSON syllabus — 100% offline in IndexedDB.`,L=new s,R=null;S.innerHTML=`
    <!-- Header -->
    <div style="margin-bottom: 1.5rem;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
        <a href="${b}" style="font-size:0.84rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
        <span style="color:#cbd5e1;">/</span>
        <span style="font-size:0.84rem; color:#0369a1; font-weight:700;">🌍 Curriculum &amp; Lesson Author Studio</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <h1 style="font-size:2rem; font-weight:900; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em;">
            Build Your Own Curriculum — No-Limits Studio
          </h1>
          <p style="font-size:0.95rem; color:#475569; margin:0; max-width:780px; line-height:1.55;">
            This site has no fixed ceiling. Draft brand-new lessons with on-device AI, plug in any school or national syllabus (CSV, JSON, or Ministry packs), compile paired <code>.ast + .svg</code> simulations into offline <code>.astb</code> cartridges, or rescue retired Flash <code>.swf</code> modules—everything integrates straight into your Learning Zone, Practice Arena, and Player.
          </p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="${b}learning-zone" style="padding:10px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.84rem; text-decoration:none;">
            📖 Learning Zone
          </a>
          <a href="${b}player?import=swf" style="padding:10px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-weight:700; font-size:0.84rem; text-decoration:none;">
            ⚡ Lift Flash (.swf)
          </a>
          <a href="${b}player" style="padding:10px 16px; border-radius:8px; background:#0369a1; color:#ffffff; font-weight:800; font-size:0.84rem; text-decoration:none;">
            ▶ Interactive Player &rarr;
          </a>
        </div>
      </div>

      <!-- 4-Way Unlimited Expansion Guide -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:1.15rem;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">1 · Draft Any Lesson</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Generate interactive labs &amp; quizzes offline with Gemini Nano or Eco templates.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#047857; text-transform:uppercase; letter-spacing:0.04em;">2 · Plug In Any Syllabus</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Import your school CSV/JSON or 1-click national syllabi directly into Practice Arena.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#6d28d9; text-transform:uppercase; letter-spacing:0.04em;">3 · Package Custom Labs</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Compile <code>.ast + .svg</code> folders into fast offline <code>.astb</code> cartridges.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#b45309; text-transform:uppercase; letter-spacing:0.04em;">4 · Share With Zero Wi-Fi</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Push custom packs to pupil devices via <a href="${b}teacher-beacon" style="color:#0369a1; font-weight:700;">Classroom Beacon</a> or external catalogs.</div>
        </div>
      </div>

      <!-- Studio Mode Tabs -->
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:1.15rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px;">
        <button type="button" id="studio-tab-generator" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #0369a1; background:#0369a1; color:#ffffff;">
          ⚡ AI Lesson Generator (Nano / Eco)
        </button>
        <button type="button" id="studio-tab-overseas" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          🌍 Overseas &amp; Custom Curriculums (CSV / JSON / Ministry Packs)
        </button>
        <button type="button" id="studio-tab-packager" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          🧩 Interactive Lab Packager (.ast + .svg &rarr; .astb)
        </button>
      </div>
    </div>

    <!-- ===================================================================== -->
    <!-- TAB 0: ON-DEVICE GEMINI NANO / ECO MODE LESSON CARTRIDGE GENERATOR    -->
    <!-- ===================================================================== -->
    <div id="studio-pane-generator"></div>

    <!-- ===================================================================== -->
    <!-- TAB 1: OVERSEAS & CUSTOM CURRICULUM IMPORTER                          -->
    <!-- ===================================================================== -->
    <div id="studio-pane-overseas">
      <div id="overseas-status-banner" role="status" style="background:#f0f9ff; border:1px solid #bae6fd; color:#075985; border-radius:10px; padding:10px 14px; font-size:0.84rem; font-weight:600; margin-bottom:1.5rem; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <span id="overseas-status-text">${J(I)}</span>
        <span style="font-size:0.74rem; font-weight:800; color:#065f46; background:#ecfdf5; border:1px solid #a7f3d0; padding:2px 8px; border-radius:999px;">
          Zero Cloud &bull; IndexedDB Persistent
        </span>
      </div>

      <!-- 1. One-Click Overseas Ministry Preset Packs -->
      <section style="margin-bottom:1.75rem;">
        <div style="display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <div>
            <span style="font-size:0.72rem; font-weight:800; letter-spacing:0.06em; color:#0369a1; text-transform:uppercase;">
              One-Click International Syllabi
            </span>
            <h2 style="font-size:1.25rem; font-weight:800; color:#0f172a; margin:2px 0 0 0;">
              🌍 Overseas Ministry Curriculum Packs
            </h2>
          </div>
          <button type="button" id="btn-install-all-overseas" style="padding:7px 14px; border-radius:8px; border:1px solid #0369a1; background:#f0f9ff; color:#0369a1; font-weight:700; font-size:0.8rem; cursor:pointer;">
            ⬇️ Install All 4 Ministry Packs
          </button>
        </div>

        <div id="overseas-presets-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(265px, 1fr)); gap:14px;"></div>
      </section>

      <!-- 2. CSV / JSON Pack Importer + Teacher Axiom Anchor Author -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:16px; margin-bottom:1.75rem;">
        <!-- Left Card: CSV & JSON Importer -->
        <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <span style="font-size:0.7rem; font-weight:800; letter-spacing:0.06em; color:#065f46; text-transform:uppercase;">
            Spreadsheet &amp; Schema Importer
          </span>
          <h2 style="font-size:1.15rem; font-weight:800; margin:2px 0 6px 0; color:#0f172a;">
            📄 Import School / Ministry CSV or JSON Pack
          </h2>
          <p style="font-size:0.84rem; color:#475569; margin:0 0 12px 0; line-height:1.45;">
            Upload a spreadsheet (<code>.csv</code>) or structured curriculum pack (<code>.json</code>) to add local grades, regional subjects, lessons, and misconception drills into the Learning Zone and Practice Lab.
          </p>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
            <div>
              <label for="inp-pack-title" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:3px;">Pack Title (for CSV)</label>
              <input id="inp-pack-title" type="text" placeholder="e.g. Diocese Grade 7 Science" style="width:100%; box-sizing:border-box; padding:7px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; background:#ffffff;" />
            </div>
            <div>
              <label for="inp-pack-country" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:3px;">Country / Region</label>
              <input id="inp-pack-country" type="text" placeholder="e.g. Uganda / Nigeria / Parish" style="width:100%; box-sizing:border-box; padding:7px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; background:#ffffff;" />
            </div>
          </div>
          <div style="margin-bottom:12px;">
            <label for="inp-pack-ministry" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:3px;">Ministry / Curriculum Board / Author</label>
            <input id="inp-pack-ministry" type="text" placeholder="e.g. NCDC / WAEC / Science Department" style="width:100%; box-sizing:border-box; padding:7px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; background:#ffffff;" />
          </div>

          <div id="overseas-file-dropzone" style="border:2px dashed #64748b; border-radius:10px; padding:18px 14px; text-align:center; background:#f8fafc; cursor:pointer;">
            <div style="font-size:1.35rem; margin-bottom:3px;">📥</div>
            <div style="font-weight:700; font-size:0.86rem; color:#0f172a;">Drop a .csv or .json curriculum file here</div>
            <div style="font-size:0.76rem; color:#475569; margin-top:3px;">or click to browse local device files</div>
            <input type="file" id="input-overseas-pack-file" accept=".csv,.json,text/csv,application/json" style="display:none;" />
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
            <button type="button" id="btn-dl-sample-csv" style="padding:6px 11px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.76rem; cursor:pointer;">
              ⬇ Sample CSV Template
            </button>
            <button type="button" id="btn-dl-sample-json" style="padding:6px 11px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.76rem; cursor:pointer;">
              ⬇ Sample JSON Template
            </button>
          </div>
        </section>

        <!-- Right Card: Quick Teacher Axiom + Misconception Trap Author -->
        <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <span style="font-size:0.7rem; font-weight:800; letter-spacing:0.06em; color:#7c3aed; text-transform:uppercase;">
            Backward-Design Topic Builder
          </span>
          <h2 style="font-size:1.15rem; font-weight:800; margin:2px 0 6px 0; color:#0f172a;">
            ✍️ Quick Teacher Topic Anchor
          </h2>
          <p style="font-size:0.84rem; color:#475569; margin:0 0 10px 0; line-height:1.45;">
            Enter a Grade/Stage, Subject, Core Rule, and Common Misconception to auto-generate offline diagnostic practice questions immediately.
          </p>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <div>
              <label for="inp-anchor-stage" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Stage / Grade *</label>
              <input id="inp-anchor-stage" type="text" value="Grade 7 (JSS)" style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
            </div>
            <div>
              <label for="inp-anchor-subject" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Subject *</label>
              <input id="inp-anchor-subject" type="text" placeholder="e.g. Integrated Science" style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
            </div>
          </div>
          <div style="margin-bottom:8px;">
            <label for="inp-anchor-topic" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Topic / Lesson Title *</label>
            <input id="inp-anchor-topic" type="text" placeholder="e.g. Rainwater Harvesting & Filtration" style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
          </div>
          <div style="margin-bottom:8px;">
            <label for="inp-anchor-axiom" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Core Curriculum Rule (Axiom) *</label>
            <textarea id="inp-anchor-axiom" rows="2" placeholder="e.g. First-flush diverters discard contaminated initial roof runoff before storing clean rainwater." style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; font-family:inherit;"></textarea>
          </div>
          <div style="margin-bottom:10px;">
            <label for="inp-anchor-trap" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Common Pupil Misconception (Trap) *</label>
            <input id="inp-anchor-trap" type="text" placeholder="e.g. Assuming clear roof runoff is automatically free of dissolved bird or dust pathogens." style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
          </div>
          <button type="button" id="btn-save-anchor-topic" style="width:100%; padding:9px 14px; border-radius:8px; border:none; background:#0f172a; color:#ffffff; font-weight:700; font-size:0.82rem; cursor:pointer;">
            ➕ Save Topic &amp; Generate Diagnostic Questions
          </button>
        </section>
      </div>

      <!-- 3. Installed Overseas & Custom Packs Manager -->
      <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; margin-bottom:2rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div>
            <h2 style="font-size:1.15rem; font-weight:800; color:#0f172a; margin:0;">
              📦 Installed Overseas &amp; Custom Curriculum Packs
            </h2>
            <p style="font-size:0.82rem; color:#475569; margin:3px 0 0 0;">
              Installed packs appear automatically in the <strong>Learning Zone</strong>, <strong>Practice Lab</strong>, and <strong>Revision Flashcards</strong>.
            </p>
          </div>
        </div>
        <div id="installed-packs-container"></div>
      </section>
    </div>

    <!-- ===================================================================== -->
    <!-- TAB 2: .AST + .SVG DUO PACKAGER & 448 KiB WASM INSPECTOR              -->
    <!-- ===================================================================== -->
    <div id="studio-pane-packager" style="display:none;">
    <!-- Section 1: Nominated Local Folder Build Pipeline + Duo Dropzone -->
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; margin-bottom: 1.5rem;">
      <!-- Card A: Nominated Local Folder -->
      <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:10px;">
          <div>
            <span style="font-size:0.7rem; font-weight:800; letter-spacing:0.06em; color:#0369a1; text-transform:uppercase;">
              Local Classroom Sync (Offline Storage)
            </span>
            <h2 style="font-size:1.15rem; font-weight:800; margin:2px 0 0 0; color:#0f172a;">
              School Lesson Build Folder
            </h2>
          </div>
          <span id="fs-api-badge" style="font-size:0.72rem; font-weight:700; padding:3px 8px; border-radius:6px; background:${a()?`#dcfce7; color:#166534;`:`#fef3c7; color:#92400e;`}">
            ${a()?`Folder Sync Ready`:`Read-Only Mode`}
          </span>
        </div>
        <p style="font-size:0.84rem; color:#475569; margin:0 0 12px 0; line-height:1.45;">
          Pick your local <code>cartridges/</code> folder once to remember it offline and rebuild lesson packages (<code>bytecode/*.astb</code>) and manifests straight to disk with zero cloud uploads.
        </p>

        <div id="nominated-folder-box" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:10px 12px; margin-bottom:12px; font-size:0.82rem;">
          <div style="color:#64748b;">No folder chosen yet.</div>
        </div>

        <label style="display:flex; align-items:center; gap:8px; font-size:0.82rem; color:#334155; font-weight:600; margin-bottom:12px; cursor:pointer;">
          <input type="checkbox" id="chk-write-disk" checked />
          Save rebuilt lesson packages back into the chosen folder
        </label>

        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" id="btn-nominate-folder" style="padding:8px 14px; border-radius:8px; border:none; background:#0f172a; color:#fff; font-weight:700; font-size:0.82rem; cursor:pointer;">
            📁 Pick School Folder
          </button>
          <button type="button" id="btn-run-folder-build" disabled style="padding:8px 14px; border-radius:8px; border:none; background:#0369a1; color:#fff; font-weight:700; font-size:0.82rem; cursor:pointer; opacity:0.55;">
            ⚡ Build All Lessons in Folder
          </button>
          <button type="button" id="btn-fallback-dir" style="padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-weight:700; font-size:0.8rem; cursor:pointer;">
            📂 Scan Folder (Read-Only)
          </button>
          <button type="button" id="btn-forget-folder" style="display:none; padding:8px 10px; border-radius:8px; border:1px solid #fecaca; background:#fef2f2; color:#991b1b; font-weight:700; font-size:0.78rem; cursor:pointer;">
            Forget
          </button>
          <input type="file" id="input-fallback-dir" webkitdirectory directory multiple style="display:none;" />
        </div>
      </section>

      <!-- Card B: Instant .ast + .svg Duo Compiler -->
      <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
        <span style="font-size:0.7rem; font-weight:800; letter-spacing:0.06em; color:#7c3aed; text-transform:uppercase;">
          Offline Activity Packager
        </span>
        <h2 style="font-size:1.15rem; font-weight:800; margin:2px 0 6px 0; color:#0f172a;">
          Package Lesson + Diagram (.ast + .svg)
        </h2>
        <p style="font-size:0.84rem; color:#475569; margin:0 0 12px 0; line-height:1.45;">
          Select or drop matching lesson (<code>.ast</code>) and diagram (<code>.svg</code>) files to pack them into a portable offline <code>.astb</code> activity and preview it immediately.
        </p>

        <div id="duo-dropzone" style="border:2px dashed #94a3b8; border-radius:10px; padding:22px 16px; text-align:center; background:#f8fafc; cursor:pointer; transition:border-color 0.15s, background 0.15s;">
          <div style="font-size:1.5rem; margin-bottom:4px;">🧩</div>
          <div style="font-weight:700; font-size:0.88rem; color:#0f172a;">Drop lesson (.ast) + diagram (.svg) files here</div>
          <div style="font-size:0.78rem; color:#64748b; margin-top:4px;">or click to browse local files (multiple allowed)</div>
          <input type="file" id="input-duo-files" accept=".ast,.svg,.ast.svg" multiple style="display:none;" />
        </div>

        <div style="margin-top:12px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <span id="studio-status-line" style="font-size:0.8rem; font-weight:600; color:#0369a1;">
            ${J(ee)}
          </span>
          <button type="button" id="btn-test-built-sample" style="padding:6px 12px; border-radius:6px; border:1px solid #cbd5e1; background:#fff; color:#0f172a; font-weight:700; font-size:0.76rem; cursor:pointer;">
            🧪 Test Built Sample Duo
          </button>
        </div>
      </section>
    </div>

    <!-- Section 2: Compiled Duo Build Results Table -->
    <section id="build-report-section" style="display:none; background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; margin-bottom:1.5rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
        <div>
          <h2 style="font-size:1.15rem; font-weight:800; margin:0; color:#0f172a;">Compiled Build Output</h2>
          <p id="build-summary-stats" style="font-size:0.82rem; color:#475569; margin:4px 0 0 0;"></p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" id="btn-mount-all-vault" style="padding:7px 12px; border-radius:7px; border:none; background:#059669; color:#fff; font-weight:700; font-size:0.78rem; cursor:pointer;">
            💾 Mount All to Offline Vault
          </button>
          <button type="button" id="btn-download-manifest" style="padding:7px 12px; border-radius:7px; border:1px solid #cbd5e1; background:#fff; color:#0f172a; font-weight:700; font-size:0.78rem; cursor:pointer;">
            📄 Export scenes.manifest.json
          </button>
        </div>
      </div>

      <div style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:0.82rem; text-align:left;">
          <thead>
            <tr style="border-bottom:2px solid #e2e8f0; color:#475569;">
              <th style="padding:8px 6px;">Cartridge</th>
              <th style="padding:8px 6px;">Mode</th>
              <th style="padding:8px 6px;">Size (Src &rarr; .astb)</th>
              <th style="padding:8px 6px;">448 KiB WASM Kernel</th>
              <th style="padding:8px 6px;">SHA-256</th>
              <th style="padding:8px 6px; text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody id="build-results-tbody"></tbody>
        </table>
      </div>
    </section>

    <!-- Section 3: Everyman Chassis 448 KiB WASM Kernel Live Inspector & Dumb Canvas Blitter -->
    <section id="everyman-bios-panel" style="display:none; background:#0f172a; color:#f8fafc; border:1px solid #334155; border-radius:14px; padding:1.35rem; margin-bottom:1.5rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <div>
          <span style="font-size:0.7rem; font-weight:800; letter-spacing:0.06em; color:#38bdf8; text-transform:uppercase;">
            Zero-Domain JS BIOS + Pure WASM Kernel (448 KiB Fixed Pool)
          </span>
          <h2 id="bios-panel-title" style="font-size:1.15rem; font-weight:800; margin:2px 0 0 0; color:#fff;">
            Everyman Kernel Inspector
          </h2>
        </div>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <select id="sel-bios-render-mode" aria-label="Shared Render Boundary Mode" style="padding:5px 8px; border-radius:6px; border:1px solid #475569; background:#1e293b; color:#38bdf8; font-weight:700; font-size:0.76rem; cursor:pointer;">
            <option value="canvas">Mode: WASM Canvas</option>
            <option value="svg">Mode: Companion SVG</option>
            <option value="hybrid">Mode: Hybrid Shared</option>
          </select>
          <button type="button" id="btn-bios-nano-manifest" style="padding:6px 10px; border-radius:6px; border:1px solid #7c3aed; background:#1e1b4b; color:#ddd6fe; font-weight:700; font-size:0.76rem; cursor:pointer;">
            🤖 Nano Manifest
          </button>
          <button type="button" id="btn-bios-play-pause" style="padding:6px 12px; border-radius:6px; border:none; background:#0369a1; color:#fff; font-weight:700; font-size:0.78rem; cursor:pointer;">
            ⏯ Play / Pause (Op 6)
          </button>
          <button type="button" id="btn-bios-reset" style="padding:6px 12px; border-radius:6px; border:1px solid #475569; background:#1e293b; color:#e2e8f0; font-weight:700; font-size:0.78rem; cursor:pointer;">
            ↺ Reset (Op 5)
          </button>
          <button type="button" id="btn-bios-close" style="padding:6px 10px; border-radius:6px; border:none; background:#334155; color:#cbd5e1; font-weight:700; font-size:0.78rem; cursor:pointer;">
            ✕
          </button>
        </div>
      </div>

      <div style="display:grid; grid-template-columns: minmax(320px, 1.4fr) minmax(280px, 1fr); gap:14px;">
        <div>
          <div style="position:relative; width:100%; aspect-ratio:800/480; background:#090d16; border:1px solid #334155; border-radius:8px; overflow:hidden;">
            <svg id="everyman-bios-svg" viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" style="position:absolute; inset:0; width:100%; height:100%; display:none;">
              <g id="everyman-bios-svg-root"></g>
            </svg>
            <canvas id="everyman-bios-canvas" width="800" height="480" style="position:relative; width:100%; height:100%; display:block; cursor:pointer;"></canvas>
          </div>
          <div id="bios-telemetry-strip" style="margin-top:8px; font-family:ui-monospace, monospace; font-size:0.74rem; color:#94a3b8; display:flex; flex-wrap:wrap; gap:12px;"></div>
        </div>
        <div style="background:#1e293b; border:1px solid #334155; border-radius:8px; padding:10px; max-height:360px; overflow-y:auto;">
          <div style="font-size:0.74rem; font-weight:800; color:#38bdf8; margin-bottom:6px; text-transform:uppercase;">
            3-Column Gemini Nano / WebMCP Manifest (0x00C00)
          </div>
          <div id="bios-manifest-list" style="display:flex; flex-direction:column; gap:6px; font-family:ui-monospace, monospace; font-size:0.72rem;"></div>
          <pre id="bios-nano-manifest-pre" style="display:none; margin:8px 0 0 0; padding:8px; background:#090d16; border:1px solid #4c1d95; border-radius:6px; color:#e9d5ff; font-size:0.68rem; overflow-x:auto; white-space:pre-wrap;"></pre>
        </div>
      </div>
    </section>

    <!-- Active Cartridges Inventory -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.5rem; margin-bottom:2rem; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
      <h2 style="font-size:1.2rem; font-weight:800; color:#0f172a; margin:0 0 1rem 0;">
        Active Controlled Cartridges (${t.length} Registered)
      </h2>
      <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:12px; max-height:360px; overflow-y:auto;">
        ${t.map(e=>`
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:10px 12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <span style="font-size:0.7rem; font-weight:800; background:#e0f2fe; color:#0369a1; padding:1px 6px; border-radius:4px;">${e.type||`Sim`}</span>
              <span style="font-size:0.7rem; color:#64748b; font-weight:600;">${e.stage}</span>
            </div>
            <strong style="font-size:0.85rem; color:#0f172a; display:block; margin-bottom:4px;">${e.label}</strong>
            <a href="${b}player?preset=${e.id}" style="font-size:0.75rem; color:#0369a1; font-weight:700; text-decoration:none;">Test in Player &rarr;</a>
          </div>
        `).join(``)}
      </div>
    </div>
    </div>
  `;let z=S.querySelector(`#studio-tab-generator`),B=S.querySelector(`#studio-tab-overseas`),re=S.querySelector(`#studio-tab-packager`),ie=S.querySelector(`#studio-pane-generator`),ae=S.querySelector(`#studio-pane-overseas`),oe=S.querySelector(`#studio-pane-packager`);ie.appendChild(Ee());let V=S.querySelector(`#overseas-status-banner`),se=S.querySelector(`#overseas-status-text`),ce=S.querySelector(`#overseas-presets-grid`),le=S.querySelector(`#installed-packs-container`),ue=S.querySelector(`#btn-install-all-overseas`),de=S.querySelector(`#inp-pack-title`),fe=S.querySelector(`#inp-pack-country`),H=S.querySelector(`#inp-pack-ministry`),U=S.querySelector(`#overseas-file-dropzone`),W=S.querySelector(`#input-overseas-pack-file`),pe=S.querySelector(`#btn-dl-sample-csv`),me=S.querySelector(`#btn-dl-sample-json`),he=S.querySelector(`#inp-anchor-stage`),ge=S.querySelector(`#inp-anchor-subject`),_e=S.querySelector(`#inp-anchor-topic`),ve=S.querySelector(`#inp-anchor-axiom`),ye=S.querySelector(`#inp-anchor-trap`),be=S.querySelector(`#btn-save-anchor-topic`),xe=(e,t=!1)=>{F=e,ie.style.display=e===`generator`?`block`:`none`,ae.style.display=e===`overseas`?`block`:`none`,oe.style.display=e===`packager`?`block`:`none`;let n=[[z,`generator`],[B,`overseas`],[re,`packager`]];for(let[t,r]of n){let n=e===r;t.style.background=n?`#0369a1`:`#ffffff`,t.style.color=n?`#ffffff`:`#334155`,t.style.borderColor=n?`#0369a1`:`#cbd5e1`}if(t){let t=`${window.location.pathname}?tab=${e}`;window.history.replaceState({},``,t)}},G=(e,t=!1)=>{I=e,se.textContent=e,t?(V.style.background=`#fef2f2`,V.style.borderColor=`#fecaca`,V.style.color=`#991b1b`):(V.style.background=`#f0f9ff`,V.style.borderColor=`#bae6fd`,V.style.color=`#075985`)},Se=e=>{let t=Object.values(e.stages||{})[0];return t?.title?t.title:e.lessons?.[0]?.stageTitle?e.lessons[0].stageTitle:`All`},K=()=>{let e=v(),t=new Set(e.map(e=>e.id));ce.innerHTML=P.map(e=>{let n=t.has(e.id),r=De[e.countryOrRegion]||`🌍`,i=Object.values(e.stages||{}).map(e=>e.title),a=Object.values(e.stages||{}).reduce((e,t)=>e+(t.subjects||[]).reduce((e,t)=>e+(t.topics?.length||0),0),0),o=Se(e);return`
        <article style="background:#ffffff; border:1px solid ${n?`#86efac`:`#cbd5e1`}; border-radius:12px; padding:1.15rem; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 2px 6px rgba(15,23,42,0.03);">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
              <span style="font-size:0.74rem; font-weight:800; color:#0369a1; background:#e0f2fe; padding:2px 8px; border-radius:999px;">
                ${r} ${J(e.countryOrRegion)} &bull; v${J(e.version)}
              </span>
              ${n?`<span style="font-size:0.7rem; font-weight:800; color:#166534; background:#dcfce7; padding:2px 8px; border-radius:999px;">✓ Installed</span>`:`<span style="font-size:0.7rem; font-weight:700; color:#475569;">${a} Units</span>`}
            </div>
            <h3 style="font-size:1rem; font-weight:800; color:#0f172a; margin:0 0 4px 0; line-height:1.35;">
              ${J(e.title)}
            </h3>
            <div style="font-size:0.74rem; font-weight:700; color:#475569; margin-bottom:6px;">
              ${J(e.authorOrMinistry)}
            </div>
            <p style="font-size:0.8rem; color:#475569; line-height:1.45; margin:0 0 10px 0;">
              ${J(e.description)}
            </p>
            <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:12px;">
              ${i.map(e=>`<span style="font-size:0.68rem; font-weight:700; background:#f1f5f9; color:#334155; padding:2px 7px; border-radius:5px;">${J(e)}</span>`).join(``)}
            </div>
          </div>

          <div style="display:flex; flex-wrap:wrap; gap:6px; padding-top:8px; border-top:1px solid #f1f5f9;">
            ${n?`
                  <a href="${b}learning-zone?stage=${encodeURIComponent(o)}" style="flex:1; text-align:center; padding:7px 10px; border-radius:7px; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.76rem; text-decoration:none;">
                    📖 Lessons
                  </a>
                  <a href="${b}practice-lab?stage=${encodeURIComponent(o)}" style="flex:1; text-align:center; padding:7px 10px; border-radius:7px; background:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; font-weight:700; font-size:0.76rem; text-decoration:none;">
                    🎯 Drills
                  </a>
                  <button type="button" data-remove-pack="${J(e.id)}" style="padding:7px 10px; border-radius:7px; border:1px solid #fecaca; background:#fef2f2; color:#991b1b; font-weight:700; font-size:0.75rem; cursor:pointer;">
                    Remove
                  </button>
                `:`
                  <button type="button" data-install-preset="${J(e.id)}" style="width:100%; padding:8px 12px; border-radius:7px; border:none; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.8rem; cursor:pointer;">
                    ⬇️ Install Offline Ministry Pack
                  </button>
                `}
          </div>
        </article>
      `}).join(``),e.length===0?le.innerHTML=`
        <div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:10px; padding:1.5rem; text-align:center; color:#475569; font-size:0.85rem;">
          No overseas or custom packs installed yet. Click <strong>Install Offline Ministry Pack</strong> above or upload a <code>.csv</code> / <code>.json</code> syllabus file.
        </div>
      `:le.innerHTML=`
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${e.map(e=>{let t=De[e.countryOrRegion]||`🌍`,n=Se(e),r=(e.lessons||[]).reduce((e,t)=>e+(t.questions?.length||0),0),i=e.id===`teacher-custom-anchors`;return`
                <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px 14px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div>
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.95rem; color:#0f172a;">${t} ${J(e.title)}</strong>
                        <span style="font-size:0.7rem; font-weight:800; color:#065f46; background:#ecfdf5; border:1px solid #a7f3d0; padding:1px 7px; border-radius:999px;">
                          ${J(e.countryOrRegion)}
                        </span>
                      </div>
                      <div style="font-size:0.78rem; color:#475569; margin-top:2px;">
                        ${J(e.authorOrMinistry)} &bull; <strong>${(e.lessons||[]).length}</strong> lesson(s) &bull; <strong>${r}</strong> diagnostic question(s)
                      </div>
                    </div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <a href="${b}learning-zone?stage=${encodeURIComponent(n)}" style="padding:6px 11px; border-radius:7px; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.76rem; text-decoration:none;">
                        📖 Learning Zone
                      </a>
                      <a href="${b}practice-lab?stage=${encodeURIComponent(n)}" style="padding:6px 11px; border-radius:7px; border:1px solid #a7f3d0; background:#ecfdf5; color:#065f46; font-weight:700; font-size:0.76rem; text-decoration:none;">
                        🎯 Practice Lab
                      </a>
                      <button type="button" data-export-pack="${J(e.id)}" style="padding:6px 10px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.75rem; cursor:pointer;">
                        ⬇ Export .json
                      </button>
                      <button type="button" data-remove-pack="${J(e.id)}" style="padding:6px 10px; border-radius:7px; border:1px solid #fecaca; background:#fef2f2; color:#991b1b; font-weight:700; font-size:0.75rem; cursor:pointer;">
                        🗑 Remove
                      </button>
                    </div>
                  </div>
                  ${i&&e.lessons.length>0?`
                        <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1; display:flex; flex-wrap:wrap; gap:6px;">
                          ${e.lessons.map(e=>`
                                <span style="display:inline-flex; align-items:center; gap:6px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:3px 8px; font-size:0.74rem; color:#0f172a; font-weight:600;">
                                  ${J(e.stageTitle)}: ${J(e.topicTitle)}
                                  <button type="button" data-del-anchor="${J(e.id)}" title="Delete topic" style="border:none; background:none; color:#991b1b; font-weight:800; cursor:pointer; padding:0 2px;">✕</button>
                                </span>
                              `).join(``)}
                        </div>
                      `:``}
                </div>
              `}).join(``)}
        </div>
      `,S.querySelectorAll(`[data-install-preset]`).forEach(e=>{e.onclick=()=>{let t=e.dataset.installPreset,n=P.find(e=>e.id===t);n&&(g({...n,installedAt:Date.now()}),x(),K(),G(`Installed "${n.title}" (${n.countryOrRegion}). Ready in Learning Zone & Practice Lab.`))}}),S.querySelectorAll(`[data-remove-pack]`).forEach(e=>{e.onclick=()=>{let t=e.dataset.removePack;t&&(_(t),x(),K(),G(`Removed curriculum pack "${t}" from local IndexedDB.`))}}),S.querySelectorAll(`[data-export-pack]`).forEach(e=>{e.onclick=()=>{let t=e.dataset.exportPack,n=v().find(e=>e.id===t);n&&(Oe(`${n.id}.json`,JSON.stringify(n,null,2),`application/json`),G(`Exported "${n.title}" as ${n.id}.json.`))}}),S.querySelectorAll(`[data-del-anchor]`).forEach(e=>{e.onclick=()=>{let t=e.dataset.delAnchor;t&&(M(t),x(),K(),G(`Removed custom topic "${t}" from Teacher Custom Anchor Bank.`))}})};z.onclick=()=>xe(`generator`,!0),B.onclick=()=>xe(`overseas`,!0),re.onclick=()=>xe(`packager`,!0),ue.onclick=()=>{for(let e of P)g({...e,installedAt:Date.now()});x(),K(),G(`Installed all 4 Overseas Ministry Packs (Kenya, India, Ghana, Philippines) into offline storage.`)},pe.onclick=()=>{Oe(`sample-overseas-curriculum.csv`,N(),`text/csv;charset=utf-8`),G(`Downloaded starter CSV template (sample-overseas-curriculum.csv).`)},me.onclick=()=>{Oe(`sample-overseas-curriculum.json`,te(),`application/json`),G(`Downloaded starter JSON template (sample-overseas-curriculum.json).`)};let q=async e=>{try{let t=await e.text(),n=e.name.toLowerCase(),r;if(n.endsWith(`.json`)){let n=JSON.parse(t);if(!n||typeof n!=`object`||!n.stages&&!Array.isArray(n.lessons))throw Error(`JSON file must contain "stages" and/or "lessons" fields matching CustomCurriculumPack.`);let i=de.value.trim()||n.title||e.name.replace(/\.json$/i,``);r={id:n.id||`json-pack-${Date.now()}`,title:i,countryOrRegion:fe.value.trim()||n.countryOrRegion||`International / Custom`,authorOrMinistry:H.value.trim()||n.authorOrMinistry||`Imported JSON Pack`,description:n.description||`Imported custom curriculum JSON pack.`,version:n.version||`1.0.0`,installedAt:Date.now(),stages:n.stages||{},lessons:Array.isArray(n.lessons)?n.lessons:[]}}else{let n=e.name.replace(/\.csv$/i,``);r=ne(t,{packId:`csv-${n.toLowerCase().replace(/[^a-z0-9]+/g,`-`)}-${Date.now()}`,packTitle:de.value.trim()||`${n} Curriculum Pack`,countryOrRegion:fe.value.trim()||`International / Regional`,authorOrMinistry:H.value.trim()||`Ministry / School CSV Import`})}g(r),x(),K(),G(`Imported "${r.title}" (${r.lessons.length} lesson(s)) — now live in Learning Zone & Practice Lab.`)}catch(e){G(`Import error: ${e?.message||e}`,!0)}};U.onclick=()=>W.click(),U.ondragover=e=>{e.preventDefault(),U.style.borderColor=`#0369a1`,U.style.background=`#eff6ff`},U.ondragleave=()=>{U.style.borderColor=`#64748b`,U.style.background=`#f8fafc`},U.ondrop=async e=>{e.preventDefault(),U.style.borderColor=`#64748b`,U.style.background=`#f8fafc`;let t=e.dataTransfer?.files?.[0];t&&await q(t)},W.onchange=async()=>{let e=W.files?.[0];e&&(await q(e),W.value=``)},be.onclick=()=>{let e=he.value.trim(),t=ge.value.trim(),n=_e.value.trim(),r=ve.value.trim(),i=ye.value.trim();!e||!t||!n||!r||!i?G(`Please complete Stage/Grade, Subject, Topic Title, Core Rule, and Common Misconception.`,!0):(j({keyStage:e,subject:t,topic:n,axiom:r,trap:i}),x(),K(),_e.value=``,ve.value=``,ye.value=``,G(`Saved custom topic "${n}" (${e} • ${t}) with auto-generated diagnostic questions.`))},xe(F,!1),K(),y().then(()=>{S.isConnected&&(x(),K())});let Ce=S.querySelector(`#nominated-folder-box`),we=S.querySelector(`#chk-write-disk`),Te=S.querySelector(`#btn-nominate-folder`),Y=S.querySelector(`#btn-run-folder-build`),ke=S.querySelector(`#btn-fallback-dir`),Ae=S.querySelector(`#btn-forget-folder`),X=S.querySelector(`#input-fallback-dir`),Z=S.querySelector(`#duo-dropzone`),Q=S.querySelector(`#input-duo-files`),je=S.querySelector(`#studio-status-line`),Me=S.querySelector(`#btn-test-built-sample`),Ne=S.querySelector(`#build-report-section`),Pe=S.querySelector(`#build-summary-stats`),Fe=S.querySelector(`#build-results-tbody`),Ie=S.querySelector(`#btn-mount-all-vault`),Le=S.querySelector(`#btn-download-manifest`),Re=S.querySelector(`#everyman-bios-panel`),ze=S.querySelector(`#bios-panel-title`),Be=S.querySelector(`#everyman-bios-svg`),Ve=S.querySelector(`#everyman-bios-svg-root`),He=S.querySelector(`#everyman-bios-canvas`),Ue=S.querySelector(`#bios-telemetry-strip`),We=S.querySelector(`#bios-manifest-list`),Ge=S.querySelector(`#bios-nano-manifest-pre`),Ke=S.querySelector(`#sel-bios-render-mode`),qe=S.querySelector(`#btn-bios-nano-manifest`),Je=S.querySelector(`#btn-bios-play-pause`),Ye=S.querySelector(`#btn-bios-reset`),Xe=S.querySelector(`#btn-bios-close`),$=(e,t=!1)=>{ee=e,je.textContent=e,je.style.color=t?`#dc2626`:`#0369a1`},Ze=()=>{C&&w?(Ce.innerHTML=`
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <strong style="color:#0f172a;">📂 ${J(w)}</strong>
            <div style="font-size:0.75rem; color:#475569; margin-top:2px;">
              Permission: <strong>${T}</strong> &middot; Output: <code>${J(w)}/bytecode/</code>
            </div>
          </div>
          <span style="font-size:0.72rem; font-weight:700; color:${T===`granted`?`#166534`:`#92400e`};">
            ${T===`granted`?`✓ Read/Write`:`⚠ Re-grant on Build`}
          </span>
        </div>
      `,Y.disabled=!1,Y.style.opacity=`1`,Ae.style.display=`inline-block`):(Ce.innerHTML=`<div style="color:#64748b;">No folder chosen yet. Click <strong>Pick School Folder</strong> or use Read-Only Folder Scan.</div>`,Y.disabled=!0,Y.style.opacity=`0.55`,Ae.style.display=`none`)},Qe=async e=>{O=e,Re.style.display=`block`,ze.textContent=`Everyman 448 KiB Kernel — ${e.title} (${e.id}.astb)`,R&&=(R(),null);try{await L.init();let t=L.bootCartridge(e.astbData),n=e=>{Ue.innerHTML=`
          <span><strong>Mem:</strong> ${(e.linearMemoryBytes/1024).toFixed(0)} KiB (${e.linearMemoryPages} pages)</span>
          <span><strong>t:</strong> ${e.t.toFixed(3)}</span>
          <span><strong>Tick:</strong> ${e.tickCount}</span>
          <span><strong>Tuples:</strong> ${e.tupleCount}</span>
          <span><strong>Hitboxes:</strong> ${e.hitboxCount}</span>
          <span><strong>DL Ops:</strong> ${e.displayListCount}</span>
          <span><strong>StateHex:</strong> ${e.stateHex}</span>
        `},r=()=>{let e=L.readManifest();We.innerHTML=e.map(e=>`
            <div style="background:#0f172a; border:1px solid #334155; border-radius:6px; padding:6px 8px; display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <div style="min-width:0;">
                <div style="color:#38bdf8; font-weight:700;">#${e.slotId} [${e.stageState}] &middot; ${e.kind}</div>
                <div style="color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${J(e.semanticTag)} &rarr; ${J(e.payload)}</div>
                <div style="color:#94a3b8;">val=${Number(e.value).toFixed(2)} (${e.min}..${e.max})</div>
              </div>
              <button type="button" data-focus-slot="${e.slotId}" style="padding:3px 7px; border-radius:4px; border:1px solid #475569; background:#1e293b; color:#e2e8f0; cursor:pointer; font-size:0.68rem;">
                Focus
              </button>
            </div>
          `).join(``),We.querySelectorAll(`[data-focus-slot]`).forEach(e=>{e.onclick=()=>{let t=parseInt(e.dataset.focusSlot||`0`,10);L.dispatchTuple(t,l.FOCUS,0,0),r()}})},i=Ke.value||(t.telemetry.hasEmbeddedSvg?`hybrid`:`canvas`);L.mountCompanionSvg(Ve,Be,i),r(),n(t.telemetry),R=L.startCanvasLoop(He,e=>{n(e)},i),Ke.value=h().getSurface(L.surfaceId)?.renderMode||i}catch(e){Ue.textContent=`Kernel boot error: ${e?.message||e}`}},$e=e=>{D=e,Ne.style.display=`block`;let t=e.totalSourceBytes>0?((e.totalSourceBytes-e.totalBytecodeBytes)/e.totalSourceBytes*100).toFixed(1):`0.0`;Pe.textContent=`Source: ${e.folderName} • ${e.totalArtifacts} built (${e.duoCount} Duos) • ${e.totalSourceBytes.toLocaleString()} B → ${e.totalBytecodeBytes.toLocaleString()} B (-${t}%) • ${e.wroteToLocalFolder?`Written to bytecode/ on local disk`:`Ready in memory / download`}`+(e.failedCount>0?` • ${e.failedCount} failed`:``),Fe.innerHTML=e.artifacts.map((e,t)=>`
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:9px 6px;">
          <strong style="color:#0f172a;">${J(e.title)}</strong>
          <div style="font-size:0.74rem; color:#64748b;"><code>${J(e.id)}.astb</code> &middot; ${J(e.type)}</div>
        </td>
        <td style="padding:9px 6px;">
          <span style="font-size:0.72rem; font-weight:700; padding:2px 7px; border-radius:5px; background:${e.mode===`duo`?`#dbeafe; color:#1d4ed8;`:`#f1f5f9; color:#475569;`}">
            ${e.mode===`duo`?`AST+SVG Duo`:e.mode===`hybrid-capsule`?`.ast.svg`:`AST Only`}
          </span>
          ${e.writtenToDisk?`<div style="font-size:0.7rem; color:#15803d; margin-top:2px;">✓ saved to disk</div>`:``}
        </td>
        <td style="padding:9px 6px; font-family:ui-monospace, monospace; font-size:0.76rem;">
          ${e.sourceBytes.toLocaleString()} B &rarr; <strong>${e.bytecodeBytes.toLocaleString()} B</strong>
          <div style="color:#0369a1;">(${e.savingsPercent>=0?`-${e.savingsPercent}%`:`+${Math.abs(e.savingsPercent)}%`})</div>
        </td>
        <td style="padding:9px 6px; font-family:ui-monospace, monospace; font-size:0.74rem;">
          ${e.wasmBootOk?`<span style="color:#15803d; font-weight:700;">✓ 448 KiB Boot OK</span><div style="color:#64748b;">${e.wasmManifestCount} rows &middot; ${e.wasmStateHex.slice(0,12)}…</div>`:`<span style="color:#dc2626; font-weight:700;">✕ ${J(e.wasmError||`Boot error`)}</span>`}
        </td>
        <td style="padding:9px 6px; font-family:ui-monospace, monospace; font-size:0.72rem; color:#475569;">
          ${e.sha256.slice(0,12)}…
        </td>
        <td style="padding:9px 6px; text-align:right; white-space:nowrap;">
          <button type="button" data-dl-idx="${t}" style="padding:4px 8px; border-radius:5px; border:1px solid #cbd5e1; background:#fff; color:#0f172a; font-weight:700; font-size:0.74rem; cursor:pointer;">⬇ .astb</button>
          <button type="button" data-wasm-idx="${t}" style="padding:4px 8px; border-radius:5px; border:none; background:#0f172a; color:#38bdf8; font-weight:700; font-size:0.74rem; cursor:pointer;">⚡ WASM</button>
          <button type="button" data-mount-idx="${t}" style="padding:4px 8px; border-radius:5px; border:none; background:#0369a1; color:#fff; font-weight:700; font-size:0.74rem; cursor:pointer;">▶ Player</button>
        </td>
      </tr>
    `).join(``),Fe.querySelectorAll(`[data-dl-idx]`).forEach(t=>{t.onclick=()=>{let n=e.artifacts[Number(t.dataset.dlIdx)];n&&i(n.id,n.astbData)}}),Fe.querySelectorAll(`[data-wasm-idx]`).forEach(t=>{t.onclick=()=>{let n=e.artifacts[Number(t.dataset.wasmIdx)];n&&Qe(n)}}),Fe.querySelectorAll(`[data-mount-idx]`).forEach(t=>{t.onclick=async()=>{let n=e.artifacts[Number(t.dataset.mountIdx)];n&&(await o(n),window.location.href=`${b}player?preset=${encodeURIComponent(n.id)}`)}}),e.artifacts.length>0&&!O&&Qe(e.artifacts[0])};u(!1).then(e=>{e.handle&&e.name&&(C=e.handle,w=e.name,T=e.permission,Ze())}),we.onchange=()=>{E=we.checked},Te.onclick=async()=>{try{let e=await c();C=e.handle,w=e.name,T=e.permission,Ze(),$(`Nominated folder "${e.name}". Click "Build All Duos in Folder" to compile.`)}catch(e){$(e?.message||`Folder selection cancelled.`,!0)}},Ae.onclick=async()=>{await n(),C=null,w=``,T=`none`,Ze(),$(`Removed persisted folder handle from IndexedDB.`)},Y.onclick=async()=>{if(C){$(`Scanning "${w}" and compiling .ast + .svg Duos into .astb...`);try{let e=await d({folderName:w,dirHandle:C,writeToDisk:E});T=e.wroteToLocalFolder?`granted`:T,Ze(),$e(e),$(`Built ${e.totalArtifacts} cartridges (${e.duoCount} Duos)`+(e.wroteToLocalFolder?` directly into ${w}/bytecode/`:` in memory.`))}catch(e){$(`Build failed: ${e?.message||e}`,!0)}}},ke.onclick=()=>X.click(),X.onchange=async()=>{if(!X.files||X.files.length===0)return;let e=X.files[0].webkitRelativePath||``,t=e.includes(`/`)?e.split(`/`)[0]:`Selected Folder`;$(`Compiling files from "${t}"...`);let n=await d({folderName:t,fileList:X.files,writeToDisk:!1});$e(n),$(`Compiled ${n.totalArtifacts} cartridges from "${t}".`),X.value=``};let et=async e=>{let t=await f(e);if(t.length===0){$(`No .ast / .ast.svg source files found in selection.`,!0);return}let n=await d({folderName:`Selected Duo Files`,entries:t,writeToDisk:!!(C&&E),dirHandle:C||void 0});$e(n),$(`Compiled ${n.totalArtifacts} Duo cartridge(s) to .astb (${n.totalBytecodeBytes} B total).`)};return Z.onclick=()=>Q.click(),Z.ondragover=e=>{e.preventDefault(),Z.style.borderColor=`#0369a1`,Z.style.background=`#eff6ff`},Z.ondragleave=()=>{Z.style.borderColor=`#94a3b8`,Z.style.background=`#f8fafc`},Z.ondrop=async e=>{e.preventDefault(),Z.style.borderColor=`#94a3b8`,Z.style.background=`#f8fafc`,e.dataTransfer?.files&&e.dataTransfer.files.length>0&&await et(e.dataTransfer.files)},Q.onchange=async()=>{Q.files&&Q.files.length>0&&(await et(Q.files),Q.value=``)},Me.onclick=async()=>{let e=await r({id:`ohm-duo-demo`,astText:`(:scene :id "ohm-duo-demo" :type "Sim" :title "Ohm's Law Duo Sample" :stage "KS3 PHYSICS" :duration 12.0
      (:vars ((:var :name "voltage" :val 9.0 :min 1 :max 24 :step 0.5 :label "Voltage (V)")
              (:var :name "resistance" :val 3.0 :min 1 :max 12 :step 0.5 :label "Resistance (Ω)")))
      (:keyframes ((:t 0.0 :title "Circuit Closed" :rule "I = V / R")
                   (:t 0.5 :title "Steady Current" :rule "Ammeter steady at 3.0 A")))
      (:bindings ((:target "#bulb-glow" :attr "opacity" :expr "Math.min(1, (vars.voltage / vars.resistance) / 8)")))
      (:gestures ((:draggable :target "#voltage-slider" :axis "x" :min 1 :max 24))))`,svgText:`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="480" fill="#0f172a"/><rect x="120" y="140" width="560" height="200" rx="24" fill="none" stroke="#38bdf8" stroke-width="4"/><circle id="bulb-glow" cx="680" cy="240" r="36" fill="#facc15"/><circle id="voltage-slider" cx="400" cy="140" r="14" fill="#38bdf8"/></svg>`});$e({folderName:`Built-in Sample Duo`,wroteToLocalFolder:!1,builtAt:Date.now(),totalArtifacts:1,duoCount:1,failedCount:0,totalSourceBytes:e.sourceBytes,totalBytecodeBytes:e.bytecodeBytes,artifacts:[e],manifestJson:{schemaVersion:`everyman-astb-duo/1.0`,entries:[{id:e.id,bytecodeBytes:e.bytecodeBytes,sha256:e.sha256}]},checksumsJson:{[`${e.id}.astb`]:e.sha256},errors:[]}),$(`Compiled & booted Sample Duo (${e.bytecodeBytes} B .astb, OP_SVG_COMPANION embedded).`)},Ie.onclick=async()=>{if(D){for(let e of D.artifacts)await o(e);$(`Mounted ${D.artifacts.length} compiled Duo cartridge(s) into local IndexedDB Vault.`)}},Le.onclick=()=>{if(!D)return;let e=new Blob([JSON.stringify(D.manifestJson,null,2)],{type:`application/json`}),t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=`scenes.manifest.json`,n.style.display=`none`,document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(t),n.remove()},500)},Ke.onchange=()=>{let e=Ke.value;m({action:`set_render_mode`,surfaceId:L.surfaceId,mode:e})},qe.onclick=()=>{if(Ge.style.display!==`none`){Ge.style.display=`none`;return}let e=JSON.stringify(p(L.surfaceId),null,2);Ge.textContent=e,Ge.style.display=`block`},Je.onclick=()=>{L.dispatchTuple(0,l.TOGGLE_PLAY,0,0)},Ye.onclick=()=>{L.dispatchTuple(0,l.RESET,0,0)},Xe.onclick=()=>{R&&=(R(),null),Re.style.display=`none`,O=null},Ze(),S}export{Y as default,Y as renderCurriculumStudioPage};