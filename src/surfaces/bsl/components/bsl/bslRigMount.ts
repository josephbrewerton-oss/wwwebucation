/**
 * src/components/bsl/bslRigMount.ts
 *
 * One-time persistent SVG node-pool builders for the 60 FPS BSL/Makaton
 * retained scene-graph renderer (zero post-mount innerHTML reparsing).
 */

import type {
  BslDomMutator,
  RetainedBodyNodes,
  RetainedDigitNodes,
  RetainedHandPool,
  RetainedHeadNodes,
} from './bslRigTypes';

export function clearGroup(g: Element): void {
  while (g.firstChild) {
    g.removeChild(g.firstChild);
  }
}

export function createLociPool(
  dom: BslDomMutator,
  doc: Document,
  lociLayer: SVGGElement
): SVGCircleElement[] {
  clearGroup(lociLayer);
  const circles: SVGCircleElement[] = [];
  for (let i = 0; i < 6; i++) {
    const c = dom.createEl(doc, 'circle', { r: '2', fill: '#38bdf8' });
    lociLayer.appendChild(c);
    circles.push(c);
  }
  return circles;
}

export function createBodyPool(
  dom: BslDomMutator,
  doc: Document,
  bodyLayer: SVGGElement
): RetainedBodyNodes {
  clearGroup(bodyLayer);
  const leftSleeve = dom.createEl(doc, 'path', {
    fill: 'url(#bsl-sleeve-grad)',
    stroke: '#0f172a',
    'stroke-width': '1.2',
    'shape-rendering': 'optimizeSpeed',
  });
  const rightSleeve = dom.createEl(doc, 'path', {
    fill: 'url(#bsl-sleeve-grad)',
    stroke: '#0f172a',
    'stroke-width': '1.2',
    'shape-rendering': 'optimizeSpeed',
  });
  const torso = dom.createEl(doc, 'path', {
    fill: 'url(#bsl-shirt-grad)',
    stroke: '#334155',
    'stroke-width': '1.5',
    'shape-rendering': 'optimizeSpeed',
  });
  const clavicleL = dom.createEl(doc, 'path', {
    fill: 'none',
    stroke: 'rgba(255,255,255,0.12)',
    'stroke-width': '1.4',
    'stroke-linecap': 'round',
  });
  const clavicleR = dom.createEl(doc, 'path', {
    fill: 'none',
    stroke: 'rgba(255,255,255,0.12)',
    'stroke-width': '1.4',
    'stroke-linecap': 'round',
  });
  const notch = dom.createEl(doc, 'ellipse', {
    rx: '2.5',
    ry: '1.5',
    fill: 'rgba(0,0,0,0.3)',
  });
  const collar = dom.createEl(doc, 'path', {
    fill: 'none',
    stroke: '#38bdf8',
    'stroke-width': '2',
    'stroke-linecap': 'round',
  });

  bodyLayer.appendChild(leftSleeve);
  bodyLayer.appendChild(rightSleeve);
  bodyLayer.appendChild(torso);
  bodyLayer.appendChild(clavicleL);
  bodyLayer.appendChild(clavicleR);
  bodyLayer.appendChild(notch);
  bodyLayer.appendChild(collar);

  return { leftSleeve, rightSleeve, torso, clavicleL, clavicleR, notch, collar };
}

export function createHeadPool(
  dom: BslDomMutator,
  doc: Document,
  headLayer: SVGGElement
): RetainedHeadNodes {
  clearGroup(headLayer);
  const leftEar = dom.createEl(doc, 'path', { fill: 'url(#bsl-skin-base)', stroke: '#d99564', 'stroke-width': '1' });
  const rightEar = dom.createEl(doc, 'path', { fill: 'url(#bsl-skin-base)', stroke: '#d99564', 'stroke-width': '1' });
  const neck = dom.createEl(doc, 'path', { fill: 'url(#bsl-skin-base)', stroke: '#d99564', 'stroke-width': '1' });
  const scmL = dom.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0.4' });
  const scmR = dom.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0.4' });
  const face = dom.createEl(doc, 'path', {
    fill: 'url(#bsl-skin-base)',
    stroke: '#d99564',
    'stroke-width': '1.4',
    filter: 'url(#bsl-shadow)',
  });
  const hair = dom.createEl(doc, 'path', {
    fill: 'url(#bsl-hair-grad)',
    stroke: '#0f172a',
    'stroke-width': '1.2',
  });
  const raisedCrease = dom.createEl(doc, 'path', {
    stroke: '#cb7c49',
    'stroke-width': '1',
    fill: 'none',
    opacity: '0',
  });
  const furrowL = dom.createEl(doc, 'line', { stroke: '#cb7c49', 'stroke-width': '1.2', opacity: '0' });
  const furrowR = dom.createEl(doc, 'line', { stroke: '#cb7c49', 'stroke-width': '1.2', opacity: '0' });
  const browL = dom.createEl(doc, 'path', {
    stroke: '#2a2523',
    'stroke-width': '2.6',
    'stroke-linecap': 'round',
    'shape-rendering': 'optimizeSpeed',
    fill: 'none',
  });
  const browR = dom.createEl(doc, 'path', {
    stroke: '#2a2523',
    'stroke-width': '2.6',
    'stroke-linecap': 'round',
    'shape-rendering': 'optimizeSpeed',
    fill: 'none',
  });
  const eyeContourL = dom.createEl(doc, 'path', { fill: '#f8fafc', stroke: '#1c1917', 'stroke-width': '1', 'shape-rendering': 'optimizeSpeed' });
  const irisL = dom.createEl(doc, 'circle', { r: '2.8', fill: 'url(#bsl-iris-grad)' });
  const pupilL = dom.createEl(doc, 'circle', { r: '1.4', fill: '#090d16' });
  const catchL = dom.createEl(doc, 'circle', { r: '0.7', fill: '#ffffff' });
  const eyeContourR = dom.createEl(doc, 'path', { fill: '#f8fafc', stroke: '#1c1917', 'stroke-width': '1', 'shape-rendering': 'optimizeSpeed' });
  const irisR = dom.createEl(doc, 'circle', { r: '2.8', fill: 'url(#bsl-iris-grad)' });
  const pupilR = dom.createEl(doc, 'circle', { r: '1.4', fill: '#090d16' });
  const catchR = dom.createEl(doc, 'circle', { r: '0.7', fill: '#ffffff' });
  const lashL = dom.createEl(doc, 'path', { stroke: '#1c1917', 'stroke-width': '1.4', 'shape-rendering': 'optimizeSpeed', fill: 'none' });
  const lashR = dom.createEl(doc, 'path', { stroke: '#1c1917', 'stroke-width': '1.4', 'shape-rendering': 'optimizeSpeed', fill: 'none' });
  const noseBridge = dom.createEl(doc, 'path', {
    fill: 'none',
    stroke: '#d99564',
    'stroke-width': '1.2',
    'stroke-linecap': 'round',
  });
  const nostrilL = dom.createEl(doc, 'circle', { r: '1', fill: '#cb7c49' });
  const nostrilR = dom.createEl(doc, 'circle', { r: '1', fill: '#cb7c49' });

  // Continuous morphing mouth rig (keep cheek glow filter disabled until cheek puff is active)
  const cheekL = dom.createEl(doc, 'circle', { fill: '#f8be93', filter: 'none', display: 'none', opacity: '0' });
  const cheekR = dom.createEl(doc, 'circle', { fill: '#f8be93', filter: 'none', display: 'none', opacity: '0' });
  const lipFill = dom.createEl(doc, 'path', {
    fill: 'url(#bsl-lip-grad)',
    stroke: '#c9564c',
    'stroke-width': '1',
    'shape-rendering': 'optimizeSpeed',
    opacity: '0',
  });
  const mouthCavity = dom.createEl(doc, 'ellipse', {
    fill: '#140a08',
    stroke: '#c9564c',
    'stroke-width': '1',
    opacity: '0',
  });
  const teeth = dom.createEl(doc, 'rect', { fill: '#ffffff', rx: '0.8', opacity: '0' });
  const tongue = dom.createEl(doc, 'ellipse', { fill: '#e07a70', opacity: '0' });
  const upperLip = dom.createEl(doc, 'path', {
    stroke: '#c9564c',
    'stroke-width': '1.8',
    'stroke-linecap': 'round',
    'shape-rendering': 'optimizeSpeed',
    fill: 'none',
  });
  const lowerLip = dom.createEl(doc, 'path', {
    stroke: '#e27c73',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'shape-rendering': 'optimizeSpeed',
    fill: 'none',
  });
  const underLipShadow = dom.createEl(doc, 'path', {
    stroke: '#d99564',
    'stroke-width': '1',
    fill: 'none',
  });
  const dimpleL = dom.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0' });
  const dimpleR = dom.createEl(doc, 'line', { stroke: '#d99564', 'stroke-width': '1', opacity: '0' });

  const orderedHead: Element[] = [
    leftEar, rightEar, neck, scmL, scmR, face, hair,
    raisedCrease, furrowL, furrowR, browL, browR,
    eyeContourL, irisL, pupilL, catchL,
    eyeContourR, irisR, pupilR, catchR,
    lashL, lashR, noseBridge, nostrilL, nostrilR,
    cheekL, cheekR, lipFill, mouthCavity, teeth, tongue,
    upperLip, lowerLip, underLipShadow, dimpleL, dimpleR,
  ];
  for (const node of orderedHead) headLayer.appendChild(node);

  return {
    leftEar, rightEar, neck, scmL, scmR, face, hair,
    raisedCrease, furrowL, furrowR, browL, browR,
    eyeContourL, irisL, pupilL, catchL,
    eyeContourR, irisR, pupilR, catchR,
    lashL, lashR, noseBridge, nostrilL, nostrilR,
    cheekL, cheekR, lipFill, mouthCavity, teeth, tongue,
    upperLip, lowerLip, underLipShadow, dimpleL, dimpleR,
  };
}

export function createHandPool(
  dom: BslDomMutator,
  doc: Document,
  root: SVGGElement,
  handFilterUrl: string
): RetainedHandPool {
  clearGroup(root);
  dom.setAttr(root, 'filter', handFilterUrl);

  const forearm = dom.createEl(doc, 'path', {
    fill: 'url(#bsl-sleeve-grad)',
    stroke: '#1e293b',
    'stroke-width': '1.05',
    'stroke-linejoin': 'round',
    'shape-rendering': 'optimizeSpeed',
  });
  const cuff = dom.createEl(doc, 'line', {
    stroke: '#334155',
    'stroke-linecap': 'round',
    opacity: '0.82',
  });

  const backDigits = dom.createEl(doc, 'g', { 'data-role': 'back-digits' });
  const palmGroup = dom.createEl(doc, 'g', { 'data-role': 'palm' });
  const palmPath = dom.createEl(doc, 'path', {
    'stroke-width': '0.85',
    'stroke-linejoin': 'round',
    'shape-rendering': 'optimizeSpeed',
  });
  const crease1 = dom.createEl(doc, 'path', {
    fill: 'none',
    'stroke-width': '0.7',
    'stroke-linecap': 'round',
    'shape-rendering': 'optimizeSpeed',
    opacity: '0.28',
  });
  const crease2 = dom.createEl(doc, 'path', {
    fill: 'none',
    'stroke-width': '0.7',
    'stroke-linecap': 'round',
    'shape-rendering': 'optimizeSpeed',
    opacity: '0.24',
  });
  palmGroup.appendChild(palmPath);
  palmGroup.appendChild(crease1);
  palmGroup.appendChild(crease2);

  const knuckles: SVGCircleElement[] = [];
  const knOpacities = ['0.32', '0.28', '0.25', '0.22'];
  for (let i = 0; i < 4; i++) {
    const k = dom.createEl(doc, 'circle', {
      fill: '#fff3e6',
      opacity: knOpacities[i],
      display: 'none',
    });
    knuckles.push(k);
    palmGroup.appendChild(k);
  }

  const frontDigits = dom.createEl(doc, 'g', { 'data-role': 'front-digits' });

  const digits: RetainedDigitNodes[] = [];
  for (let i = 0; i < 5; i++) {
    const group = dom.createEl(doc, 'g', { 'data-digit': String(i) });
    const prox = dom.createEl(doc, 'path', { 'stroke-width': '0.72', 'stroke-linejoin': 'round', 'shape-rendering': 'optimizeSpeed' });
    const dist = dom.createEl(doc, 'path', { 'stroke-width': '0.72', 'stroke-linejoin': 'round', 'shape-rendering': 'optimizeSpeed', display: 'none' });
    const joint = dom.createEl(doc, 'circle', { display: 'none' });
    const crease = dom.createEl(doc, 'line', { 'stroke-width': '0.55', 'stroke-linecap': 'round' });
    const nail = dom.createEl(doc, 'ellipse', {
      fill: '#fff7ed',
      'fill-opacity': '0.52',
      'stroke-opacity': '0.26',
      'stroke-width': '0.4',
      display: 'none',
    });
    const pad = dom.createEl(doc, 'circle', {
      fill: '#fff7ed',
      'fill-opacity': '0.34',
      display: 'none',
    });
    const guideOuter = dom.createEl(doc, 'circle', {
      stroke: '#ffffff',
      'stroke-width': '1',
      display: 'none',
    });
    const guideInner = dom.createEl(doc, 'circle', {
      fill: '#ffffff',
      display: 'none',
    });
    group.appendChild(prox);
    group.appendChild(dist);
    group.appendChild(joint);
    group.appendChild(crease);
    group.appendChild(nail);
    group.appendChild(pad);
    group.appendChild(guideOuter);
    group.appendChild(guideInner);
    frontDigits.appendChild(group);
    digits.push({ group, prox, dist, joint, crease, nail, pad, guideOuter, guideInner });
  }

  root.appendChild(forearm);
  root.appendChild(cuff);
  root.appendChild(backDigits);
  root.appendChild(palmGroup);
  root.appendChild(frontDigits);

  return {
    root,
    forearm,
    cuff,
    backDigits,
    palmGroup,
    palmPath,
    crease1,
    crease2,
    knuckles,
    frontDigits,
    digits,
    lastOrderKey: '',
  };
}
