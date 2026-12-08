/**
 * src/components/bsl/bslMakatonSymbols.ts
 *
 * Original, licence-safe high-contrast black-on-white SVG line-art concept pictograms
 * for Makaton Key Word Signing SEN Concept Symbol Cards.
 *
 * Engineered for zero external assets (pure inline vector strings) and full coverage
 * across Makaton Core Stages 1–8: immediate needs, family, food & drink, colours,
 * animals, body parts, feelings & sensory states, clothes, transport, weather/nature,
 * daily verbs, school, faith, and STEM.
 */

const COLOUR_SWATCHES: Readonly<Record<string, string>> = {
  RED: '#dc2626',
  BLUE: '#2563eb',
  GREEN: '#16a34a',
  YELLOW: '#eab308',
  ORANGE: '#f97316',
  BLACK: '#0f172a',
  WHITE: '#ffffff',
  PINK: '#ec4899',
  PURPLE: '#9333ea',
  BROWN: '#92400e',
  GOLDEN: '#d97706',
};

export function getMakatonSymbolPictogram(wordUpper: string): string {
  const w = (wordUpper || '').trim().toUpperCase();
  const s = 'stroke="#0f172a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"';

  // 1. Colours (accessible crayon + colour swatch badge)
  if (COLOUR_SWATCHES[w]) {
    const hex = COLOUR_SWATCHES[w];
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="11" fill="${hex}" stroke="#0f172a" stroke-width="2.2"/><path d="M12 24 L23 13 L25 15 L14 26 L11 26 Z" fill="#ffffff" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  }

  // 2. Food & Drink
  if (w === 'EAT' || w === 'FOOD' || w === 'HUNGRY') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="19" r="9.5" ${s}/><circle cx="18" cy="19" r="5" ${s}/><line x1="5" y1="10" x2="5" y2="27" ${s}/><line x1="31" y1="10" x2="31" y2="27" ${s}/></svg>`;
  }
  if (w === 'APPLE') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M18 12 C13 10 8 14 9 21 C10 27 14 30 18 28 C22 30 26 27 27 21 C28 14 23 10 18 12 Z" ${s}/><path d="M18 12 Q19 7 23 6" ${s}/><path d="M18 11 Q15 7 12 8" ${s}/></svg>`;
  }
  if (w === 'BREAD' || w === 'BISCUIT') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M7 18 C7 11 12 9 18 9 C24 9 29 11 29 18 L27 28 L9 28 Z" ${s}/><circle cx="14" cy="18" r="1.1" fill="#0f172a"/><circle cx="21" cy="17" r="1.1" fill="#0f172a"/><circle cx="18" cy="23" r="1.1" fill="#0f172a"/></svg>`;
  }
  if (w === 'CAKE') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="8" y="17" width="20" height="12" rx="2" ${s}/><path d="M8 22 Q13 25 18 22 Q23 25 28 22" ${s}/><line x1="18" y1="11" x2="18" y2="17" ${s}/><path d="M18 6 Q20 9 18 11 Q16 9 18 6 Z" fill="#0f172a"/></svg>`;
  }
  if (w === 'MILK') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M12 13 L15 8 L21 8 L24 13 L24 29 L12 29 Z" ${s}/><line x1="12" y1="16" x2="24" y2="16" ${s}/></svg>`;
  }
  if (w === 'DRINK' || w === 'WATER' || w === 'WASH') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M10 9 L26 9 L23 29 L13 29 Z" ${s}/><path d="M12 16 Q18 19 24 16" ${s}/></svg>`;
  }

  // 3. Animals
  if (w === 'DOG') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><ellipse cx="18" cy="19" rx="8.5" ry="7.5" ${s}/><path d="M10 15 L6 22 L10 21" ${s}/><path d="M26 15 L30 22 L26 21" ${s}/><circle cx="15" cy="17" r="1.2" fill="#0f172a"/><circle cx="21" cy="17" r="1.2" fill="#0f172a"/><ellipse cx="18" cy="21" rx="2" ry="1.4" fill="#0f172a"/></svg>`;
  }
  if (w === 'CAT') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M10 16 L10 8 L15 13 L21 13 L26 8 L26 16 C27 23 23 27 18 27 C13 27 9 23 10 16 Z" ${s}/><circle cx="15" cy="18" r="1.2" fill="#0f172a"/><circle cx="21" cy="18" r="1.2" fill="#0f172a"/><line x1="5" y1="20" x2="11" y2="21" ${s}/><line x1="25" y1="21" x2="31" y2="20" ${s}/></svg>`;
  }
  if (w === 'BIRD' || w === 'DUCK') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="22" cy="13" r="5" ${s}/><path d="M27 12 L32 14 L27 16" ${s}/><path d="M19 17 C13 17 8 20 8 24 C8 27 14 28 20 27 C24 26 25 22 23 18" ${s}/><circle cx="23" cy="12" r="1" fill="#0f172a"/></svg>`;
  }
  if (w === 'FISH') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M10 18 Q18 9 29 18 Q18 27 10 18 Z" ${s}/><path d="M10 18 L5 12 L5 24 Z" ${s}/><circle cx="23" cy="17" r="1.3" fill="#0f172a"/></svg>`;
  }
  if (w === 'FROG') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="13" cy="13" r="3" ${s}/><circle cx="23" cy="13" r="3" ${s}/><ellipse cx="18" cy="21" rx="10" ry="7" ${s}/><path d="M13 22 Q18 26 23 22" ${s}/></svg>`;
  }
  if (w === 'HORSE' || w === 'COW' || w === 'SHEEP' || w === 'PIG') {
    if (w === 'SHEEP') {
      return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M11 22 C8 22 7 17 10 15 C9 11 14 9 18 11 C22 9 27 11 26 15 C29 17 28 22 25 22 Z" ${s}/><line x1="13" y1="22" x2="13" y2="29" ${s}/><line x1="23" y1="22" x2="23" y2="29" ${s}/></svg>`;
    }
    if (w === 'PIG') {
      return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="19" r="9.5" ${s}/><ellipse cx="18" cy="21" rx="4" ry="2.8" ${s}/><circle cx="16.5" cy="21" r="0.9" fill="#0f172a"/><circle cx="19.5" cy="21" r="0.9" fill="#0f172a"/><circle cx="14.5" cy="15.5" r="1.1" fill="#0f172a"/><circle cx="21.5" cy="15.5" r="1.1" fill="#0f172a"/></svg>`;
    }
    return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="10" y="13" width="16" height="12" rx="4" ${s}/><path d="M10 15 L6 10 M26 15 L30 10" ${s}/><circle cx="15" cy="18" r="1.2" fill="#0f172a"/><circle cx="21" cy="18" r="1.2" fill="#0f172a"/><line x1="14" y1="25" x2="14" y2="30" ${s}/><line x1="22" y1="25" x2="22" y2="30" ${s}/></svg>`;
  }

  // 4. Body Parts
  if (w === 'EYE' || w === 'LOOK') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M5 18 Q18 8 31 18 Q18 28 5 18 Z" ${s}/><circle cx="18" cy="18" r="3.6" fill="#0f172a"/></svg>`;
  }
  if (w === 'EAR' || w === 'LISTEN' || w === 'LOUD' || w === 'QUIET') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M14 13 C14 8 24 8 24 15 C24 20 19 21 19 25 C19 28 15 29 13 27" ${s}/><path d="M17 15 C17 13 21 13 21 16 C21 18 18 19 17 21" ${s}/></svg>`;
  }
  if (w === 'NOSE') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M18 8 L14 23 C14 26 22 26 22 23 L19 14" ${s}/></svg>`;
  }
  if (w === 'MOUTH') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M7 18 Q18 11 29 18 Q18 26 7 18 Z" ${s}/><line x1="9" y1="18" x2="27" y2="18" ${s}/></svg>`;
  }
  if (w === 'HEAD') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="16" r="8.5" ${s}/><path d="M12 29 C12 25 24 25 24 29" ${s}/></svg>`;
  }
  if (w === 'FOOT' || w === 'SHOE' || w === 'WALK' || w === 'RUN' || w === 'JUMP') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M11 10 L11 24 L27 24 C29 24 29 28 26 28 L9 28 L9 10 Z" ${s}/></svg>`;
  }

  // 5. Feelings, Health & Needs
  if (w === 'HAPPY' || w === 'GOOD' || w === 'YES' || w === 'CORRECT' || w === 'EXCITED') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="12" ${s}/><circle cx="13.5" cy="15" r="1.3" fill="#0f172a"/><circle cx="22.5" cy="15" r="1.3" fill="#0f172a"/><path d="M12.5 21 Q18 26 23.5 21" ${s}/></svg>`;
  }
  if (w === 'SAD' || w === 'NO' || w === 'WRONG' || w === 'SORRY') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="12" ${s}/><circle cx="13.5" cy="15" r="1.3" fill="#0f172a"/><circle cx="22.5" cy="15" r="1.3" fill="#0f172a"/><path d="M13 24 Q18 19.5 23 24" ${s}/></svg>`;
  }
  if (w === 'ANGRY') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="12" ${s}/><line x1="11" y1="12" x2="16" y2="15" ${s}/><line x1="25" y1="12" x2="20" y2="15" ${s}/><circle cx="13.5" cy="17" r="1.2" fill="#0f172a"/><circle cx="22.5" cy="17" r="1.2" fill="#0f172a"/><path d="M13 24 Q18 20 23 24" ${s}/></svg>`;
  }
  if (w === 'SCARED') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="12" ${s}/><circle cx="13.5" cy="14.5" r="1.5" fill="#0f172a"/><circle cx="22.5" cy="14.5" r="1.5" fill="#0f172a"/><ellipse cx="18" cy="23" rx="3" ry="4" ${s}/></svg>`;
  }
  if (w === 'TIRED' || w === 'BED') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M5 24 L31 24 M5 16 L5 28 M31 20 L31 28" ${s}/><rect x="8" y="18" width="7" height="4" rx="1.5" ${s}/><path d="M21 10 L27 10 L21 16 L27 16" ${s}/></svg>`;
  }
  if (w === 'HURT' || w === 'SICK') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="7" y="12" width="22" height="12" rx="6" transform="rotate(-30 18 18)" ${s}/><line x1="18" y1="13" x2="18" y2="23" ${s}/><line x1="13" y1="18" x2="23" y2="18" ${s}/></svg>`;
  }
  if (w === 'TOILET') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="10" y="7" width="16" height="8" rx="1.5" ${s}/><path d="M10 15 L26 15 C26 22 23 25 18 25 C13 25 10 22 10 15 Z" ${s}/><line x1="13" y1="29" x2="23" y2="29" ${s}/><line x1="18" y1="25" x2="18" y2="29" ${s}/></svg>`;
  }

  // 6. Clothes, Home Furniture, Toys & Transport
  if (w === 'COAT') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M13 8 L7 13 L9 24 L13 23 L13 29 L23 29 L23 23 L27 24 L29 13 L23 8 Q18 12 13 8 Z" ${s}/><line x1="18" y1="11" x2="18" y2="29" ${s}/></svg>`;
  }
  if (w === 'HAT') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M11 22 C11 13 25 13 25 22" ${s}/><line x1="5" y1="22" x2="31" y2="22" ${s}/></svg>`;
  }
  if (w === 'CHAIR' || w === 'SIT') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M11 8 L11 29 M11 20 L25 20 L25 29" ${s}/></svg>`;
  }
  if (w === 'TABLE') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><line x1="6" y1="15" x2="30" y2="15" ${s}/><line x1="10" y1="15" x2="10" y2="28" ${s}/><line x1="26" y1="15" x2="26" y2="28" ${s}/></svg>`;
  }
  if (w === 'CAR' || w === 'BUS') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="6" y="15" width="24" height="10" rx="2.5" ${s}/><path d="M10 15 L13 10 L23 10 L26 15" ${s}/><circle cx="12" cy="26" r="2.5" fill="#0f172a"/><circle cx="24" cy="26" r="2.5" fill="#0f172a"/></svg>`;
  }
  if (w === 'BALL' || w === 'TOY' || w === 'PLAY') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="11" ${s}/><path d="M9 12 Q18 18 9 24 M27 12 Q18 18 27 24" ${s}/></svg>`;
  }
  if (w === 'MUSIC') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M15 24 L15 10 L27 8 L27 22" ${s}/><circle cx="12.5" cy="24.5" r="2.8" fill="#0f172a"/><circle cx="24.5" cy="22.5" r="2.8" fill="#0f172a"/></svg>`;
  }

  // 7. People & Family
  if (w === 'MUM' || w === 'DAD' || w === 'FAMILY' || w === 'BABY' || w === 'BOY' || w === 'GIRL' || w === 'TEACHER' || w === 'PUPIL' || w === 'FRIEND') {
    if (w === 'FAMILY') {
      return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="11" cy="12" r="3" ${s}/><path d="M6 26 C6 20 16 20 16 26" ${s}/><circle cx="25" cy="12" r="3" ${s}/><path d="M20 26 C20 20 30 20 30 26" ${s}/><circle cx="18" cy="17" r="2.4" ${s}/><path d="M14 27 C14 23 22 23 22 27" ${s}/></svg>`;
    }
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="12" r="4.5" ${s}/><path d="M9 28 C9 20 27 20 27 28" ${s}/></svg>`;
  }

  // 8. Books, Literacy & Buildings
  if (w === 'BOOK' || w === 'READ' || w === 'WRITE' || w === 'BIBLE' || w === 'LEARN') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M6 10 Q12 8 18 11 Q24 8 30 10 L30 27 Q24 25 18 28 Q12 25 6 27 Z" ${s}/><line x1="18" y1="11" x2="18" y2="28" ${s}/></svg>`;
  }
  if (w === 'SCHOOL' || w === 'HOME' || w === 'HOUSE' || w === 'CHURCH' || w === 'TABERNACLE') {
    const cross = (w === 'CHURCH' || w === 'TABERNACLE') ? `<line x1="18" y1="3" x2="18" y2="9" ${s}/><line x1="15" y1="5.5" x2="21" y2="5.5" ${s}/>` : '';
    return `<svg viewBox="0 0 36 36" width="32" height="32">${cross}<path d="M6 17 L18 8 L30 17" ${s}/><path d="M9 16 L9 29 L27 29 L27 16" ${s}/><rect x="15" y="21" width="6" height="8" ${s}/></svg>`;
  }

  // 9. Faith & Reverence
  if (w === 'JESUS' || w === 'GOD' || w === 'PRAY' || w === 'CROSS' || w === 'HOLY' || w === 'CHALICE' || w === 'EUCHARIST' || w === 'CONSECRATE' || w === 'INCENSE' || w === 'GENUFLECT') {
    if (w === 'CHALICE' || w === 'EUCHARIST' || w === 'CONSECRATE') {
      return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="9" r="4.5" ${s}/><path d="M11 16 Q18 26 25 16 Z" ${s}/><line x1="18" y1="22" x2="18" y2="30" ${s}/><line x1="12" y1="30" x2="24" y2="30" ${s}/></svg>`;
    }
    return `<svg viewBox="0 0 36 36" width="32" height="32"><line x1="18" y1="6" x2="18" y2="30" ${s}/><line x1="9" y1="14" x2="27" y2="14" ${s}/></svg>`;
  }
  if (w === 'LOVE' || w === 'LIKE' || w === 'PLEASE' || w === 'THANK YOU' || w === 'PEACE' || w === 'HEART' || w === 'SHARE') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M18 29 C18 29 7 21 7 13.5 C7 9.5 10.5 7 14 7 C16.2 7 18 8.6 18 10.2 C18 8.6 19.8 7 22 7 C25.5 7 29 9.5 29 13.5 C29 21 18 29 18 29 Z" ${s}/></svg>`;
  }

  // 10. Nature, Plants & Weather
  if (w === 'TREE' || w === 'PLANT' || w === 'LEAF') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="14" r="8" ${s}/><line x1="18" y1="22" x2="18" y2="30" ${s}/><line x1="13" y1="30" x2="23" y2="30" ${s}/></svg>`;
  }
  if (w === 'FLOWER') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="14" r="3" fill="#0f172a"/><circle cx="18" cy="8.5" r="2.8" ${s}/><circle cx="23.2" cy="12" r="2.8" ${s}/><circle cx="21.2" cy="18" r="2.8" ${s}/><circle cx="14.8" cy="18" r="2.8" ${s}/><circle cx="12.8" cy="12" r="2.8" ${s}/><line x1="18" y1="20" x2="18" y2="30" ${s}/></svg>`;
  }
  if (w === 'SUN' || w === 'LIGHT' || w === 'DAY' || w === 'MORNING' || w === 'ENERGY' || w === 'HEAT') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="6.5" ${s}/><line x1="18" y1="5" x2="18" y2="8.5" ${s}/><line x1="18" y1="27.5" x2="18" y2="31" ${s}/><line x1="5" y1="18" x2="8.5" y2="18" ${s}/><line x1="27.5" y1="18" x2="31" y2="18" ${s}/><line x1="9" y1="9" x2="11.5" y2="11.5" ${s}/><line x1="24.5" y1="24.5" x2="27" y2="27" ${s}/></svg>`;
  }
  if (w === 'MOON' || w === 'NIGHT') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M23 9 C16 9 11 14 11 20 C11 26 16 29 22 28 C17 26 16 21 17 16 C18 12 20 10 23 9 Z" ${s}/></svg>`;
  }
  if (w === 'STAR') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><polygon points="18,6 21.5,14 30,14.8 23.5,20.5 25.5,29 18,24.5 10.5,29 12.5,20.5 6,14.8 14.5,14" ${s}/></svg>`;
  }
  if (w === 'RAIN' || w === 'CLOUD' || w === 'SNOW' || w === 'COLD' || w === 'WIND') {
    if (w === 'WIND') {
      return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M6 14 L23 14 C27 14 27 9 23 9" ${s}/><path d="M6 20 L27 20 C30 20 30 25 27 25" ${s}/></svg>`;
    }
    const drops = w === 'RAIN' ? `<line x1="13" y1="24" x2="11" y2="29" ${s}/><line x1="19" y1="24" x2="17" y2="29" ${s}/><line x1="25" y1="24" x2="23" y2="29" ${s}/>` : (w === 'SNOW' || w === 'COLD') ? `<circle cx="13" cy="26" r="1.4" fill="#0f172a"/><circle cx="19" cy="28" r="1.4" fill="#0f172a"/><circle cx="25" cy="26" r="1.4" fill="#0f172a"/>` : '';
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M11 21 C8 21 6 18.5 7 15.5 C7.5 13 10 11.5 12.5 12 C14 8.5 21 8.5 23 12.5 C26.5 12.5 29 15 28.5 18 C28.2 20 26.5 21 24.5 21 Z" ${s}/>${drops}</svg>`;
  }

  // 11. Time & Directions & Actions
  if (w === 'TIME' || w === 'NOW' || w === 'TODAY' || w === 'TOMORROW' || w === 'YESTERDAY' || w === 'AFTERNOON') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="11" ${s}/><line x1="18" y1="18" x2="18" y2="11" ${s}/><line x1="18" y1="18" x2="23" y2="20" ${s}/></svg>`;
  }
  if (w === 'GO' || w === 'COME' || w === 'FAST' || w === 'SLOW' || w === 'START' || w === 'UP' || w === 'OUT' || w === 'INTO' || w === 'OPEN' || w === 'CLOSE' || w === 'TURN' || w === 'GIVE' || w === 'TAKE') {
    const dir = w === 'UP' ? 'M18 28 L18 8 M11 15 L18 8 L25 15' : w === 'COME' ? 'M28 18 L8 18 M15 11 L8 18 L15 25' : 'M8 18 L28 18 M21 11 L28 18 L21 25';
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="${dir}" ${s}/></svg>`;
  }
  if (w === 'BIG' || w === 'SMALL') {
    return w === 'BIG'
      ? `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="6" y="6" width="24" height="24" rx="3" ${s}/></svg>`
      : `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="13" y="13" width="10" height="10" rx="2" ${s}/></svg>`;
  }

  // 12. STEM & Maths & Questions
  if (w === 'SCIENCE' || w === 'CHEMISTRY' || w === 'BIOLOGY' || w === 'PHYSICS' || w === 'ATOM' || w === 'PLANET' || w === 'EARTH' || w === 'ORBIT' || w === 'GRAVITY' || w === 'FORCE' || w === 'PRESSURE' || w === 'CURRENT' || w === 'VOLTAGE' || w === 'RESISTANCE' || w === 'VELOCITY' || w === 'ACCELERATION' || w === 'PENDULUM') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="3" fill="#0f172a"/><ellipse cx="18" cy="18" rx="13" ry="5.5" transform="rotate(28 18 18)" ${s}/><ellipse cx="18" cy="18" rx="13" ry="5.5" transform="rotate(-28 18 18)" ${s}/></svg>`;
  }
  if (w === 'MATHS' || w === 'EQUAL' || w === 'NUMBER' || w === 'FRACTION' || w === 'SLOPE' || w === 'MORE' || w === 'AGAIN' || w === 'ALL') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><line x1="8" y1="13" x2="18" y2="13" ${s}/><line x1="13" y1="8" x2="13" y2="18" ${s}/><line x1="19" y1="21" x2="29" y2="21" ${s}/><line x1="19" y1="26" x2="29" y2="26" ${s}/></svg>`;
  }
  if (w === 'WHAT' || w === 'WHERE' || w === 'WHO' || w === 'WHEN' || w === 'HOW' || w === 'QUESTION') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M13 12.5 C13 9 23 9 23 14 C23 17.5 18 18 18 22" ${s}/><circle cx="18" cy="27.5" r="1.6" fill="#0f172a"/></svg>`;
  }
  if (w === 'STOP' || w === 'WAIT' || w === 'HELLO' || w === 'GOODBYE' || w === 'HELP' || w === 'HAND' || w === 'FINISH' || w === 'STAND' || w === 'WANT' || w === 'NEED' || w === 'MAKE' || w === 'PURE' || w === 'DIRTY') {
    return `<svg viewBox="0 0 36 36" width="32" height="32"><path d="M13 18 L13 9 M17 17 L17 7 M21 17 L21 8 M25 19 L25 11 M10 19 L10 14 C10 25 13 29 19 29 C24 29 26 25 26 19" ${s}/></svg>`;
  }

  return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="7" y="7" width="22" height="22" rx="5" ${s}/><circle cx="18" cy="15" r="3.5" ${s}/><path d="M12 24 Q18 20 24 24" ${s}/></svg>`;
}
