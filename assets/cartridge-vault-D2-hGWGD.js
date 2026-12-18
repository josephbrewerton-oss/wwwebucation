const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/astBytecode-BsnooiFG.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/filmCartridgeBuilder-DJdKX9kk.js","assets/swfAstParser-qfcV1Qz2.js","assets/boot-core-C251ST24.js"])))=>i.map(i=>d[i]);
import{n as e}from"./rolldown-runtime-BLXQ4ufn.js";import{G as t,Q as n,U as r,Y as i,_t as a,a as o,ct as s,dt as c,l,m as u,o as d,p as f,r as p,rt as m,u as h}from"./boot-core-C251ST24.js";import{M as g,f as _,k as v}from"./bsl-engine-DWNjjDYH.js";async function y(e){let t=new TextEncoder().encode(e);if(typeof CompressionStream<`u`)try{let e=new Blob([t]).stream().pipeThrough(new CompressionStream(`gzip`)),n=await(await new Response(e).blob()).arrayBuffer();return new Uint8Array(n)}catch(e){console.warn(`[cartridgeCompression] CompressionStream failed, falling back to raw bytes:`,e)}return t}async function b(e){if(typeof DecompressionStream<`u`)try{let t=new Blob([e]).stream().pipeThrough(new DecompressionStream(`gzip`));return await(await new Response(t).blob()).text()}catch{return new TextDecoder().decode(e)}return new TextDecoder().decode(e)}function x(e){let t=``,n=e.byteLength;for(let r=0;r<n;r++)t+=String.fromCharCode(e[r]);return btoa(t)}function S(e){let t=atob(e),n=t.length,r=new Uint8Array(n);for(let e=0;e<n;e++)r[e]=t.charCodeAt(e);return r}async function ee(e){let t=JSON.stringify(e),n=new TextEncoder().encode(t).byteLength,r=await y(t),i=r.byteLength,a=n>0?Math.round((n-i)/n*100):0,o={id:e.id,title:e.title,originalBytes:n,compressedBytes:i,savingsPercent:a,timestamp:Date.now()};return{compressedBytes:r,base64:x(r),metadata:o}}async function te(e){let t;t=typeof e==`string`?S(e):e instanceof ArrayBuffer?new Uint8Array(e):e;let n=await b(t),r=JSON.parse(n);if(!r||typeof r!=`object`||!r.id)throw Error(`Decompressed data is not a valid CartridgeDefinition`);return r}async function ne(e){let t;if(typeof e==`string`)t=S(e);else if(e instanceof Uint8Array)t=e;else if(e&&typeof e==`object`&&e.compressedBase64)t=S(e.compressedBase64);else throw Error(`Invalid bundle payload format`);let n=await b(t),r=JSON.parse(n);if(!Array.isArray(r))throw Error(`Decompressed bundle is not an array of cartridges`);return r}var C=[{id:`welcome`,base:`welcome`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Welcome to Lumina Player`,stage:`PORTAL APPARATUS & SIMULATOR`,oakId:`OAK-PORTAL-000`,oakUnit:`portal-apparatus-showcase`,subject:`General Curriculum`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/general/welcome`,section:`Curriculum Cartridges`,hasCheckpoints:!0,checkpointCount:1},{id:`church-tour`,base:`church-tour`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Tour of a Catholic Church: Sacred Architecture & Liturgical Spaces`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-001`,oakUnit:`ks2-re-catholic-sacred-architecture`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/church-tour`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`altar-anatomy`,base:`altar-anatomy`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Catholic Altar: Sacred Anatomy, Types & Appointments`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-002`,oakUnit:`ks2-re-catholic-altar-mensa-relics`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/altar-anatomy`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`holy-oils`,base:`holy-oils`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Three Holy Oils & The Sacred Ambry (Olea Sancta)`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-003`,oakUnit:`ks2-re-catholic-holy-oils-ambry`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/holy-oils`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`holy-water-thurifer`,base:`holy-water-thurifer`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Holy Water & The Thurible: Asperges, Incense & Sacramental Purification`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-004`,oakUnit:`ks2-re-catholic-asperges-incensations`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/holy-water-thurifer`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`first-communion`,base:`first-communion`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`First Holy Communion & Eucharistic Adoration: Receiving Jesus with Reverence & Love`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-005`,oakUnit:`ks2-re-catholic-first-holy-communion`,subject:`Catholic Life`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/first-communion`,section:`Sacred Liturgy & Sacraments`,hasCheckpoints:!0,checkpointCount:3},{id:`triduum-easter`,base:`triduum-easter`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Sacred Paschal Triduum & Easter: Upper Room, Cross & Lumen Christi`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-006`,oakUnit:`ks2-re-catholic-paschal-triduum`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/triduum-easter`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`seven-sacraments`,base:`seven-sacraments`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Seven Holy Sacraments: Visible Signs of Invisible Grace`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-008`,oakUnit:`ks2-re-catholic-seven-sacraments`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/seven-sacraments`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`liturgical-calendar`,base:`liturgical-calendar`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Catholic Liturgical Year: Sacred Seasons & Colors`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-009`,oakUnit:`ks2-re-catholic-liturgical-seasons`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/liturgical-calendar`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`liturgical-postures`,base:`liturgical-postures`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Sacred Postures & Gestures: Praying with Mind, Heart & Body`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-010`,oakUnit:`ks2-re-catholic-liturgical-postures-prayer`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/liturgical-postures`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`ten-commandments`,base:`ten-commandments`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Ten Commandments & Moral Law: The Two Tablets of Sinai`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-015`,oakUnit:`ks2-re-catholic-decalogue-moral-law`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/ten-commandments`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`order-of-the-mass`,base:`order-of-the-mass`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Order of the Holy Mass: Source & Summit of Catholic Life`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-016`,oakUnit:`ks2-re-catholic-order-of-mass`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/order-of-the-mass`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:2},{id:`sacred-objects`,base:`sacred-objects`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Sacred Vessels, Linens, Sanctuary Appointments & Vestments of the Catholic Church`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-017`,oakUnit:`ks2-re-catholic-sacred-vessels-vestments`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/sacred-objects`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:2},{id:`eucharistic-procession-film`,base:`eucharistic-procession-film`,type:`Film`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Solemn Eucharistic Procession: Liturgical Film & Sacred Vectors`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-018`,oakUnit:`ks2-re-catholic-eucharistic-procession`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/eucharistic-procession-film`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:2},{id:`rosary-mysteries`,base:`rosary-mysteries`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Holy Rosary: 20 Scriptural Mysteries & Chaplet Explorer`,stage:`CATHOLIC LIFE & RE`,oakId:`OAK-KS2-RE-019`,oakUnit:`ks2-re-catholic-rosary-twenty-mysteries`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/rosary-mysteries`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`stations-of-the-cross`,base:`stations-of-the-cross`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Stations of the Cross: Via Crucis & Sacred Passion`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS2-RE-020`,oakUnit:`ks2-re-catholic-via-crucis-stations`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/stations-of-the-cross`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`liturgy-of-the-hours`,base:`liturgy-of-the-hours`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Liturgy of the Hours: Sanctifying Time Through the Divine Office`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS3-RE-007`,oakUnit:`ks3-re-catholic-divine-office-psalms`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/liturgy-of-the-hours`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`catholic-rites`,base:`catholic-rites`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The 24 Catholic Rites & Churches: Unity in Diversity Across East & West`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS3-RE-011`,oakUnit:`ks3-re-catholic-sacramental-rites`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/catholic-rites`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:2},{id:`cst-virtues`,base:`cst-virtues`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`Catholic Social Teaching & Virtues: Gospel Love in Daily Action`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS3-RE-012`,oakUnit:`ks3-re-catholic-social-teaching-virtues`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/cst-virtues`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:2},{id:`latin-mass-prayers`,base:`latin-mass-prayers`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Latin Mass Prayers Chapel: 15 Sacred Prayers & Gregorian Chant`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS3-RE-013`,oakUnit:`ks3-re-catholic-traditional-latin-prayers`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/latin-mass-prayers`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:4},{id:`nicene-creed`,base:`nicene-creed`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Nicene & Apostles' Creed: Credo in Unum Deum`,stage:`CATHOLIC LIFE`,oakId:`OAK-KS3-RE-014`,oakUnit:`ks3-re-catholic-creed-profession-faith`,subject:`Religious Education`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/religious/nicene-creed`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!0,checkpointCount:3},{id:`times-tables`,base:`times-tables`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Times Tables: 1× to 12× Standard School Multiplication Chart & Grid`,stage:`KS1/KS2 MATHS`,oakId:`OAK-KS1-MAT-006`,oakUnit:`ks1-maths-arithmetic-multiplication-arrays`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/times-tables`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`math-fishing`,base:`math-fishing`,type:`App`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Math Pond: Number Bonds Fishing Game`,stage:`KS1/KS2 MATHS`,oakId:`OAK-KS1-MAT-007`,oakUnit:`ks1-maths-arithmetic-number-bonds`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/math-fishing`,section:`Mathematics & Geometry`,hasCheckpoints:!1,checkpointCount:0},{id:`bodmas`,base:`bodmas`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`BODMAS / BIDMAS: Area Physics, Brackets, Indices & Solve Arena`,stage:`KS2/KS3 MATHS`,oakId:`OAK-KS2-MAT-004`,oakUnit:`ks2-maths-arithmetic-order-operations`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/bodmas`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`fractions`,base:`fractions`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Fractions: Why Common Denominators Rule`,stage:`KS2 MATHS`,oakId:`OAK-KS2-MAT-005`,oakUnit:`ks2-maths-arithmetic-common-denominators`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/fractions`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`pythagoras`,base:`pythagoras`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Pythagoras' Theorem (a² + b² = c²)`,stage:`KS3 GEOMETRY`,oakId:`OAK-KS3-MAT-001`,oakUnit:`units`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/pythagoras`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:4},{id:`algebra-balance`,base:`algebra-balance`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`⚖️ Algebraic Balance Scale: Hands-On Linear Equation Solver`,stage:`KS2/KS3 MATHS`,oakId:`OAK-KS3-MAT-003`,oakUnit:`ks3-maths-algebra-linear-equations`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/algebra-balance`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`jacobs-ladder-primes`,base:`jacobs-ladder-primes`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Jacob's Ladder of Prime Bricks`,stage:`KS2/KS3 MATHEMATICS`,oakId:`OAK-KS3-MAT-099`,oakUnit:`ks3-maths-number-theory-prime-distribution`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/jacobs-ladder-primes`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:3},{id:`calculus-curves`,base:`calculus-curves`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Calculus: Tangent Slopes & Definite Integrals`,stage:`GCSE & A-LEVEL MATHS`,oakId:`OAK-KS4-MAT-002`,oakUnit:`ks4-maths-calculus-tangents`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/calculus-curves`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`kinetic-gas`,base:`kinetic-gas`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Kinetic Gas Theory & Boyle's Law`,stage:`KS3/KS4 PHYSICS & CHEMISTRY`,oakId:`OAK-KS3-SCI-001`,oakUnit:`m³`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/kinetic-gas`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`atom`,base:`atom`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`Atomic Structure: Bohr Shells, Ions & Isotopes`,stage:`KS3 CHEMISTRY`,oakId:`OAK-KS3-SCI-003`,oakUnit:`ks3-chemistry-atomic-structure-ions-isotopes`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/atom`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`photosynthesis`,base:`photosynthesis`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Photosynthesis: The Green Solar Engine`,stage:`KS3 BIOLOGY`,oakId:`OAK-KS3-SCI-004`,oakUnit:`%`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/photosynthesis`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`dna-helix`,base:`dna-helix`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`Genetics: DNA Base Pairing & Transcription`,stage:`KS3 GENETICS`,oakId:`OAK-KS3-SCI-005`,oakUnit:`ks3-biology-genetics-dna-transcription`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/dna-helix`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`solar-system`,base:`solar-system`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`Solar System: Heliocentric Planetary Motion`,stage:`KS3 SCIENCE`,oakId:`OAK-KS3-SCI-006`,oakUnit:`ks3-physics-space-solar-system-gravity`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/solar-system`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`velocity`,base:`velocity`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Kinematics: Velocity & Distance-Time Vectors`,stage:`KS3 PHYSICS`,oakId:`OAK-KS3-SCI-007`,oakUnit:`m/s`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/velocity`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`inverted-pendulum-dyno`,base:`pendulum_dyno`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Inverted Pendulum Dynamical System: Cart-Pole State Control`,stage:`KS3 PHYSICS`,oakId:`OAK-KS3-SCI-010`,oakUnit:`ks3-physics-inverted-pendulum-dyno`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/inverted-pendulum-dyno`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`science-crossword`,base:`science-crossword`,type:`App`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`KS3 Science Vocabulary Crossword`,stage:`KS3 SCIENCE`,oakId:`OAK-KS3-SCI-010`,oakUnit:`ks3-science-vocabulary-crossword`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/science-crossword`,section:`Natural Sciences & Physics`,hasCheckpoints:!1,checkpointCount:0},{id:`phonics-lab`,base:`phonics-lab`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Early Phonics: Sound Buttons & Blending Mat`,stage:`EYFS/KS1 ENGLISH`,oakId:`OAK-KS1-ENG-001`,oakUnit:`ks1-english-reading-phonics-sound-buttons`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/phonics-lab`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:3},{id:`phonics-screening`,base:`phonics-screening`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`Year 1 Phonics Screening Check & Alien Words`,stage:`EARLY YEARS & KS1 PHONICS`,oakId:`OAK-KS1-ENG-002`,oakUnit:`ks1-english-reading-phonics-alien-words`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/phonics-screening`,section:`English Literature & Phonics`,hasCheckpoints:!1,checkpointCount:0},{id:`spelling-bee`,base:`spelling-bee`,type:`App`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Spelling Bee Championship: KS1 to KS3 Orthography`,stage:`KS1/KS2/KS3 ENGLISH`,oakId:`OAK-KS2-ENG-003`,oakUnit:`ks2-english-writing-orthography-spelling`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/spelling-bee`,section:`English Literature & Phonics`,hasCheckpoints:!1,checkpointCount:0},{id:`shakespeare`,base:`shakespeare`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`The Globe Theatre (1599): Elizabethan Stage & Iambic Pentameter`,stage:`KS3/KS4 ENGLISH LITERATURE`,oakId:`OAK-KS3-ENG-004`,oakUnit:`BPM`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/shakespeare`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:3},{id:`shakespeare-macbeth`,base:`shakespeare-macbeth`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Macbeth: 5-Act Dramatic Tragedy, Moral Fall & Soliloquies`,stage:`KS3/KS4 ENGLISH LITERATURE`,oakId:`OAK-KS4-ENG-005`,oakUnit:`BPM`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/shakespeare-macbeth`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:3},{id:`water-cycle`,base:`water-cycle`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Water Cycle: Continuous Earth Cycle`,stage:`KS2 GEOGRAPHY`,oakId:`OAK-KS2-GEO-001`,oakUnit:`°C`,subject:`Geography`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/geography/water-cycle`,section:`Geography & Earth Sciences`,hasCheckpoints:!0,checkpointCount:3},{id:`mountain-elevation`,base:`mountain-elevation`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Mountain Altitude: Elevation, Hypotenuse & Atmospheric Science`,stage:`KS2/KS3 MATHS & GEOGRAPHY`,oakId:`OAK-KS2-GEO-002`,oakUnit:`°C`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/mountain-elevation`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`europe-map`,base:`europe-map`,type:`App`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Interactive Map of Europe: Countries, Capitals & Atlas`,stage:`KS2/KS3 GEOGRAPHY`,oakId:`OAK-KS2-GEO-005`,oakUnit:`ks2-ks3-geography-europe-countries-capitals-atlas`,subject:`Geography`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/geography/europe-map`,section:`Geography & Earth Sciences`,hasCheckpoints:!1,checkpointCount:0},{id:`river-landforms`,base:`river-landforms`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`River Course & Landforms: Source to Estuary`,stage:`KS2/KS3 GEOGRAPHY`,oakId:`OAK-KS3-GEO-002`,oakUnit:`m³/s`,subject:`Geography`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/geography/river-landforms`,section:`Geography & Earth Sciences`,hasCheckpoints:!0,checkpointCount:3},{id:`languages`,base:`languages`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`MFL & Polyglot Studio: Spanish, French & Latin`,stage:`KS2/KS3 MFL`,oakId:`OAK-KS2-MFL-001`,oakUnit:`ks2-languages-mfl-polyglot-studio`,subject:`Languages`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/languages/languages`,section:`Languages & Inclusion`,hasCheckpoints:!0,checkpointCount:3},{id:`bsl-fingerspelling`,base:`bsl-fingerspelling`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`BSL: 3D British Sign Language Two-Handed Fingerspelling`,stage:`ACCESSIBILITY & LANGUAGES`,oakId:`OAK-KS2-INC-001`,oakUnit:`x`,subject:`Languages`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/languages/bsl-fingerspelling`,section:`Languages & Inclusion`,hasCheckpoints:!0,checkpointCount:2},{id:`bbc-model-b`,base:`bbc-model-b`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`BBC Micro Model B: 6502 Computing & BBC BASIC`,stage:`KS2 & KS3 COMPUTING`,oakId:`OAK-KS2-COM-012`,oakUnit:`ks2-computing-history-algorithms-bbc-micro`,subject:`Computing`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/computing/bbc-model-b`,section:`Computing & Design Technology`,hasCheckpoints:!0,checkpointCount:2},{id:`fish-tank`,base:`fish-tank`,type:`App`,kind:`benchmark`,isPlayableScene:!0,has3D:!1,label:`Aquarium Stress Benchmark: Vector Point & FPS Limiter`,stage:`BENCHMARK & STRESS LAB`,oakId:`OAK-KS3-COM-001`,oakUnit:`ks3-computing-systems-stress-benchmarks`,subject:`Computing`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/computing/fish-tank`,section:`Computing & Design Technology`,hasCheckpoints:!1,checkpointCount:0},{id:`modular-bricks`,base:`modular-bricks`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Modular Brick Engineering & 3D Spatial Geometry`,stage:`KS2/KS3 DESIGN & TECH`,oakId:`OAK-KS3-DT-001`,oakUnit:`ks3-design-technology-modular-structures-spatial-geometry`,subject:`Computing`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/computing/modular-bricks`,section:`Computing & Design Technology`,hasCheckpoints:!0,checkpointCount:2},{id:`tudor-timeline`,base:`tudor-timeline`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Tudor Britain & The Reformation (1485–1603)`,stage:`KS2/KS3 HISTORY`,oakId:`OAK-KS3-HIS-001`,oakUnit:`ks2-history-tudor-timeline`,subject:`History`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/history/tudor-timeline`,section:`History & Humanities`,hasCheckpoints:!0,checkpointCount:3},{id:`breadboard-components`,base:`breadboard-components`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Solderless Breadboard & Ohm's Law Lab`,stage:`KS3/GCSE PHYSICS & D&T`,oakId:`OAK-KS3-PHY-048`,oakUnit:`ks3-physics-electricity-breadboard-circuits`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/breadboard-components`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`enzyme-denaturation`,base:`enzyme-denaturation`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Enzyme Catalysis & Denaturation`,stage:`KS4 GCSE BIOLOGY`,oakId:`OAK-KS4-BIO-001`,oakUnit:`°C`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/enzyme-denaturation`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`rates-of-reaction`,base:`rates-of-reaction`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Rates of Reaction & Collision Theory`,stage:`KS4 GCSE CHEMISTRY`,oakId:`OAK-KS4-CHM-001`,oakUnit:`°C`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/rates-of-reaction`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`acid-alkali-titration`,base:`acid-alkali-titration`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Acid-Alkali Titration & pH Curve`,stage:`KS4 GCSE CHEMISTRY`,oakId:`OAK-KS4-CHM-002`,oakUnit:`cm³`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/acid-alkali-titration`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`osmosis-membrane`,base:`osmosis-membrane`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Osmosis & Semi-Permeable Membrane Flux`,stage:`KS4 GCSE BIOLOGY`,oakId:`OAK-KS4-BIO-002`,oakUnit:`M`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/osmosis-membrane`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`acid-base-lab`,base:`acid-base-lab`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Acid-Base Titration Lab`,stage:`KS3/KS4 CHEMISTRY`,oakId:`OAK-KS4-SCI-ACIDBASE`,oakUnit:`ks4-science-acid-base-lab`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/acid-base-lab`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`alphabet-basics`,base:`alphabet-basics`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Alphabet Basics: Paired Case & Sound Bridge`,stage:`EYFS & LANGUAGES`,oakId:`EYFS-LIT-001`,oakUnit:`eyfs-send-alphabet-basics`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/alphabet-basics`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`backgammon`,base:`backgammon`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Backgammon — Classic Strategy & Probability`,stage:`MATHEMATICS & STRATEGY`,oakId:`OAK-KS3-MAT-BACKGAMMON`,oakUnit:`ks3-mathematics-backgammon`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/backgammon`,section:`Mathematics & Geometry`,hasCheckpoints:!1,checkpointCount:0},{id:`balancing-chemical`,base:`balancing-chemical`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Balancing Chemical Equations`,stage:`KS3/KS4 CHEMISTRY`,oakId:`OAK-KS4-SCI-BALANCING`,oakUnit:`ks4-science-balancing-chemical`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/balancing-chemical`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`cell-diagram-lab`,base:`cell-diagram-lab`,type:`App`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Plant Cell Drag-and-Drop Diagram Lab`,stage:`KS3 BIOLOGY`,oakId:`OAK-KS3-SCI-CELLDIAGR`,oakUnit:`ks3-science-cell-diagram-lab`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/cell-diagram-lab`,section:`Natural Sciences & Physics`,hasCheckpoints:!1,checkpointCount:0},{id:`chess`,base:`chess`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Chess — Strategy & Tactical Engine`,stage:`MATHEMATICS & STRATEGY`,oakId:`OAK-KS3-MAT-CHESS`,oakUnit:`ks3-mathematics-chess`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/chess`,section:`Mathematics & Geometry`,hasCheckpoints:!1,checkpointCount:0},{id:`domino-multiplication`,base:`domino-multiplication`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`🁊 Kinematic Domino Multiplication: Equal Groups & Commutative Law`,stage:`KS2 MATHS`,oakId:`OAK-KS2-MAT-DOM`,oakUnit:`ks2-multiplication-arrays`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/domino-multiplication`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`draughts`,base:`draughts`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Draughts — Strategy & Mandatory Jumps`,stage:`MATHEMATICS & STRATEGY`,oakId:`OAK-KS3-MAT-DRAUGHTS`,oakUnit:`ks3-mathematics-draughts`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/draughts`,section:`Mathematics & Geometry`,hasCheckpoints:!1,checkpointCount:0},{id:`electric-circuits`,base:`electric-circuits`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Electrical Circuits & Ohm's Law (V = I × R)`,stage:`KS2/KS3 PHYSICS`,oakId:`OAK-KS2-SCI-ELECTRICC`,oakUnit:`V`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/electric-circuits`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`electronic-project-lab`,base:`electronic-project-lab`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`150-in-1 Electronic Project Lab (DC, AC, Radio & Swappable ICs)`,stage:`KS3/KS4 ELECTRONICS & PHYSICS`,oakId:`OAK-KS3-DT-ELECTRONICLAB`,oakUnit:`Hz`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/electronic-project-lab`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:4},{id:`faraday-induction`,base:`faraday-induction`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Faraday's Electromagnetic Induction`,stage:`KS4 PHYSICS`,oakId:`OAK-KS4-SCI-FARADAY`,oakUnit:`ks4-science-faraday-induction`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/faraday-induction`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`lumina-train-showreel`,base:`lumina-train-showreel`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Lumina Train Showreel`,stage:`STEM`,oakId:`OAK-KS3-COM-TRAINSHW`,oakUnit:`ks3-computing-lumina-train-showreel`,subject:`Computing`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/lumina-train-showreel`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`oak-data-algorithms-sequencing`,base:`oak-data-algorithms-sequencing`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Algorithms, Sequencing & Logic`,stage:`Key Stage 2`,oakId:`OAK-KS3-COM-OAKDATAA`,oakUnit:`Algorithms and Sequencing`,subject:`Computing`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/computing/oak-data-algorithms-sequencing`,section:`Computing & Design Technology`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-angles-triangles`,base:`oak-data-angles-triangles`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Angles, Triangles & Geometry`,stage:`Key Stage 2`,oakId:`OAK-KS3-GEN-OAKDATAA`,oakUnit:`Angles and Triangles`,subject:`Mathematics`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/general/oak-data-angles-triangles`,section:`Curriculum Cartridges`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-cell-biology`,base:`oak-data-cell-biology`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Cell Biology & Organelles`,stage:`Key Stage 3`,oakId:`OAK-KS3-GEN-OAKDATAC`,oakUnit:`Cell Biology`,subject:`Science`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/general/oak-data-cell-biology`,section:`Curriculum Cartridges`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-electric-circuits`,base:`oak-data-electric-circuits`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Electric Circuits & Conductors`,stage:`Key Stage 2`,oakId:`OAK-KS3-SCI-OAKDATAE`,oakUnit:`Circuits and Conductors`,subject:`Science`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/science/oak-data-electric-circuits`,section:`Natural Sciences & Physics`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-fractions-decimals`,base:`oak-data-fractions-decimals`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Fractions, Decimals & Percentages`,stage:`Key Stage 2`,oakId:`OAK-KS3-MAT-OAKDATAF`,oakUnit:`Fractions and Decimals`,subject:`Mathematics`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/mathematics/oak-data-fractions-decimals`,section:`Mathematics & Geometry`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-phonics-screening`,base:`oak-data-phonics-screening`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Phonics, Digraphs & Alien Words`,stage:`Key Stage 1`,oakId:`OAK-KS3-ENG-OAKDATAP`,oakUnit:`Phonics & Simple Sentences`,subject:`English`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/english/oak-data-phonics-screening`,section:`English Literature & Phonics`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-re-nicene-creed`,base:`oak-data-re-nicene-creed`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`The Nicene Creed & Trinity`,stage:`Key Stage 2`,oakId:`OAK-KS3-RE-OAKDATAR`,oakUnit:`The Nicene Creed & Trinity`,subject:`Religious Education (Catholic)`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/religious/oak-data-re-nicene-creed`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-re-sacraments`,base:`oak-data-re-sacraments`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`The Seven Sacraments & Holy Eucharist`,stage:`Key Stage 2`,oakId:`OAK-KS3-RE-OAKDATAR`,oakUnit:`The Holy Eucharist & Sacraments`,subject:`Religious Education (Catholic)`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/religious/oak-data-re-sacraments`,section:`Catholic Life & Faith Formation`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-seasonal-changes`,base:`oak-data-seasonal-changes`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Seasonal Changes & Earth Cycles`,stage:`Key Stage 1`,oakId:`OAK-KS3-GEN-OAKDATAS`,oakUnit:`Seasonal Changes`,subject:`Science`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/general/oak-data-seasonal-changes`,section:`Curriculum Cartridges`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-spanish-foundations`,base:`oak-data-spanish-foundations`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Spanish Greetings & Verbs`,stage:`Key Stage 2`,oakId:`OAK-KS3-LAN-OAKDATAS`,oakUnit:`Spanish Greetings & Introductions`,subject:`Spanish`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/languages/oak-data-spanish-foundations`,section:`Languages & Inclusion`,hasCheckpoints:!1,checkpointCount:0},{id:`oak-data-states-of-matter`,base:`oak-data-states-of-matter`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`States of Matter & Particle Theory`,stage:`Key Stage 2`,oakId:`OAK-KS3-GEN-OAKDATAS`,oakUnit:`States of Matter`,subject:`Science`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/general/oak-data-states-of-matter`,section:`Curriculum Cartridges`,hasCheckpoints:!1,checkpointCount:0},{id:`ohms-law-lab`,base:`ohms-law-lab`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Ohm's Law Circuit Lab`,stage:`KS3/KS4 PHYSICS`,oakId:`OAK-KS4-SCI-OHMSLAW`,oakUnit:`ks4-science-ohms-law-lab`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/ohms-law-lab`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2},{id:`pendulum-lab`,base:`pendulum-lab`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Pendulum Harmonic Lab`,stage:`KS3/KS4 PHYSICS`,oakId:`OAK-KS4-MAT-PENDULUM`,oakUnit:`ks4-mathematics-pendulum-lab`,subject:`Mathematics`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/mathematics/pendulum-lab`,section:`Mathematics & Geometry`,hasCheckpoints:!0,checkpointCount:2},{id:`pipeline-sample`,base:`pipeline-sample`,type:`App`,kind:`data`,isPlayableScene:!1,has3D:!1,label:`Sample Physics Knowledge Nodes`,stage:`KS3`,oakId:`OAK-KS3-GEN-PIPELINES`,oakUnit:`ks3-generalcurriculum-pipeline-sample`,subject:`General Curriculum`,isCore:!1,featured:!1,tier:`recall`,mount:`/curriculum/general/pipeline-sample`,section:`Curriculum Cartridges`,hasCheckpoints:!1,checkpointCount:0},{id:`power-grid`,base:`power-grid`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`National Power Grid & Renewables Balancer`,stage:`KS2/KS3/KS4 SCIENCE & GEOGRAPHY`,oakId:`OAK-KS3-SCI-POWERGRID`,oakUnit:`hr`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/power-grid`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:3},{id:`practice-arena`,base:`practice-arena`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!0,label:`Interactive Practice Arena: Diagnostic Checkpoints`,stage:`PRACTICE ARENA`,oakId:`OAK-CROSS-PRACTICE-001`,oakUnit:`national-curriculum-practice-arena`,subject:`General Curriculum`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/general/practice-arena`,section:`Curriculum Cartridges`,hasCheckpoints:!1,checkpointCount:0},{id:`reader-cake-lake`,base:`reader-cake-lake`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Decodable Book 5: The Cake by the Lake (Level 5 · Split Digraphs & Alternatives)`,stage:`EYFS/KS1 PHONICS`,oakId:`OAK-KS1-ENG-R05`,oakUnit:`ks1-english-decodable-book-5-cake-lake`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/reader-cake-lake`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`reader-cloud-owl`,base:`reader-cloud-owl`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Decodable Book 7: The Cloud Owl (Level 7 · Phase 5 Diphthongs & Fluency)`,stage:`EYFS/KS1 PHONICS`,oakId:`OAK-KS1-ENG-R07`,oakUnit:`ks1-english-decodable-book-7-cloud-owl`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/reader-cloud-owl`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`reader-frog-log`,base:`reader-frog-log`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Decodable Book 4: The Frog on a Log (Level 4 · Consonant Blends)`,stage:`EYFS/KS1 PHONICS`,oakId:`OAK-KS1-ENG-R04`,oakUnit:`ks1-english-decodable-book-4-frog-log`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/reader-frog-log`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`reader-pat-sat`,base:`reader-pat-sat`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Decodable Book 1: Pat Sat (Level 1 · Set 1 & 2 (SATPIN))`,stage:`EYFS/KS1 PHONICS`,oakId:`OAK-KS1-ENG-R01`,oakUnit:`eyfs-english-decodable-book-1-pat-sat`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/reader-pat-sat`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`reader-red-dog`,base:`reader-red-dog`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Decodable Book 2: The Red Dog (Level 2 · Phase 2 CVC)`,stage:`EYFS/KS1 PHONICS`,oakId:`OAK-KS1-ENG-R02`,oakUnit:`eyfs-english-decodable-book-2-red-dog`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/reader-red-dog`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`reader-ship-rain`,base:`reader-ship-rain`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Decodable Book 3: A Ship in the Rain (Level 3 · Phase 3 Digraphs)`,stage:`EYFS/KS1 PHONICS`,oakId:`OAK-KS1-ENG-R03`,oakUnit:`ks1-english-decodable-book-3-ship-rain`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/reader-ship-rain`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`reader-star-train`,base:`reader-star-train`,type:`Slide`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Decodable Book 6: The Star Train (Level 6 · Phase 4–5 Digraphs & Trigraphs)`,stage:`EYFS/KS1 PHONICS`,oakId:`OAK-KS1-ENG-R06`,oakUnit:`ks1-english-decodable-book-6-star-train`,subject:`English`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/english/reader-star-train`,section:`English Literature & Phonics`,hasCheckpoints:!0,checkpointCount:2},{id:`vector-racing`,base:`vector-racing`,type:`Sim`,kind:`lab`,isPlayableScene:!0,has3D:!1,label:`Vector Racing: 2D Kinematics Grand Prix`,stage:`STEM`,oakId:`OAK-KS3-GEN-VECTORRAC`,oakUnit:`ks3-generalcurriculum-vector-racing`,subject:`Science`,isCore:!0,featured:!1,tier:`core`,mount:`/curriculum/science/vector-racing`,section:`Natural Sciences & Physics`,hasCheckpoints:!0,checkpointCount:2}];function w(e,t,n,r,i){return`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="data-bg-${r}" cx="50%" cy="40%" r="65%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#090d16" />
    </radialGradient>
    <linearGradient id="data-accent-${r}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#3b82f6" />
    </linearGradient>
  </defs>
  <rect width="800" height="480" fill="url(#data-bg-${r})" rx="16" />
  <rect x="40" y="40" width="720" height="400" rx="12" fill="#0f172a" fill-opacity="0.85" stroke="#0284c7" stroke-width="2" stroke-dasharray="6,4" />
  <circle cx="400" cy="140" r="50" fill="#0284c7" fill-opacity="0.2" stroke="#38bdf8" stroke-width="3" />
  <text x="400" y="156" font-size="42" text-anchor="middle">${i}</text>
  <text x="400" y="235" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">${e}</text>
  <text x="400" y="270" fill="#38bdf8" font-size="13" font-weight="800" text-anchor="middle" letter-spacing="2">${t.toUpperCase()} • ${n.toUpperCase()}</text>
  <rect x="260" y="300" width="280" height="38" rx="19" fill="url(#data-accent-${r})" />
  <text x="400" y="324" fill="#ffffff" font-size="13" font-weight="900" text-anchor="middle" letter-spacing="1">📊 ${r} DIAGNOSTIC QUESTIONS</text>
  <text x="400" y="375" fill="#94a3b8" font-size="12" font-weight="600" text-anchor="middle">⚡ Zero-Latency Modular Data Deck • Mounts Instantly in Practice Lab</text>
</svg>`}var re={stage:`Key Stage 2`,subject:`Science`,unit:`States of Matter`,axiom:`Matter consists of particles in continuous motion; thermal energy transfers alter physical state without changing chemical identity.`,trap:`Believing that gases have zero mass, or confusing boiling with smoke.`,socraticPivot:`What happens to the spacing and speed of particles when thermal energy is transferred to a solid?`,hook:`Why does an ice lolly melt in the summer sun, but puddle water disappears without boiling?`,guidedStep:`Trace particle kinetic velocity and intermolecular bonding across solid, liquid, and gas phases.`,questions:[{id:`som-1`,prompt:`Why does liquid water take the shape of its container, whereas ice retains a rigid fixed shape?`,options:[`Water particles can slide past each other, while ice particles are fixed in a vibrating lattice`,`Ice particles are completely motionless with zero kinetic energy`,`Water molecules are physically smaller and lighter than ice molecules`,`Ice particles are held together by gravitational pull rather than chemical bonds`],answer:0,hint:`Think about whether the particles are locked in place or free to move around one another.`,explanation:`In a solid (ice), particles vibrate in fixed positions within a rigid lattice. In a liquid (water), particles have enough kinetic energy to slide past each other while remaining in contact.`,tier:`application`,misconceptions:[`Correct! Fluidity emerges from particles being able to slide past one another.`,`Misconception: Solid particles continuously vibrate at all temperatures above absolute zero (-273.15°C).`,`Misconception: Ice and liquid water consist of identical H2O molecules with the same mass.`,`Misconception: Intermolecular forces, not gravity, hold microscopic particles together.`]},{id:`som-2`,prompt:`When water boils at 100°C in an open kettle, what happens to the bubbles that rise to the surface?`,options:[`They are gaseous water vapor (steam) produced by liquid water changing state`,`They are trapped air bubbles that were dissolved in the cold water`,`They are pure heat energy that has separated from the water`,`They are pockets of hydrogen and oxygen gas broken into separate elements`],answer:0,hint:`A physical phase change does not split the water molecule into separate chemicals.`,explanation:`Boiling is a bulk phase transition. The bubbles consist of gaseous water (steam) formed when liquid water turns into gas throughout the liquid.`,tier:`analysis`,misconceptions:[`Correct! Steam is water in its gaseous state.`,`Misconception: Dissolved air leaves during early heating; rapid continuous boiling bubbles are 100% water vapor.`,`Misconception: Heat is energy transfer, not a physical substance that forms bubbles.`,`Misconception: Boiling is a physical change, not chemical electrolysis.`]},{id:`som-3`,prompt:`If you place 100 grams of solid ice into a sealed, airtight container and allow it to melt completely into water, what will the total mass be?`,options:[`Exactly 100 grams, because mass is conserved during physical phase changes`,`Less than 100 grams, because liquid water is denser than ice`,`More than 100 grams, because the container warms up and adds thermal weight`,`Zero grams, because solids lose all mass when they transition to liquid`],answer:0,hint:`Recall the Law of Conservation of Mass in a closed system.`,explanation:`In any closed system, the total mass remains constant during a physical change. The number of water particles remains identical.`,tier:`recall`,misconceptions:[`Correct! The Law of Conservation of Mass applies across all phase changes.`,`Misconception: Density affects volume, not mass. 100g of ice becomes 100g of liquid water.`,`Misconception: Thermal energy does not add measurable mass in chemical or physical systems.`,`Misconception: Matter never loses mass simply by changing state.`]},{id:`som-4`,prompt:`Which process describes water vapor in the atmosphere turning directly into tiny liquid water droplets that form clouds?`,options:[`Condensation, where gas particles lose thermal energy and move closer together`,`Evaporation, where liquid particles gain energy and escape into the air`,`Precipitation, where water falls from clouds due to gravity`,`Transpiration, where plants release water vapor through their stomata`],answer:0,hint:`Think about the phase transition from gas back to liquid when cooling occurs.`,explanation:`Condensation occurs when water vapor cools down, loses kinetic energy, and transitions into tiny liquid droplets that suspend in air as clouds.`,tier:`recall`,misconceptions:[`Correct! Cooling causes water vapor to condense into liquid cloud droplets.`,`Misconception: Evaporation is the opposite phase change (liquid turning into gas).`,`Misconception: Precipitation is the subsequent falling of rain, snow, or hail to the ground.`,`Misconception: Transpiration is biological release of vapor from plant leaves.`]},{id:`som-5`,prompt:`Why does an inflated balloon expand when placed in a warm room and shrink when placed in a cold freezer?`,options:[`Gas particles move faster and collide with greater force against the balloon walls when heated`,`New gas particles are created inside the balloon by the ambient heat`,`The rubber elastic naturally stretches more when cooled down`,`Cold air destroys gas particles, reducing the internal particle count`],answer:0,hint:`Think about kinetic particle theory and how temperature relates to particle speed and collisions.`,explanation:`According to kinetic gas theory, temperature is a measure of average particle kinetic energy. Heating causes gas particles to move faster and collide harder, exerting outward pressure.`,tier:`application`,misconceptions:[`Correct! Increased particle kinetic velocity generates higher internal pressure, expanding the balloon.`,`Misconception: Thermal energy cannot create matter or generate new particles in a sealed balloon.`,`Misconception: Rubber contracts slightly when cooled, but the primary driver is internal gas pressure change.`,`Misconception: Particles are never destroyed by cooling; they merely slow down.`]},{id:`som-6`,prompt:`What happens to the temperature of pure water while it is actively boiling at standard atmospheric pressure?`,options:[`The temperature remains constant at 100°C until all liquid has vaporized`,`The temperature rapidly rises to 150°C to push the steam out`,`The temperature drops to 50°C because boiling releases all trapped heat`,`The temperature fluctuates wildly between 0°C and 200°C every few seconds`],answer:0,hint:`During a phase transition, additional thermal energy is used to break intermolecular bonds rather than increase kinetic speed.`,explanation:`During a phase change (latent heat of vaporization), added thermal energy breaks intermolecular forces rather than increasing particle temperature. The temperature stays constant at 100°C until boiling finishes.`,tier:`analysis`,misconceptions:[`Correct! Latent heat of vaporization keeps the temperature flat at 100°C throughout the boiling transition.`,`Misconception: Liquid water under normal pressure cannot exceed 100°C; extra heat accelerates vaporization.`,`Misconception: Boiling requires continuous energy input and does not drop in temperature.`,`Misconception: Pure substances have fixed, deterministic boiling points under steady pressure.`]}]},T={stage:`Key Stage 2`,subject:`Mathematics`,unit:`Fractions and Decimals`,axiom:`A fraction represents equal parts of a whole; multiplying or dividing both numerator and denominator by the same non-zero number produces an equivalent fraction.`,trap:`Adding denominators together when adding fractions (e.g. 1/3 + 1/3 = 2/6), or thinking 0.45 is larger than 0.5 because 45 > 5.`,socraticPivot:`If you cut a pizza into 4 slices and eat 2, is that the same amount as cutting it into 8 slices and eating 4?`,hook:`Sharing chocolate bars fairly among friends without leaving crumb remainders.`,guidedStep:`Align denominators using lowest common multiples before attempting addition or subtraction.`,questions:[{id:`fd-1`,prompt:`Which fraction is equivalent to 3/4?`,options:[`9/12`,`6/10`,`4/5`,`7/8`],answer:0,hint:`Multiply both the numerator (3) and the denominator (4) by the same integer.`,explanation:`Multiplying top and bottom by 3 yields (3 × 3) / (4 × 3) = 9/12. Both express the exact same mathematical value (0.75).`,tier:`recall`,misconceptions:[`Correct! Multiplying numerator and denominator by 3 gives 9/12.`,`Misconception: 6/10 simplifies to 3/5, not 3/4.`,`Misconception: Adding 1 to numerator and denominator changes the fraction value (3/4 = 0.75, 4/5 = 0.8).`,`Misconception: Adding 4 to both numbers changes the proportion (7/8 = 0.875).`]},{id:`fd-2`,prompt:`What is 2/5 + 1/10 expressed in its simplest form?`,options:[`1/2`,`3/15`,`3/10`,`3/5`],answer:0,hint:`Convert 2/5 to tenths first so both fractions have a common denominator.`,explanation:`2/5 = 4/10. Adding 4/10 + 1/10 gives 5/10, which simplifies by dividing top and bottom by 5 to equal 1/2.`,tier:`application`,misconceptions:[`Correct! 4/10 + 1/10 = 5/10 = 1/2.`,`Misconception: You must never add denominators together (2+1)/(5+10) = 3/15 is mathematically invalid.`,`Misconception: 2/5 was forgotten or treated as 2/10 instead of converting to 4/10.`,`Misconception: 1/10 was overlooked during common denominator alignment.`]},{id:`fd-3`,prompt:`Which decimal represents the exact value of the fraction 7/100?`,options:[`0.07`,`0.7`,`0.70`,`7.0`],answer:0,hint:`Seven hundredths occupies the second digit after the decimal point.`,explanation:`The first place after the decimal point is tenths; the second is hundredths. 7 hundredths is written as 0.07.`,tier:`recall`,misconceptions:[`Correct! 7 hundredths is 0.07.`,`Misconception: 0.7 is 7 tenths (7/10), which is 10 times larger than 7/100.`,`Misconception: 0.70 is also 7 tenths (70/100 = 7/10).`,`Misconception: 7.0 is seven whole units.`]},{id:`fd-4`,prompt:`Which comparison statement between 0.45 and 0.5 is correct?`,options:[`0.5 is greater than 0.45 because 0.5 is equal to 0.50 (50 hundredths > 45 hundredths)`,`0.45 is greater than 0.5 because 45 is a larger number than 5`,`They are equal because 0.5 and 0.45 both round to 0`,`0.45 is greater because it has more digits after the decimal point`],answer:0,hint:`Pad 0.5 with a zero to make it 0.50, then compare the hundredths.`,explanation:`Looking at place value: 0.5 has 5 tenths (0.50 = 50 hundredths), whereas 0.45 only has 4 tenths and 5 hundredths (45 hundredths). Therefore, 0.5 > 0.45.`,tier:`analysis`,misconceptions:[`Correct! Comparing digits by place value shows 5 tenths exceeds 4 tenths.`,`Misconception: Whole-number thinking trap (believing longer decimals are automatically larger numbers).`,`Misconception: Decimal values are continuous numbers, not rounded approximations.`,`Misconception: Number of digits indicates precision, not magnitude.`]},{id:`fd-5`,prompt:`What is 3/8 of 48?`,options:[`18`,`16`,`24`,`6`],answer:0,hint:`Divide 48 by the denominator (8) to find 1/8, then multiply by the numerator (3).`,explanation:`First find one eighth: 48 ÷ 8 = 6. Then multiply by three: 6 × 3 = 18.`,tier:`application`,misconceptions:[`Correct! (48 ÷ 8) × 3 = 6 × 3 = 18.`,`Misconception: 48 ÷ 3 = 16, which calculates 1/3 of 48 instead of 3/8.`,`Misconception: 24 is half of 48 (4/8).`,`Misconception: 6 is only 1/8 of 48; you still need to multiply by 3.`]},{id:`fd-6`,prompt:`A shirt originally costing £40 is discounted by 25%. What is the sale price?`,options:[`£30`,`£35`,`£10`,`£25`],answer:0,hint:`25% is equivalent to 1/4. Find 1/4 of £40, then subtract it from £40.`,explanation:`25% = 1/4. One quarter of £40 is £10. Subtracting the discount (£40 - £10) gives the sale price of £30.`,tier:`application`,misconceptions:[`Correct! £40 - (25% of £40) = £40 - £10 = £30.`,`Misconception: Subtracting £5 rather than 25%.`,`Misconception: £10 is the amount of the discount, not the final price.`,`Misconception: Confusing the percentage value with the price amount.`]}]},E={stage:`Key Stage 1`,subject:`Science`,unit:`Seasonal Changes`,axiom:`Earth experiences four continuous seasons (Spring, Summer, Autumn, Winter) caused by its tilted orbit around the Sun, altering daylight hours and weather.`,trap:`Thinking summer is warmer because Earth is physically closer to the Sun, or that trees die in winter rather than entering dormancy.`,socraticPivot:`Why do we wear warm woollen coats and see the sun set earlier in winter than in summer?`,hook:`Noticing shadows growing long and leaves turning crimson gold in Autumn.`,guidedStep:`Observe changes in daylight duration, temperature, and tree foliage across the yearly cycle.`,questions:[{id:`sc-1`,prompt:`Which season has the longest daylight hours and the warmest average weather in the United Kingdom?`,options:[`Summer`,`Winter`,`Spring`,`Autumn`],answer:0,hint:`Think about the season when schools have the long holiday and bedtime is still light outside.`,explanation:`In Summer, the UK is tilted towards the Sun, giving us long daylight hours and more direct sunlight, making it the warmest season.`,tier:`recall`,misconceptions:[`Correct! Summer brings the longest days and highest temperatures.`,`Misconception: Winter has the shortest daylight hours and coldest temperatures.`,`Misconception: Spring is warming up, but daylight is still shorter than Summer.`,`Misconception: Autumn daylight hours are decreasing.`]},{id:`sc-2`,prompt:`What happens to deciduous trees during Autumn in the UK?`,options:[`Their leaves change colour to red, orange, and brown before falling off`,`They grow bright new green leaves and colourful flower blossoms`,`They produce juicy ripe strawberries on their branches`,`Their tree trunks shrink into the ground until springtime`],answer:0,hint:`Think about kicking piles of crunchy leaves in the park in October.`,explanation:`Deciduous trees lose their leaves in Autumn to conserve water and protect themselves against cold winter frost and storms.`,tier:`recall`,misconceptions:[`Correct! Deciduous leaves change colour and fall in Autumn.`,`Misconception: Growing new leaves and blossoms happens in Spring.`,`Misconception: Strawberries are summer fruit that grow on small ground plants.`,`Misconception: Tree trunks remain standing tall throughout the year.`]},{id:`sc-3`,prompt:`How do daylight hours change as we move from Autumn into Winter?`,options:[`Daylight hours become shorter, so it gets dark earlier in the afternoon`,`Daylight hours stay exactly 12 hours long every single day`,`Daylight hours get longer, with bright sun shining until 9 o’clock at night`,`The Sun stops rising completely for three whole months in England`],answer:0,hint:`Think about when streetlights turn on when walking home from school in December.`,explanation:`As Winter approaches, the Northern Hemisphere tilts away from the Sun, making daylight hours steadily shorter and nights longer.`,tier:`application`,misconceptions:[`Correct! Days get shorter and nights get longer in Winter.`,`Misconception: Day length only balances at 12 hours during the Equinoxes in Spring and Autumn.`,`Misconception: Long evenings until 9pm happen in mid-Summer (around the Summer Solstice).`,`Misconception: The Sun still rises every day in the UK in winter, although day length is short.`]},{id:`sc-4`,prompt:`What type of tree keeps its green needles all through the cold winter months?`,options:[`Evergreen tree`,`Deciduous tree`,`Dead tree`,`Desert palm tree`],answer:0,hint:`Think of a Christmas pine tree that stays green all year round.`,explanation:`Evergreen trees (like pines and firs) have tough, waxy needles that survive freezing weather and stay green all year round.`,tier:`recall`,misconceptions:[`Correct! Evergreen trees stay green through all four seasons.`,`Misconception: Deciduous trees shed their leaves completely in Autumn.`,`Misconception: Dormant winter trees are alive, not dead.`,`Misconception: Palm trees thrive in warm tropical climates.`]},{id:`sc-5`,prompt:`Which weather pattern is most typical of a British Winter?`,options:[`Cold temperatures, frost, snow, and icy morning puddles`,`Hot sunny heatwaves with beach weather every day`,`Warm gentle breezes with cherry blossom petals falling`,`Tropical monsoon thunderstorms with humid 35°C heat`],answer:0,hint:`Think of scraping frost off car windscreens and wearing gloves.`,explanation:`Winter in the UK brings cold temperatures, freezing frost on grass, icy roads, and occasional snowfall due to low solar heating.`,tier:`recall`,misconceptions:[`Correct! Cold temperatures, frost, and ice characterise British winter.`,`Misconception: Heatwaves occur during Summer.`,`Misconception: Cherry blossoms bloom in early Spring.`,`Misconception: Tropical monsoons happen in equatorial climates.`]}]},D={stage:`Key Stage 2`,subject:`Religious Education (Catholic)`,unit:`The Holy Eucharist & Sacraments`,axiom:`A Sacrament is an outward, visible sign of inward grace instituted by Christ to confer divine life upon the soul.`,trap:`Confusing the Holy Eucharist with a mere symbolic cracker, or believing sacraments are only human rituals without divine efficacy.`,socraticPivot:`Why did Jesus say at the Last Supper "This IS my Body", and how does the priest act in persona Christi at Mass?`,hook:`Stepping into church and seeing the red sanctuary lamp flickering beside the Tabernacle.`,guidedStep:`Identify the three categories of Sacraments: Christian Initiation, Healing, and Service of Communion.`,questions:[{id:`re-1`,prompt:`What is the doctrinal Catholic definition of a Sacrament?`,options:[`An outward and visible sign of invisible divine grace instituted by Jesus Christ`,`A human tradition invented by medieval monks for church recordkeeping`,`A graduation certificate awarded to students who pass Sunday school exams`,`A personal opinion about morality that changes from year to year`],answer:0,hint:`Recall the classic Catechism definition: an outward sign instituted by Christ to give grace.`,explanation:`The Catholic Church teaches that Sacraments are efficacious signs of grace, instituted by Christ and entrusted to the Church, by which divine life is dispensed to us (CCC 1131).`,tier:`recall`,misconceptions:[`Correct! A Sacrament is an outward sign of inward grace instituted by Christ.`,`Misconception: Sacraments were instituted by Jesus Christ Himself in the Gospels.`,`Misconception: Sacraments are encounters with God’s grace, not academic tests.`,`Misconception: Sacraments convey objective divine grace through the Holy Spirit.`]},{id:`re-2`,prompt:`Which three sacraments make up the Sacraments of Christian Initiation, laying the foundation of Christian life?`,options:[`Baptism, Confirmation, and the Holy Eucharist`,`Reconciliation, Anointing of the Sick, and Holy Orders`,`Matrimony, Holy Orders, and Confession`,`Baptism, Funerals, and Sunday Collection`],answer:0,hint:`Think of the three sacraments by which a believer is reborn, strengthened by the Holy Spirit, and nourished by Christ’s Body and Blood.`,explanation:`The Sacraments of Christian Initiation are Baptism (new birth in Christ), Confirmation (strengthening with the Holy Spirit), and the Holy Eucharist (nourishment with the Bread of Life).`,tier:`recall`,misconceptions:[`Correct! Baptism, Confirmation, and Eucharist are the three Sacraments of Initiation.`,`Misconception: Reconciliation and Anointing are the two Sacraments of Healing.`,`Misconception: Holy Orders and Matrimony are the Sacraments at the Service of Communion.`,`Misconception: Funerals are liturgical rites, not one of the Seven Sacraments.`]},{id:`re-3`,prompt:`What does the Catholic Church teach occurs during the Eucharistic Consecration at Mass (Transubstantiation)?`,options:[`The substance of bread and wine becomes truly and substantially the Body, Blood, Soul, and Divinity of Jesus Christ`,`The bread and wine remain ordinary food but serve as a mental reminder or metaphor`,`The bread turns into breadcrumbs with holy water sprinkled over it`,`The priest performs a magic trick where the host disappears into thin air`],answer:0,hint:`Consider the doctrine of Real Presence affirmed by the Council of Trent and the words of Christ.`,explanation:`Catholic doctrine teaches the Real Presence through Transubstantiation: while the physical appearances (accidents) of bread and wine remain, their underlying substance becomes truly the Body and Blood of Christ.`,tier:`analysis`,misconceptions:[`Correct! Transubstantiation affirms the Real Presence of Christ in the Eucharist.`,`Misconception: Catholic doctrine explicitly rejects the view that the Eucharist is merely a symbol or metaphor.`,`Misconception: Holy water is a sacramental, not part of Eucharistic consecration.`,`Misconception: The Eucharist is a divine mystery of faith, not an optical illusion.`]},{id:`re-4`,prompt:`What essential physical matter and words (form) are required for a valid Christian Baptism?`,options:[`Pouring of water while saying "I baptise you in the name of the Father, and of the Son, and of the Holy Spirit"`,`Sprinkling salt while reciting the Ten Commandments in English`,`Lighting seven candles while waving incense three times`,`Writing the baby’s name in the parish registry without any prayer`],answer:0,hint:`Jesus commanded in Matthew 28:19: "Baptise them in the name of the Father, and of the Son, and of the Holy Spirit."`,explanation:`The essential matter of Baptism is true water (by immersion or pouring), and the essential form is the Trinitarian formula commanded by Christ: "I baptise you in the name of the Father, and of the Son, and of the Holy Spirit."`,tier:`application`,misconceptions:[`Correct! Water and the Trinitarian formula are strictly required for valid baptism.`,`Misconception: Salt was historically an optional baptismal rite, but never the essential sacramental matter.`,`Misconception: Candles and incense are liturgical symbols, not the essential matter of baptism.`,`Misconception: Civil or parish registration cannot substitute for sacramental washing with water.`]},{id:`re-5`,prompt:`Which sacrament gives spiritual healing, forgiveness of sins committed after baptism, and reconciliation with God and the Church?`,options:[`The Sacrament of Reconciliation (Penance / Confession)`,`The Sacrament of Confirmation`,`The Sacrament of Holy Orders`,`The Sacrament of Matrimony`],answer:0,hint:`Jesus breathed on the apostles and said: "Receive the Holy Spirit; whose sins you forgive are forgiven them" (John 20:23).`,explanation:`In the Sacrament of Reconciliation, Christ’s mercy is mediated through the priest, granting absolution for sins to those who are contrite and confess.`,tier:`recall`,misconceptions:[`Correct! Reconciliation provides forgiveness, healing, and peace of conscience.`,`Misconception: Confirmation imparts the fullness of the Holy Spirit for Christian witness.`,`Misconception: Holy Orders ordains deacons, priests, and bishops to sacred ministry.`,`Misconception: Matrimony sanctifies the marital covenant between husband and wife.`]},{id:`re-6`,prompt:`What is the purpose of the one-hour Eucharistic fast before receiving Holy Communion at Mass?`,options:[`To prepare our minds, bodies, and hearts with reverence and spiritual hunger for the Blessed Sacrament`,`To save food money for the parish heating fund`,`Because eating food is sinful on Sundays`,`To make sure people feel faint and tired during the homily`],answer:0,hint:`Think about spiritual reverence and bodily discipline when preparing to receive Christ.`,explanation:`Canon law asks Catholics to abstain from food and drink (except water and medicine) for at least one hour before Communion as an act of bodily preparation and reverence for the Lord.`,tier:`analysis`,misconceptions:[`Correct! The Eucharistic fast fosters spiritual reverence and physical readiness.`,`Misconception: The fast is a spiritual discipline, not a financial measure.`,`Misconception: Food is a good gift from God; fasting is a temporary exercise in spiritual preparation.`,`Misconception: Fasting is intended to promote prayerful attentiveness, not fatigue.`]}]},O={stage:`Key Stage 2`,subject:`Computing`,unit:`Algorithms and Sequencing`,axiom:`An algorithm is an unambiguous, finite sequence of precise instructions designed to solve a problem or accomplish a specific task.`,trap:`Assuming a computer knows what you mean without explicit instructions, or thinking bugs are hardware defects rather than logic errors.`,socraticPivot:`If you tell a robot "make a jam sandwich", why will it fail unless you specify "pick up the knife with your right hand"?`,hook:`Programming a rover robot to navigate a volcanic obstacle course on Mars.`,guidedStep:`Decompose complex tasks into linear steps, condition checks (selection), and loops (iteration).`,questions:[{id:`comp-1`,prompt:`What is the computer science definition of an algorithm?`,options:[`A precise, step-by-step set of instructions to solve a problem or complete a task`,`The physical glass screen of a tablet computer`,`A computer virus that steals passwords from websites`,`A keyboard shortcut used to delete a whole paragraph`],answer:0,hint:`Think of a recipe in cooking or a set of interlocking brick instructions.`,explanation:`An algorithm is an ordered, unambiguous set of rules or steps that takes an input and reliably produces the desired output.`,tier:`recall`,misconceptions:[`Correct! An algorithm is a precise, ordered sequence of instructions.`,`Misconception: A tablet screen is physical display hardware.`,`Misconception: A virus is malicious software, not the definition of an algorithm.`,`Misconception: A keyboard shortcut is an input event, not an algorithm.`]},{id:`comp-2`,prompt:`In computer programming, what does the process of "debugging" mean?`,options:[`Finding and fixing errors or logical mistakes in program code`,`Cleaning dust and crumbs out of a computer keyboard`,`Downloading free games from an internet browser`,`Unplugging the power cable while the computer is saving a file`],answer:0,hint:`When a code script doesn’t behave as expected, programmers trace the error step-by-step.`,explanation:`Debugging is the systematic process of finding, tracing, and resolving bugs (errors or unintended behaviors) in computer software code.`,tier:`recall`,misconceptions:[`Correct! Debugging is finding and resolving software code defects.`,`Misconception: Physical cleaning is hardware maintenance, not code debugging.`,`Misconception: Downloading software is file transfer.`,`Misconception: Abruptly unplugging power can corrupt data files.`]},{id:`comp-3`,prompt:`Which programming construct allows a set of instructions to be repeated multiple times without writing them out again?`,options:[`A loop (iteration)`,`An IF statement (selection)`,`A variable assignment`,`A print statement`],answer:0,hint:`Think of "repeat 4 times [move forward 10 steps, turn right 90 degrees]" to draw a square.`,explanation:`Iteration (loops, such as "repeat 10 times" or "while condition is true") executes a block of code repeatedly, keeping algorithms efficient and concise.`,tier:`application`,misconceptions:[`Correct! Loops and iteration handle repeated code execution.`,`Misconception: Selection (IF-THEN-ELSE) branches execution based on a condition rather than repeating.`,`Misconception: Variables store values in memory.`,`Misconception: Print statements output text to the screen.`]},{id:`comp-4`,prompt:`Why is the exact sequence (order) of commands critical in an algorithm?`,options:[`Executing commands in the wrong order produces incorrect results or complete failure`,`Computers shuffle commands randomly to make execution faster`,`Order only matters in human languages, not in binary code`,`Commands always execute from bottom to top automatically`],answer:0,hint:`What happens if you put your shoes on before your socks?`,explanation:`Computers execute instructions sequentially. Changing the order (e.g. putting shoes on before socks, or moving forward before checking for a wall) breaks the logic.`,tier:`analysis`,misconceptions:[`Correct! Sequential order is fundamental to deterministic algorithm execution.`,`Misconception: Computers execute code strictly in program counter sequence, never randomly.`,`Misconception: Order is even more rigorous in code than natural languages.`,`Misconception: Standard code executes sequentially from top to bottom.`]},{id:`comp-5`,prompt:`A smart thermostat has the rule: "IF room temperature < 18°C, THEN turn heating ON; ELSE turn heating OFF." What computational concept is this?`,options:[`Selection (conditional branching based on a test condition)`,`An infinite loop`,`A hardware memory crash`,`Data encryption`],answer:0,hint:`The program decides which path to follow depending on whether the temperature is below 18°C.`,explanation:`Selection allows a computer program to make decisions and execute different paths based on whether a condition evaluates to TRUE or FALSE.`,tier:`application`,misconceptions:[`Correct! Selection uses IF/ELSE conditional logic to branch behavior.`,`Misconception: An infinite loop repeats endlessly without a termination condition.`,`Misconception: A memory crash occurs when resources are exhausted.`,`Misconception: Encryption scrambles data for cybersecurity.`]}]},ie={stage:`Key Stage 1`,subject:`English`,unit:`Phonics & Simple Sentences`,axiom:`Spoken English words are constructed from individual sound units (phonemes) represented by letters or letter groups (graphemes) decoded through synthetic blending.`,trap:`Guessing whole words from initial letters or shapes rather than decoding grapheme-phoneme correspondences sequentially.`,socraticPivot:`Can you sound out each phoneme button individually before blending them into the whole word?`,hook:`Helping friendly alien monsters decode alien words before launching their spaceship.`,guidedStep:`Identify single letters, digraphs, and trigraphs, press the sound buttons, then blend left to right.`,questions:[{id:`ph-1`,prompt:`In the word "ship", how many distinct phonemes (speech sounds) can you hear when sounding it out?`,options:[`3 phonemes: /sh/ - /i/ - /p/`,`4 phonemes: /s/ - /h/ - /i/ - /p/`,`2 phonemes: /shi/ - /p/`,`1 phoneme: /ship/`],answer:0,hint:`The letters "s" and "h" combine into a consonant digraph making one single sound.`,explanation:`"sh" is a digraph representing one single phoneme /sh/. Together with /i/ and /p/, "ship" contains exactly 3 phonemes: /sh/-/i/-/p/.`,tier:`recall`,misconceptions:[`Correct! "sh" forms a single digraph phoneme, giving 3 sounds in total.`,`Misconception: Counting individual letters rather than phonemes (sounds). "sh" is two letters but one sound.`,`Misconception: Grouping /sh/ and /i/ together instead of separating the vowel.`,`Misconception: Hearing the whole word without segmenting into individual phonemes.`]},{id:`ph-2`,prompt:`Which of the following is a pseudo-word ("alien word") used to test pure phonetic decoding without sight memory?`,options:[`plog`,`frog`,`flag`,`plug`],answer:0,hint:`An alien word follows real English phonics rules but has no real meaning in the dictionary.`,explanation:`"plog" is a valid decodable non-word (/p/-/l/-/o/-/g/). It tests whether a child can apply grapheme-phoneme correspondences without relying on memorised vocabulary.`,tier:`application`,misconceptions:[`Correct! "plog" is a pseudo-word used in the Year 1 Phonics Screening Check.`,`Misconception: "frog" is a real English noun for an amphibian.`,`Misconception: "flag" is a real English noun.`,`Misconception: "plug" is a real English word.`]},{id:`ph-3`,prompt:`Which vowel digraph correctly completes the word "r _ _ n" for water falling from clouds?`,options:[`ai (rain)`,`ee (reen)`,`oa (roan)`,`oo (roon)`],answer:0,hint:`Think of the /eɪ/ sound found in snail, train, and paint.`,explanation:`The vowel sound /eɪ/ in the middle of words is commonly spelled with the digraph "ai", spelling "rain".`,tier:`recall`,misconceptions:[`Correct! "ai" produces the long /eɪ/ vowel sound in "rain".`,`Misconception: "ee" produces the long /iː/ vowel sound (as in tree).`,`Misconception: "oa" produces the /oʊ/ sound (as in boat).`,`Misconception: "oo" produces /uː/ or /ʊ/ (as in moon or book).`]},{id:`ph-4`,prompt:`What type of grapheme is "igh" in the word "night"?`,options:[`A trigraph (three letters making one sound)`,`A split digraph`,`A consonant cluster`,`A silent letter`],answer:0,hint:`Count how many letters work together to create the single /aɪ/ vowel sound.`,explanation:`A trigraph is a group of three letters that represent a single phoneme. In "night", the letters i-g-h represent the single vowel phoneme /aɪ/.`,tier:`recall`,misconceptions:[`Correct! "igh" is a trigraph because three letters produce one vowel sound.`,`Misconception: A split digraph has a consonant separating the vowels (e.g. "a-e" in cake).`,`Misconception: "igh" contains vowels and consonants forming a vowel phoneme, not a consonant cluster.`,`Misconception: The letters "gh" are part of the trigraph, not an isolated silent artifact.`]},{id:`ph-5`,prompt:`When blending the split digraph in the word "b-i-k-e", which sound does the "i-e" make?`,options:[`Long /aɪ/ sound (like in "pie" or "time")`,`Short /ɪ/ sound (like in "pin" or "sit")`,`Long /iː/ sound (like in "bee")`,`Short /e/ sound (like in "bed")`],answer:0,hint:`The magic "e" at the end tells the preceding vowel to say its name.`,explanation:`The split digraph "i-e" modifies the vowel so it produces the long vowel sound /aɪ/, making /b/-/aɪ/-/k/ ("bike").`,tier:`application`,misconceptions:[`Correct! The split digraph "i-e" produces the long /aɪ/ phoneme.`,`Misconception: Without the final "e", the word would be "bik" with a short /ɪ/ sound.`,`Misconception: /iː/ is spelled with "ee" or "ea".`,`Misconception: /e/ is spelled with "e" as in "bed".`]}]},ae={stage:`Key Stage 2`,subject:`Science`,unit:`Circuits and Conductors`,axiom:`An electric current requires a continuous unbroken loop of conducting material driven by a voltage source (cell) for electrons to flow.`,trap:`Believing electricity "gets used up" by a component, or confusing an open switch with a working connection.`,socraticPivot:`If you remove one bulb from a simple series circuit, why do all the other bulbs immediately go dark?`,hook:`Why does flipping a single plastic knife switch instantly illuminate every bulb on the runway?`,guidedStep:`Trace the unbroken conductive pathway from the positive cell terminal, through switches and loads, to the negative terminal.`,questions:[{id:`circ-1`,prompt:`Why must an electrical circuit form a complete, unbroken loop for a lightbulb to shine?`,options:[`Electric current requires a continuous closed pathway for electrical charge to flow from one terminal of the cell to the other`,`Bulbs need air pressure inside the wire to push the light out`,`Electricity gathers in open gaps and evaporates into the air`,`Wires only work when tied in circular knots`],answer:0,hint:`Consider what happens to the flow of electrons when there is a break or gap in the wire.`,explanation:`Electric current is the continuous drift of charged particles (electrons). If there is any break in the loop (an open switch or loose wire), charge cannot circulate and current drops to zero.`,tier:`recall`,misconceptions:[`Correct! An unbroken closed circuit is required for charge to circulate.`,`Misconception: Electricity is moving electrical charge, not pneumatic air pressure.`,`Misconception: Charge does not evaporate; an open circuit simply prevents current from starting.`,`Misconception: Physical geometry does not require knots; it requires conductive continuity.`]},{id:`circ-2`,prompt:`Which of the following materials is an electrical conductor that will allow current to flow when inserted into a circuit gap?`,options:[`A copper coin`,`A wooden ruler`,`A plastic drinking straw`,`A glass marble`],answer:0,hint:`Metals generally contain free, delocalised electrons that allow electrical charge to move easily.`,explanation:`Metals such as copper, iron, and aluminium have free electrons that easily move, making them excellent electrical conductors. Wood, plastic, and glass are electrical insulators.`,tier:`application`,misconceptions:[`Correct! Copper is a metal with free electrons, making it a good conductor.`,`Misconception: Wood is an electrical insulator because its electrons are tightly bound in chemical bonds.`,`Misconception: Plastic is an insulator used to coat cables safely.`,`Misconception: Glass is an electrical insulator.`]},{id:`circ-3`,prompt:`What happens to the brightness of two identical bulbs in a series circuit when you add a second identical 1.5V cell?`,options:[`Both bulbs glow noticeably brighter because the total voltage and current increase`,`Both bulbs become much dimmer because the second cell absorbs electrical energy`,`The first bulb glows brighter but the second bulb turns completely off`,`Nothing changes because bulb brightness is fixed at the factory`],answer:0,hint:`Think about how adding more electromotive force (volts) pushes more current through the resistive filaments.`,explanation:`Connecting cells in series adds their voltages together (1.5V + 1.5V = 3.0V). The higher voltage pushes greater current through the bulbs, increasing power and brightness.`,tier:`analysis`,misconceptions:[`Correct! Doubling voltage in a simple series circuit increases current and filament brightness.`,`Misconception: Cells supply electrical energy; they do not absorb it.`,`Misconception: In a series circuit, identical current flows through every component equally.`,`Misconception: Brightness is governed by voltage and current, not fixed factory settings.`]},{id:`circ-4`,prompt:`In standard electrical circuit diagrams, what does a straight line with a break where a slanted line is lifted up represent?`,options:[`An open switch`,`A burnt-out battery`,`A solar panel`,`A buzzer`],answer:0,hint:`When a bridge is lifted, cars cannot cross. When a switch is open, current cannot cross.`,explanation:`A slanted line lifted away from a contact represents an open switch. When open, it creates a physical gap that halts the current flow.`,tier:`recall`,misconceptions:[`Correct! The lifted line symbolises an open switch breaking the circuit.`,`Misconception: A battery is represented by parallel long and short lines.`,`Misconception: A buzzer has a semi-circular umbrella symbol.`,`Misconception: A solar panel or cell has distinct plate lines.`]},{id:`circ-5`,prompt:`Why are household electrical appliance cords coated with flexible plastic or rubber?`,options:[`Plastic and rubber are electrical insulators that prevent electric shocks by blocking current leakage`,`Plastic makes the wires heavier so they don't blow away in the wind`,`Plastic speeds up the electricity flowing inside the copper wire`,`Plastic cools down the room like a tiny refrigerator`],answer:0,hint:`Think about electrical safety and touching live cables.`,explanation:`Plastic and rubber have extremely high electrical resistance, acting as insulators. They prevent electrical current from flowing into our hands, protecting against hazardous electric shocks.`,tier:`application`,misconceptions:[`Correct! Electrical insulators prevent hazardous shocks and short-circuits.`,`Misconception: Insulation is for electrical safety, not structural ballast.`,`Misconception: Current speed is determined by material resistivity and electric fields, not outer plastic.`,`Misconception: Plastic does not act as a refrigeration unit.`]}]},oe={stage:`Key Stage 2`,subject:`Mathematics`,unit:`Angles and Triangles`,axiom:`The interior angles of any planar triangle always sum to exactly 180 degrees (a straight line angle).`,trap:`Confusing obtuse angles (> 90°) with reflex angles (> 180°), or assuming longer triangle sides must contain larger total interior angles.`,socraticPivot:`If you tear the three corners off any paper triangle and line them up side-by-side, why do they always form a perfectly straight line?`,hook:`Roof truss carpenters and navigation compass bearings rely on fixed angle sums.`,guidedStep:`Identify right angles (90°), acute angles (< 90°), and obtuse angles (90°–180°), and subtract known angles from 180° to find missing angles.`,questions:[{id:`ang-1`,prompt:`What is the sum of the three interior angles inside ANY triangle on a flat plane?`,options:[`Exactly 180°`,`Exactly 360°`,`Exactly 90°`,`It depends on whether the triangle is big or small`],answer:0,hint:`Tearing the three vertices of any triangle and putting them together creates a straight line.`,explanation:`In Euclidean geometry, the interior angles of every triangle always add up to exactly 180°, regardless of the size or shape of the triangle.`,tier:`recall`,misconceptions:[`Correct! The interior angles of all planar triangles sum to 180°.`,`Misconception: 360° is the angle sum of a four-sided quadrilateral (or a full turn).`,`Misconception: 90° is a single right angle.`,`Misconception: Angle sum is an invariant property of Euclidean triangles, independent of physical scale.`]},{id:`ang-2`,prompt:`A right-angled triangle has one angle measuring 90° and another measuring 35°. What is the measure of the third angle?`,options:[`55°`,`45°`,`65°`,`90°`],answer:0,hint:`Subtract the two known angles (90° and 35°) from the total triangle angle sum of 180°.`,explanation:`180° - 90° - 35° = 55°. In any right triangle, the two non-right angles are complementary and always add to 90° (90° - 35° = 55°).`,tier:`application`,misconceptions:[`Correct! 180° - (90° + 35°) = 55°.`,`Misconception: 90° - 45° = 45° assumes both acute angles are equal (an isosceles right triangle).`,`Misconception: Calculation error adding 10° too much.`,`Misconception: A triangle cannot have two 90° interior angles on a flat plane (that would already total 180°).`]},{id:`ang-3`,prompt:`What classification is given to an angle that measures 135°?`,options:[`An obtuse angle (between 90° and 180°)`,`An acute angle (less than 90°)`,`A right angle (exactly 90°)`,`A reflex angle (greater than 180°)`],answer:0,hint:`It is wider than an "L" shaped corner (90°) but smaller than a straight line (180°).`,explanation:`An obtuse angle is strictly greater than 90° and less than 180°. 135° falls squarely into this range.`,tier:`recall`,misconceptions:[`Correct! 135° is between 90° and 180°, making it obtuse.`,`Misconception: Acute angles are strictly less than 90°.`,`Misconception: Right angles measure exactly 90°.`,`Misconception: Reflex angles are strictly greater than 180° and less than 360°.`]},{id:`ang-4`,prompt:`An equilateral triangle has three sides of equal length. What is the size of each of its three interior angles?`,options:[`60° each`,`90° each`,`45° each`,`120° each`],answer:0,hint:`Because all three sides are equal, all three angles must be equal: divide 180° by 3.`,explanation:`An equilateral triangle has three congruent angles. Dividing 180° equally among the 3 angles gives 180° ÷ 3 = 60° for each angle.`,tier:`application`,misconceptions:[`Correct! 180° ÷ 3 = 60° per angle.`,`Misconception: 90° × 3 = 270°, which is impossible in a triangle.`,`Misconception: 45° × 3 = 135°, which does not equal 180°.`,`Misconception: 120° is the exterior angle of an equilateral triangle, not the interior angle.`]},{id:`ang-5`,prompt:`How many degrees are in a complete full turn (rotation)?`,options:[`360°`,`180°`,`270°`,`100°`],answer:0,hint:`A straight line is a half-turn (180°). Double that for a full turn.`,explanation:`A full circle rotation consists of 4 right angles or 2 straight lines, totalling exactly 360°.`,tier:`recall`,misconceptions:[`Correct! A full circular turn measures 360°.`,`Misconception: 180° is a half-turn (straight line).`,`Misconception: 270° is a three-quarter turn.`,`Misconception: Metric 100 is not used for angular degrees in standard geometry.`]}]},se={stage:`Key Stage 3`,subject:`Science`,unit:`Cell Biology`,axiom:`Cells are the fundamental structural and functional units of all living organisms; eukaryotic plant and animal cells share organelles but plant cells possess unique rigid walls, chloroplasts, and permanent vacuoles.`,trap:`Confusing cell walls with cell membranes, or believing animal cells have chloroplasts.`,socraticPivot:`Why does a plant stem stand upright without a bony skeleton, whereas an animal cell will burst if placed in pure water?`,hook:`Viewing cheek cells under 400x magnification reveals tiny nucleus command centres.`,guidedStep:`Compare organelle structures: nucleus (DNA), mitochondria (aerobic respiration), ribosomes (protein synthesis), and chloroplasts (photosynthesis).`,questions:[{id:`cell-1`,prompt:`Which three structures are present in typical plant cells but absent in animal cells?`,options:[`Cellulose cell wall, permanent large vacuole, and chloroplasts`,`Nucleus, cytoplasm, and cell membrane`,`Mitochondria, ribosomes, and endoplasmic reticulum`,`Red blood cells, white blood cells, and platelets`],answer:0,hint:`Think about what gives plants their green colour, rigid upright posture, and cell turgor.`,explanation:`Plant cells uniquely have a rigid cellulose cell wall for structural support, a large permanent sap vacuole for turgor, and chloroplasts containing chlorophyll for photosynthesis. Animal cells have none of these three.`,tier:`recall`,misconceptions:[`Correct! Cell wall, chloroplasts, and permanent vacuole are unique to plant cells.`,`Misconception: Nucleus, cytoplasm, and cell membrane are present in both plant and animal cells.`,`Misconception: Mitochondria and ribosomes are universal eukaryotic organelles found in both.`,`Misconception: Blood cells are specialized animal tissue cells.`]},{id:`cell-2`,prompt:`What is the primary function of the cell membrane in both plant and animal cells?`,options:[`Controlling which substances enter and leave the cell (selective permeability)`,`Storing the entire genetic code inside chromosomes`,`Releasing energy through aerobic cellular respiration`,`Producing glucose using light energy from the Sun`],answer:0,hint:`The membrane acts like a security gate controlling traffic in and out of the cell.`,explanation:`The cell membrane is a partially permeable lipid bilayer that regulates the transport of nutrients, water, ions, and waste products into and out of the cell.`,tier:`recall`,misconceptions:[`Correct! The cell membrane controls selective substance movement.`,`Misconception: Storing genetic code is the function of the cell nucleus.`,`Misconception: Releasing energy via aerobic respiration is the function of mitochondria.`,`Misconception: Producing glucose via photosynthesis is the function of chloroplasts.`]},{id:`cell-3`,prompt:`Why are mitochondria often described as the "powerhouses" of eukaryotic cells?`,options:[`They carry out aerobic respiration, transferring chemical energy from glucose into ATP`,`They generate high-voltage electrical sparks to jump-start the cell`,`They absorb direct sunlight to pump water out of the cell`,`They digest toxic waste like miniature garbage disposal units`],answer:0,hint:`Mitochondria combine glucose with oxygen to release usable chemical energy for cellular work.`,explanation:`Mitochondria are the site of aerobic cellular respiration, where glucose is oxidised to transfer energy into adenosine triphosphate (ATP), powering cellular functions.`,tier:`analysis`,misconceptions:[`Correct! Mitochondria carry out aerobic respiration, supplying ATP energy.`,`Misconception: Cellular respiration is chemical metabolism, not high-voltage electricity.`,`Misconception: Sunlight absorption is performed by chloroplasts in plant cells.`,`Misconception: Lysosomes perform digestive waste degradation.`]},{id:`cell-4`,prompt:`If a light microscope has a 10× eyepiece lens and a 40× objective lens, what is the total magnification of the specimen?`,options:[`400×`,`50×`,`4×`,`4,000×`],answer:0,hint:`Multiply the magnification of the eyepiece lens by the magnification of the objective lens.`,explanation:`Total magnification = Eyepiece magnification × Objective magnification. 10 × 40 = 400× magnification.`,tier:`application`,misconceptions:[`Correct! 10 × 40 = 400× total magnification.`,`Misconception: Adding 10 + 40 = 50 is a common mistake; optical lenses multiply magnification.`,`Misconception: Dividing 40 ÷ 10 = 4 is incorrect.`,`Misconception: 4,000× is an accidental extra zero.`]}]},ce={stage:`Key Stage 2`,subject:`Religious Education (Catholic)`,unit:`The Nicene Creed & Trinity`,axiom:`The central Christian mystery is the Most Holy Trinity: one God in three distinct Divine Persons (Father, Son, and Holy Spirit), co-equal, co-eternal, and of one substance (consubstantial).`,trap:`Modalism (believing God merely wears 3 different masks), or Tritheism (believing in 3 separate gods).`,socraticPivot:`Why does the Nicene Creed say Jesus is "consubstantial with the Father" (of the same divine essence)?`,hook:`Standing every Sunday at Mass to recite the ancient 1,700-year-old Creed formulated at the Council of Nicaea (AD 325).`,guidedStep:`Trace the four marks of the Church (One, Holy, Catholic, and Apostolic) and the Trinitarian confession of faith.`,questions:[{id:`creed-1`,prompt:`What does the Catholic dogma of the Holy Trinity profess?`,options:[`There is one God in three co-equal Divine Persons: Father, Son, and Holy Spirit`,`There are three separate gods who take turns ruling the universe`,`God is one person who transforms into three different characters over time`,`The Father created the Son as an angel, who then created the Holy Spirit`],answer:0,hint:`We baptise in the singular "name" of the Father, and of the Son, and of the Holy Spirit.`,explanation:`The Catholic Church professes monotheism: one divine nature subsisting in three distinct persons—the Father, the Son, and the Holy Spirit—who are co-eternal and co-equal (CCC 253-255).`,tier:`recall`,misconceptions:[`Correct! The Holy Trinity is One God in Three Divine Persons.`,`Misconception: Polytheism / Tritheism contradicts Christian monotheism.`,`Misconception: Modalism (Sabellianism) falsely claims God is one person wearing different masks.`,`Misconception: Arianism falsely claimed the Son was a created being rather than God.`]},{id:`creed-2`,prompt:`In the Nicene Creed, what does the Greek theological term "consubstantial" (homoousios) mean regarding Jesus Christ and the Father?`,options:[`Jesus is of the exact same divine substance and essence as God the Father`,`Jesus was a very good human teacher who became God as a reward`,`Jesus and the Father have completely opposite wills and desires`,`Jesus is an illusion that merely appeared human`],answer:0,hint:`The Council of Nicaea in AD 325 affirmed "God from God, Light from Light, true God from true God, consubstantial with the Father".`,explanation:`"Consubstantial" (Latin: consubstantialis; Greek: homoousios) means of the same being or substance. Jesus is fully and truly God, possessing the identical divine nature as the Father.`,tier:`analysis`,misconceptions:[`Correct! Consubstantial means sharing the identical divine essence with the Father.`,`Misconception: Adoptionism falsely claimed Jesus was an ordinary man adopted by God.`,`Misconception: The Trinity possesses one united divine will and nature.`,`Misconception: Docetism falsely claimed Christ's humanity was merely an optical illusion.`]},{id:`creed-3`,prompt:`What are the four essential marks of the Church professed in the Nicene Creed?`,options:[`One, Holy, Catholic, and Apostolic`,`Rich, Powerful, Famous, and Ancient`,`English, Latin, Greek, and Hebrew`,`Baptised, Confirmed, Married, and Ordained`],answer:0,hint:`"I believe in one, holy, catholic and apostolic Church..."`,explanation:`The four marks of the Church are One (unity in Christ), Holy (sanctified by the Holy Spirit), Catholic (universal and complete across all nations), and Apostolic (founded on the apostles and their successors).`,tier:`recall`,misconceptions:[`Correct! The four marks are One, Holy, Catholic, and Apostolic.`,`Misconception: Material power and wealth are worldly qualities, not marks of the Church.`,`Misconception: These are liturgical and historical languages, not marks of the Church.`,`Misconception: These are sacraments, not marks of the Church.`]}]},le={stage:`Key Stage 2`,subject:`Spanish`,unit:`Spanish Greetings & Introductions`,axiom:`In Spanish, noun gender (masculine/feminine) dictates article and adjective agreement, while verb inflection encodes subject person without requiring explicit pronouns.`,trap:`Assuming Spanish word order mirrors English literally, or forgetting agreement with feminine nouns ending in "-a".`,socraticPivot:`Why can you say "Tengo diez años" without using the word "yo" (I)?`,hook:`Greeting a pen-pal in Madrid with natural native fluency and correct formal/informal courtesy.`,guidedStep:`Select greetings based on time of day (días, tardes, noches), ask names with "¿Cómo te llamas?", and apply gendered adjectives.`,questions:[{id:`es-1`,prompt:`How do you say "Good afternoon" or "Good evening" (before dark) in Spanish?`,options:[`Buenas tardes`,`Buenos días`,`Buenas noches`,`Hola amigo`],answer:0,hint:`"Días" is masculine plural used in the morning, while "tardes" is feminine plural used in the afternoon.`,explanation:`"Buenas tardes" is used from midday until nightfall. "Buenos días" is used in the morning, and "Buenas noches" is used at night.`,tier:`recall`,misconceptions:[`Correct! "Buenas tardes" means Good afternoon / early evening.`,`Misconception: "Buenos días" means Good morning.`,`Misconception: "Buenas noches" means Good night / late evening.`,`Misconception: "Hola amigo" means Hello friend.`]},{id:`es-2`,prompt:`When someone asks you "¿Cómo te llamas?" in Spanish, how do you correctly answer "My name is Carlos"?`,options:[`Me llamo Carlos`,`Tengo Carlos`,`Soy llamo Carlos`,`Mi Carlos es`],answer:0,hint:`"Me llamo" literally translates to "I call myself".`,explanation:`In Spanish, the reflexive verb phrase "Me llamo..." (literally "I call myself...") is the standard natural way to state your name.`,tier:`application`,misconceptions:[`Correct! "Me llamo Carlos" is the natural Spanish idiom.`,`Misconception: "Tengo" means "I have", used for age (e.g. Tengo 10 años).`,`Misconception: "Soy llamo" incorrectly combines two verbs (I am I call).`,`Misconception: "Mi Carlos es" is an incorrect literal English word-for-word word order.`]},{id:`es-3`,prompt:`In Spanish, why does the sentence "Vivo en Londres" NOT require the pronoun "Yo" (I) at the front?`,options:[`The verb ending "-o" already indicates that the subject is first person singular ("I")`,`Pronouns are forbidden by the Spanish Royal Academy`,`Spanish only allows questions to have subject pronouns`,`"Vivo" is an adjective that describes London`],answer:0,hint:`Spanish is a "pro-drop" (null-subject) language where conjugated verb endings reveal who is performing the action.`,explanation:`Spanish is a pro-drop language: verb conjugation endings (such as "-o" in "vivo") clearly signal the subject ("I"), so subject pronouns like "yo" are omitted unless used for emphasis.`,tier:`analysis`,misconceptions:[`Correct! The conjugated verb ending "-o" specifies the first-person subject.`,`Misconception: Pronouns are permitted for emphasis or contrast, never forbidden.`,`Misconception: Pronoun rules apply equally across statements and questions.`,`Misconception: "Vivo" is a conjugated verb (from vivir, to live), not an adjective.`]}]},k=[{id:`oak-data-states-of-matter`,title:`States of Matter & Particle Theory (Data Deck)`,stage:`Key Stage 2`,subject:`Science`,oakId:`SCI-KS2-MAT-01`,oakUnit:`States of Matter`,category:`Science`,icon:`🧊`,desc:`Decentralized Oak curriculum question deck for KS2 States of Matter: solid, liquid, gas, heating curves, and kinetic theory.`,dataPayload:re,svgMarkup:w(`States of Matter & Particle Theory`,`Key Stage 2`,`Science`,6,`🧊`),astSource:g(re,`oak-data-states-of-matter`,`States of Matter & Particle Theory`)},{id:`oak-data-fractions-decimals`,title:`Fractions, Decimals & Percentages (Data Deck)`,stage:`Key Stage 2`,subject:`Mathematics`,oakId:`MAT-KS2-FRAC-02`,oakUnit:`Fractions and Decimals`,category:`Mathematics`,icon:`🍰`,desc:`Decentralized Oak curriculum question deck for KS2 Fractions & Decimals: equivalence, common denominators, and decimal conversions.`,dataPayload:T,svgMarkup:w(`Fractions, Decimals & Percentages`,`Key Stage 2`,`Mathematics`,6,`🍰`),astSource:g(T,`oak-data-fractions-decimals`,`Fractions, Decimals & Percentages`)},{id:`oak-data-seasonal-changes`,title:`Seasonal Changes & Earth Rhythms (Data Deck)`,stage:`Key Stage 1`,subject:`Science`,oakId:`SCI-KS1-SEAS-01`,oakUnit:`Seasonal Changes`,category:`Science`,icon:`🍂`,desc:`Decentralized Oak curriculum question deck for KS1 Seasonal Changes: four seasons, daylight patterns, and plant adaptation.`,dataPayload:E,svgMarkup:w(`Seasonal Changes & Earth Cycles`,`Key Stage 1`,`Science`,5,`🍂`),astSource:g(E,`oak-data-seasonal-changes`,`Seasonal Changes & Earth Cycles`)},{id:`oak-data-re-sacraments`,title:`The Seven Sacraments & Holy Eucharist (Data Deck)`,stage:`Key Stage 2`,subject:`Religious Education (Catholic)`,oakId:`RE-KS2-SACR-01`,oakUnit:`The Holy Eucharist & Sacraments`,category:`Catholic Faith`,icon:`🍞`,desc:`Decentralized Oak & Diocesan question deck for Catholic Sacraments: Real Presence, Initiation, Healing, and Grace.`,dataPayload:D,svgMarkup:w(`The Seven Sacraments & Holy Eucharist`,`Key Stage 2`,`Religious Education`,6,`🍞`),astSource:g(D,`oak-data-re-sacraments`,`The Seven Sacraments & Holy Eucharist`)},{id:`oak-data-algorithms-sequencing`,title:`Algorithms, Sequencing & Logic (Data Deck)`,stage:`Key Stage 2`,subject:`Computing`,oakId:`COMP-KS2-ALGO-01`,oakUnit:`Algorithms and Sequencing`,category:`Computing`,icon:`💻`,desc:`Decentralized Oak curriculum question deck for KS2 Computing: step-by-step algorithms, debugging traps, loops, and conditionals.`,dataPayload:O,svgMarkup:w(`Algorithms, Sequencing & Logic`,`Key Stage 2`,`Computing`,5,`💻`),astSource:g(O,`oak-data-algorithms-sequencing`,`Algorithms, Sequencing & Logic`)},{id:`oak-data-phonics-screening`,title:`Phonics, Digraphs & Alien Words (Data Deck)`,stage:`Key Stage 1`,subject:`English`,oakId:`ENG-KS1-PHON-01`,oakUnit:`Phonics & Simple Sentences`,category:`English Literature & Phonics`,icon:`🔤`,desc:`Decentralized Oak curriculum question deck for KS1 Phonics: phoneme segmenting, digraphs, trigraphs, and alien pseudo-words.`,dataPayload:ie,svgMarkup:w(`Phonics, Digraphs & Alien Words`,`Key Stage 1`,`English`,5,`🔤`),astSource:g(ie,`oak-data-phonics-screening`,`Phonics, Digraphs & Alien Words`)},{id:`oak-data-electric-circuits`,title:`Electric Circuits & Conductors (Data Deck)`,stage:`Key Stage 2`,subject:`Science`,oakId:`SCI-KS2-CIRC-02`,oakUnit:`Circuits and Conductors`,category:`Science`,icon:`💡`,desc:`Decentralized Oak curriculum question deck for KS2 Electric Circuits: complete loops, conductors vs insulators, and series voltage.`,dataPayload:ae,svgMarkup:w(`Electric Circuits & Conductors`,`Key Stage 2`,`Science`,5,`💡`),astSource:g(ae,`oak-data-electric-circuits`,`Electric Circuits & Conductors`)},{id:`oak-data-angles-triangles`,title:`Angles, Triangles & Geometry (Data Deck)`,stage:`Key Stage 2`,subject:`Mathematics`,oakId:`MAT-KS2-GEOM-03`,oakUnit:`Angles and Triangles`,category:`Mathematics`,icon:`📐`,desc:`Decentralized Oak curriculum question deck for KS2 Angles: 180° triangle sum, acute/obtuse/reflex, and right angles.`,dataPayload:oe,svgMarkup:w(`Angles, Triangles & Geometry`,`Key Stage 2`,`Mathematics`,5,`📐`),astSource:g(oe,`oak-data-angles-triangles`,`Angles, Triangles & Geometry`)},{id:`oak-data-cell-biology`,title:`Cell Biology & Organelles (Data Deck)`,stage:`Key Stage 3`,subject:`Science`,oakId:`SCI-KS3-CELL-01`,oakUnit:`Cell Biology`,category:`Science`,icon:`🔬`,desc:`Decentralized Oak curriculum question deck for KS3 Cell Biology: plant vs animal cells, organelles, and microscope magnification.`,dataPayload:se,svgMarkup:w(`Cell Biology & Organelles`,`Key Stage 3`,`Science`,4,`🔬`),astSource:g(se,`oak-data-cell-biology`,`Cell Biology & Organelles`)},{id:`oak-data-re-nicene-creed`,title:`The Nicene Creed & Trinity (Data Deck)`,stage:`Key Stage 2`,subject:`Religious Education (Catholic)`,oakId:`RE-KS2-CREED-01`,oakUnit:`The Nicene Creed & Trinity`,category:`Catholic Faith`,icon:`📜`,desc:`Decentralized Oak & Diocesan question deck for Catholic Creed: Trinity, consubstantial nature, and four marks of the Church.`,dataPayload:ce,svgMarkup:w(`The Nicene Creed & Trinity`,`Key Stage 2`,`Religious Education`,3,`📜`),astSource:g(ce,`oak-data-re-nicene-creed`,`The Nicene Creed & Trinity`)},{id:`oak-data-spanish-foundations`,title:`Spanish Greetings & Verbs (Data Deck)`,stage:`Key Stage 2`,subject:`Spanish`,oakId:`MFL-KS2-SPAN-01`,oakUnit:`Spanish Greetings & Introductions`,category:`Modern & Classical Languages`,icon:`🇪🇸`,desc:`Decentralized Oak curriculum question deck for KS2/KS3 Spanish: greetings, pro-drop verbs, and conversational introductions.`,dataPayload:le,svgMarkup:w(`Spanish Greetings & Verbs`,`Key Stage 2`,`Spanish`,3,`🇪🇸`),astSource:g(le,`oak-data-spanish-foundations`,`Spanish Greetings & Verbs`)}],A={},j=[];function ue(){return k.map(e=>({id:e.id,type:`Data`,title:e.title,stage:e.stage,subject:e.subject,oakId:e.oakId,oakUnit:e.oakUnit,category:e.category,desc:e.desc,icon:e.icon,source:`builtin`,svgMarkup:e.svgMarkup,astSource:e.astSource,dataPayload:e.dataPayload,isCore:!0,tier:`core`,version:`2.6.0`,invariants:[`Modular Decentralized Data Cartridge`,`Zero LLM Heap Overhead`,`Sub-1ms Retrieval`]}))}function de(){let e=p();for(let e of Object.keys(A))delete A[e];Object.assign(A,e.aliases||{});let t=[...(e.cartridges||[]).map(e=>({...e})),...ue()];j.splice(0,j.length,...t)}de(),h(de);var M=32768;function fe(e){let t=[],n=0,r=e=>{if(!e||n>=M)return;let r=String(e).replace(/\s+/g,` `).trim();if(!r||r.length<2)return;let i=M-n,a=r.length>i?r.slice(0,i):r;t.push(a),n+=a.length};if(r(e.title),r(e.desc),typeof e.astSource==`string`&&e.astSource.length>0&&n<M){let t=e.astSource.replace(/\(:swf-vm\s+"[^"]*"\)/gi,``),i=/:(?:title|en|es|fr|de|pl|pt|prompt|explanation|rule|label|caption|question|feedback)\s+"((?:[^"\\]|\\.)*)"/gi,a;for(;(a=i.exec(t))!==null&&n<M;)r(a[1].replace(/\\"/g,`"`).replace(/\\\\/g,`\\`))}if(typeof e.svgMarkup==`string`&&e.svgMarkup.length>0&&n<M){let t=e.svgMarkup,i=/<(?:text|tspan|title)\b[^>]*>([^<]{2,500})<\/(?:text|tspan|title)>/gi,a;for(;(a=i.exec(t))!==null&&n<M;)r(a[1].replace(/&lt;/g,`<`).replace(/&gt;/g,`>`).replace(/&quot;/g,`"`).replace(/&#39;/g,`'`).replace(/&amp;/g,`&`))}return t}function pe(e,t){if(e.source===`builtin`)return{allowed:!0,scannedChars:0};if(!t?.bypassSignedOnly&&l())return{allowed:!1,blockedBySignedOnly:!0,category:`signed_only_policy`,reason:`External or unsigned cartridges are blocked because Signed-Only Institutional Mode is enabled.`,scannedChars:0};let n=o();if(!t?.forceScan&&n.scanExternalText===!1)return{allowed:!0,scannedChars:0};let r=fe(e),i=0,a=``,s=()=>{if(!a)return null;let e=_(a);return e.isSafe?(a=``,null):{allowed:!1,category:e.category||`safeguarding`,reason:e.reason||`External cartridge blocked by offline safeguarding content filter.`,scannedChars:i}};for(let e of r){if(i+=e.length,a.length+e.length+1>800){let e=s();if(e)return e}a=a?`${a} ${e}`:e}return s()||{allowed:!0,scannedChars:i}}function me(e,t){let n=pe(e,t);if(!n.allowed)throw Error(n.reason||`External cartridge blocked by safeguarding policy.`)}var he=e({importCartridgeFilesWithSaver:()=>De});function ge(e){return t=>{me(t),e(t)}}var _e=`.astb,.ast,.ast.svg,.svg,.swf,.json,.mp4,.webm`;function N(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function P(e,t=`cartridge`){let n=String(e||``).toLowerCase().replace(/[^a-z0-9_-]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,80);return!n||n===`__proto__`||n===`constructor`||n===`prototype`?`${t}-${Date.now().toString(36)}`:n}function F(e){return String(e||``).replace(/[-_]+/g,` `).trim().replace(/\b\w/g,e=>e.toUpperCase())||`Imported Activity`}function ve(e){let t=32768,n=[];for(let r=0;r<e.length;r+=t){let i=e.subarray(r,Math.min(r+t,e.length));n.push(String.fromCharCode(...i))}return typeof btoa==`function`?btoa(n.join(``)):Buffer.from(e).toString(`base64`)}function ye(e){return e.length>=8&&(e[0]===70||e[0]===67||e[0]===90)&&e[1]===87&&e[2]===83}function be(e){return e.length>=16&&e[0]===65&&e[1]===83&&e[2]===84&&e[3]===66}function I(e){if(!e||typeof e.size!=`number`)throw Error(`No valid file provided for import.`);if(e.size<=0)throw Error(`File "${e.name}" is empty (0 bytes).`);if(e.size>26214400){let t=(e.size/1048576).toFixed(1);throw Error(`File "${e.name}" (${t} MB) exceeds the 25 MB offline safety limit.`)}}function xe(e,t,n,r,i){return`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="${i}" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090d16"/></radialGradient></defs><rect width="800" height="480" fill="url(#${i})" rx="16"/><rect x="40" y="40" width="720" height="400" rx="12" fill="#0f172a" fill-opacity="0.85" stroke="#0284c7" stroke-width="2" stroke-dasharray="6,4"/><circle cx="400" cy="140" r="50" fill="#0284c7" fill-opacity="0.2" stroke="#38bdf8" stroke-width="3"/><text x="400" y="156" font-size="42" text-anchor="middle">📊</text><text x="400" y="235" fill="#f8fafc" font-size="22" font-weight="900" text-anchor="middle">${N(e)}</text><text x="400" y="270" fill="#38bdf8" font-size="13" font-weight="800" text-anchor="middle" letter-spacing="2">${N(`${t.toUpperCase()} • ${n.toUpperCase()}`)}</text><rect x="260" y="300" width="280" height="38" rx="19" fill="#0284c7"/><text x="400" y="324" fill="#ffffff" font-size="13" font-weight="900" text-anchor="middle" letter-spacing="1">📊 ${r} DIAGNOSTIC QUESTIONS</text><text x="400" y="375" fill="#94a3b8" font-size="12" font-weight="600" text-anchor="middle">⚡ Zero-Latency Modular Data Deck • Mounts Instantly in Practice Lab</text></svg>`}function Se(e,t,n){return`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="astb-stage-bg" cx="50%" cy="40%" r="68%"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#050811"/></radialGradient></defs><rect width="800" height="480" fill="url(#astb-stage-bg)"/><g id="scene-root"><rect x="48" y="48" width="704" height="384" rx="14" fill="#0b1220" stroke="#0284c7" stroke-width="2" stroke-opacity="0.55"/><text x="400" y="210" fill="#f8fafc" font-size="24" font-weight="800" text-anchor="middle">${N(e)}</text><text x="400" y="248" fill="#38bdf8" font-size="13" font-weight="700" text-anchor="middle" letter-spacing="1.5">${N(t||`COMPILED .ASTB`)} • BINARY .ASTB (${(n/1024).toFixed(1)} KB)</text><text x="400" y="286" fill="#94a3b8" font-size="12" text-anchor="middle">Drop a matching .svg alongside this .astb to attach custom stage vector artwork.</text></g></svg>`}async function Ce(e,t,n,r){let{isAstBytecode:i,decompileBytecodeToScene:a}=await f(async()=>{let{isAstBytecode:e,decompileBytecodeToScene:t}=await import(`./astBytecode-BsnooiFG.js`).then(e=>e.t);return{isAstBytecode:e,decompileBytecodeToScene:t}},__vite__mapDeps([0,1]));if(!i(e))throw Error(`Invalid .astb bytecode file "${t}": missing ASTB magic header.`);let o=a(e),s=t.replace(/\.astb$/i,``),c=P(o.id&&o.id!==`unnamed`?o.id:s,`astb`),l=o.title&&o.title!==`AST Scene`?o.title:F(s),u=o.stage||`COMPILED .ASTB`,d=o.type||`Sim`,p=r?.content||o.svgMarkup||Se(l,u,e.byteLength),m=(e.byteLength/1024).toFixed(1),h=!!r,g=!!(o.svgMarkup||o.vectorDict),_=Array.isArray(o.bindings)?o.bindings.length:0,v=Array.isArray(o.gestures)?o.gestures.length:0,y={id:c,title:l,stage:u,category:`Compiled Bytecode`,type:d,duration:o.duration,desc:h?`Compiled .astb bytecode (${m} KB) paired with ${r.name} (${_} bindings, ${v} gestures).`:g?`Standalone .astb binary capsule (${m} KB, embedded SVG stage, ${_} bindings, ${v} gestures).`:`Compiled .astb binary bytecode (${m} KB, ${_} bindings, ${v} gestures).`,icon:d===`Film`?`🎬`:d===`Slide`?`📑`:`⚡`,source:`imported`,svgMarkup:p,astbBase64:ve(e),author:`Compiled AST Bytecode`,version:`ASTB v1`,invariants:[`Zero-Copy ASTB Binary`,...g||h?[`Pure W3C SVG Stage`]:[],...o.has3D?[`3D Vector Projection`]:[]],createdAt:Date.now(),updatedAt:Date.now()};return n(y),{cartridge:y,detectedFormat:h?`astb-duo`:`astb`,formatLabel:h?`Compiled .astb + .svg Duo`:`Compiled .astb Bytecode`,summary:`⚡ Loaded "${y.title}" from ${m} KB binary .astb${h?` + ${r.name}`:``} (${_} bindings) into Local Vault.`}}function we(e){let t=e.name.toLowerCase();return t.endsWith(`.mp4`)||t.endsWith(`.webm`)||typeof e.type==`string`&&e.type.startsWith(`video/`)}async function Te(e,t){if(l())throw Error(`External or unsigned cartridge imports are disabled in Signed-Only Institutional Mode.`);let n=ge(t),r=e.name.toLowerCase();if(we(e)){if(e.size>262144e3)throw Error(`Video "${e.name}" is too large (${(e.size/1048576).toFixed(1)} MB). Max local stream size is 250 MB.`);let{buildInteractiveFilmScaffold:t,probeVideoFileMetadata:r}=await f(async()=>{let{buildInteractiveFilmScaffold:e,probeVideoFileMetadata:t}=await import(`./filmCartridgeBuilder-DJdKX9kk.js`).then(e=>e.r);return{buildInteractiveFilmScaffold:e,probeVideoFileMetadata:t}},__vite__mapDeps([2,1])),i=await r(e),a=e.name.replace(/\.(mp4|webm)$/i,``),o=P(a,`film`),s=F(a),c=t({id:o,title:s,stage:`INTERACTIVE FILM`,videoUrl:i.videoUrl,videoFit:`contain`,durationSec:i.durationSec,width:i.width,height:i.height,initialSubtitle:`${s} — open Film Studio to stamp SVG callouts, subtitles, and quiz checkpoints onto the timeline.`}),l={id:o,title:s,stage:`INTERACTIVE FILM`,category:`Educational Film`,type:`Film`,video:i.videoUrl,videoFit:`contain`,desc:`Interactive :type "Film" video (${i.durationSec.toFixed(1)}s, ${i.width}×${i.height}) with synchronized pure-SVG overlays, live BSL signing, and formative checkpoints.`,icon:`🎬`,source:`user`,svgMarkup:c.svgMarkup,astSource:c.astSource,author:`Local Video Studio`,version:`Film 1.0`,invariants:[`Normalized Video Clock (0..1)`,`Pure W3C SVG Overlays`,`Offline Blob Stream`],createdAt:Date.now(),updatedAt:Date.now()};return n(l),{cartridge:l,detectedFormat:`film-video`,formatLabel:`Interactive Film (.mp4 / .webm)`,summary:`🎬 Loaded "${l.title}" (${i.durationSec.toFixed(1)}s) as an interactive :type "Film" cartridge — open Film Studio to stamp callouts, captions & quiz checkpoints.`}}I(e);let i=await e.slice(0,Math.min(e.size,16)).arrayBuffer(),a=new Uint8Array(i);if(r.endsWith(`.astb`)||be(a)){let t=await e.arrayBuffer();return Ce(new Uint8Array(t),e.name,n)}if(r.endsWith(`.swf`)||ye(a)){let t=await e.arrayBuffer(),r=e.name.replace(/\.swf$/i,``),i=P(r,`flash`),a=F(r),o,s,c=await f(()=>import(`./swfAstParser-qfcV1Qz2.js`),__vite__mapDeps([3,1,4,2]));if(typeof indexedDB<`u`&&typeof c.indexSwfHeaderAndTranspile==`function`){let n=await c.indexSwfHeaderAndTranspile(t,i,e.name);if(o=n.transpileResult,n.headerRecord?.verdict&&(s=`Centrifuge: ${n.headerRecord.verdict.toUpperCase()}`),!o||!o.success||!o.svgMarkup||!o.astSource)throw Error(o?.error||n.headerScan?.error||`Failed to transpile legacy Flash file "${e.name}".`)}else if(o=await c.transpileSwfToAst(t,i),!o||!o.success||!o.svgMarkup||!o.astSource)throw Error(o?.error||`Failed to transpile legacy Flash SWF file "${e.name}".`);let l=o.metadata,u=!!l?.isActionScript3,d=l?.xmpMetadata,p=l?`Transpiled from Flash SWF v${l.version} (${l.signature}, ${l.width}×${l.height}, ${l.shapeCount} vector shapes, ${l.frameCount} frames) into 60 FPS native SVG + AST.`:`Transpiled from legacy Adobe Flash SWF into 60 FPS deterministic vector SVG + AST.`,m={id:i,title:d?.title?d.title:`Flash: ${a}`,stage:`FLASH TRANSLATED`,category:`Imported Flash`,type:`Sim`,desc:d?.description?`${d.description} — ${p}`:p,icon:`⚡`,source:`imported`,svgMarkup:o.svgMarkup,astSource:o.astSource,author:d?.creator||`Flash Archive`,version:`Flash v${l?.version||9}`,invariants:[`Legacy Vector Timeline`,u?`ActionScript 3.0 (AVM2)`:`ActionScript AVM1 Runtime`,...s?[s]:[]],createdAt:Date.now(),updatedAt:Date.now()};n(m);let h=u?`⚡ Imported "${m.title}" (ActionScript 3.0 / AVM2) — running offline in pure SVG (Stage3D/WebGL, Pixel Bender shaders, streaming video, and external network APIs are not supported).`:`⚡ Auto-detected Adobe Flash (.swf) → transpiled "${m.title}" (${l?.shapeCount??0} shapes, ${l?.frameCount??1} frames) into pure SVG + AST.`;return{cartridge:m,detectedFormat:`swf`,formatLabel:u?`Adobe Flash (AVM2 / AS3)`:`Adobe Flash (AVM1)`,summary:h}}let o=await e.text();if(r.endsWith(`.json`)){let t=null;try{t=JSON.parse(o)}catch{throw Error(`Invalid JSON file "${e.name}": could not parse JSON syntax.`)}if(t&&t.id&&(t.svgMarkup||t.astSource||t.astbBase64||t.dataPayload||Array.isArray(t.questions))){let e=t.type===`Data`||!!t.dataPayload||Array.isArray(t.questions),r=t.dataPayload||(Array.isArray(t.questions)?v(o):void 0),i=e?`Data`:t.type||`Sim`,a=r?.questions?.length||0,s=e?xe(t.title||t.id,t.stage||`CURRICULUM`,t.subject||`DATA DECK`,a,`data-imported-json`):``,c={id:P(t.id,`json-cart`),title:t.title||t.id,stage:t.stage||(e?`CURRICULUM DECK`:`CUSTOM CARTRIDGE`),subject:t.subject||r?.subject,category:t.category||(e?r?.subject||`Curriculum Data`:`General`),type:i,dataPayload:r||void 0,desc:t.desc||(e?`Decentralized question bank with ${a} questions.`:`Imported decentralized cartridge package.`),icon:t.icon||(e?`📊`:`📦`),source:t.source||`user`,svgMarkup:t.svgMarkup||s,astSource:t.astSource||(e&&r?g(r,t.id,t.title||t.id):``),...typeof t.astbBase64==`string`&&t.astbBase64?{astbBase64:t.astbBase64}:{},author:t.author||`Educator`,version:t.version||`1.0.0`,invariants:t.invariants||(e?[`Modular Decentralized Data Cartridge`,`Zero LLM Heap Overhead`]:[]),createdAt:Date.now(),updatedAt:Date.now()};return n(c),{cartridge:c,detectedFormat:`json`,formatLabel:e?`Curriculum Data Deck (.json)`:`Cartridge Package (.json)`,summary:`📦 Imported "${c.title}" from Cartridge JSON into Local Vault.`}}throw Error(`JSON file "${e.name}" is missing required cartridge fields (id plus svgMarkup, astSource, astbBase64, or questions).`)}if(r.endsWith(`.svg`)||r.endsWith(`.ast.svg`)){let t=o.match(/<title[^>]*>([^<]+)<\/title>/i),r=o.match(/<script[^>]*type=["'](?:text\/ast|application\/ast-sexpr)["'][^>]*>([\s\S]*?)<\/script>/i)||o.match(/<metadata[^>]*type=["']application\/ast-sexpr["'][^>]*>([\s\S]*?)<\/metadata>/i)||o.match(/<ast-scene[^>]*>([\s\S]*?)<\/ast-scene>/i),i=o.match(/<metadata[^>]*data-ast=["']([\s\S]*?)["']/i),a=o.match(/\(:scene[\s\S]*\)/)||o.match(/\(:cartridge[\s\S]*\)/),s=e.name.replace(/\.(ast\.)?svg$/i,``),c=P(s,`svg`),l=t?t[1].trim():F(s),u=``;if(r&&r[1])u=r[1].trim();else if(i&&i[1])try{u=decodeURIComponent(i[1])}catch{u=i[1]}else a&&a[0]&&(u=a[0]);let d=u.includes(`:type :data`)||u.includes(`:type "Data"`)||u.includes(`:questions`),f=d?v(u):void 0,p={id:c,title:l,stage:u?`VECTOR CAPSULE`:`LOCAL VAULT`,type:d?`Data`:`Sim`,dataPayload:f||void 0,category:d?f?.subject||`Curriculum Data`:`Custom Files`,desc:d?`Imported living data capsule (${f?.questions.length||0} questions).`:u?`Imported living .ast.svg capsule (${e.name}).`:`Locally ingested vector stage (${e.name}).`,icon:d?`📊`:`🎨`,source:`imported`,svgMarkup:o,astSource:u||`(:scene :id "${c}" :title "${l.replace(/"/g,`'`)}" :stage "CUSTOM" :duration 10.0 (:bindings ()))`,createdAt:Date.now(),updatedAt:Date.now()};return n(p),{cartridge:p,detectedFormat:`svg`,formatLabel:u?`Living .ast.svg Capsule`:`Vector SVG Stage`,summary:`🎨 Imported "${p.title}" (${u?`living .ast.svg capsule`:`SVG vector stage`}) into Local Vault.`}}let s=o.trim();if(r.endsWith(`.ast`)||s.startsWith(`(:scene`)||s.startsWith(`(:cartridge`)||s.startsWith(`(`)){let t=e.name.replace(/\.ast$/i,``),r=P(t,`ast`),i=o.match(/:title\s+"([^"]+)"/i),a=o.match(/:stage\s+"([^"]+)"/i),s=o.match(/:subject\s+"([^"]+)"/i),c=o.match(/:type\s+("Sim"|"Slide"|"App"|"Film"|"Data"|:data|:sim|:slide|:app|:film)/i),l=o.match(/:video\s+"([^"]+)"/i)||o.match(/:film\s+"([^"]+)"/i),u=o.match(/:video-?fit\s+"([^"]+)"/i),d=c?.[1]?.replace(/["':]/g,``).toLowerCase()||``,f=d===`data`||o.includes(`:questions`)||o.includes(`:type :data`),p=f?`Data`:l?`Film`:`Sim`;f||(d===`slide`?p=`Slide`:d===`app`?p=`App`:d===`film`?p=`Film`:d===`sim`&&(p=`Sim`));let m=f?v(o):void 0,h=m?.questions?.length||0,g=i?i[1]:F(t),_=a?a[1]:m?.stage||`CURRICULUM`,y=s?s[1]:m?.subject,b=o.includes(`<svg`),x={id:r,title:g,stage:_,subject:y,type:p,dataPayload:m||void 0,video:l?l[1]:void 0,videoFit:u?u[1]:`contain`,category:p===`Film`?`Educational Film`:f?m?.subject||`Curriculum Data`:`Custom Files`,desc:p===`Film`?`Synchronized educational film with interactive vector stage overlays.`:f?`Decentralized question bank cartridge with ${h} curriculum questions.`:`Imported declarative AST vector logic cartridge.`,icon:p===`Film`?`🎬`:f?`📊`:`📜`,source:`imported`,svgMarkup:b?o:f?xe(g,_,y||`DATA DECK`,h,`data-imported-ast`):`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="480" fill="#090d16" fill-opacity="${p===`Film`?`0`:`1`}"/><g id="scene-root"><text x="400" y="240" fill="#38bdf8" font-size="20" font-weight="800" text-anchor="middle">${N(g)}</text></g></svg>`,astSource:o,createdAt:Date.now(),updatedAt:Date.now()};return n(x),{cartridge:x,detectedFormat:`ast`,formatLabel:f?`AST Data Deck (.ast)`:`Declarative AST (.ast)`,summary:`📜 Imported "${x.title}" (${p}) from .ast source into Local Vault.`}}throw Error(`Unsupported file format: "${e.name}". Drop or choose .astb, .ast, .ast.svg, .svg, Flash .swf, or Cartridge .json.`)}async function Ee(e,t){return(await Te(e,t)).cartridge}async function De(e,t){if(!e||e.length===0)return null;if(l())throw Error(`External or unsigned cartridge imports are disabled in Signed-Only Institutional Mode.`);let n=ge(t),r=e.find(e=>e.name.toLowerCase().endsWith(`.svg`)),i=e.find(e=>e.name.toLowerCase().endsWith(`.astb`)),a=e.find(e=>e.name.toLowerCase().endsWith(`.ast`)),o=e.find(e=>e.name.toLowerCase().endsWith(`.swf`)),s=e.find(e=>we(e));if(o&&s){I(o);let[e,t,r]=await Promise.all([o.arrayBuffer(),f(()=>import(`./swfAstParser-qfcV1Qz2.js`),__vite__mapDeps([3,1,4,2])),f(()=>import(`./filmCartridgeBuilder-DJdKX9kk.js`).then(e=>e.r),__vite__mapDeps([2,1]))]),i=o.name.replace(/\.swf$/i,``),a=P(`${i}-film`,`flash-film`),c=F(i),[l,u]=await Promise.all([t.transpileSwfToAst(e,a),r.probeVideoFileMetadata(s)]);if(!l||!l.success)throw Error(l?.error||`Failed to lift SWF overlay from "${o.name}".`);let d=t.buildFilmCartridgeFromSwfOverlay({id:a,title:`${c} (Film)`,svgMarkup:l.svgMarkup,metadata:l.metadata,videoUrl:u.videoUrl,videoFit:`contain`,durationSec:u.durationSec}),p={id:d.id,title:d.title,stage:d.stage,category:`Educational Film`,type:`Film`,video:d.videoUrl,videoFit:d.videoFit,desc:`Rescued Flash overlay (${o.name}) paired with ${s.name} (${u.durationSec.toFixed(1)}s) as pure native :type "Film" (0 B Flash bytecode).`,icon:`🎬`,source:`user`,svgMarkup:d.svgMarkup,astSource:d.astSource,author:`Flash Video Rescue`,version:`Film 1.0`,invariants:[`Zero Flash Bytecode`,`Normalized Video Clock (0..1)`,`Pure W3C SVG Overlays`],createdAt:Date.now(),updatedAt:Date.now()};return n(p),{cartridge:p,detectedFormat:`swf-film-duo`,formatLabel:`Flash + Video Rescue (:type Film)`,summary:`🎬 Rescued "${o.name}" + "${s.name}" (${u.durationSec.toFixed(1)}s) into native :type "Film" with 0 B Flash bytecode.`}}if(i&&r){I(i),I(r);let[e,t]=await Promise.all([i.arrayBuffer(),r.text()]);return Ce(new Uint8Array(e),i.name,n,{name:r.name,content:t})}if(a&&r){I(a),I(r);let[e,t]=await Promise.all([r.text(),a.text()]),i=t,o;if(s){let{probeVideoFileMetadata:e}=await f(async()=>{let{probeVideoFileMetadata:e}=await import(`./filmCartridgeBuilder-DJdKX9kk.js`).then(e=>e.r);return{probeVideoFileMetadata:e}},__vite__mapDeps([2,1])),t=await e(s);o=t.videoUrl,i=/:video\s+"[^"]*"/i.test(i)?i.replace(/:video\s+"[^"]*"/i,`:video "${t.videoUrl}"`):i.replace(/\(:scene\b/i,`(:scene :type "Film" :video "${t.videoUrl}"`)}let c=r.name.replace(/\.(ast\.)?svg$/i,``),l=i.match(/:title\s+"([^"]+)"/i),u=i.match(/:stage\s+"([^"]+)"/i),d=i.match(/:type\s+"(Sim|Slide|App|Film|Data)"/i),p={id:P(c,`duo`),title:l?l[1]:F(c),stage:u?u[1]:`LOCAL VAULT`,category:o?`Educational Film`:`Custom Files`,type:o?`Film`:d?.[1]||`Sim`,video:o,videoFit:o?`contain`:void 0,desc:`Locally ingested companion pair: ${r.name} + ${a.name}${s?` + ${s.name}`:``}.`,icon:o?`🎬`:`💾`,source:`imported`,svgMarkup:e,astSource:i,createdAt:Date.now(),updatedAt:Date.now()};return n(p),{cartridge:p,detectedFormat:`ast-duo`,formatLabel:o?`Interactive Film Trio (.ast + .svg + video)`:`Companion Duo (.ast + .svg)`,summary:`💾 Imported companion pair "${p.title}" (${r.name} + ${a.name}${s?` + ${s.name}`:``}) into Local Vault.`}}return Te(e[0],n)}function Oe(e,t){let n=P(e.title,`cartridge`),r=e.type===`Data`||!!e.dataPayload,i=r?`Data`:e.type||`Sim`,a=N(e.title),o=r?`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="data-custom" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090d16"/></radialGradient></defs><rect width="800" height="480" fill="url(#data-custom)" rx="16"/><text x="400" y="220" fill="#38bdf8" font-size="24" font-weight="900" text-anchor="middle">${a}</text><text x="400" y="260" fill="#f8fafc" font-size="14" font-weight="700" text-anchor="middle">📊 ${e.dataPayload?.questions.length||0} QUESTIONS</text></svg>`:`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="custom-glow" cx="50%" cy="50%" r="60%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#090d16" />
    </radialGradient>
  </defs>
  <rect width="800" height="480" fill="url(#custom-glow)" />
  <g id="apparatus-root">
    <text x="400" y="60" fill="#38bdf8" font-size="22" font-weight="900" text-anchor="middle">${a}</text>
    <circle id="probe" cx="400" cy="240" r="40" fill="#3b82f6" stroke="#60a5fa" stroke-width="4" />
    <text id="probe-label" x="400" y="246" fill="#ffffff" font-size="16" font-weight="800" text-anchor="middle">Interactive</text>
  </g>
</svg>`,s=r&&e.dataPayload?g(e.dataPayload,n,e.title):`(:scene :id "${n}" :title "${e.title.replace(/"/g,`'`)}" :stage "${e.stage.replace(/"/g,`'`)}" :duration 12.0
  (:vars (
    (:var :name "magnitude" :val 5 :min 1 :max 10 :step 1 :label "Magnitude")
  ))
  (:inputs (
    (:slider :var "magnitude" :label "Magnitude" :min 1 :max 10 :step 1)
  ))
  (:subtitles (
    (:start 0.00 :end 6.00 :en "Welcome to this interactive decentralized cartridge." :es "Bienvenido a este cartucho interactivo descentralizado.")
    (:start 6.00 :end 12.00 :en "Observe real-time vector transformations and physical invariants." :es "Observa las transformaciones vectoriales y los invariantes físicos.")
  ))
  (:keyframes (
    (:t 0.00 :title "Apparatus Init" :rule "Deterministic zero-cloud vector loop initialized.")
    (:t 0.50 :title "Conservation State" :rule "Reactive bindings execute at 60 FPS.")
  ))
  (:bindings (
    (:target "#probe" :attr "r" :expr "30 + vars.magnitude * 3")
  ))
)`,c={id:n,title:e.title,stage:e.stage||`CUSTOM APPARATUS`,category:e.category||(r?`Curriculum Data`:`General`),type:i,dataPayload:e.dataPayload,desc:e.desc||(r?`Custom authored decentralized question bank cartridge.`:`Custom authored decentralized vector cartridge.`),icon:e.icon||(r?`📊`:`📐`),source:`user`,svgMarkup:e.svgMarkup||o,astSource:e.astSource||s,author:`Classroom Educator`,version:`1.0.0`,createdAt:Date.now(),updatedAt:Date.now()};return t(c),c}var L={pythagoras:{svg:`<svg viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Background Blueprint Vignette -->
    <radialGradient id="pyth-bg-glow" cx="50%" cy="50%" r="75%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="60%" stop-color="#090d16" />
      <stop offset="100%" stop-color="#020617" />
    </radialGradient>

    <!-- Blueprint Grid Pattern (28px unit grid matching simulation scale) -->
    <pattern id="pyth-blueprint-grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#1e293b" stroke-width="0.75" stroke-opacity="0.6" />
      <circle cx="28" cy="28" r="1" fill="#334155" fill-opacity="0.8" />
    </pattern>

    <!-- Adaptive Unit Tile Patterns for Squares a², b², c² -->
    <pattern id="pyth-pat-a" width="28" height="28" x="276" y="196" patternUnits="userSpaceOnUse">
      <path id="pyth-pat-a-path" d="M 28 0 V 28 M 0 28 H 28" fill="none" stroke="#ffffff" stroke-width="1" />
    </pattern>
    <pattern id="pyth-pat-b" width="28" height="28" x="360" y="280" patternUnits="userSpaceOnUse">
      <path id="pyth-pat-b-path" d="M 28 0 V 28 M 0 28 H 28" fill="none" stroke="#ffffff" stroke-width="1" />
    </pattern>
    <pattern id="pyth-pat-c" width="28" height="28" x="0" y="-140" patternUnits="userSpaceOnUse">
      <path id="pyth-pat-c-path" d="M 28 0 V 28 M 0 28 H 28" fill="none" stroke="#ffffff" stroke-width="1" />
    </pattern>

    <!-- Precision Drop Shadows and Neon Halos -->
    <filter id="pyth-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>

    <filter id="pyth-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.65" />
    </filter>

    <!-- Color Gradients -->
    <!-- Leg a: Emerald -->
    <linearGradient id="pyth-grad-a" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#059669" stop-opacity="0.75" />
    </linearGradient>

    <!-- Leg b: Sapphire -->
    <linearGradient id="pyth-grad-b" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0.75" />
    </linearGradient>

    <!-- Hypotenuse c: Amber / Gold -->
    <linearGradient id="pyth-grad-c" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#d97706" stop-opacity="0.75" />
    </linearGradient>

    <!-- HUD Glass Gradient -->
    <linearGradient id="pyth-hud-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0f172a" stop-opacity="0.95" />
      <stop offset="50%" stop-color="#1e293b" stop-opacity="0.90" />
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.95" />
    </linearGradient>
  </defs>

  <!-- Stage Background & Engineering Grid -->
  <rect width="800" height="480" fill="url(#pyth-bg-glow)" />
  <rect width="800" height="480" fill="url(#pyth-blueprint-grid)" />

  <!-- Technical Axis Origin Guides -->
  <g opacity="0.35">
    <line x1="40" y1="280" x2="760" y2="280" stroke="#38bdf8" stroke-width="1" stroke-dasharray="3 3" />
    <line x1="360" y1="40" x2="360" y2="435" stroke="#38bdf8" stroke-width="1" stroke-dasharray="3 3" />
  </g>

  <!-- Interactive Precision Formula Header HUD -->
  <g id="pyth-hud-banner" transform="translate(130, 16)">
    <rect width="540" height="52" rx="14" fill="url(#pyth-hud-glass)" stroke="#38bdf8" stroke-width="1.5" stroke-opacity="0.8" filter="url(#pyth-shadow)" />
    <path d="M 14 1 L 526 1" stroke="#ffffff" stroke-width="1" stroke-opacity="0.25" />

    <text id="pyth-banner-text" x="270" y="33" fill="#f8fafc" font-size="16" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision">
      <tspan id="pyth-banner-tspan-a" fill="#34d399">a² (9)</tspan><tspan> + </tspan><tspan id="pyth-banner-tspan-b" fill="#60a5fa">b² (16)</tspan><tspan> = </tspan><tspan id="pyth-banner-tspan-c" fill="#fbbf24">c² (25)</tspan><tspan id="pyth-banner-tail"> ➔ 3² + 4² = 5² (c = 5)</tspan>
    </text>
  </g>

  <!-- Square a² (Emerald Leg A) -->
  <g id="pyth-group-a">
    <rect id="pyth-rect-a" x="276" y="196" width="84" height="84" rx="6" fill="url(#pyth-grad-a)" stroke="#10b981" stroke-width="2.5" filter="url(#pyth-shadow)" data-pedagogical="pyth-sq-a" style="cursor:ns-resize;" />
    <rect id="pyth-grid-a" x="276" y="196" width="84" height="84" rx="6" fill="url(#pyth-pat-a)" opacity="0.5" pointer-events="none" />
    <rect id="pyth-badge-a" x="286" y="226" width="64" height="26" rx="6" fill="#064e3b" fill-opacity="0.9" stroke="#34d399" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-a" x="318" y="244" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">a² = 9</text>
  </g>

  <!-- Square b² (Sapphire Leg B) -->
  <g id="pyth-group-b">
    <rect id="pyth-rect-b" x="360" y="280" width="112" height="112" rx="6" fill="url(#pyth-grad-b)" stroke="#3b82f6" stroke-width="2.5" filter="url(#pyth-shadow)" data-pedagogical="pyth-sq-b" style="cursor:ew-resize;" />
    <rect id="pyth-grid-b" x="360" y="280" width="112" height="112" rx="6" fill="url(#pyth-pat-b)" opacity="0.5" pointer-events="none" />
    <rect id="pyth-badge-b" x="382" y="323" width="68" height="26" rx="6" fill="#1e3a8a" fill-opacity="0.9" stroke="#60a5fa" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-b" x="416" y="341" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">b² = 16</text>
  </g>

  <!-- Square c² (Amber Hypotenuse C) -->
  <g id="pyth-group-c" transform="translate(360, 196) rotate(36.87)">
    <rect id="pyth-rect-c" x="0" y="-140" width="140" height="140" rx="6" fill="url(#pyth-grad-c)" stroke="#f59e0b" stroke-width="2.5" filter="url(#pyth-shadow)" data-pedagogical="pyth-sq-c" />
    <rect id="pyth-grid-c" x="0" y="-140" width="140" height="140" rx="6" fill="url(#pyth-pat-c)" opacity="0.5" pointer-events="none" />
    <rect id="pyth-badge-c" x="10" y="-84" width="120" height="28" rx="6" fill="#78350f" fill-opacity="0.9" stroke="#fbbf24" stroke-width="1.5" pointer-events="none" />
    <text id="pyth-txt-c" x="70" y="-65" fill="#ffffff" font-size="14" font-weight="900" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" text-rendering="geometricPrecision" pointer-events="none">c² = 25 (c = 5)</text>
  </g>

  <!-- Central Euclidean Right Triangle -->
  <polygon id="pyth-triangle" points="360,280 472,280 360,196" fill="#0e7490" fill-opacity="0.25" stroke="#38bdf8" stroke-width="3.5" stroke-linejoin="round" filter="url(#pyth-glow)" data-pedagogical="pyth-triangle" />

  <!-- Precision Drafting Right-Angle Symbol -->
  <g id="pyth-right-angle-group">
    <rect id="pyth-right-angle" x="360" y="262" width="18" height="18" fill="none" stroke="#94a3b8" stroke-width="2" data-pedagogical="pyth-right-angle" />
    <circle id="pyth-right-angle-dot" cx="369" cy="271" r="2" fill="#38bdf8" />
  </g>

  <!-- Side Dimension Badges -->
  <g id="pyth-labels-group" pointer-events="none" font-family="system-ui, -apple-system, sans-serif">
    <!-- Leg a Label -->
    <rect id="pyth-label-a-bg" x="364" y="227" width="46" height="22" rx="4" fill="#0f172a" fill-opacity="0.85" stroke="#10b981" stroke-width="1" />
    <text id="pyth-label-a" x="376" y="243" fill="#34d399" font-size="12" font-weight="900" text-anchor="start" text-rendering="geometricPrecision">a = 3</text>

    <!-- Leg b Label -->
    <rect id="pyth-label-b-bg" x="393" y="254" width="46" height="22" rx="4" fill="#0f172a" fill-opacity="0.85" stroke="#3b82f6" stroke-width="1" />
    <text id="pyth-label-b" x="416" y="268" fill="#60a5fa" font-size="12" font-weight="900" text-anchor="middle" text-rendering="geometricPrecision">b = 4</text>

    <!-- Hypotenuse c Label -->
    <rect id="pyth-label-c-bg" x="375" y="236" width="56" height="22" rx="4" fill="#0f172a" fill-opacity="0.85" stroke="#f59e0b" stroke-width="1" />
    <text id="pyth-label-c" x="403" y="252" fill="#fbbf24" font-size="12" font-weight="900" text-anchor="middle" text-rendering="geometricPrecision">c = 5</text>
  </g>

  <!-- Manipulator Handle A (Top Vertex / Leg a Controller) -->
  <g id="pyth-handle-a" transform="translate(360, 196)" data-pedagogical="pyth-handle-a" style="cursor:ns-resize;">
    <circle cx="0" cy="0" r="22" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="1" stroke-dasharray="3 3" />
    <circle cx="0" cy="0" r="15" fill="#10b981" stroke="#ffffff" stroke-width="2.5" filter="url(#pyth-glow)" />
    <text x="0" y="5" fill="#ffffff" font-size="12" font-weight="900" text-anchor="middle" pointer-events="none">↕</text>
  </g>

  <!-- Manipulator Handle B (Right Vertex / Leg b Controller) -->
  <g id="pyth-handle-b" transform="translate(472, 280)" data-pedagogical="pyth-handle-b" style="cursor:ew-resize;">
    <circle cx="0" cy="0" r="22" fill="#3b82f6" fill-opacity="0.2" stroke="#3b82f6" stroke-width="1" stroke-dasharray="3 3" />
    <circle cx="0" cy="0" r="15" fill="#3b82f6" stroke="#ffffff" stroke-width="2.5" filter="url(#pyth-glow)" />
    <text x="0" y="5" fill="#ffffff" font-size="12" font-weight="900" text-anchor="middle" pointer-events="none">↔</text>
  </g>

  <!-- Bottom Interactive Pythagorean Triples & Unit Grid Dock -->
  <g id="pyth-triples-dock" transform="translate(95, 442)" font-family="system-ui, -apple-system, sans-serif">
    <rect x="0" y="0" width="610" height="30" rx="8" fill="#0f172a" fill-opacity="0.92" stroke="#334155" stroke-width="1.2" />
    <text x="12" y="19" fill="#fbbf24" font-size="10" font-weight="900" letter-spacing="0.4">TRIPLES:</text>

    <g id="pyth-chip-345" transform="translate(72, 4)" style="cursor:pointer;">
      <rect width="68" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="34" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">3-4-5</text>
    </g>
    <g id="pyth-chip-6810" transform="translate(146, 4)" style="cursor:pointer;">
      <rect width="72" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="36" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">6-8-10</text>
    </g>
    <g id="pyth-chip-51213" transform="translate(224, 4)" style="cursor:pointer;">
      <rect width="76" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="38" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">5-12-13</text>
    </g>
    <g id="pyth-chip-81517" transform="translate(306, 4)" style="cursor:pointer;">
      <rect width="76" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="38" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">8-15-17</text>
    </g>
    <g id="pyth-chip-91215" transform="translate(388, 4)" style="cursor:pointer;">
      <rect width="76" height="22" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1" />
      <text x="38" y="15" fill="#f8fafc" font-size="10.5" font-weight="800" text-anchor="middle">9-12-15</text>
    </g>
    <g id="pyth-chip-112" transform="translate(470, 4)" style="cursor:pointer;">
      <rect width="68" height="22" rx="5" fill="#1e293b" stroke="#f59e0b" stroke-width="1" />
      <text x="34" y="15" fill="#fde68a" font-size="10.5" font-weight="800" text-anchor="middle">1-1-√2</text>
    </g>
    <g id="pyth-chip-grid" transform="translate(544, 4)" style="cursor:pointer;">
      <rect id="pyth-chip-grid-bg" width="56" height="22" rx="5" fill="#064e3b" stroke="#34d399" stroke-width="1" />
      <text x="28" y="15" fill="#d1fae5" font-size="10" font-weight="800" text-anchor="middle">⊞ Grid</text>
    </g>
  </g>
</svg>
`,ast:`(:scene :id "pythagoras" :type "Sim" :oak-id "OAK-KS3-MAT-001" :title "Pythagoras' Theorem (a² + b² = c²)" :stage "KS3 GEOMETRY" :duration 11.0
  (:vars (
    (:var :name "sideA" :val 3 :min 1 :max 15 :step 1 :unit "units" :label "Leg a")
    (:var :name "sideB" :val 4 :min 1 :max 15 :step 1 :unit "units" :label "Leg b")
    (:var :name "showGrid" :val true :label "Unit Tile Grid")
  ))
  (ui:controls
    (control:button :id "reset" :label "↺ Reset Triangle" :action (sim:reset))
    (control:toggle :id "bsl" :label "🖐️ BSL Signing" :bind *bsl-active* :action (player:toggle-bsl))
    (control:slider :id "sideA" :label "Triangle Leg a" :min 1 :max 15 :default 3 :step 1 :bind *sideA*)
    (control:slider :id "sideB" :label "Triangle Leg b" :min 1 :max 15 :default 4 :step 1 :bind *sideB*)
  )
  (:computed (
    (:name "pythA" :expr "Math.max(1, Math.min(20, Math.round(Number(vars.sideA) || 3)))")
    (:name "pythB" :expr "Math.max(1, Math.min(20, Math.round(Number(vars.sideB) || 4)))")
    (:name "areaA" :expr "vars.pythA * vars.pythA")
    (:name "areaB" :expr "vars.pythB * vars.pythB")
    (:name "areaC" :expr "vars.areaA + vars.areaB")
    (:name "pythC" :expr "Math.sqrt(vars.areaC)")
    (:name "pythIsIntC" :expr "Math.abs(vars.pythC - Math.round(vars.pythC)) < 0.00001")
    (:name "pythCInt" :expr "Math.round(vars.pythC)")
    (:name "hypotenuse" :expr "vars.pythIsIntC ? vars.pythCInt : Number(vars.pythC.toFixed(2))")
    (:name "pythS" :expr "(vars.pythA === 3 && vars.pythB === 4) ? 28 : Math.min(28, 560 / (2 * vars.pythA + vars.pythB), 340 / (vars.pythA + 2 * vars.pythB))")
    (:name "pythOx" :expr "(vars.pythA === 3 && vars.pythB === 4) ? 360 : Math.round(400 - (vars.pythB / 2) * vars.pythS)")
    (:name "pythOy" :expr "(vars.pythA === 3 && vars.pythB === 4) ? 280 : Math.round(260 + (vars.pythA / 2) * vars.pythS)")
    (:name "pythLenA" :expr "vars.pythA * vars.pythS")
    (:name "pythLenB" :expr "vars.pythB * vars.pythS")
    (:name "pythLenC" :expr "vars.pythC * vars.pythS")
    (:name "pythVertAx" :expr "vars.pythOx")
    (:name "pythVertAy" :expr "vars.pythOy - vars.pythLenA")
    (:name "pythVertBx" :expr "vars.pythOx + vars.pythLenB")
    (:name "pythVertBy" :expr "vars.pythOy")
    (:name "pythAngleDeg" :expr "Math.atan2(vars.pythA, vars.pythB) * 180 / Math.PI")
    (:name "pythRaSize" :expr "Math.max(10, Math.min(18, Math.round(vars.pythS * 0.6)))")
    (:name "pythMidHypX" :expr "(vars.pythVertAx + vars.pythVertBx) / 2")
    (:name "pythMidHypY" :expr "(vars.pythVertAy + vars.pythVertBy) / 2")
    (:name "pythMidCx" :expr "vars.pythMidHypX + 0.22 * (vars.pythOx - vars.pythMidHypX)")
    (:name "pythMidCy" :expr "vars.pythMidHypY + 0.22 * (vars.pythOy - vars.pythMidHypY)")
  ))
  (:gestures (
    (:draggable :target "#pyth-handle-a" :axis "y" :min 80 :max 360 :var "sideA" :step 1 :invert true :relative true :tone 440)
    (:draggable :target "#pyth-handle-b" :axis "x" :min 360 :max 640 :var "sideB" :step 1 :relative true :tone 554.37)
    (:draggable :target "#pyth-rect-a" :axis "y" :min 80 :max 360 :var "sideA" :step 1 :invert true :relative true :tone 440)
    (:draggable :target "#pyth-rect-b" :axis "x" :min 360 :max 640 :var "sideB" :step 1 :relative true :tone 554.37)
    (:clickable :target "#pyth-chip-345" :expr "if(engine.setVar){engine.setVar('sideA',3);engine.setVar('sideB',4);}else{vars.sideA=3;vars.sideB=4;}" :tone "660")
    (:clickable :target "#pyth-chip-6810" :expr "if(engine.setVar){engine.setVar('sideA',6);engine.setVar('sideB',8);}else{vars.sideA=6;vars.sideB=8;}" :tone "740")
    (:clickable :target "#pyth-chip-51213" :expr "if(engine.setVar){engine.setVar('sideA',5);engine.setVar('sideB',12);}else{vars.sideA=5;vars.sideB=12;}" :tone "880")
    (:clickable :target "#pyth-chip-81517" :expr "if(engine.setVar){engine.setVar('sideA',8);engine.setVar('sideB',15);}else{vars.sideA=8;vars.sideB=15;}" :tone "988")
    (:clickable :target "#pyth-chip-91215" :expr "if(engine.setVar){engine.setVar('sideA',9);engine.setVar('sideB',12);}else{vars.sideA=9;vars.sideB=12;}" :tone "784")
    (:clickable :target "#pyth-chip-112" :expr "if(engine.setVar){engine.setVar('sideA',1);engine.setVar('sideB',1);}else{vars.sideA=1;vars.sideB=1;}" :tone "523.25")
    (:clickable :target "#pyth-chip-grid" :toggle-var "showGrid" :tone "600")
    (:key :code "ArrowUp" :step-var "sideA" :delta 1 :min 1 :max 15)
    (:key :code "ArrowDown" :step-var "sideA" :delta -1 :min 1 :max 15)
    (:key :code "ArrowRight" :step-var "sideB" :delta 1 :min 1 :max 15)
    (:key :code "ArrowLeft" :step-var "sideB" :delta -1 :min 1 :max 15)
  ))
  (:subtitles (
    (:start 0.00 :end 0.35 :en "Drag the handles or select Pythagorean triples to test right triangles." :es "Arrastra los controles o selecciona ternas pitagóricas para probar triángulos rectángulos.")
    (:start 0.35 :end 0.70 :en "Observe area conservation: square a² (emerald) plus square b² (sapphire) always equals square c² (amber)." :es "Observa la conservación de área: el cuadrado a² más el cuadrado b² siempre es igual a c².")
    (:start 0.70 :end 1.00 :en "a² + b² = c². The total number of unit square tiles is strictly conserved for all right triangles." :es "a² + b² = c². El número total de baldosas unitarias se conserva estrictamente.")
  ))
  (:keyframes (
    (:t 0.00 :title "Interactive Manipulative" :rule "Drag handles or enter custom figures to test Pythagorean triples")
    (:t 0.35 :title "Area Conservation" :rule "Square of side a has area a²; square of side b has area b²")
    (:t 0.70 :title "Vector Area Sum" :rule "Total square units: a² + b² = c²")
    (:t 1.00 :title "Hypotenuse Square c²" :rule "c = √(a² + b²) preserved across continuous geometry")
  ))
  (:interactive (
    (:checkpoint :t 0.38
      :prompt "In a right-angled triangle with perpendicular legs a = 3 units and b = 4 units, what is the exact length of hypotenuse c?"
      :options ("5 units (since 3² + 4² = 9 + 16 = 25, and √25 = 5)" "7 units (3 + 4)" "12 units (3 × 4)" "25 units")
      :answer 0
      :explanation "3-4-5 is the classic Pythagorean triple: a² + b² = 9 + 16 = 25, so hypotenuse c = √25 = 5 units.")
    (:checkpoint :t 0.78
      :prompt "Does Pythagoras' Theorem (a² + b² = c²) hold true for ALL triangles, or only right-angled (90°) triangles?"
      :options ("Strictly right-angled triangles where legs a and b meet at 90°" "Every acute and obtuse triangle equally" "Only equilateral triangles" "Only triangles with integer side lengths")
      :answer 0
      :explanation "Exact area conservation a² + b² = c² applies exclusively when legs a and b are perpendicular (90°); non-right triangles require the Law of Cosines.")
  ))
  (:bindings (
    ;; Central Right Triangle & Drafting Right-Angle Symbol
    (:target "#pyth-triangle" :attr "points" :expr "vars.pythOx + ',' + vars.pythOy + ' ' + vars.pythVertBx.toFixed(1) + ',' + vars.pythVertBy.toFixed(1) + ' ' + vars.pythVertAx.toFixed(1) + ',' + vars.pythVertAy.toFixed(1)")
    (:target "#pyth-right-angle" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-right-angle" :attr "y" :expr "vars.pythOy - vars.pythRaSize")
    (:target "#pyth-right-angle" :attr "width" :expr "vars.pythRaSize")
    (:target "#pyth-right-angle" :attr "height" :expr "vars.pythRaSize")
    (:target "#pyth-right-angle-dot" :attr "cx" :expr "vars.pythOx + vars.pythRaSize / 2")
    (:target "#pyth-right-angle-dot" :attr "cy" :expr "vars.pythOy - vars.pythRaSize / 2")

    ;; Square A + Adaptive Tile Pattern + Label
    (:target "#pyth-rect-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA).toFixed(1)")
    (:target "#pyth-rect-a" :attr "y" :expr "vars.pythVertAy.toFixed(1)")
    (:target "#pyth-rect-a" :attr "width" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-rect-a" :attr "height" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-pat-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA).toFixed(1)")
    (:target "#pyth-pat-a" :attr "y" :expr "vars.pythVertAy.toFixed(1)")
    (:target "#pyth-pat-a" :attr "width" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-a" :attr "height" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-a-path" :attr "d" :expr "'M ' + vars.pythS.toFixed(2) + ' 0 V ' + vars.pythS.toFixed(2) + ' M 0 ' + vars.pythS.toFixed(2) + ' H ' + vars.pythS.toFixed(2)")
    (:target "#pyth-grid-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA).toFixed(1)")
    (:target "#pyth-grid-a" :attr "y" :expr "vars.pythVertAy.toFixed(1)")
    (:target "#pyth-grid-a" :attr "width" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-grid-a" :attr "height" :expr "vars.pythLenA.toFixed(1)")
    (:target "#pyth-grid-a" :attr "opacity" :expr "(vars.showGrid !== false && vars.pythA <= 15) ? 0.5 : 0")
    (:target "#pyth-badge-a" :attr "width" :expr "vars.areaA >= 100 ? 76 : 64")
    (:target "#pyth-badge-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA / 2 - (vars.areaA >= 100 ? 38 : 32)).toFixed(1)")
    (:target "#pyth-badge-a" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 - 13).toFixed(1)")
    (:target "#pyth-txt-a" :attr "x" :expr "(vars.pythOx - vars.pythLenA / 2).toFixed(1)")
    (:target "#pyth-txt-a" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 + 5).toFixed(1)")
    (:target "#pyth-txt-a" :attr "textContent" :expr "'a² = ' + vars.areaA")

    ;; Square B + Adaptive Tile Pattern + Label
    (:target "#pyth-rect-b" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-rect-b" :attr "y" :expr "vars.pythOy")
    (:target "#pyth-rect-b" :attr "width" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-rect-b" :attr "height" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-pat-b" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-pat-b" :attr "y" :expr "vars.pythOy")
    (:target "#pyth-pat-b" :attr "width" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-b" :attr "height" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-b-path" :attr "d" :expr "'M ' + vars.pythS.toFixed(2) + ' 0 V ' + vars.pythS.toFixed(2) + ' M 0 ' + vars.pythS.toFixed(2) + ' H ' + vars.pythS.toFixed(2)")
    (:target "#pyth-grid-b" :attr "x" :expr "vars.pythOx")
    (:target "#pyth-grid-b" :attr "y" :expr "vars.pythOy")
    (:target "#pyth-grid-b" :attr "width" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-grid-b" :attr "height" :expr "vars.pythLenB.toFixed(1)")
    (:target "#pyth-grid-b" :attr "opacity" :expr "(vars.showGrid !== false && vars.pythB <= 15) ? 0.5 : 0")
    (:target "#pyth-badge-b" :attr "width" :expr "vars.areaB >= 100 ? 76 : 68")
    (:target "#pyth-badge-b" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2 - (vars.areaB >= 100 ? 38 : 34)).toFixed(1)")
    (:target "#pyth-badge-b" :attr "y" :expr "(vars.pythOy + vars.pythLenB / 2 - 13).toFixed(1)")
    (:target "#pyth-txt-b" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2).toFixed(1)")
    (:target "#pyth-txt-b" :attr "y" :expr "(vars.pythOy + vars.pythLenB / 2 + 5).toFixed(1)")
    (:target "#pyth-txt-b" :attr "textContent" :expr "'b² = ' + vars.areaB")

    ;; Square C on Hypotenuse (Exact positive angle + adaptive unit grid for integer triples)
    (:target "#pyth-group-c" :attr "transform" :expr "'translate(' + vars.pythVertAx.toFixed(1) + ', ' + vars.pythVertAy.toFixed(1) + ') rotate(' + vars.pythAngleDeg.toFixed(2) + ')'")
    (:target "#pyth-rect-c" :attr "y" :expr "(-vars.pythLenC).toFixed(1)")
    (:target "#pyth-rect-c" :attr "width" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-rect-c" :attr "height" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-pat-c" :attr "y" :expr "(-vars.pythLenC).toFixed(1)")
    (:target "#pyth-pat-c" :attr "width" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-c" :attr "height" :expr "vars.pythS.toFixed(2)")
    (:target "#pyth-pat-c-path" :attr "d" :expr "'M ' + vars.pythS.toFixed(2) + ' 0 V ' + vars.pythS.toFixed(2) + ' M 0 ' + vars.pythS.toFixed(2) + ' H ' + vars.pythS.toFixed(2)")
    (:target "#pyth-grid-c" :attr "y" :expr "(-vars.pythLenC).toFixed(1)")
    (:target "#pyth-grid-c" :attr "width" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-grid-c" :attr "height" :expr "vars.pythLenC.toFixed(1)")
    (:target "#pyth-grid-c" :attr "opacity" :expr "(vars.showGrid !== false && vars.pythIsIntC && vars.pythCInt <= 17) ? 0.5 : 0")
    (:target "#pyth-badge-c" :attr "width" :expr "vars.pythIsIntC ? 120 : 156")
    (:target "#pyth-badge-c" :attr "x" :expr "(vars.pythLenC / 2 - (vars.pythIsIntC ? 60 : 78)).toFixed(1)")
    (:target "#pyth-badge-c" :attr "y" :expr "(-vars.pythLenC / 2 - 14).toFixed(1)")
    (:target "#pyth-txt-c" :attr "x" :expr "(vars.pythLenC / 2).toFixed(1)")
    (:target "#pyth-txt-c" :attr "y" :expr "(-vars.pythLenC / 2 + 5).toFixed(1)")
    (:target "#pyth-txt-c" :attr "textContent" :expr "vars.pythIsIntC ? ('c² = ' + vars.areaC + ' (c = ' + vars.pythCInt + ')') : ('c² = ' + vars.areaC + ' (c = √' + vars.areaC + ' ≈ ' + vars.pythC.toFixed(2) + ')')")

    ;; Manipulator Handles A & B
    (:target "#pyth-handle-a" :attr "transform" :expr "'translate(' + vars.pythVertAx.toFixed(1) + ', ' + vars.pythVertAy.toFixed(1) + ')'")
    (:target "#pyth-handle-b" :attr "transform" :expr "'translate(' + vars.pythVertBx.toFixed(1) + ', ' + vars.pythVertBy.toFixed(1) + ')'")

    ;; Side Dimension Badges
    (:target "#pyth-label-a-bg" :attr "x" :expr "vars.pythOx + 4")
    (:target "#pyth-label-a-bg" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 - 11).toFixed(1)")
    (:target "#pyth-label-a" :attr "x" :expr "vars.pythOx + 16")
    (:target "#pyth-label-a" :attr "y" :expr "(vars.pythOy - vars.pythLenA / 2 + 5).toFixed(1)")
    (:target "#pyth-label-a" :attr "textContent" :expr "'a = ' + vars.pythA")

    (:target "#pyth-label-b-bg" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2 - 23).toFixed(1)")
    (:target "#pyth-label-b-bg" :attr "y" :expr "vars.pythOy - 26")
    (:target "#pyth-label-b" :attr "x" :expr "(vars.pythOx + vars.pythLenB / 2).toFixed(1)")
    (:target "#pyth-label-b" :attr "y" :expr "vars.pythOy - 12")
    (:target "#pyth-label-b" :attr "textContent" :expr "'b = ' + vars.pythB")

    (:target "#pyth-label-c-bg" :attr "width" :expr "vars.pythIsIntC ? 56 : 94")
    (:target "#pyth-label-c-bg" :attr "x" :expr "(vars.pythMidCx - (vars.pythIsIntC ? 28 : 47)).toFixed(1)")
    (:target "#pyth-label-c-bg" :attr "y" :expr "(vars.pythMidCy - 11).toFixed(1)")
    (:target "#pyth-label-c" :attr "x" :expr "vars.pythMidCx.toFixed(1)")
    (:target "#pyth-label-c" :attr "y" :expr "(vars.pythMidCy + 5).toFixed(1)")
    (:target "#pyth-label-c" :attr "textContent" :expr "vars.pythIsIntC ? ('c = ' + vars.pythCInt) : ('c = √' + vars.areaC + ' ≈ ' + vars.pythC.toFixed(2))")

    ;; Top HUD Algebraic Banner
    (:target "#pyth-banner-tspan-a" :attr "textContent" :expr "'a² (' + vars.areaA + ')'")
    (:target "#pyth-banner-tspan-b" :attr "textContent" :expr "'b² (' + vars.areaB + ')'")
    (:target "#pyth-banner-tspan-c" :attr "textContent" :expr "'c² (' + vars.areaC + ')'")
    (:target "#pyth-banner-tail" :attr "textContent" :expr "vars.pythIsIntC ? (' ➔ ' + vars.pythA + '² + ' + vars.pythB + '² = ' + vars.pythCInt + '² (c = ' + vars.pythCInt + ')') : (' ➔ ' + vars.pythA + '² + ' + vars.pythB + '² = (√' + vars.areaC + ')² ➔ c = √' + vars.areaC + ' ≈ ' + vars.pythC.toFixed(2))")
    (:target "#pyth-chip-grid-bg" :attr "fill" :expr "vars.showGrid !== false ? '#064e3b' : '#1e293b'")
  ))
)
`},"church-tour":{svg:`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    <linearGradient id="gold-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="50%" stop-color="#eab308" />
      <stop offset="100%" stop-color="#a16207" />
    </linearGradient>
    <linearGradient id="rose-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="50%" stop-color="#818cf8" />
      <stop offset="100%" stop-color="#c084fc" />
    </linearGradient>
    <radialGradient id="sanctuary-glow" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="rgba(250, 204, 21, 0.22)" />
      <stop offset="60%" stop-color="rgba(15, 23, 42, 0.08)" />
      <stop offset="100%" stop-color="transparent" />
    </radialGradient>
  </defs>

  <!-- Deep Sacred Interior Atmosphere Backdrop -->
  <rect x="0" y="0" width="800" height="480" fill="#0a0f1d" />
  <circle cx="400" cy="200" r="340" fill="url(#sanctuary-glow)" />

  <!-- 1. Deep Sacred Basilica Floor Architecture (Luminous Limestone Stone & Blue Drafting Contour) -->
  <path d="M 310 440 L 310 240 L 160 240 L 160 160 L 310 160 L 310 50 Q 400 30, 490 50 L 490 160 L 640 160 L 640 240 L 490 240 L 490 440 Z" fill="#111827" stroke="#38bdf8" stroke-width="3" filter="url(#glow)" />
  <path d="M 310 390 L 490 390 M 310 340 L 490 340 M 310 290 L 490 290 M 310 240 L 490 240" stroke="#334155" stroke-width="1.5" stroke-dasharray="3 4" />

  <!-- 2. Nave Central Royal Carpet & Pews (Vibrant Crimson with Gold Boundary Ribbons) -->
  <g class="ast-hotspot" data-target-t="0.20" data-label="2. The Nave &amp; Central Aisle" data-pedagogical="church-nave" style="cursor: pointer;">
    <rect x="375" y="180" width="50" height="260" fill="#991b1b" stroke="#f59e0b" stroke-width="1.5" rx="3" />
    <line x1="375" y1="180" x2="375" y2="440" stroke="#fbbf24" stroke-width="2" />
    <line x1="425" y1="180" x2="425" y2="440" stroke="#fbbf24" stroke-width="2" />
    <!-- 10 Detailed Wooden Pews with Warm Timber Grain -->
    <rect x="320" y="250" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="254" x2="362" y2="254" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="250" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="254" x2="476" y2="254" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="286" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="290" x2="362" y2="290" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="286" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="290" x2="476" y2="290" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="322" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="326" x2="362" y2="326" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="322" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="326" x2="476" y2="326" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="358" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="362" x2="362" y2="362" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="358" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="362" x2="476" y2="362" stroke="#fde68a" stroke-width="1" />

    <rect x="320" y="394" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="324" y1="398" x2="362" y2="398" stroke="#fde68a" stroke-width="1" />
    <rect x="434" y="394" width="46" height="18" rx="3" fill="#78350f" stroke="#b45309" stroke-width="1.5" />
    <line x1="438" y1="398" x2="476" y2="398" stroke="#fde68a" stroke-width="1" />
  </g>

  <!-- 3. Elevated Sanctuary Platform &amp; Altar of Sacrifice -->
  <path d="M 310 180 L 490 180 L 490 60 Q 400 45, 310 60 Z" fill="#1e293b" stroke="#475569" stroke-width="2" />
  <path d="M 325 170 L 475 170 L 475 70 Q 400 58, 325 70 Z" fill="#0f172a" stroke="#64748b" stroke-width="1.5" />
  <g class="ast-hotspot" data-target-t="0.60" data-label="4. The Altar of Sacrifice" data-pedagogical="church-altar" style="cursor: pointer;">
    <rect x="360" y="115" width="80" height="34" rx="4" fill="#e2e8f0" stroke="#f8fafc" stroke-width="2" />
    <rect x="366" y="119" width="68" height="26" rx="2" fill="#cbd5e1" />
    <circle cx="372" cy="128" r="3.5" fill="#facc15" filter="url(#glow)" />
    <circle cx="428" cy="128" r="3.5" fill="#facc15" filter="url(#glow)" />
    <line x1="400" y1="110" x2="400" y2="124" stroke="#eab308" stroke-width="2.5" />
    <line x1="394" y1="115" x2="406" y2="115" stroke="#eab308" stroke-width="2" />
    <text x="400" y="138" fill="#0f172a" font-size="9" font-weight="900" text-anchor="middle">ALTAR</text>
  </g>

  <!-- 4. Tabernacle of the Blessed Sacrament &amp; Red Sanctuary Lamp -->
  <g class="ast-hotspot" data-target-t="0.80" data-label="5. The Tabernacle &amp; Sanctuary Lamp" data-pedagogical="church-tabernacle" style="cursor: pointer;">
    <rect x="382" y="58" width="36" height="28" rx="3" fill="#eab308" stroke="#fef08a" stroke-width="2" filter="url(#glow)" />
    <line x1="400" y1="62" x2="400" y2="76" stroke="#78350f" stroke-width="2" />
    <line x1="392" y1="68" x2="408" y2="68" stroke="#78350f" stroke-width="1.5" />
    <text x="400" y="82" fill="#78350f" font-size="7" font-weight="900" text-anchor="middle">IHS</text>
    <circle id="church-lamp" cx="432" cy="72" r="7.5" fill="#ef4444" filter="url(#glow)" data-pedagogical="church-lamp" />
    <circle cx="432" cy="72" r="4" fill="#fee2e2" />
    <line x1="432" y1="52" x2="432" y2="66" stroke="#94a3b8" stroke-width="1" />
  </g>

  <!-- 5. Ambo (Table of the Word) -->
  <g class="ast-hotspot" data-target-t="0.40" data-label="3. The Ambo (Lectern)" data-pedagogical="church-ambo" style="cursor: pointer;">
    <rect x="330" y="125" width="22" height="24" rx="2" fill="#2563eb" stroke="#60a5fa" stroke-width="1.5" />
    <path d="M 333 130 L 341 127 L 349 130" stroke="#ffffff" stroke-width="1.5" fill="none" />
    <text x="341" y="145" fill="#ffffff" font-size="7" font-weight="800" text-anchor="middle">AMBO</text>
  </g>

  <!-- 6. Lady Chapel Devotional Shrine (North Transept) -->
  <g class="ast-hotspot" data-target-t="0.94" data-label="6A. Lady Chapel" data-pedagogical="church-lady-chapel" style="cursor: pointer;">
    <rect x="175" y="175" width="120" height="50" rx="4" fill="#172554" stroke="#2563eb" stroke-width="1.5" />
    <circle cx="205" cy="200" r="10" fill="#38bdf8" filter="url(#glow)" />
    <text x="205" y="204" fill="#ffffff" font-size="11" font-weight="bold" text-anchor="middle">★</text>
    <text x="245" y="196" fill="#93c5fd" font-size="9" font-weight="bold">LADY CHAPEL</text>
    <text x="245" y="208" fill="#bfdbfe" font-size="8">Devotional Prayer</text>
  </g>

  <!-- 7. Baptismal Font (South Transept) -->
  <g class="ast-hotspot" data-target-t="1.00" data-label="6B. Baptismal Font" data-pedagogical="church-font" style="cursor: pointer;">
    <rect x="505" y="175" width="120" height="50" rx="4" fill="#14532d" stroke="#16a34a" stroke-width="1.5" />
    <polygon points="535,190 545,190 552,197 552,205 545,212 535,212 528,205 528,197" fill="#0284c7" stroke="#38bdf8" stroke-width="2" filter="url(#glow)" />
    <circle cx="540" cy="201" r="4" fill="#e0f2fe" />
    <text x="562" y="196" fill="#86efac" font-size="9" font-weight="bold">BAPTISMAL FONT</text>
    <text x="562" y="208" fill="#bbf7d0" font-size="8">Sacrament of Initiation</text>
  </g>

  <!-- 8. Narthex &amp; Holy Water Stoup (Entrance) -->
  <g class="ast-hotspot" data-target-t="0.00" data-label="1. Narthex &amp; Holy Water Stoup" data-pedagogical="church-narthex" style="cursor: pointer;">
    <rect x="310" y="415" width="180" height="30" rx="3" fill="#1e293b" stroke="#475569" stroke-width="1.5" />
    <circle cx="330" cy="430" r="6" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5" />
    <circle cx="470" cy="430" r="6" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5" />
    <text x="400" y="434" fill="#cbd5e1" font-size="10" font-weight="bold" text-anchor="middle">NARTHEX • ENTRANCE</text>
  </g>

  <!-- 9. Moving Pilgrim Spotlight &amp; Avatar -->
  <g id="spot-avatar" data-pedagogical="church-pilgrim" style="cursor: grab;">
    <circle id="spot-halo" cx="400" cy="430" r="38" fill="rgba(56, 189, 248, 0.14)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3" filter="url(#glow)" />
    <circle id="spot-dot" cx="400" cy="430" r="8" fill="#38bdf8" filter="url(#glow)" />
    <circle id="spot-core" cx="400" cy="430" r="4" fill="#ffffff" />
  </g>

  <!-- 10. Architectural Sacred Space HUD Banner -->
  <rect x="110" y="12" width="580" height="42" rx="8" fill="#090d16" stroke="#38bdf8" stroke-width="1.5" />
  <text id="church-hud-title" x="130" y="29" fill="#38bdf8" font-size="12" font-weight="800">1. NARTHEX &amp; HOLY WATER STOUP</text>
  <text id="church-hud-desc" x="130" y="44" fill="#94a3b8" font-size="10">Vestibulum &amp; Aqua Benedicta • Blessing ourselves with Holy Water...</text>
  <circle cx="664" cy="33" r="11" fill="#2563eb" />
  <text x="664" y="37" fill="#ffffff" font-size="11" font-weight="900" text-anchor="middle">⛪</text>
</svg>
`,ast:`(:scene :id "church-tour" :type "Slide" :oak-id "OAK-KS2-RE-001" :oak-unit "ks2-re-catholic-sacred-architecture" :title "Tour of a Catholic Church: Sacred Architecture & Sacred Spaces" :stage "CATHOLIC LIFE" :duration 60.0
  (:vars (
    (:var :name "candleGlow" :val 1.0 :min 0.2 :max 1.5 :step 0.1 :label "Sanctuary Lamp Flame")
    (:var :name "pilgrimSpeed" :val 1.0 :min 0.5 :max 2.0 :step 0.25 :label "Tour Progression Pace")
  ))
  (:inputs (
    (:slider :var "candleGlow" :label "Sanctuary Lamp Flame" :min 0.2 :max 1.5 :step 0.1)
    (:slider :var "pilgrimSpeed" :label "Pilgrim Walk Pace" :min 0.5 :max 2.0 :step 0.25)
  ))
  (:gestures (
    (:draggable :target "#spot-dot" :axis "xy" :min 80 :max 440)
  ))
  (:subtitles (
    (:start 0.00 :end 0.20 :en "We enter through the Narthex, blessing ourselves with Holy Water in the Name of the Father, Son, and Holy Spirit." :es "Entramos por el Nártex, bendiciéndonos con Agua Bendita en el Nombre del Padre, del Hijo y del Espíritu Santo." :la "In nomine Patris, et Filii, et Spiritus Sancti. Aqua benedicta ad memoriam baptismi.")
    (:start 0.20 :end 0.40 :en "Walking up the central aisle of the Nave, we genuflect on our right knee toward the Tabernacle before entering our pew." :es "Por el pasillo de la Nave, hacemos una genuflexión con la rodilla derecha hacia el Sagrario antes de sentarnos." :la "Ad Tabernaculum flectamus genua, Christum Dominum verum Deum adorantes.")
    (:start 0.40 :end 0.60 :en "The Ambo is the Table of the Word, where the Holy Gospel and readings of Sacred Scripture are proclaimed." :es "El Ambón es la Mesa de la Palabra, donde se proclaman las lecturas de la Sagrada Escritura y el Evangelio." :la "Ambo est mensa Verbi Dei, unde Sanctum Evangelium fidelibus annuntiatur.")
    (:start 0.60 :end 0.80 :en "The Altar is the sacred center representing Christ Himself, where the bread and wine become His Body and Blood." :es "El Altar es el centro sagrado que representa a Cristo, donde el pan y el vino se convierten en Su Cuerpo y Sangre." :la "Altare est Christus: hic sacrificium eucharisticum in remissionem peccatorum offertur.")
    (:start 0.80 :end 0.92 :en "The golden Tabernacle holds the Real Presence of Christ in the Eucharist, watched over by the burning red Sanctuary Lamp." :es "El Sagrario dorado guarda la Presencia Real de Jesús en la Eucaristía, acompañado por la lámpara roja del Santuario." :la "In Tabernaculo Christus vere et substantialiter praesens permanet.")
    (:start 0.92 :end 1.00 :en "We visit the Lady Chapel for quiet prayer with Our Lady, and contemplate the Baptismal Font where eternal life begins." :es "Visitamos la Capilla de la Virgen para la oración, y contemplamos la Pila Bautismal donde comienza la vida eterna." :la "Fons baptismatis et sacellum beatae Mariae Virginis.")
  ))
  (:keyframes (
    (:t 0.00 :title "1. Narthex & Holy Water Stoup" :rule "Vestibulum: We bless ourselves with Holy Water to recall our Baptism.")
    (:t 0.20 :title "2. Nave & Central Aisle" :rule "Navis: The Pilgrim People of God; we genuflect towards the Tabernacle before entering our pew.")
    (:t 0.40 :title "3. Ambo (Lectern)" :rule "Mensa Verbi: The Table of the Word from which the Holy Gospel is proclaimed.")
    (:t 0.60 :title "4. High Altar of Sacrifice" :rule "Altare Christi: Represents Christ Himself and the Holy Sacrifice of the Mass.")
    (:t 0.80 :title "5. Tabernacle & Sanctuary Lamp" :rule "Tabernaculum: Houses the Blessed Sacrament; red lamp indicates Christ's Real Presence.")
    (:t 0.92 :title "6. Lady Chapel & Baptismal Font" :rule "Fons & Sacellum: Devotional side chapel of Our Lady and the waters of new birth.")
  ))
  (:interactive (
    (:checkpoint :t 0.20
      :prompt "Why do Catholics genuflect on the right knee toward the Tabernacle when entering the Nave?"
      :options ("To adore Jesus Christ truly and substantially present in the Blessed Sacrament" "As a greeting to the choir in the loft" "To test the church kneeler alignment" "To stretch before long liturgies")
      :answer 0
      :explanation "Genuflecting on our right knee is a sacred act of adoration directed specifically to Jesus Christ physically and divinely present in the consecrated Eucharist within the Tabernacle.")
    (:checkpoint :t 0.60
      :prompt "What does the High Altar represent in Catholic sacred architecture?"
      :options ("Christ Himself, the living stone and center of the Eucharistic Sacrifice" "A podium for secular parish announcements" "A storage table exclusively for liturgical books" "A commemorative plaque to ancient benefactors")
      :answer 0
      :explanation "The altar represents Christ Himself, who is Priest, Altar, and Lamb of Sacrifice. The General Instruction of the Roman Missal emphasizes that the altar is the center of the thanksgiving accomplished through the Eucharist.")
    (:checkpoint :t 0.81
      :prompt "Why does a red Sanctuary Lamp burn day and night beside the Catholic Tabernacle?"
      :options ("To signify the Real Presence of Jesus Christ in the Blessed Sacrament" "To provide night illumination for the sacristan" "To mark where incense is stored" "As an architectural fire exit indicator")
      :answer 0
      :explanation "Canon Law specifies that a special lamp or candle must shine continuously beside the Tabernacle to honor and signify the Eucharistic Real Presence of Christ.")
  ))
  (:bindings (
    (:target "#church-lamp" :attr "opacity" :expr "(0.70 + Math.sin(t * Math.PI * 8) * 0.30) * (vars.candleGlow || 1.0)")
    (:target "#spot-dot" :attr "cx" :expr "t < 0.20 ? 400 : (t < 0.40 ? 400 : (t < 0.60 ? 400 - ((t - 0.40)/0.20)*59 : (t < 0.80 ? 341 + ((t - 0.60)/0.20)*59 : (t < 0.92 ? 400 : 400 - Math.cos(((t - 0.92)/0.08)*Math.PI)*180))))")
    (:target "#spot-dot" :attr "cy" :expr "t < 0.20 ? 435 - (t/0.20)*35 : (t < 0.40 ? 400 - ((t - 0.20)/0.20)*120 : (t < 0.60 ? 280 - ((t - 0.40)/0.20)*140 : (t < 0.80 ? 140 - ((t - 0.60)/0.20)*12 : (t < 0.92 ? 128 - ((t - 0.80)/0.12)*56 : 190))))")
    (:target "#spot-halo" :attr "cx" :expr "t < 0.20 ? 400 : (t < 0.40 ? 400 : (t < 0.60 ? 400 - ((t - 0.40)/0.20)*59 : (t < 0.80 ? 341 + ((t - 0.60)/0.20)*59 : (t < 0.92 ? 400 : 400 - Math.cos(((t - 0.92)/0.08)*Math.PI)*180))))")
    (:target "#spot-halo" :attr "cy" :expr "t < 0.20 ? 435 - (t/0.20)*35 : (t < 0.40 ? 400 - ((t - 0.20)/0.20)*120 : (t < 0.60 ? 280 - ((t - 0.40)/0.20)*140 : (t < 0.80 ? 140 - ((t - 0.60)/0.20)*12 : (t < 0.92 ? 128 - ((t - 0.80)/0.12)*56 : 190))))")
    (:target "#spot-core" :attr "cx" :expr "t < 0.20 ? 400 : (t < 0.40 ? 400 : (t < 0.60 ? 400 - ((t - 0.40)/0.20)*59 : (t < 0.80 ? 341 + ((t - 0.60)/0.20)*59 : (t < 0.92 ? 400 : 400 - Math.cos(((t - 0.92)/0.08)*Math.PI)*180))))")
    (:target "#spot-core" :attr "cy" :expr "t < 0.20 ? 435 - (t/0.20)*35 : (t < 0.40 ? 400 - ((t - 0.20)/0.20)*120 : (t < 0.60 ? 280 - ((t - 0.40)/0.20)*140 : (t < 0.80 ? 140 - ((t - 0.60)/0.20)*12 : (t < 0.92 ? 128 - ((t - 0.80)/0.12)*56 : 190))))")
    (:target "#church-hud-title" :attr "textContent" :expr "t < 0.20 ? '1. NARTHEX & HOLY WATER STOUP' : (t < 0.40 ? '2. THE NAVE & PEWS' : (t < 0.60 ? '3. THE AMBO (LECTERN)' : (t < 0.80 ? '4. THE HIGH ALTAR OF SACRIFICE' : (t < 0.92 ? '5. THE TABERNACLE & SANCTUARY LAMP' : '6. LADY CHAPEL & BAPTISMAL FONT'))))")
    (:target "#church-hud-desc" :attr "textContent" :expr "t < 0.20 ? 'Vestibulum & Aqua Benedicta • Blessing ourselves with Holy Water...' : (t < 0.40 ? 'Navis Ecclesiae • The Pilgrim People of God genuflect to Tabernacle...' : (t < 0.60 ? 'Mensa Verbi Dei • Proclaiming Sacred Scriptures & Holy Gospel...' : (t < 0.80 ? 'Altare Christi • Holy Sacrifice of the Mass & Eucharist...' : (t < 0.92 ? 'Tabernaculum Domini • Real Presence watched by burning red lamp...' : 'Sacellum Marianum & Fons • Devotional prayer & new birth...'))))")
  ))
)
`},"catholic-rites":{svg:`<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Sacred Ambience & Gradients -->
    <radialGradient id="communion-sky" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#1e1b4b" />
      <stop offset="45%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#020617" />
    </radialGradient>

    <radialGradient id="gold-halo-grad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="rgba(250, 204, 21, 0.95)" />
      <stop offset="60%" stop-color="rgba(217, 119, 6, 0.5)" />
      <stop offset="100%" stop-color="rgba(180, 83, 9, 0)" />
    </radialGradient>

    <linearGradient id="gold-cross-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="40%" stop-color="#eab308" />
      <stop offset="100%" stop-color="#ca8a04" />
    </linearGradient>

    <linearGradient id="byzantine-mosaic-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#3b82f6" />
      <stop offset="50%" stop-color="#1d4ed8" />
      <stop offset="100%" stop-color="#1e3a8a" />
    </linearGradient>

    <linearGradient id="alexandrian-coptic-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#059669" />
      <stop offset="60%" stop-color="#047857" />
      <stop offset="100%" stop-color="#064e3b" />
    </linearGradient>

    <linearGradient id="antioch-cedar-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#dc2626" />
      <stop offset="60%" stop-color="#b91c1c" />
      <stop offset="100%" stop-color="#7f1d1d" />
    </linearGradient>

    <linearGradient id="chaldean-lotus-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#7c3aed" />
      <stop offset="60%" stop-color="#6d28d9" />
      <stop offset="100%" stop-color="#4c1d95" />
    </linearGradient>

    <linearGradient id="armenian-stone-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ea580c" />
      <stop offset="60%" stop-color="#c2410c" />
      <stop offset="100%" stop-color="#7c2d12" />
    </linearGradient>

    <linearGradient id="pedestal-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#334155" />
      <stop offset="50%" stop-color="#475569" />
      <stop offset="100%" stop-color="#1e293b" />
    </linearGradient>

    <filter id="soft-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>

    <!-- Clip path to keep scrolling pavilions within stage bounds -->
    <clipPath id="stage-viewport-clip">
      <rect x="0" y="55" width="800" height="345" />
    </clipPath>
  </defs>

  <!-- Background Canvas -->
  <rect width="800" height="480" fill="url(#communion-sky)" />

  <!-- Architectural Background: Roman Basilica Arches & Byzantine Domes -->
  <g opacity="0.22">
    <path d="M 40,400 L 40,220 C 40,160 180,160 180,220 L 180,400 Z" fill="none" stroke="#64748b" stroke-width="2.5" />
    <path d="M 60,400 L 60,230 C 60,180 160,180 160,230 L 160,400 Z" fill="none" stroke="#475569" stroke-width="1.5" />
    <path d="M 620,400 L 620,240 C 620,180 670,140 700,90 C 730,140 780,180 780,240 L 780,400 Z" fill="none" stroke="#ca8a04" stroke-width="2" />
    <line x1="700" y1="90" x2="700" y2="55" stroke="#facc15" stroke-width="2.5" />
    <line x1="690" y1="70" x2="710" y2="70" stroke="#facc15" stroke-width="2.5" />
  </g>

  <!-- TOP SHOWCASE MARQUEE: Active Liturgical Tradition Display -->
  <g id="rite-showcase-panel" transform="translate(400, 26)">
    <rect x="-310" y="-16" width="620" height="36" rx="18" fill="rgba(15, 23, 42, 0.92)" stroke="#334155" stroke-width="1.5" filter="url(#soft-glow)" />
    <!-- Active Rite Title -->
    <text id="active-rite-title" x="0" y="0" text-anchor="middle" fill="#facc15" font-size="12" font-weight="900" font-family="sans-serif">
      1. Western Latin Rite (Roman, Ambrosian, Mozarabic)
    </text>
    <!-- Active Rite Subtitle / Heartland -->
    <text id="active-rite-desc" x="0" y="13" text-anchor="middle" fill="#cbd5e1" font-size="9" font-family="sans-serif">
      1 Western Church (&gt;1.3B) &bull; Unleavened Host (Hostia Pura) &bull; Statues &amp; Gregorian Chant
    </text>
  </g>

  <!-- CENTER: The Holy See Cathedra & Communion Beacon (Unity with Peter) -->
  <g id="communion-beacon-group" transform="translate(400, 92)">
    <!-- Expanding Halo Pulse -->
    <circle id="beacon-halo" cx="0" cy="0" r="30" fill="url(#gold-halo-grad)" opacity="0.8" filter="url(#soft-glow)" />
    <circle id="beacon-pulse" cx="0" cy="0" r="48" fill="none" stroke="#facc15" stroke-width="1.2" opacity="0.5" />

    <!-- Communion Ray straight down to the center-stage shrine -->
    <line id="beacon-ray-down" x1="0" y1="18" x2="0" y2="90" stroke="#facc15" stroke-width="2" stroke-dasharray="3 3" opacity="0.85" />

    <!-- Keys of Saint Peter (Decussate) -->
    <g id="communion-beacon-core" cursor="grab" filter="url(#soft-glow)">
      <!-- Golden Key -->
      <path d="M -12,-12 L 12,12 M 9,9 L 14,4 M 6,12 L 11,7" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="-14" cy="-14" r="4.5" fill="none" stroke="#facc15" stroke-width="2.5" />

      <!-- Silver Key -->
      <path d="M 12,-12 L -12,12 M -9,9 L -14,4 M -6,12 L -11,7" stroke="#e2e8f0" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="14" cy="-14" r="4.5" fill="none" stroke="#e2e8f0" stroke-width="2.5" />

      <!-- Papal Tiara / Mitre Accent -->
      <path d="M -9,-20 Q 0,-28 9,-20 L 6,-14 Q 0,-17 -6,-14 Z" fill="#eab308" stroke="#ca8a04" stroke-width="1" />
    </g>

    <text x="0" y="26" text-anchor="middle" fill="#fef08a" font-size="9" font-weight="bold" font-family="sans-serif">
      CATHEDRA PETRI &bull; 24 CHURCHES IN COMMUNION
    </text>
  </g>

  <!-- ===================================================================== -->
  <!-- HORIZONTAL SCROLLING PANORAMA: 6 Dedicated Liturgical Pavilions       -->
  <!-- Translates along X (-0, -800, -1600, -2400, -3200, -4000)             -->
  <!-- ===================================================================== -->
  <g id="panoramic-rites-viewport" clip-path="url(#stage-viewport-clip)">
    <g id="panoramic-rites-strip" transform="translate(0, 0)">

      <!-- ================================================================= -->
      <!-- STATION 1: Western Latin Rite (Centered at X = 400)               -->
      <!-- ================================================================= -->
      <g id="shrine-station-1" transform="translate(400, 255)">
        <!-- Basilica Arch Architecture -->
        <path d="M -170,120 L -170,-20 C -170,-80 170,-80 170,-20 L 170,120 Z" fill="rgba(30, 41, 59, 0.45)" stroke="#3b82f6" stroke-width="2" />
        <path d="M -150,120 L -150,-15 C -150,-65 150,-65 150,-15 L 150,120 Z" fill="none" stroke="#1d4ed8" stroke-width="1" stroke-dasharray="4 4" />

        <!-- Altar Stone Table -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#475569" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#e2e8f0" />

        <!-- Golden Roman Chalice -->
        <path d="M -36,32 Q -36,-4 -18,-4 Q 0,-4 0,32 Z" fill="url(#gold-cross-grad)" stroke="#ca8a04" stroke-width="1.5" />
        <rect x="-21" y="18" width="6" height="14" fill="#ca8a04" />
        <ellipse cx="-18" cy="32" rx="14" ry="4" fill="#a16207" />

        <!-- Pure White Unleavened Host (Hostia Pura) with IHS -->
        <circle cx="22" cy="10" r="22" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" filter="url(#soft-glow)" />
        <text x="22" y="15" text-anchor="middle" fill="#b45309" font-size="12" font-weight="900" font-family="serif">IHS</text>
        <circle cx="22" cy="10" r="20" fill="none" stroke="#f1f5f9" stroke-width="1" stroke-dasharray="2 2" />

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#93c5fd" font-size="13" font-weight="900" font-family="sans-serif">
          1. WESTERN LATIN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="700" font-family="sans-serif">
          Roman, Ambrosian (Milan) &amp; Mozarabic (Toledo) Rites
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Unleavened Bread &bull; Gregorian Chant &bull; Statues &bull; 1.3 Billion Catholics
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 2: Byzantine Tradition (Centered at X = 1200)             -->
      <!-- ================================================================= -->
      <g id="shrine-station-2" transform="translate(1200, 255)">
        <!-- Byzantine Onion Dome Arch -->
        <path d="M -170,120 L -170,0 C -170,-45 -90,-85 0,-105 C 90,-85 170,-45 170,0 L 170,120 Z" fill="rgba(30, 41, 59, 0.45)" stroke="#f59e0b" stroke-width="2" />
        <circle cx="0" cy="-105" r="5" fill="#facc15" />
        <line x1="0" y1="-105" x2="0" y2="-120" stroke="#facc15" stroke-width="2" />
        <line x1="-6" y1="-113" x2="6" y2="-113" stroke="#facc15" stroke-width="2" />

        <!-- Iconostasis Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#b45309" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#ca8a04" />

        <!-- Holy Icon of Christ Pantocrator -->
        <rect id="icon-gold-glow" x="-50" y="-8" width="42" height="50" rx="4" fill="#ca8a04" opacity="0.95" filter="url(#soft-glow)" />
        <rect x="-47" y="-5" width="36" height="44" rx="3" fill="url(#byzantine-mosaic-grad)" stroke="#facc15" stroke-width="1.5" />
        <circle cx="-29" cy="12" r="12" fill="#facc15" opacity="0.85" />
        <path d="M -34,12 C -34,4 -24,4 -24,12 C -24,18 -34,18 -34,12 Z" fill="#991b1b" />
        <text x="-29" y="3" text-anchor="middle" fill="#fef08a" font-size="7" font-weight="bold">IC XC</text>

        <!-- Leavened Prosphora Bread with Seal -->
        <circle cx="28" cy="12" r="23" fill="#fed7aa" stroke="#d97706" stroke-width="2" filter="url(#soft-glow)" />
        <rect x="16" y="0" width="24" height="24" fill="#ffedd5" stroke="#b45309" stroke-width="1" />
        <text x="28" y="10" text-anchor="middle" fill="#9a3412" font-size="7.5" font-weight="bold">IC XC</text>
        <text x="28" y="20" text-anchor="middle" fill="#9a3412" font-size="7.5" font-weight="bold">NI KA</text>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#facc15" font-size="13" font-weight="900" font-family="sans-serif">
          2. BYZANTINE TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#fef08a" font-size="10" font-weight="700" font-family="sans-serif">
          14 Autonomous Eastern Catholic Churches
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Sacred Icons &bull; Leavened Prosphora &bull; Liturgy of St. John Chrysostom
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 3: Alexandrian Tradition (Centered at X = 2000)           -->
      <!-- ================================================================= -->
      <g id="shrine-station-3" transform="translate(2000, 255)">
        <!-- Coptic Triple Arch Architecture -->
        <path d="M -170,120 L -170,-10 C -170,-60 -50,-80 0,-80 C 50,-80 170,-60 170,-10 L 170,120 Z" fill="rgba(6, 78, 59, 0.45)" stroke="#10b981" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#047857" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#10b981" />

        <!-- Coptic Cross with Radiant Sunburst Loop -->
        <g transform="translate(-25, 12)" filter="url(#soft-glow)">
          <circle cx="0" cy="-12" r="11" fill="none" stroke="#facc15" stroke-width="2.5" />
          <line x1="0" y1="-1" x2="0" y2="18" stroke="#facc15" stroke-width="3" />
          <line x1="-12" y1="6" x2="12" y2="6" stroke="#facc15" stroke-width="2.5" />
          <!-- Ray Flares -->
          <circle cx="-12" cy="6" r="2.5" fill="#facc15" />
          <circle cx="12" cy="6" r="2.5" fill="#facc15" />
          <circle cx="0" cy="18" r="2.5" fill="#facc15" />
        </g>

        <!-- Swinging Ethiopian Thurible with Bells -->
        <g transform="translate(30, 8)" filter="url(#soft-glow)">
          <path d="M -12,20 C -12,8 12,8 12,20 Z" fill="#ca8a04" stroke="#facc15" stroke-width="1.5" />
          <line x1="-10" y1="8" x2="0" y2="-12" stroke="#eab308" stroke-width="1.2" />
          <line x1="10" y1="8" x2="0" y2="-12" stroke="#eab308" stroke-width="1.2" />
          <line x1="0" y1="8" x2="0" y2="-12" stroke="#eab308" stroke-width="1.2" />
          <circle cx="0" cy="-12" r="3" fill="#facc15" />
          <!-- Fragrant Incense Clouds -->
          <circle cx="-6" cy="-18" r="4" fill="#e2e8f0" opacity="0.6" />
          <circle cx="4" cy="-24" r="5" fill="#e2e8f0" opacity="0.5" />
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#6ee7b7" font-size="13" font-weight="900" font-family="sans-serif">
          3. ALEXANDRIAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#a7f3d0" font-size="10" font-weight="700" font-family="sans-serif">
          Coptic (Egypt), Ethiopian &amp; Eritrean Catholic Churches
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Ge'ez &amp; Coptic Chant &bull; Liturgy of St. Mark &bull; Desert Monasticism
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 4: Antiochian Tradition (Centered at X = 2800)            -->
      <!-- ================================================================= -->
      <g id="shrine-station-4" transform="translate(2800, 255)">
        <!-- Cedar of Lebanon Arch Profile -->
        <path d="M -170,120 L -170,-15 C -170,-70 170,-70 170,-15 L 170,120 Z" fill="rgba(127, 29, 29, 0.45)" stroke="#ef4444" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#991b1b" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#ef4444" />

        <!-- Maronite Cedar of Lebanon Altar Cross -->
        <g transform="translate(-30, 10)" filter="url(#soft-glow)">
          <!-- Cedar Tree Silhouette behind cross -->
          <path d="M 0,-18 L -14,-4 L -4,-4 L -18,8 L 18,8 L 4,-4 L 14,-4 Z" fill="#047857" opacity="0.8" />
          <rect x="-2" y="8" width="4" height="6" fill="#78350f" />
          <!-- Golden Cross -->
          <line x1="0" y1="-20" x2="0" y2="16" stroke="#facc15" stroke-width="3" stroke-linecap="round" />
          <line x1="-12" y1="-8" x2="12" y2="-8" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" />
        </g>

        <!-- Aramaic Words of Consecration Scroll -->
        <g transform="translate(30, 10)">
          <rect x="-35" y="-14" width="70" height="30" rx="4" fill="#fef08a" stroke="#ca8a04" stroke-width="1.5" />
          <text x="0" y="-1" text-anchor="middle" fill="#78350f" font-size="8" font-weight="900" font-family="serif">ܗܢܐ ܗܘ ܦܓܪܝ</text>
          <text x="0" y="10" text-anchor="middle" fill="#92400e" font-size="6.5" font-weight="bold" font-family="sans-serif">Hano haw phaghro dil</text>
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#fca5a5" font-size="13" font-weight="900" font-family="sans-serif">
          4. ANTIOCHIAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#fecaca" font-size="10" font-weight="700" font-family="sans-serif">
          Maronite (Unbroken Communion), Syrian &amp; Malankara Churches
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          Aramaic Language of Christ &bull; Liturgy of St. James &bull; St. Ephrem the Syrian
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 5: Chaldean Tradition (Centered at X = 3600)              -->
      <!-- ================================================================= -->
      <g id="shrine-station-5" transform="translate(3600, 255)">
        <!-- Mesopotamian & Indian Sanctuary Arch -->
        <path d="M -170,120 L -170,-15 C -170,-75 170,-75 170,-15 L 170,120 Z" fill="rgba(76, 29, 149, 0.45)" stroke="#8b5cf6" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#6d28d9" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#8b5cf6" />

        <!-- Ancient Saint Thomas Nasrani Cross (Blooming Lotus Flower & Dove) -->
        <g transform="translate(0, 8)" filter="url(#soft-glow)">
          <!-- Lotus Petals at Base -->
          <path d="M -18,16 Q 0,8 18,16 Q 0,22 -18,16 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.2" />
          <!-- The Four-Pointed Nasrani Cross -->
          <line x1="0" y1="-14" x2="0" y2="16" stroke="#facc15" stroke-width="3.5" stroke-linecap="round" />
          <line x1="-14" y1="-2" x2="14" y2="-2" stroke="#facc15" stroke-width="3" stroke-linecap="round" />
          <!-- Trefoil Buds on Cross Arms -->
          <circle cx="-14" cy="-2" r="2.5" fill="#fef08a" />
          <circle cx="14" cy="-2" r="2.5" fill="#fef08a" />
          <circle cx="0" cy="-14" r="2.5" fill="#fef08a" />
          <!-- Holy Spirit Dove Descending at Peak -->
          <path d="M 0,-24 L -5,-19 L 0,-17 L 5,-19 Z" fill="#ffffff" />
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#c4b5fd" font-size="13" font-weight="900" font-family="sans-serif">
          5. CHALDEAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#ddd6fe" font-size="10" font-weight="700" font-family="sans-serif">
          Chaldean (Iraq) &amp; Syro-Malabar Catholic Church (India, AD 52)
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          St. Thomas Nasranis &bull; Anaphora of Addai &amp; Mari &bull; East Syriac Heritage
        </text>
      </g>

      <!-- ================================================================= -->
      <!-- STATION 6: Armenian Tradition (Centered at X = 4400)              -->
      <!-- ================================================================= -->
      <g id="shrine-station-6" transform="translate(4400, 255)">
        <!-- Armenian Stone Church Conical Dome Arch -->
        <path d="M -170,120 L -170,-10 L 0,-90 L 170,-10 L 170,120 Z" fill="rgba(124, 45, 18, 0.45)" stroke="#f97316" stroke-width="2" />
        
        <!-- Altar Base Pedestal -->
        <rect x="-140" y="32" width="280" height="85" rx="8" fill="url(#pedestal-grad)" stroke="#9a3412" stroke-width="2" />
        <rect x="-130" y="36" width="260" height="7" fill="#f97316" />

        <!-- Armenian Stone Khachkar (Intricately Carved Cross of Life) -->
        <g transform="translate(-25, 10)" filter="url(#soft-glow)">
          <rect x="-15" y="-22" width="30" height="42" rx="4" fill="#78350f" stroke="#ca8a04" stroke-width="1.5" />
          <!-- Carved Cross -->
          <line x1="0" y1="-18" x2="0" y2="14" stroke="#facc15" stroke-width="2.5" />
          <line x1="-10" y1="-8" x2="10" y2="-8" stroke="#facc15" stroke-width="2.5" />
          <!-- Grapevine and Rosette Motifs -->
          <circle cx="0" cy="12" r="3" fill="#fde047" />
          <circle cx="0" cy="-18" r="2.5" fill="#fde047" />
        </g>

        <!-- Consecrated Chalice of Unmixed Wine -->
        <g transform="translate(30, 10)" filter="url(#soft-glow)">
          <path d="M -12,18 Q -12,0 0,0 Q 12,0 12,18 Z" fill="#991b1b" stroke="#facc15" stroke-width="1.5" />
          <rect x="-2" y="10" width="4" height="8" fill="#ca8a04" />
          <ellipse cx="0" cy="18" rx="8" ry="3" fill="#ca8a04" />
        </g>

        <!-- Tradition Info Header -->
        <text x="0" y="66" text-anchor="middle" fill="#fdba74" font-size="13" font-weight="900" font-family="sans-serif">
          6. ARMENIAN TRADITION
        </text>
        <text x="0" y="82" text-anchor="middle" fill="#fed7aa" font-size="10" font-weight="700" font-family="sans-serif">
          Armenian Catholic Church (Holy See of Cilicia)
        </text>
        <text x="0" y="98" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="sans-serif">
          First Christian Nation (AD 301) &bull; Stone Khachkars &bull; Unmixed Wine
        </text>
      </g>

    </g>
  </g>

  <!-- Sanctuary Floor Perspective Grid -->
  <path d="M 0,395 L 800,395 M 0,425 L 800,425 M 0,455 L 800,455" stroke="#1e293b" stroke-width="1" />
  <path d="M 100,395 L 40,480 M 250,395 L 210,480 M 400,395 L 400,480 M 550,395 L 590,480 M 700,395 L 760,480" stroke="#1e293b" stroke-width="1" opacity="0.6" />

  <!-- Interactive Rite Family Dial at Bottom (Stations: 140, 244, 348, 452, 556, 660) -->
  <g id="rite-selector-container" transform="translate(0, 412)">
    <!-- Header Marquee Label above track -->
    <text x="400" y="-3" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-weight="700" letter-spacing="0.06em" font-family="sans-serif">
      HORIZONTAL SCROLLING TRADITION PANORAMA (DRAG SLIDER OR CLICK A RITE)
    </text>

    <!-- Selector Track -->
    <rect x="90" y="6" width="620" height="24" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2" />
    
    <!-- Station 1: Roman (x=140) -->
    <g id="station-1-btn" cursor="pointer">
      <rect id="tick-1-pill" x="100" y="8" width="80" height="20" rx="10" fill="#2563eb" opacity="0.9" />
      <text id="tick-1-text" x="140" y="22" text-anchor="middle" fill="#fef08a" font-size="10" font-weight="bold" font-family="sans-serif">1. Roman</text>
    </g>

    <!-- Station 2: Byzantine (x=244) -->
    <g id="station-2-btn" cursor="pointer">
      <rect id="tick-2-pill" x="198" y="8" width="92" height="20" rx="10" fill="#d97706" opacity="0.0" />
      <text id="tick-2-text" x="244" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">2. Byzantine</text>
    </g>

    <!-- Station 3: Alexandrian (x=348) -->
    <g id="station-3-btn" cursor="pointer">
      <rect id="tick-3-pill" x="300" y="8" width="96" height="20" rx="10" fill="#059669" opacity="0.0" />
      <text id="tick-3-text" x="348" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">3. Alexandrian</text>
    </g>

    <!-- Station 4: Antiochian (x=452) -->
    <g id="station-4-btn" cursor="pointer">
      <rect id="tick-4-pill" x="406" y="8" width="92" height="20" rx="10" fill="#dc2626" opacity="0.0" />
      <text id="tick-4-text" x="452" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">4. Antiochian</text>
    </g>

    <!-- Station 5: Chaldean (x=556) -->
    <g id="station-5-btn" cursor="pointer">
      <rect id="tick-5-pill" x="510" y="8" width="92" height="20" rx="10" fill="#7c3aed" opacity="0.0" />
      <text id="tick-5-text" x="556" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">5. Chaldean</text>
    </g>

    <!-- Station 6: Armenian (x=660) -->
    <g id="station-6-btn" cursor="pointer">
      <rect id="tick-6-pill" x="614" y="8" width="92" height="20" rx="10" fill="#ea580c" opacity="0.0" />
      <text id="tick-6-text" x="660" y="22" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="bold" font-family="sans-serif">6. Armenian</text>
    </g>

    <!-- Draggable Knob (x starts at 140) -->
    <g id="rite-selector-knob" cursor="ew-resize" transform="translate(140, 18)">
      <circle cx="0" cy="0" r="15" fill="#facc15" stroke="#ca8a04" stroke-width="2.5" filter="url(#soft-glow)" />
      <circle cx="0" cy="0" r="6" fill="#1e1b4b" />
      <path d="M -3,0 L 3,0 M 0,-3 L 0,3" stroke="#facc15" stroke-width="1.5" />
    </g>
  </g>
</svg>
`,ast:`(:scene :id "catholic-rites" :type "Slide" :oak-id "OAK-KS3-RE-011" :oak-unit "ks3-re-catholic-sacramental-rites" :title "The 24 Catholic Rites & Churches: Unity in Diversity Across East & West" :stage "CATHOLIC LIFE" :duration 54.0
  (:vars (
    (:var :name "selectedRite" :val 1.0 :min 1.0 :max 6.0 :step 1.0 :label "Selected Liturgical Rite")
    (:var :name "communionGlow" :val 1.0 :min 0.2 :max 2.0 :step 0.1 :label "Communion with Holy See Beacon")
    (:var :name "iconShimmer" :val 0.8 :min 0.0 :max 1.5 :step 0.1 :label "Iconostasis & Mosaic Shimmer")
  ))

  (:inputs (
    (:slider :var "selectedRite" :label "Liturgical Tradition" :min 1.0 :max 6.0 :step 1.0)
    (:slider :var "communionGlow" :label "Peter's Beacon" :min 0.2 :max 2.0 :step 0.1)
    (:slider :var "iconShimmer" :label "Icon Shimmer" :min 0.0 :max 1.5 :step 0.1)
  ))

  (:gestures (
    (:draggable :target "#rite-selector-knob" :axis "x" :min 140 :max 660 :var "selectedRite")
  ))

  (:subtitles (
    (:start 0.00 :end 0.20 :en "The Catholic Church is a global communion of 24 autonomous (sui iuris) Churches united under the Bishop of Rome." :es "La Iglesia Católica es una comunión global de 24 Iglesias autónomas (sui iuris) unidas bajo el Obispo de Roma." :la "Ecclesia Catholica est communio viginti quattuor Ecclesiarum sui iuris sub Romano Pontifice.")
    (:start 0.20 :end 0.45 :en "The Latin (Western) Church shares full communion with 23 ancient Eastern Catholic Churches spanning 6 Liturgical Traditions." :es "La Iglesia Latina comparte plena comunión con 23 Iglesias Católicas Orientales a través de 6 Tradiciones Litúrgicas." :la "Una Ecclesia Occidentalis et viginti tres Ecclesiae Orientales sex traditiones liturgicas participant.")
    (:start 0.45 :end 0.70 :en "From the Byzantine Divine Liturgy with sacred icons to Alexandrian Ge'ez chant, Christ's Church breathes with two lungs: East and West." :es "Desde la Divina Liturgia bizantina con iconos hasta el canto ge'ez alejandrino, la Iglesia respira con dos pulmones." :la "Ecclesia duobus pulmonibus respirat: Oriente et Occidente in sacra liturgia et iconibus concordibus.")
    (:start 0.70 :end 0.88 :en "Ancient Eastern traditions use leavened prosphora bread symbolizing the Resurrection, alongside holy icons and fragrant incense." :es "Las tradiciones orientales usan pan leudado prosfora simbolizando la Resurrección, con iconos e incienso." :la "Panis fermentatus prosphora Resurrectionem Christi significat una cum thure et sanctis iconibus.")
    (:start 0.88 :end 1.00 :en "In all 24 Churches, the same true Sacraments, apostolic faith, and communion with the Successor of Peter are fully preserved." :es "En las 24 Iglesias se preservan los mismos verdaderos Sacramentos, la fe apostólica y la comunión con Pedro." :la "In omnibus viginti quattuor Ecclesiis eadem sacramenta et communio cum Successore Petri servantur.")
  ))

  (:keyframes (
    (:t 0.00 :title "1. The Universal Catholic Communion (24 Churches)" :rule "Una Ecclesia: 24 autonomous Churches (1 Western Latin + 23 Eastern Catholic) in one faith.")
    (:t 0.20 :title "2. The Six Liturgical Families" :rule "Traditiones: Latin, Byzantine, Alexandrian, Antiochene, Chaldean, and Armenian rites.")
    (:t 0.45 :title "3. Breathing with Two Lungs (East & West)" :rule "Duo Pulmones: Saint John Paul II taught the Church breathes with both East and West.")
    (:t 0.70 :title "4. Prosphora, Icons & Eastern Sacramental Rites" :rule "Mysterium: Leavened Eucharistic Prosphora and sacred Iconostasis reflecting heavenly liturgy.")
    (:t 0.88 :title "5. Unbroken Apostolic Unity with Peter" :rule "Cathedra Petri: Plenary communion with the Holy See preserving Catholic diversity in unity.")
  ))

  (:interactive (
    (:checkpoint :t 0.35
      :prompt "How many autonomous (sui iuris) Churches make up the one Universal Catholic Church in full communion with the Pope?"
      :options ("24 autonomous Churches across 6 Liturgical Traditions" "Only 1 (The Roman Church alone)" "6 regional dioceses" "Over 500 divided denominations")
      :answer 0
      :explanation "The Catholic Church is a magnificent communion of 24 autonomous Churches (1 Western Latin + 23 Eastern Catholic Churches) all united in one faith under the Pope.")
    (:checkpoint :t 0.75
      :prompt "Why do Byzantine and Eastern Catholic Churches use leavened bread (Prosphora) for the Holy Eucharist?"
      :options ("Because yeast represents the Risen Life of Christ and the Holy Spirit breathing life into creation" "Because unleavened bread was forbidden in ancient times" "Because flat wafers were invented only recently" "Only to make the bread softer for the priest")
      :answer 0
      :explanation "Leaven symbolizes Christ rising from the dead and the Holy Spirit breathing life into the bread! Both leavened and unleavened traditions are holy, ancient, and fully valid.")
  ))

  (:bindings (
    (:target "#beacon-pulse" :attr "opacity" :expr "0.3 + 0.4 * (vars.communionGlow || 1.0)")
    (:target "#beacon-halo" :attr "r" :expr "26 + 18 * (vars.communionGlow || 1.0)")
    (:target "#icon-gold-glow" :attr "opacity" :expr "0.4 + 0.5 * (vars.iconShimmer || 0.8)")
    (:target "#panoramic-rites-strip" :attr "transform" :expr "'translate(' + (-((vars.selectedRite ? (vars.selectedRite - 1) : Math.min(5, t / 0.18)) * 800)) + ', 0)'")
    (:target "#rite-selector-knob" :attr "transform" :expr "'translate(' + (vars.selectedRite ? (140 + (vars.selectedRite - 1) * 104) : (140 + Math.min(1.0, t / 0.90) * 520)) + ', 18)'")
    (:target "#active-rite-title" :attr "textContent" :expr "['1. Western Latin Rite (Roman, Ambrosian, Mozarabic)', '2. Byzantine Tradition (Constantinopolitan)', '3. Alexandrian Tradition (Coptic & Ge\\\\'ez)', '4. Antiochian Tradition (West Syriac & Maronite)', '5. Chaldean Tradition (East Syriac & St. Thomas)', '6. Armenian Tradition (Holy See of Cilicia)'][(vars.selectedRite ? Math.round(vars.selectedRite) : Math.min(6, 1 + Math.floor(t / 0.16))) - 1] || '1. Western Latin Rite'")
    (:target "#active-rite-desc" :attr "textContent" :expr "['1 Western Church (>1.3B) • Unleavened Host (Hostia Pura) • Statues & Gregorian Chant', '14 Eastern Catholic Churches • Sacred Icons • Leavened Prosphora • Divine Liturgy', '3 Eastern Churches: Coptic (Egypt), Ethiopian & Eritrean • Ancient Liturgy of St. Mark', '3 Eastern Churches: Maronite (Lebanon), Syriac, Syro-Malankara • West Syriac Aramaic', '2 Eastern Churches: Chaldean (Iraq) & Syro-Malabar (India, AD 52) • Addai & Mari', '1 Eastern Church: Armenian Catholic Church (Cilicia) • First Christian Nation (AD 301)'][(vars.selectedRite ? Math.round(vars.selectedRite) : Math.min(6, 1 + Math.floor(t / 0.16))) - 1] || ''")
    (:target "#tick-1-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 1 : t < 0.18) ? 0.9 : 0.0")
    (:target "#tick-2-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 2 : (t >= 0.18 && t < 0.36)) ? 0.9 : 0.0")
    (:target "#tick-3-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 3 : (t >= 0.36 && t < 0.54)) ? 0.9 : 0.0")
    (:target "#tick-4-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 4 : (t >= 0.54 && t < 0.72)) ? 0.9 : 0.0")
    (:target "#tick-5-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 5 : (t >= 0.72 && t < 0.88)) ? 0.9 : 0.0")
    (:target "#tick-6-pill" :attr "opacity" :expr "(vars.selectedRite ? vars.selectedRite === 6 : t >= 0.88) ? 0.9 : 0.0")
    (:target "#tick-1-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 1 : t < 0.18) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-2-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 2 : (t >= 0.18 && t < 0.36)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-3-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 3 : (t >= 0.36 && t < 0.54)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-4-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 4 : (t >= 0.54 && t < 0.72)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-5-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 5 : (t >= 0.72 && t < 0.88)) ? '#fef08a' : '#94a3b8'")
    (:target "#tick-6-text" :attr "fill" :expr "(vars.selectedRite ? vars.selectedRite === 6 : t >= 0.88) ? '#fef08a' : '#94a3b8'")
  ))
)
`}},ke=e({BUILTIN_CARTRIDGES:()=>j,CARTRIDGE_ALIASES:()=>A,EMBEDDED_CORE_CARTRIDGES:()=>L,createCustomCartridge:()=>Ge,deleteCustomCartridge:()=>ze,expandCompressedBundleToVault:()=>Ve,expandCompressedCartridgeToVault:()=>Be,exportCompressedCartridge:()=>He,exportDataCartridgeAsAst:()=>Le,findDataCartridgeForTopic:()=>Ie,getAllCartridges:()=>q,getCartridge:()=>X,getCartridgeByMount:()=>Pe,getCartridgeNavigationSections:()=>Fe,getCustomCartridges:()=>G,getDataCartridge:()=>Q,getDataCartridges:()=>Z,getDefaultMountForCartridge:()=>J,getDefaultSectionForCartridge:()=>Y,getVaultStats:()=>Ue,importCartridgeFile:()=>We,inflateCartridgeToVault:()=>Ne,initCartridgeVault:()=>W,normalizeCartridgeId:()=>K,reloadCustomCartridgesFromVault:()=>U,saveCustomCartridge:()=>$,syncCustomCartridgesFromLocalState:()=>H}),R=`stj_custom_cartridges_v1`,z=null,B=!1,Ae=null,V=!1,je=null;function Me(e,t){let n=new Map;if(z)for(let e of z)e&&e.id&&n.set(e.id,e);let r=[],i=new Set;if(t&&typeof t.id==`string`&&t.id.trim()){let e=t.id.trim(),a=n.get(e);r.push({...a||{},id:e,title:t.title||a?.title||e,stage:t.stage||a?.stage||`LOCAL VAULT`,category:t.category||a?.category||`Custom Ingested`,subject:t.subject||a?.subject||`Custom Ingested`,type:t.type||a?.type||`Sim`,desc:t.desc||a?.desc||`Local Vault cartridge.`,icon:t.icon||a?.icon||`💾`,source:t.source||a?.source||`imported`,tier:t.tier||a?.tier||`imported`,updatedAt:t.updatedAt||Date.now()}),i.add(e)}if(Array.isArray(e))for(let t of e){if(!t||!t.id||i.has(t.id))continue;let e=n.get(t.id);r.push(e?{...e,...t,svgMarkup:t.svgMarkup||e.svgMarkup,astSource:t.astSource||e.astSource,astbBase64:t.astbBase64||e.astbBase64}:t),i.add(t.id)}for(let t of n.values())i.has(t.id)||t.source!==`builtin`&&Array.isArray(e)||(r.push(t),i.add(t.id));return z=r,r}function H(e){if(typeof window>`u`)return[];let n=null;try{let e=t(R);if(e){let t=JSON.parse(e);Array.isArray(t)&&(n=t)}}catch{n=null}let r=Me(n,e);return window.dispatchEvent(new Event(`cartridges_updated`)),r}async function U(){return typeof window>`u`?[]:je||=(async()=>{try{let e=await s(),n=new Map;if(z)for(let e of z)e&&e.id&&n.set(e.id,e);for(let t of e){if(!t||!t.id)continue;let e=n.get(t.id);n.set(t.id,e?{...e,...t}:t)}let r=[],i=new Set;try{let e=t(R);if(e){let t=JSON.parse(e);if(Array.isArray(t))for(let e of t){if(!e||!e.id||i.has(e.id))continue;let t=n.get(e.id);r.push(t?{...e,...t}:e),i.add(e.id)}}}catch{}for(let e of n.values())i.has(e.id)||(r.push(e),i.add(e.id));return z=r,window.dispatchEvent(new Event(`cartridges_updated`)),r}catch(e){return console.warn(`[cartridgeStore] Failed to reload vault cartridges:`,e),z||[]}finally{je=null}})()}typeof window<`u`&&window.addEventListener(r,e=>{let t=e.detail;t&&t.key===R&&!V&&(H(),U())});async function W(){if(!B)return Ae||=(async()=>{try{let e=await s(),n=[];if(typeof window<`u`)try{let e=t(R);e&&(n=JSON.parse(e))}catch{}let r=new Map;e.forEach(e=>r.set(e.id,e));for(let e of n)r.has(e.id)||(r.set(e.id,e),await a(e));for(let[e,t]of Object.entries(L)){let n=r.get(e);if(!n||!n.svgMarkup||!n.astSource){let i=e.includes(`church`)||e.includes(`rites`),o=e===`church-tour`?`Tour of a Catholic Church: Sacred Architecture & Sacred Spaces`:e===`catholic-rites`?`The 24 Catholic Rites & Churches: Unity in Diversity Across East & West`:e.charAt(0).toUpperCase()+e.slice(1),s={...n||{},id:e,title:n?.title||o,stage:n?.stage||(i?`CATHOLIC LIFE`:`CURRICULUM`),category:n?.category||(i?`Catholic Faith`:`STEM`),desc:n?.desc||`Pre-expanded offline core vector simulation.`,icon:n?.icon||(e.includes(`church`)?`⛪`:e.includes(`rites`)?`🌍`:`📐`),source:`builtin`,seal:``,svgMarkup:t.svg,astSource:t.ast,updatedAt:Date.now()};r.set(e,s),await a(s)}}for(let e of k){let t=r.get(e.id);if(!t||!t.svgMarkup||!t.astSource||t.source===`builtin`&&t.astSource!==e.astSource){let n={...t||{},id:e.id,type:`Data`,title:t?.title||e.title,stage:t?.stage||e.stage,subject:t?.subject||e.subject,oakId:t?.oakId||e.oakId,oakUnit:t?.oakUnit||e.oakUnit,category:t?.category||e.category,desc:t?.desc||e.desc,icon:t?.icon||e.icon,source:`builtin`,isCore:!0,tier:`core`,svgMarkup:e.svgMarkup,astSource:e.astSource,dataPayload:e.dataPayload,updatedAt:Date.now()};r.set(e.id,n),await a(n)}}if(z=Array.from(r.values()),typeof window<`u`){let e=window;if(e.ASTSceneRegistry&&typeof e.ASTSceneRegistry.register==`function`)for(let t of z)t.svgMarkup&&t.astSource&&e.ASTSceneRegistry.register(t.id,{id:t.id,title:t.title,stage:t.stage,svgMarkup:t.svgMarkup,astSource:t.astSource})}B=!0}catch(e){console.warn(`[cartridgeStore] Failed to initialize cartridge vault:`,e)}})()}async function Ne(e,t){let n=K(e);if(!n)return null;let r=e=>e?e.source&&e.source!==`builtin`||!t?!0:e.seal===t:!1,i=z?.find(e=>e.id===n);if(i&&i.svgMarkup&&i.astSource&&r(i))return i;let o=null;try{let e=await c(n);if(e&&e.svgMarkup&&e.astSource){if(r(e))return z&&!z.some(e=>e.id===n)&&z.push(e),e;o=e}}catch{}let s=k.find(e=>e.id===n);if(s){let e={id:s.id,type:`Data`,title:s.title,stage:s.stage,subject:s.subject,oakId:s.oakId,oakUnit:s.oakUnit,category:s.category,desc:s.desc,icon:s.icon,source:`builtin`,isCore:!0,tier:`core`,seal:t||``,svgMarkup:s.svgMarkup,astSource:s.astSource,dataPayload:s.dataPayload,updatedAt:Date.now()};if(await a(e),z){let t=z.findIndex(e=>e.id===n);t>=0?z[t]=e:z.push(e)}return e}if(C.find(e=>e.id===n)&&typeof fetch<`u`)try{let[e,r]=await Promise.all([fetch(u(`cartridges/${n}.svg`)).catch(()=>null),fetch(u(`cartridges/${n}.ast`)).catch(()=>null)]),i=e&&e.ok?await e.text():``,o=r&&r.ok?await r.text():``;if((i.trim().startsWith(`<!DOCTYPE`)||i.trim().startsWith(`<html`))&&(i=``),(o.trim().startsWith(`<!DOCTYPE`)||o.trim().startsWith(`<html`))&&(o=``),i&&o){let e=C.find(e=>e.id===n),r={id:n,title:e?.label||n.replace(/[-_]/g,` `).replace(/\b\w/g,e=>e.toUpperCase()),stage:e?.stage||`CURRICULUM`,subject:e?.subject,type:e?.type||`Sim`,category:e?.subject||`Curriculum`,desc:`${d().brand.authorityName||`Curriculum`} cartridge: ${n}.`,icon:e?.type===`Sim`?`🎮`:e?.type===`Slide`?`📑`:`💻`,source:`builtin`,seal:t||``,svgMarkup:i,astSource:o,updatedAt:Date.now()};if(await a(r),z){let e=z.findIndex(e=>e.id===n);e>=0?z[e]=r:z.push(r)}return r}}catch{}if(o)return o;if(L[n]){let e=L[n],t={id:n,title:n.replace(/[-_]/g,` `).replace(/\b\w/g,e=>e.toUpperCase()),stage:`CURRICULUM`,category:`STEM`,desc:`Pre-expanded offline core vector simulation.`,icon:`📐`,source:`builtin`,seal:``,svgMarkup:e.svg,astSource:e.ast,updatedAt:Date.now()};if(await a(t),z){let e=z.findIndex(e=>e.id===n);e>=0?z[e]=t:z.push(t)}return t}return null}typeof window<`u`&&(W().catch(()=>{}),window.__AST_CARTRIDGE_VAULT_LOOKUP__=e=>{if(!e)return null;let t=String(e).trim(),n=t.toLowerCase(),r=G().find(e=>e&&(e.id===t||String(e.id||``).toLowerCase()===n));return r&&(r.svgMarkup||r.astSource)?r:null});function G(){if(typeof window>`u`)return[];if(z!==null)return z;B||W().catch(()=>{});try{let e=t(R);if(!e)return[];let n=JSON.parse(e),r=Array.isArray(n)?n:[];return z=r,r}catch(e){return console.warn(`[cartridgeStore] Failed to read custom cartridges:`,e),[]}}function K(e){if(!e||typeof e!=`string`)return``;let t=e.toLowerCase().trim().replace(/^(demo-|scene-|preset-)/,``).replace(/\.(ast|svg|json)$/,``);if(A[t])return A[t];let n=C.find(e=>e.oakId&&e.oakId.toLowerCase()===t||e.oakUnit&&e.oakUnit.toLowerCase()===t);return n?n.id:t}function q(){let e=G(),t=new Map;e.forEach(e=>t.set(e.id,e));let n=[],r=new Set;e.forEach(e=>{let t=e.isCore??e.source===`builtin`,i=e.tier||(e.source===`builtin`?`core`:e.source);n.push({...e,isCore:t,tier:i,mount:e.mount||J(e.id),section:e.section||Y(e.id,e.category)}),r.add(e.id)});let i=new Map(C.map(e=>[e.id,e]));return j.forEach(e=>{if(!r.has(e.id)){let t=i.get(e.id);n.push({...e,oakId:e.oakId||t?.oakId,oakUnit:e.oakUnit||t?.oakUnit,subject:e.subject||t?.subject,isCore:!0,tier:`core`,mount:e.mount||t?.mount||J(e.id),section:e.section||t?.section||Y(e.id,e.category)}),r.add(e.id)}}),C.forEach(e=>{r.has(e.id)||(n.push({id:e.id,title:e.label,stage:e.stage,oakId:e.oakId,oakUnit:e.oakUnit,subject:e.subject,type:e.type,category:e.subject||`General Curriculum`,desc:`Oak National Curriculum aligned cartridge: ${e.oakId||e.stage}.`,icon:e.type===`Sim`?`🎮`:e.type===`Slide`?`📑`:`💻`,source:`builtin`,svgFile:`cartridges/${e.id}.svg`,astFile:`cartridges/${e.id}.ast`,isCore:e.isCore??!0,tier:e.tier||`core`,mount:e.mount||J(e.id),section:e.section||Y(e.id)}),r.add(e.id))}),n}function J(e){return{pythagoras:`/curriculum/maths/geometry/pythagoras`,"kinetic-gas":`/curriculum/science/physics/kinetic-gas`,"electric-circuits":`/curriculum/science/physics/electric-circuits`,"breadboard-components":`/curriculum/science/physics/breadboard-components`,"electronic-project-lab":`/curriculum/science/physics/electronic-project-lab`,"church-tour":`/curriculum/catholic-life/church-tour`,"altar-anatomy":`/curriculum/catholic-life/altar-anatomy`,"stations-of-the-cross":`/curriculum/catholic-life/stations-of-the-cross`,"holy-oils":`/curriculum/catholic-life/holy-oils`,"rosary-mysteries":`/curriculum/catholic-life/rosary-mysteries`,"phonics-lab":`/curriculum/english/phonics/phonics-lab`,"phonics-screening":`/curriculum/english/phonics/screening-check`,"spelling-bee":`/curriculum/english/spelling/spelling-bee`,shakespeare:`/curriculum/english/theatre/globe`,"shakespeare-macbeth":`/curriculum/english/theatre/macbeth`,languages:`/curriculum/languages/mfl-polyglot`,"bsl-fingerspelling":`/curriculum/languages/bsl-fingerspelling`,bodmas:`/curriculum/maths/algebra/bodmas`,"times-tables":`/curriculum/maths/arithmetic/times-tables`,"math-fishing":`/curriculum/maths/arithmetic/number-bonds`,fractions:`/curriculum/maths/arithmetic/fractions`,"calculus-curves":`/curriculum/maths/calculus/tangent-slopes`,"jacobs-ladder-primes":`/curriculum/mathematics/jacobs-ladder-primes`,"algebra-balance":`/curriculum/maths/algebra/balance-scale`,atom:`/curriculum/science/chemistry/atomic-structure`,photosynthesis:`/curriculum/science/biology/photosynthesis`,"dna-helix":`/curriculum/science/biology/dna-helix`,"solar-system":`/curriculum/science/physics/solar-system`,velocity:`/curriculum/science/physics/velocity-vectors`,"water-cycle":`/curriculum/geography/water-cycle`,"mountain-elevation":`/curriculum/geography/mountain-elevation`,"fish-tank":`/curriculum/computing/stress-benchmark`,"bbc-model-b":`/curriculum/computing/history/bbc-model-b`}[e]||`/curriculum/${e}`}function Y(e,t){return e.includes(`bbc`)||e.includes(`fish-tank`)||t===`Computing`?`Computing & Algorithmic Thinking`:e.includes(`church`)||e.includes(`altar`)||e.includes(`holy`)||e.includes(`rosary`)||t===`Catholic Faith`?`Catholic Life & Faith Formation`:e.includes(`math`)||e.includes(`pythagoras`)||e.includes(`algebra`)||e.includes(`calculus`)||e.includes(`fractions`)||e.includes(`bodmas`)||e.includes(`times`)||t===`Mathematics`?`Mathematics & Geometry`:e.includes(`gas`)||e.includes(`circuit`)||e.includes(`atom`)||e.includes(`photo`)||e.includes(`dna`)||e.includes(`solar`)||e.includes(`velocity`)||t===`Science`?`Natural Sciences & Physics`:e.includes(`phonics`)||e.includes(`spelling`)||e.includes(`shakespeare`)||t===`English Literature`?`English Literature & Phonics`:e.includes(`language`)||e.includes(`bsl`)||t===`Modern & Classical Languages`?`Languages & Inclusion`:`Curriculum Cartridges`}function Pe(e){if(!e)return null;let t=e.toLowerCase().trim().replace(/\/+$/,``),n=q().find(e=>e.mount&&e.mount.toLowerCase().replace(/\/+$/,``)===t);if(n)return n;let r=t.split(`/`).filter(Boolean),i=r[r.length-1];if(i){let e=X(i);if(e)return e}return null}function Fe(){let e=q(),t=new Map;return e.forEach(e=>{let n=e.section||Y(e.id,e.category);if(!t.has(n)){let e=`📚`;n.includes(`Catholic`)?e=`⛪`:n.includes(`Mathematics`)?e=`📐`:n.includes(`Sciences`)?e=`🔬`:n.includes(`English`)?e=`🎭`:n.includes(`Languages`)&&(e=`🌍`),t.set(n,{section:n,icon:e,cartridges:[]})}t.get(n).cartridges.push(e)}),Array.from(t.values())}function X(e){if(!e)return null;let t=K(e),n=q().find(n=>n.id===t||n.id===e||n.oakId&&n.oakId.toLowerCase()===e.toLowerCase()||n.oakUnit&&n.oakUnit.toLowerCase()===e.toLowerCase());if(n)return!n.svgMarkup&&L[t]&&(n.svgMarkup=L[t].svg,n.astSource=L[t].ast),n;if(L[t])return{id:t,title:t.charAt(0).toUpperCase()+t.slice(1),stage:`CURRICULUM`,category:`STEM`,desc:`Built-in curriculum vector simulation.`,icon:`📐`,source:`builtin`,svgMarkup:L[t].svg,astSource:L[t].ast};if(t&&/^[a-z0-9_-]+$/i.test(t)){let e=t.replace(/[-_]/g,` `).replace(/\b\w/g,e=>e.toUpperCase());return{id:t,title:e,stage:`CURRICULUM`,category:`STEM`,desc:`Interactive curriculum vector laboratory cartridge for ${e}.`,icon:`⚡`,source:`builtin`,svgFile:`cartridges/${t}.svg`,astFile:`cartridges/${t}.ast`,version:`2.6.0`}}return null}function Z(){return q().filter(e=>e.type===`Data`)}function Q(e){if(!e)return;let t=X(e);if(t&&t.type===`Data`)return t;let n=e.toLowerCase().trim();return Z().find(e=>e.id.toLowerCase()===n||e.oakUnit&&e.oakUnit.toLowerCase()===n||e.dataPayload?.unit&&e.dataPayload.unit.toLowerCase()===n||e.title.toLowerCase().includes(n))}function Ie(e,t,n){if(!n&&!t)return;let r=(n||``).toLowerCase().trim(),i=(t||``).toLowerCase().trim(),a=Z(),o=a.find(t=>{let n=(t.dataPayload?.unit||t.oakUnit||``).toLowerCase(),i=t.title.toLowerCase();if(!(n===r||n.includes(r)||r.includes(n)||i.includes(r)))return!1;if(e&&t.stage&&t.stage.toLowerCase()!==e.toLowerCase()){let n=t.stage.match(/ks\s*([1-4])/i),r=e.match(/ks\s*([1-4])/i);if(n&&r&&n[1]!==r[1])return!1}return!0});if(o)return o;let s=new Set([`and`,`&`,`the`,`of`,`in`,`for`,`with`,`a`,`an`]),c=r.split(/[^a-z0-9]+/).filter(e=>e.length>=3&&!s.has(e));if(c.length>0){let e=a.find(e=>{let t=`${e.title} ${e.oakUnit||``} ${e.dataPayload?.unit||``} ${e.id}`.toLowerCase();return c.filter(e=>t.includes(e)).length>=Math.min(1,c.length)});if(e)return e}if(i)return a.find(e=>{let t=(e.subject||e.dataPayload?.subject||``).toLowerCase();return t===i||t.includes(i)||i.includes(t)})}function Le(e){let t=Q(e);return t?t.astSource?t.astSource:t.dataPayload?g(t.dataPayload,t.id,t.title):null:null}function Re(e){return e.slice(0,60).map(e=>(e.svgMarkup?e.svgMarkup.length:0)+(e.astSource?e.astSource.length:0)<=32768?e:{id:e.id,title:e.title,stage:e.stage,category:e.category,type:e.type,desc:e.desc,icon:e.icon,source:e.source,tier:e.tier,isCore:e.isCore,updatedAt:e.updatedAt})}function $(e){if(typeof window>`u`)return;let t=G().filter(t=>t.id!==e.id),n={...e,updatedAt:Date.now()},r=[n,...t];z=r,a(n).catch(e=>{console.warn(`[cartridgeStore] IndexedDB vault save error:`,e)});try{V=!0,i(R,JSON.stringify(Re(r)))}catch{}finally{V=!1}let o=window;o.ASTSceneRegistry&&typeof o.ASTSceneRegistry.register==`function`&&o.ASTSceneRegistry.register(e.id,{id:e.id,title:e.title,stage:e.stage,svgMarkup:e.svgMarkup,astSource:e.astSource}),window.dispatchEvent(new Event(`cartridges_updated`))}function ze(e){if(typeof window>`u`)return;let t=K(e),n=G().filter(n=>n.id!==t&&n.id!==e);z=n,m(t).catch(e=>{console.warn(`[cartridgeStore] IndexedDB vault delete error:`,e)});try{V=!0,i(R,JSON.stringify(Re(n)))}catch(e){console.error(`[cartridgeStore] Failed to update cartridge state:`,e)}finally{V=!1}window.dispatchEvent(new Event(`cartridges_updated`))}async function Be(e){let t=await te(e);return $(t),t}async function Ve(e){let t=await ne(e);for(let e of t)$(e);return t}async function He(e){let t=X(e);if(!t)throw Error(`Cartridge [${e}] not found in store`);return{cartridge:t,...await ee(t)}}async function Ue(){let e=await n(),t=z?z.length:0;return{isInitialized:B,vaultCount:e,memoryCount:t}}async function We(e){return Ee(e,$)}function Ge(e){return Oe(e,$)}export{G as a,U as c,_e as d,he as f,C as h,X as i,$ as l,k as m,Ge as n,Ne as o,pe as p,q as r,W as s,ke as t,H as u};