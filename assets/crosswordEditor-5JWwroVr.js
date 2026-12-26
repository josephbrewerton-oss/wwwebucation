import{a as e,o as t}from"./skillCartridgeCompilers-CqL8booM.js";import{i as n,n as r,r as i}from"./studio--oSZiUok.js";var a=`PHOTOSYNTHESIS: Process plants use to turn sunlight into glucose
ELECTROMAGNET: Temporary magnet powered by an electric current
MITOCHONDRIA: Organelles where aerobic respiration releases energy
CHLOROPHYLL: Green pigment that absorbs light in leaves
CHROMOSOME: Coiled DNA strand carrying genetic instructions
EVAPORATION: Change of state from liquid to gas at the surface
CONDUCTION: Heat transfer through vibrating solid particles
REFRACTION: Bending of light when entering a denser medium
CATALYST: Substance that speeds a reaction without being used up
ELECTRON: Negatively charged particle orbiting a nucleus
ISOTOPE: Atoms of the same element with different neutron counts
VELOCITY: Speed in a given direction
MOMENTUM: Product of mass and velocity
DIFFUSION: Net movement of particles from high to low concentration
NEURONE: Specialised nerve cell transmitting electrical impulses
ANTIBODY: Protein made by white blood cells to target pathogens
POLYMER: Long chain molecule made of repeating monomers
ALLOY: Mixture of a metal with other elements for strength`,o={mini:`ATOM: Smallest unit of an element
CELL: Basic building block of life
MASS: Amount of matter in an object
WAVE: Transfers energy without transferring matter
ACID: Substance with a pH below 7`,std:`GRAVITY: Force pulling masses together
ENERGY: Capacity to do work (in Joules)
OSMOSIS: Diffusion of water across a membrane
NEUTRON: Neutral particle in an atomic nucleus
VOLTAGE: Electrical potential difference
ENZYME: Biological catalyst that speeds reactions
MAGNET: Object producing a magnetic field
CARBON: Element forming the backbone of organic life
FRICTION: Force opposing motion between surfaces
PLASMA: Liquid part of blood carrying cells`,giant:a,term40:[a,`CONDENSATION: Change of state from gas to liquid on cooling`,`PRECIPITATION: Water falling from clouds as rain, hail, or snow`,`TRANSPIRATION: Evaporation of water vapour through leaf stomata`,`RESPIRATION: Exothermic process releasing energy from glucose`,`FERMENTATION: Anaerobic respiration in yeast producing ethanol`,`DISTILLATION: Separating liquids using different boiling points`,`FILTRATION: Separating an insoluble solid from a liquid`,`NEUTRALISATION: Reaction between an acid and an alkali forming salt and water`,`OXIDATION: Chemical reaction involving the gain of oxygen or loss of electrons`,`REDUCTION: Chemical reaction involving the loss of oxygen or gain of electrons`,`CONVECTION: Heat transfer in fluids by rising warm currents`,`RADIATION: Energy transfer by infrared electromagnetic waves`,`AMPLITUDE: Maximum displacement of a wave from its rest position`,`FREQUENCY: Number of complete waves passing a point per second`,`WAVELENGTH: Distance between two matching points on adjacent waves`,`RESISTANCE: Opposition to electrical current measured in ohms`,`TRANSFORMER: Device that steps alternating voltage up or down`,`GENERATOR: Machine converting kinetic energy into electrical energy`,`ECOSYSTEM: Community of organisms interacting with their environment`,`BIODIVERSITY: Variety of different living species in a habitat`,`HOMEOSTASIS: Maintaining a stable internal body environment`,`MUTATION: Random change in the base sequence of DNA`].join(`
`)};function s(a,s){let{formHostEl:c,renderForm:l,compileNow:u,scheduleCompile:d}=s,f=e(a.words),p=Math.floor((324-(f.cols-1)*2)/Math.max(1,f.cols)),m=Math.floor((274-(f.rows-1)*2)/Math.max(1,f.rows)),h=Math.min(34,p,m),g=h<22,_=g?26:Math.max(22,h);c.innerHTML=`
      ${n(a)}
      <div class="studio-item-block" style="margin-bottom:12px;">
        <div class="studio-item-bar" style="flex-wrap:wrap; gap:6px;">
          <span class="studio-item-index">⚡ Quick-Paste Any Scale (unbounded world • human-size camera)</span>
          <div style="display:flex; gap:5px; flex-wrap:wrap;">
            <button type="button" class="studio-mini-btn" data-cw-preset="mini">Mini (5)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="std">Standard (10)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="giant">GCSE (18)</button>
            <button type="button" class="studio-mini-btn" data-cw-preset="term40">Term (40)</button>
          </div>
        </div>
        <textarea id="studio-cw-bulk" class="studio-textarea" rows="3" placeholder="Paste any number of WORD: Clue lines — small boards stay full view, large boards auto-focus with paged clues..."></textarea>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:6px;">
          <span style="font-size:0.74rem; color:#64748b;">World: ${f.cols}×${f.rows} • ${g?`Auto-Focus Camera (${_}px cells)`:`Full View (${_}px cells)`}${f.clues.length>10?` • ${Math.ceil(f.clues.length/10)} clue pages`:``}</span>
          <button type="button" id="studio-cw-apply-bulk" class="studio-btn studio-btn-ghost">Apply Pasted List</button>
        </div>
      </div>
      <div class="studio-section-head">
        <span>Crossword Vocabulary (${a.words.length} words)</span>
        <button type="button" id="studio-add-word" class="studio-btn studio-btn-ghost">
          + Add Word
        </button>
      </div>
      <div class="studio-compact-table">
        ${a.words.map((e,t)=>`
          <div class="studio-table-row studio-crossword-row">
            <input class="studio-input studio-mono-input" type="text" maxlength="48" data-cw-field="word" data-idx="${t}" value="${i(e.word)}" placeholder="WORD" />
            <input class="studio-input" type="text" data-cw-field="clue" data-idx="${t}" value="${i(e.clue)}" placeholder="Clue shown to learners" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-word="${t}" ${a.words.length<=2?`disabled`:``}>Remove</button>
          </div>
        `).join(``)}
      </div>
    `,r(s,a),c.querySelectorAll(`[data-cw-preset]`).forEach(e=>{e.addEventListener(`click`,()=>{let n=e.dataset.cwPreset||`std`,r=t(o[n]||``);r.length>=2&&(a.words=r,l(),u(!0))})}),c.querySelector(`#studio-cw-apply-bulk`)?.addEventListener(`click`,()=>{let e=c.querySelector(`#studio-cw-bulk`),n=t(e?.value||``);n.length<2||(a.words=n,l(),u(!0))}),c.querySelectorAll(`[data-cw-field]`).forEach(e=>{e.addEventListener(`input`,()=>{let t=a.words[Number(e.dataset.idx)];t&&(e.dataset.cwField===`word`?t.word=e.value.replace(/[^a-zA-Z]/g,``).toUpperCase():t.clue=e.value,d())})}),c.querySelector(`#studio-add-word`)?.addEventListener(`click`,()=>{a.words.push({word:`ENERGY`,clue:`Capacity to do work (measured in Joules)`}),l(),u(!0)}),c.querySelectorAll(`[data-del-word]`).forEach(e=>{e.addEventListener(`click`,()=>{a.words.length<=2||(a.words.splice(Number(e.dataset.delWord),1),l(),u(!0))})})}export{s as renderCrosswordForm};