import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSEMBLED_SLICE_GAP,
  EXPLODED_SLICE_GAP,
  STEAK_INTERVALS,
  computeSteakOffsetX,
  getSteakThicknessMm,
  getSteakWorldCenterX,
  sampleContourPoint,
  sampleFishSection,
} from './anatomy';
import {
  STEAK_CATALOG,
  computeSteakPivotTransform,
  formatInr,
  formatWeight,
  summarizeCart,
} from './steaks';

test('fish is partitioned into exactly 10 contiguous head-to-tail cross-section steaks', () => {
  assert.equal(STEAK_INTERVALS.length, 10);
  assert.equal(STEAK_CATALOG.length, 10);

  assert.equal(STEAK_INTERVALS[0].uStart, 0);
  assert.equal(STEAK_INTERVALS[9].uEnd, 1);

  for (let i = 0; i < STEAK_INTERVALS.length; i++) {
    const curr = STEAK_INTERVALS[i];
    assert.equal(curr.index, i);
    assert.equal(curr.number, i + 1);
    assert.ok(curr.uEnd > curr.uStart, `steak ${curr.number} must have positive thickness`);
    if (i > 0) {
      assert.equal(curr.uStart, STEAK_INTERVALS[i - 1].uEnd, `steak ${curr.number} must connect seamlessly`);
    }
  }

  // Head has cut face on right only; tail has cut face on left only; middle 8 steaks have both cut faces
  assert.equal(STEAK_INTERVALS[0].hasLeftCutFace, false);
  assert.equal(STEAK_INTERVALS[0].hasRightCutFace, true);
  assert.equal(STEAK_INTERVALS[9].hasLeftCutFace, true);
  assert.equal(STEAK_INTERVALS[9].hasRightCutFace, false);
  for (let i = 1; i <= 8; i++) {
    assert.equal(STEAK_INTERVALS[i].hasLeftCutFace, true);
    assert.equal(STEAK_INTERVALS[i].hasRightCutFace, true);
  }
});

test('anatomical profile is streamlined with head on left, thickest prime loin in middle, and tapered tail on right', () => {
  const snout = sampleFishSection(0.01);
  const primeLoin = sampleFishSection(0.38);
  const peduncle = sampleFishSection(0.95);

  assert.ok(snout.x < primeLoin.x && primeLoin.x < peduncle.x, 'head must be on left (-X) and tail on right (+X)');
  assert.ok(primeLoin.halfHeight > snout.halfHeight * 3, 'prime loin must be substantially taller than snout');
  assert.ok(primeLoin.halfHeight > peduncle.halfHeight * 4, 'prime loin must taper sharply toward tail peduncle');
  assert.ok(primeLoin.halfWidth > 0.45 && primeLoin.halfWidth < primeLoin.halfHeight, 'cross-section must be oval (taller than wide)');

  // Verify contour symmetry in Z and vertical extent in Y
  const dorsal = sampleContourPoint(0.4, 0);
  const frontFlank = sampleContourPoint(0.4, Math.PI / 2);
  const ventral = sampleContourPoint(0.4, Math.PI);
  const backFlank = sampleContourPoint(0.4, (3 * Math.PI) / 2);

  assert.ok(dorsal.y > ventral.y);
  assert.ok(Math.abs(frontFlank.z + backFlank.z) < 1e-6, 'left/right flanks must be symmetric');
  assert.ok(frontFlank.z > 0.45);
});

test('assembled mode has subtle gaps and exploded mode strictly widens gaps along horizontal X axis', () => {
  assert.ok(ASSEMBLED_SLICE_GAP > 0, 'assembled mode must preserve small visible gaps');
  assert.ok(EXPLODED_SLICE_GAP > ASSEMBLED_SLICE_GAP * 5, 'exploded mode must clearly separate steaks');

  for (let i = 0; i < 9; i++) {
    const assembledStep = getSteakWorldCenterX(i + 1, 0) - getSteakWorldCenterX(i, 0);
    const explodedStep = getSteakWorldCenterX(i + 1, 1) - getSteakWorldCenterX(i, 1);

    assert.ok(assembledStep > 0, 'steaks must stay ordered left-to-right in assembled view');
    assert.ok(explodedStep > assembledStep + 0.25, 'exploded spacing must exceed assembled spacing');
  }

  // Offsets remain monotonic
  assert.ok(computeSteakOffsetX(0, 1) < computeSteakOffsetX(9, 1));
  assert.ok(getSteakThicknessMm(3) >= 55 && getSteakThicknessMm(3) <= 95);
});

test('cart summary accurately computes total weight, price, and full-fish detection', () => {
  const empty = summarizeCart([]);
  assert.equal(empty.itemCount, 0);
  assert.equal(empty.totalPriceInr, 0);
  assert.equal(empty.isFullFish, false);

  const pair = summarizeCart(['steak-4', 'steak-5', 'steak-4']); // deduplicated
  assert.equal(pair.itemCount, 2);
  assert.equal(pair.totalWeightGrams, 825);
  assert.equal(pair.totalPriceInr, 1120);
  assert.equal(pair.isFullFish, false);

  const all = summarizeCart(STEAK_CATALOG.map((s) => s.id));
  assert.equal(all.itemCount, 10);
  assert.equal(all.isFullFish, true);
  assert.equal(all.totalWeightGrams, 3280);
  assert.equal(formatWeight(all.totalWeightGrams), '3.28 kg');
  assert.equal(formatWeight(415), '415 g');
  assert.equal(formatInr(all.totalPriceInr), '₹4,050');
});

test('computeSteakPivotTransform keeps steak anatomical center stationary when rotating independently', () => {
  const baseCenterX = -2.4;
  const offsetX = 0.6;
  const liftY = 0.28;
  const forwardZ = 0.55;
  const angle = Math.PI / 3; // 60 degrees

  const t = computeSteakPivotTransform({
    baseCenterX,
    offsetX,
    liftY,
    forwardZ,
    rotationYRad: angle,
  });

  // Transform the vertex at local (baseCenterX, 0, 0) using Three.js Y-rotation + translation:
  // worldX = localX * cos(ry) + localZ * sin(ry) + t.x
  // worldZ = -localX * sin(ry) + localZ * cos(ry) + t.z
  const worldCenterX = baseCenterX * Math.cos(t.rotationY) + t.x;
  const worldCenterZ = -baseCenterX * Math.sin(t.rotationY) + t.z;

  assert.ok(Math.abs(worldCenterX - (baseCenterX + offsetX)) < 1e-9);
  assert.ok(Math.abs(worldCenterZ - forwardZ) < 1e-9);
  assert.equal(t.y, liftY);
});

import { getSpeciesBoundingMetrics, sampleSpeciesSection } from './FishSpeciesConfig';
import { listRegisteredSpecies, resolveSpeciesAsset } from './FishAssetRegistry';
import {
  STEAK_CAMERA_VIEW_LABELS,
  getCompleteFishCameraPose,
  getSteakInspectionCameraPose,
} from './cameraPresets';
import {
  computePieceThicknessMm,
  computeSteakSelectionSummary,
  generateCalibratedFishPieces,
} from '../shared/pricing';

test('every marketplace fish species has distinct anatomical 3D proportions (never identical models)', () => {
  const registered = listRegisteredSpecies();
  assert.ok(registered.includes('kingfish'));
  assert.ok(registered.includes('seer'));
  assert.ok(registered.includes('tuna'));
  assert.ok(registered.includes('pomfret'));
  assert.ok(registered.includes('mackerel'));
  assert.ok(registered.includes('sardine'));
  assert.ok(registered.includes('lady_fish'));
  assert.ok(registered.includes('rohu'));
  assert.ok(registered.includes('prawns'));

  const kingfish = getSpeciesBoundingMetrics('kingfish');
  const tuna = getSpeciesBoundingMetrics('tuna');
  const pomfret = getSpeciesBoundingMetrics('pomfret');
  const sardine = getSpeciesBoundingMetrics('sardine');
  const ladyFish = getSpeciesBoundingMetrics('lady_fish');

  // Pomfret must be dramatically taller and laterally thinner (diamond disc) than Kingfish & Tuna
  assert.ok(pomfret.maxHeight > kingfish.maxHeight * 1.6, 'Pomfret must have tall diamond height');
  assert.ok(pomfret.maxWidth < tuna.maxWidth * 0.65, 'Pomfret must be laterally compressed compared to Tuna');
  assert.ok(pomfret.heightToWidthRatio > 3.5, 'Pomfret height/width aspect must reflect compressed disc');

  // Tuna must have the thickest body girth
  assert.ok(tuna.maxWidth > kingfish.maxWidth * 1.25, 'Yellowfin Tuna must have wider torpedo girth than Kingfish');

  // Sardine & Lady Fish must be slender compared to Kingfish
  assert.ok(sardine.maxHeight < kingfish.maxHeight * 0.8, 'Sardine must be slender');
  assert.ok(ladyFish.maxHeight < kingfish.maxHeight * 0.7, 'Lady Fish must be slender and elongated');

  // Verify mid-body cross-section sampling returns valid finite coordinates
  const midPomfret = sampleSpeciesSection('pomfret', 0.46);
  assert.ok(midPomfret.yTop > 1.7 && midPomfret.yBottom < -1.7);
});

test('FishAssetRegistry resolves registered species and never misrepresents unknown species', () => {
  const pomfret = resolveSpeciesAsset('pomfret');
  assert.equal(pomfret.isSupported, true);
  assert.equal(pomfret.modelType, 'procedural_steak_mesh');

  const prawns = resolveSpeciesAsset('prawns');
  assert.equal(prawns.isSupported, true);
  assert.equal(prawns.modelType, 'procedural_portion_mesh');

  const unknown = resolveSpeciesAsset('arctic_narwhal_custom');
  assert.equal(unknown.isSupported, false);
  assert.equal(unknown.modelType, 'unsupported_fallback');
  assert.equal(unknown.config, null);
  assert.ok(unknown.fallbackMessage.includes('without substituting'));
});

test('all 8 individual steak inspection camera views produce distinct valid poses', () => {
  assert.equal(STEAK_CAMERA_VIEW_LABELS.length, 8);
  const poses = STEAK_CAMERA_VIEW_LABELS.map((item) => ({
    id: item.id,
    pose: getSteakInspectionCameraPose({ view: item.id, boundingRadius: 1.1, aspect: 1.5 }),
  }));

  const front = poses.find((p) => p.id === 'front')!.pose;
  const back = poses.find((p) => p.id === 'back')!.pose;
  const left = poses.find((p) => p.id === 'left')!.pose;
  const right = poses.find((p) => p.id === 'right')!.pose;
  const top = poses.find((p) => p.id === 'top')!.pose;
  const bottom = poses.find((p) => p.id === 'bottom')!.pose;
  const orbit360 = poses.find((p) => p.id === 'orbit360')!.pose;

  assert.ok(front.position[0] < -2.5 && back.position[0] > 2.5, 'Front and Back must face opposite cut faces');
  assert.ok(left.position[2] > 2.5 && right.position[2] < -2.5, 'Left and Right must face opposite skin flanks');
  assert.ok(top.position[1] > 2.5 && bottom.position[1] < -2.5, 'Top and Bottom must face dorsal/ventral sides');
  assert.equal(orbit360.autoOrbit, true, '360 view must activate turntable auto-orbit');

  // Complete fish camera poses scale cleanly across species
  const kfPose = getCompleteFishCameraPose({ view: 'front', species: 'kingfish', explosionAmount: 0.5 });
  const pmPose = getCompleteFishCameraPose({ view: 'front', species: 'pomfret', explosionAmount: 0.5 });
  assert.ok(pmPose.position[2] > kfPose.position[2] * 1.15, 'Tall Pomfret camera must frame taller silhouette cleanly');
});

test('multi-steak selection summary formats section codes and computes calibrated totals and thickness', () => {
  const pieces = generateCalibratedFishPieces({
    listingId: 'test-pomfret',
    species: 'pomfret',
    cutMode: 'curry_cut',
    lengthCm: 28,
    girthCm: 22,
    confirmedWeightKg: 3.0,
    pricePerKg: 1100,
  });

  assert.equal(pieces.length, 10);
  const picked = [pieces[7], pieces[2], pieces[4]]; // intentionally unsorted: #8, #3, #5
  const summary = computeSteakSelectionSummary(picked);
  assert.equal(summary.count, 3);
  assert.equal(summary.formattedSections, '03, 05, 08');
  assert.equal(
    summary.totalGrams,
    picked.reduce((s, p) => s + p.estimatedWeightGrams, 0),
  );
  assert.equal(
    summary.totalPriceInr,
    picked.reduce((s, p) => s + p.priceInr, 0),
  );
  assert.ok(computePieceThicknessMm(0.335, 0.42, 98) >= 75);
});

import { sampleSpeciesSurfaceNormal } from './FishSpeciesConfig';
import { computeDynamicPieceOffsetX } from './buildFishModel';

test('monotone PCHIP snout splines prevent overshoot and whole-fish view assembles with zero seam gap', () => {
  const speciesList = ['kingfish', 'seer', 'tuna', 'pomfret', 'mackerel', 'sardine', 'lady_fish', 'rohu'] as const;
  for (const sp of speciesList) {
    const tip = sampleSpeciesSection(sp, 0.005);
    const snout = sampleSpeciesSection(sp, 0.03);
    const cheek = sampleSpeciesSection(sp, 0.12);
    const loin = sampleSpeciesSection(sp, 0.4);

    assert.ok(tip.ry < snout.ry, `${sp} snout must taper smoothly without trumpet overshoot at tip`);
    assert.ok(snout.ry < cheek.ry && cheek.ry < loin.ry, `${sp} must widen monotonically from snout to mid-body`);

    // Continuous whole-fish analytical surface normal must be unit length across slice boundary
    const n = sampleSpeciesSurfaceNormal(sp, 0.35, Math.PI / 2);
    const len = Math.hypot(n.nx, n.ny, n.nz);
    assert.ok(Math.abs(len - 1) < 1e-4, `${sp} analytical normal must be unit length`);
    assert.ok(n.nz > 0.7, `${sp} flank normal must point cleanly outward along +Z`);
  }

  // Whole Fish View (explosionAmount = 0) locks all steaks seamlessly together (zero gap)
  for (let i = 0; i < 10; i++) {
    assert.equal(computeDynamicPieceOffsetX(i, 10, 0, 'curry_cut'), 0);
  }
  assert.ok(computeDynamicPieceOffsetX(9, 10, 0.8, 'curry_cut') > computeDynamicPieceOffsetX(0, 10, 0.8, 'curry_cut'));
});


