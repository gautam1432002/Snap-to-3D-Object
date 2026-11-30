import { ContourPoint, svgMarkupToDataUri } from '../utils/sampleTemplates';

export type BackStyle = 'mirror' | 'solid';
export type DepthPreset = 'slim' | 'auto' | 'deep';
export type VisionToolMode = 'auto' | 'wand' | 'keep' | 'erase';

export interface VisionExportPayload {
  trimmedBase64: string;
  mirroredBase64: string;
  solidBackBase64: string;
  contourNorm: ContourPoint[];
  edgeColorHex: string;
  paletteSwatches: string[];
  guessedHeightCm: number;
  guessedDepthCm: number;
  suggestStand: boolean;
  perimeterMm: number;
  aspectRatio?: number;
}

export function normalizeContourPoints(
  points: Array<ContourPoint | [number, number]> | undefined | null
): ContourPoint[] {
  if (!Array.isArray(points)) return [];
  return points
    .map((pt) => {
      if (Array.isArray(pt) && pt.length >= 2) {
        return { x: Number(pt[0]) || 0, y: Number(pt[1]) || 0 };
      }
      const obj = pt as ContourPoint;
      return { x: Number(obj?.x) || 0, y: Number(obj?.y) || 0 };
    })
    .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y));
}

export function computePerimeterMm(
  contour: ContourPoint[],
  heightCm: number,
  aspectRatio: number = 0.85
): number {
  const pts =
    contour && contour.length >= 3
      ? contour
      : [
          { x: 0.1, y: 0.1 },
          { x: 0.9, y: 0.1 },
          { x: 0.9, y: 0.9 },
          { x: 0.1, y: 0.9 },
        ];
  const objH = Math.max(80, heightCm * 10);
  const clampedAspect = Math.max(0.35, Math.min(2.5, aspectRatio || 0.85));
  const objW = objH * clampedAspect;
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    total += Math.hypot((b.x - a.x) * objW, (b.y - a.y) * objH);
  }
  return Math.max(120, Math.round(total));
}

export function buildSolidSilhouetteSvg(
  contour: ContourPoint[],
  fillHex: string
): string {
  const pts =
    contour && contour.length >= 3
      ? contour
      : [
          { x: 0.12, y: 0.1 },
          { x: 0.88, y: 0.1 },
          { x: 0.88, y: 0.9 },
          { x: 0.12, y: 0.9 },
        ];
  const polyPoints = pts
    .map((p) => `${(p.x * 420).toFixed(1)},${(p.y * 420).toFixed(1)}`)
    .join(' ');
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(fillHex || '') ? fillHex : '#2ec4b6';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420"><polygon points="${polyPoints}" fill="${safeHex}" stroke="${safeHex}" stroke-width="10" stroke-linejoin="round"/></svg>`;
}

export function buildSampleSolidBackUri(
  contour: ContourPoint[],
  fillHex: string
): string {
  return svgMarkupToDataUri(buildSolidSilhouetteSvg(contour, fillHex));
}

export function buildPaletteFromSeed(primaryHex: string): string[] {
  const clean = /^#[0-9a-fA-F]{6}$/.test(primaryHex || '')
    ? primaryHex.toLowerCase()
    : '#2ec4b6';
  const defaults = [clean, '#3b78f0', '#f97316', '#10b981', '#0f2238'];
  const unique: string[] = [];
  for (const c of defaults) {
    if (!unique.includes(c)) unique.push(c);
  }
  while (unique.length < 5) {
    unique.push('#64748b');
  }
  return unique.slice(0, 5);
}
