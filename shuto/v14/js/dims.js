// dims.js — JRD.DIM: 일본 실제 치수(미터). 새로 만들거나 고치는 물체는 여기 숫자를 쓴다. 설명·출처·점검 결과는 docs/DIMS.md.
JRD.DIM = {
  // 도로
  lane: { rural: 3.0, city: 3.25, express: 3.5, villageRoad: 4.5 /* 중앙선 없는 마을길 전체 폭 4~5 */ },
  line: { w: 0.15, dash: 5, gap: 5, expDash: 8, expGap: 12, stopW: 0.45, zebraW: 0.45, zebraGap: 0.45, crossW: 4.0 },
  shoulder: 0.5, curbH: 0.15, sidewalkW: 2.5, tactileW: 0.3,
  roadText: { tomareW: 1.6, tomareL: 5.0, numW: 1.8, numL: 4.5, arrowW: 1.2, arrowL: 5.0, diaW: 1.5, diaL: 5.0 },
  guardrail: { top: 0.8, beamH: 0.35, postGap: 4.0, postD: 0.14 }, pipeFence: { h: 0.8 }, delineator: { h: 1.0 },
  // 전봇대·신호·표지
  pole: { h: 11.0, rBase: 0.17, rTop: 0.10, gap: 35, armHV: 10.4, armLV: 8.6, cable: 6.0, trafoY: 7.8, trafoD: 0.5, trafoH: 0.8, lampY: 5.5 },
  signal: { lensD: 0.30, boxW: 1.25, boxH: 0.45, boxD: 0.25, bottom: 5.0, poleD: 0.25, poleH: 6.2, arm: 5.0, pedW: 0.37, pedH: 0.72, pedBottom: 2.6 },
  sign: { discD: 0.6, stopSide: 0.8, warnSide: 0.6, bottom: 1.9, bottomSidewalk: 2.5, postD: 0.06, guideW: 3.0, guideH: 1.5, guideBottom: 5.0 },
  mirror: { d: 0.8, center: 2.7, postD: 0.076, postH: 3.2 },
  vend: { w: 1.0, h: 1.83, d: 0.72 }, postbox: { w: 0.5, h: 1.2, d: 0.45 }, busStop: { h: 2.5, discD: 0.48 }, bench: { h: 0.42 },
  torii: { h: 4.6, clearW: 3.2, postD: 0.34 }, stoneLantern: { h: 2.0 }, jizo: { h: 0.75 }, person: 1.65,
  aircon: { w: 0.78, h: 0.55, d: 0.29 }, gasCyl: { h: 1.25, d: 0.37 }, blockWall: { h: 1.4, t: 0.14 }, hedge: { h: 1.5 },
  // 집·건물
  house: { floorH: 2.85, base: 0.45, eave1: 3.1, eave2: 5.9, ridge2: 7.9, ridge1: 5.0, pitch: 0.47 /* 4.5~5촌 */, overhang: 0.7, w: 9.0, d: 7.3, doorH: 2.05, doorW: 0.9, winSill: 0.9, winH: 1.1, sweepH: 2.0, sweepW: 1.7 },
  farmhouse: { w: 14, d: 8.5, eave: 3.2, ridge: 6.5 }, kura: { w: 4.2, d: 6.0, eave: 4.6, ridge: 6.2 }, vinylHouse: { w: 5.5, h: 3.2, l: 30 }, paddy: { w: 30, l: 100, ridgeH: 0.3 },
  city: { floor1: 4.0, floor: 3.3, winH: 1.4, frontage: 8, shopFrontage: 5, fasciaH: 1.0, awningY: 2.7, bladeW: 0.8, bladeBottom: 3.0, bladeOut: 1.0, lanternD: 0.4, lanternH: 0.55, arcadeY: 8 },
  conv: { w: 16, d: 12, h: 4.0, fasciaH: 1.0, glassH: 2.6, poleSignY: 7 }, gasStand: { canopyY: 5.0, canopyT: 0.9, canopyW: 12, canopyL: 18 },
  express: { wallH: 1.05, soundWall: 4.0, lampH: 11, lampGap: 38, pierGap: 35, deckY: 10, girderH: 2.2 },
  rail: { gauge: 1.067, catenaryPole: 7.0, wireY: 5.2, crossingH: 4.6, barY: 0.95, platformH: 1.1, carL: 20, carW: 2.95, carH: 4.0 },
  // 나무
  tree: { cedar: 24, cherry: 8, cherryCrown: 8, persimmon: 5, bamboo: 12, street: 10 },
  // 차 (길이, 폭, 높이, 축거, 바퀴 반지름)
  car: { hatch: [3.99, 1.695, 1.50, 2.53, 0.30], kei: [3.395, 1.475, 1.64, 2.46, 0.27], keitruck: [3.395, 1.475, 1.78, 1.90, 0.27], sedan: [4.63, 1.75, 1.45, 2.70, 0.32], van: [4.695, 1.695, 1.98, 2.57, 0.32], bus: [10.5, 2.5, 3.0, 5.3, 0.48] }
};
