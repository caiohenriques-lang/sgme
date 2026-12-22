export interface DeclutterInputItem {
  id: string;
  sortKey: string;
  x: number; // projected pixel X (e.g. map.latLngToLayerPoint)
  y: number; // projected pixel Y (e.g. map.latLngToLayerPoint)
  label: string;
  width: number;
  height: number;
}

export interface DeclutterPositionedItem {
  id: string;
  originX: number;
  originY: number;
  offsetX: number;
  offsetY: number;
  isDisplaced: boolean;
  clusterSize: number;
}

export interface DeclutterOptions {
  /** Margin (px) added around each badge bounding box for collision checks. */
  gapX?: number;
  gapY?: number;
  /** Minimum center-to-center distance (px) below which two badges are grouped together. */
  proximityThreshold?: number;
  /** Maximum distance (px) from a group's anchor to prevent long-chain merging along corridors. */
  maxClusterRadius?: number;
  /** Visual scale factor (1 for MapView, 1.5 for 1920x1080 PDF map capture). */
  scale?: number;
  /** Number of gentle repulsion iterations to clear residual overlaps. */
  resolveOverlapsIterations?: number;
}

const DEFAULT_BADGE_HEIGHT = 24;

/**
 * Minimum Leaflet zoom level required to activate visual declutter / spiderfy.
 * Below this zoom, badges remain at their exact original coordinates (offsets = 0),
 * overlap is allowed, and no leader lines or anchor dots are rendered.
 * At or above zoom 16 on the real BH dataset (650 records), declutter clears all
 * residual overlaps cleanly without long leader webs.
 */
export const DECLUTTER_MIN_ZOOM = 16;

/**
 * Estimates rendered pill badge width/height in pixels matching MapView CSS:
 * height: 24px, padding: 0 8px, border: 2px, font-size: 10px, font-weight: 800, letter-spacing: 0.2px.
 * Pass scale = 1.5 for mapExport PDF badges (height: 36px, padding: 0 14px, border: 3px, font-size: 15px).
 */
export function estimateBadgeSize(label: string, scale = 1): { width: number; height: number } {
  const clean = (label || 'EQUIP').trim();
  let textWidth = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === 'I' || ch === '1' || ch === 'i' || ch === 'l') {
      textWidth += 4.2;
    } else if (ch === '+') {
      textWidth += 5.8;
    } else if (ch === 'W' || ch === 'M') {
      textWidth += 8.6;
    } else if (ch === ' ') {
      textWidth += 3.5;
    } else {
      textWidth += 6.7;
    }
  }
  const letterSpacing = Math.max(0, clean.length - 1) * 0.2;
  const rawWidth = Math.max(40, Math.ceil(textWidth + letterSpacing + 20)); // 16px padding + 4px border
  return {
    width: Math.round(rawWidth * scale),
    height: Math.round(DEFAULT_BADGE_HEIGHT * scale),
  };
}

function boxesOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  gapX: number,
  gapY: number
): boolean {
  return (
    Math.abs(ax - bx) < (aw + bw) / 2 + gapX &&
    Math.abs(ay - by) < (ah + bh) / 2 + gapY
  );
}

function computeClusterTargets(
  members: DeclutterInputItem[],
  gapX: number,
  gapY: number,
  scale: number
): { x: number; y: number }[] {
  const n = members.length;
  if (n <= 1) {
    return members.map((m) => ({ x: m.x, y: m.y }));
  }

  // Average true origin acts as the stable anchor center for this colliding group
  let cx = 0;
  let cy = 0;
  let maxW = 0;
  let maxH = 0;
  for (const m of members) {
    cx += m.x;
    cy += m.y;
    if (m.width > maxW) maxW = m.width;
    if (m.height > maxH) maxH = m.height;
  }
  cx /= n;
  cy /= n;

  const targets: { x: number; y: number }[] = new Array(n);

  if (n === 2) {
    // Place on opposite horizontal sides with enough clearance for the two actual badge widths.
    const pairDist = (members[0].width + members[1].width) / 2 + gapX + 2 * scale;
    const halfDist = Math.max(26 * scale, pairDist / 2);
    // Keep slightly compact vertically while clearly separated horizontally
    targets[0] = { x: cx - halfDist, y: cy };
    targets[1] = { x: cx + halfDist, y: cy };
    return targets;
  }

  if (n === 3) {
    // ~120° triangle starting at top (-90°): top, bottom-right, bottom-left.
    const bottomPairDist = (members[1].width + members[2].width) / 2 + gapX + 2 * scale;
    const rx = Math.max(34 * scale, bottomPairDist / (2 * Math.cos(Math.PI / 6)));
    const ry = Math.max(26 * scale, (maxH + gapY) * 1.08);
    const startAngle = -Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const angle = startAngle + (i * 2 * Math.PI) / 3;
      targets[i] = {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    }
    return targets;
  }

  if (n === 4) {
    // ~90° diamond rotated 45° (top-right, bottom-right, bottom-left, top-left)
    // so horizontal pairs and vertical pairs both clear cleanly.
    const rx = Math.max(36 * scale, ((maxW + gapX) / 2) / Math.cos(Math.PI / 4) + 2 * scale);
    const ry = Math.max(26 * scale, ((maxH + gapY) / 2) / Math.sin(Math.PI / 4) + 2 * scale);
    const startAngle = -Math.PI / 4;
    for (let i = 0; i < 4; i++) {
      const angle = startAngle + (i * 2 * Math.PI) / 4;
      targets[i] = {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    }
    return targets;
  }

  // 5+ items: deterministic concentric rings (inner ring up to 6, outer rings grow smoothly)
  let placed = 0;
  let ringIndex = 0;
  while (placed < n) {
    const remaining = n - placed;
    const ringCapacity = ringIndex === 0 ? 6 : 6 + ringIndex * 4;
    const countInRing = Math.min(remaining, ringCapacity);

    // Base elliptical radius scaled to badge dimensions so neighbors on the ring clear each other
    const baseRx = Math.max(
      40 * scale,
      ((countInRing * (maxW * 0.58 + gapX)) / (2 * Math.PI)) + 16 * scale
    );
    const baseRy = Math.max(
      34 * scale,
      ((countInRing * (maxH + gapY)) / (2 * Math.PI)) + 14 * scale
    );
    const rx = baseRx + ringIndex * (maxW * 0.45 + 14 * scale);
    const ry = baseRy + ringIndex * (maxH + 10 * scale);
    const startAngle = -Math.PI / 2 + (ringIndex % 2 === 1 ? Math.PI / countInRing : 0);

    for (let i = 0; i < countInRing; i++) {
      const angle = startAngle + (i * 2 * Math.PI) / countInRing;
      targets[placed + i] = {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    }

    placed += countInRing;
    ringIndex += 1;
  }

  return targets;
}

/**
 * Computes deterministic, non-overlapping visual pixel offsets for map badges
 * based strictly on their projected screen coordinates (never modifying lat/lng).
 */
export function computeDeclutterLayout(
  items: DeclutterInputItem[],
  options: DeclutterOptions = {}
): Map<string, DeclutterPositionedItem> {
  const scale = options.scale ?? 1;
  const gapX = (options.gapX ?? 4) * scale;
  const gapY = (options.gapY ?? 4) * scale;
  const proximityThreshold = (options.proximityThreshold ?? 38) * scale;
  const maxClusterRadius = (options.maxClusterRadius ?? 72) * scale;
  const resolveIterations = options.resolveOverlapsIterations ?? 12;

  const result = new Map<string, DeclutterPositionedItem>();
  if (items.length === 0) return result;

  // Sort deterministically by stable sortKey (e.g. natural CÓDIGO + id)
  const sorted = [...items].sort((a, b) => {
    const cmp = a.sortKey.localeCompare(b.sortKey, 'pt-BR', { numeric: true, sensitivity: 'base' });
    return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
  });

  // Compute max badge span so spatial hash ±1 cell never misses a wide overlapping neighbor
  let globalMaxW = 40 * scale;
  let globalMaxH = DEFAULT_BADGE_HEIGHT * scale;
  for (const it of sorted) {
    if (it.width > globalMaxW) globalMaxW = it.width;
    if (it.height > globalMaxH) globalMaxH = it.height;
  }

  // Spatial hash for fast neighborhood lookup
  const cellSize = Math.max(96 * scale, proximityThreshold * 2.5, globalMaxW + gapX);
  const grid = new Map<string, number[]>();
  const getCellKey = (cx: number, cy: number) => `${cx},${cy}`;

  for (let i = 0; i < sorted.length; i++) {
    const cx = Math.floor(sorted[i].x / cellSize);
    const cy = Math.floor(sorted[i].y / cellSize);
    const key = getCellKey(cx, cy);
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  }

  // Deterministic bounded greedy clustering: prevents city-wide chaining along corridors
  const assigned = new Uint8Array(sorted.length);
  const clusters: DeclutterInputItem[][] = [];

  for (let i = 0; i < sorted.length; i++) {
    if (assigned[i]) continue;
    assigned[i] = 1;
    const seed = sorted[i];
    const cluster: DeclutterInputItem[] = [seed];

    const minCx = Math.floor((seed.x - maxClusterRadius) / cellSize);
    const maxCx = Math.floor((seed.x + maxClusterRadius) / cellSize);
    const minCy = Math.floor((seed.y - maxClusterRadius) / cellSize);
    const maxCy = Math.floor((seed.y + maxClusterRadius) / cellSize);

    for (let gx = minCx; gx <= maxCx; gx++) {
      for (let gy = minCy; gy <= maxCy; gy++) {
        const bucket = grid.get(getCellKey(gx, gy));
        if (!bucket) continue;
        for (const j of bucket) {
          if (assigned[j]) continue;
          const candidate = sorted[j];
          const distToSeed = Math.hypot(candidate.x - seed.x, candidate.y - seed.y);
          if (distToSeed > maxClusterRadius) continue;

          // Must collide visually (AABB overlap with gap or within center proximity threshold)
          const overlaps =
            distToSeed < proximityThreshold ||
            boxesOverlap(
              seed.x,
              seed.y,
              seed.width,
              seed.height,
              candidate.x,
              candidate.y,
              candidate.width,
              candidate.height,
              gapX,
              gapY
            );

          if (overlaps) {
            assigned[j] = 1;
            cluster.push(candidate);
          }
        }
      }
    }

    // Re-sort cluster members deterministically so slot angles are stable
    cluster.sort((a, b) => {
      const cmp = a.sortKey.localeCompare(b.sortKey, 'pt-BR', { numeric: true, sensitivity: 'base' });
      return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
    });
    clusters.push(cluster);
  }

  // Initial target placement per cluster
  const placedPositions: {
    item: DeclutterInputItem;
    tx: number;
    ty: number;
    clusterSize: number;
  }[] = [];

  for (const cluster of clusters) {
    const targets = computeClusterTargets(cluster, gapX, gapY, scale);
    for (let k = 0; k < cluster.length; k++) {
      placedPositions.push({
        item: cluster[k],
        tx: targets[k].x,
        ty: targets[k].y,
        clusterSize: cluster.length,
      });
    }
  }

  // Lightweight repulsion post-pass to resolve any remaining cross-cluster overlaps
  const maxDrift = 140 * scale;
  const postCellSize = Math.max(globalMaxW + gapX + 4 * scale, globalMaxH + gapY + 4 * scale);
  for (let iter = 0; iter < resolveIterations; iter++) {
    let anyMoved = false;
    const postGrid = new Map<string, number[]>();

    for (let i = 0; i < placedPositions.length; i++) {
      const p = placedPositions[i];
      const key = getCellKey(Math.floor(p.tx / postCellSize), Math.floor(p.ty / postCellSize));
      const bucket = postGrid.get(key);
      if (bucket) bucket.push(i);
      else postGrid.set(key, [i]);
    }

    for (let i = 0; i < placedPositions.length; i++) {
      const a = placedPositions[i];
      const cx = Math.floor(a.tx / postCellSize);
      const cy = Math.floor(a.ty / postCellSize);

      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          const bucket = postGrid.get(getCellKey(gx, gy));
          if (!bucket) continue;
          for (const j of bucket) {
            if (j <= i) continue;
            const b = placedPositions[j];
            const dx = b.tx - a.tx;
            const dy = b.ty - a.ty;
            const minW = (a.item.width + b.item.width) / 2 + gapX;
            const minH = (a.item.height + b.item.height) / 2 + gapY;
            const ox = minW - Math.abs(dx);
            const oy = minH - Math.abs(dy);

            if (ox > 0 && oy > 0) {
              anyMoved = true;
              // Push primarily along the axis requiring less displacement to stay near the real spot
              let pushX = 0;
              let pushY = 0;
              if (oy <= ox) {
                const sign = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
                pushY = (oy / 2 + 0.5) * sign;
              } else {
                const sign = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
                pushX = (ox / 2 + 0.5) * sign;
              }

              a.tx -= pushX;
              a.ty -= pushY;
              b.tx += pushX;
              b.ty += pushY;
            }
          }
        }
      }
    }

    // Clamp drift so no badge ever wanders far from its real geographic origin
    for (let i = 0; i < placedPositions.length; i++) {
      const p = placedPositions[i];
      const offX = p.tx - p.item.x;
      const offY = p.ty - p.item.y;
      const dist = Math.hypot(offX, offY);
      if (dist > maxDrift) {
        const ratio = maxDrift / dist;
        p.tx = p.item.x + offX * ratio;
        p.ty = p.item.y + offY * ratio;
      }
    }

    if (!anyMoved) break;
  }

  for (const p of placedPositions) {
    const rawOffsetX = p.tx - p.item.x;
    const rawOffsetY = p.ty - p.item.y;
    const dist = Math.hypot(rawOffsetX, rawOffsetY);
    const isDisplaced = dist >= 1.5;

    result.set(p.item.id, {
      id: p.item.id,
      originX: p.item.x,
      originY: p.item.y,
      offsetX: isDisplaced ? Math.round(rawOffsetX) : 0,
      offsetY: isDisplaced ? Math.round(rawOffsetY) : 0,
      isDisplaced,
      clusterSize: p.clusterSize,
    });
  }

  return result;
}

/**
 * Generates clear, clean SVG leader line markup (1.8px slate-600, high readability, no arrow)
 * and a distinct real-location anchor dot (~6.4px solid slate-900 with white border and subtle halo)
 * anchored at the exact true geographic point (0,0) leading to (offsetX, offsetY).
 */
export function buildLeaderLineSvgHtml(offsetX: number, offsetY: number, scale = 1): string {
  const pad = Math.ceil(9 * scale);
  const minX = Math.min(0, offsetX) - pad;
  const minY = Math.min(0, offsetY) - pad;
  const maxX = Math.max(0, offsetX) + pad;
  const maxY = Math.max(0, offsetY) + pad;
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);

  const lineWidth = Number((1.8 * scale).toFixed(1));
  const lineHaloWidth = Number((3.2 * scale).toFixed(1));
  const anchorRadius = Number((3.2 * scale).toFixed(1));
  const anchorBorderWidth = Number((1.5 * scale).toFixed(1));
  const anchorHaloRadius = Number((5.5 * scale).toFixed(1));

  return `
    <svg
      width="${width}"
      height="${height}"
      viewBox="${minX} ${minY} ${width} ${height}"
      style="position: absolute; left: ${minX}px; top: ${minY}px; pointer-events: none; overflow: visible;"
    >
      <line
        x1="0"
        y1="0"
        x2="${offsetX}"
        y2="${offsetY}"
        stroke="#ffffff"
        stroke-opacity="0.6"
        stroke-width="${lineHaloWidth}"
        stroke-linecap="round"
      />
      <line
        x1="0"
        y1="0"
        x2="${offsetX}"
        y2="${offsetY}"
        stroke="#475569"
        stroke-opacity="0.84"
        stroke-width="${lineWidth}"
        stroke-linecap="round"
      />
      <circle
        cx="0"
        cy="0"
        r="${anchorHaloRadius}"
        fill="#0f172a"
        fill-opacity="0.16"
      />
      <circle
        cx="0"
        cy="0"
        r="${anchorRadius}"
        fill="#0f172a"
        stroke="#ffffff"
        stroke-width="${anchorBorderWidth}"
      />
    </svg>
  `;
}
