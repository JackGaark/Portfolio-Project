// §1 motion walking-skeleton: build a THREE.BufferGeometry ribbon from the bundled
// par-yield snapshot. Deliberately crude — NO bootstrapping, NO fit method, just the
// raw par grid mapped to a surface with a monochrome blue level ramp via vertex colors.
// The point of §1 is to de-risk the scroll-camera motion, not the finance math (§3).

import {
	BufferGeometry,
	BufferAttribute,
	Color,
	MeshStandardMaterial,
	DoubleSide,
	type Vector3Tuple
} from 'three';
import snapshot from '$lib/data/surface-snapshot.json';

export interface SurfaceSnapshot {
	source: string;
	generatedFrom: string;
	note: string;
	maturities: number[]; // months, shortest → longest
	maturityLabels: string[];
	dates: string[]; // ISO, oldest → newest
	grid: number[][]; // grid[dateIndex][maturityIndex] = par rate (%)
}

export const data = snapshot as SurfaceSnapshot;

// Ribbon dimensions in world units.
export const WIDTH = 8; // maturity axis (x)
export const DEPTH = 60; // time axis (z) — long ribbon to fly along
export const HEIGHT_SCALE = 0.7; // rate (%) → world y

// z spans -DEPTH/2 (oldest, 2000) → +DEPTH/2 (newest, 2025).
export const Z_START = -DEPTH / 2;
export const Z_END = DEPTH / 2;

const COLOR_LOW = new Color('#eaf2fb'); // light blue — low rate
const COLOR_HIGH = new Color('#0b2545'); // navy — high rate

/** Map a normalized rate 0..1 to the blue level ramp. */
function rampColor(t: number, out: Color): Color {
	return out.copy(COLOR_LOW).lerp(COLOR_HIGH, t);
}

export interface BuiltSurface {
	geometry: BufferGeometry;
	rateMin: number;
	rateMax: number;
	nDates: number;
	nMat: number;
}

export function buildSurface(): BuiltSurface {
	const { grid, maturities } = data;
	const nDates = grid.length;
	const nMat = maturities.length;

	// Global rate range for the level ramp.
	let rateMin = Infinity;
	let rateMax = -Infinity;
	for (let d = 0; d < nDates; d++) {
		for (let m = 0; m < nMat; m++) {
			const v = grid[d][m];
			if (v < rateMin) rateMin = v;
			if (v > rateMax) rateMax = v;
		}
	}
	const rateSpan = rateMax - rateMin || 1;

	const vtxCount = nDates * nMat;
	const positions = new Float32Array(vtxCount * 3);
	const colors = new Float32Array(vtxCount * 3);
	const tmp = new Color();

	for (let d = 0; d < nDates; d++) {
		const z = Z_START + (d / (nDates - 1)) * DEPTH;
		for (let m = 0; m < nMat; m++) {
			const idx = d * nMat + m;
			const x = (m / (nMat - 1)) * WIDTH - WIDTH / 2;
			const rate = grid[d][m];
			const y = rate * HEIGHT_SCALE;
			positions[idx * 3] = x;
			positions[idx * 3 + 1] = y;
			positions[idx * 3 + 2] = z;

			rampColor((rate - rateMin) / rateSpan, tmp);
			colors[idx * 3] = tmp.r;
			colors[idx * 3 + 1] = tmp.g;
			colors[idx * 3 + 2] = tmp.b;
		}
	}

	// Two triangles per cell (quad between adjacent dates × adjacent maturities).
	const cellCount = (nDates - 1) * (nMat - 1);
	const indices = new Uint32Array(cellCount * 6);
	let k = 0;
	for (let d = 0; d < nDates - 1; d++) {
		for (let m = 0; m < nMat - 1; m++) {
			const a = d * nMat + m;
			const b = d * nMat + (m + 1);
			const c = (d + 1) * nMat + m;
			const dd = (d + 1) * nMat + (m + 1);
			indices[k++] = a;
			indices[k++] = c;
			indices[k++] = b;
			indices[k++] = b;
			indices[k++] = c;
			indices[k++] = dd;
		}
	}

	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(positions, 3));
	geometry.setAttribute('color', new BufferAttribute(colors, 3));
	geometry.setIndex(new BufferAttribute(indices, 1));
	geometry.computeVertexNormals();

	return { geometry, rateMin, rateMax, nDates, nMat };
}

export function buildMaterial(): MeshStandardMaterial {
	return new MeshStandardMaterial({
		vertexColors: true,
		side: DoubleSide,
		roughness: 0.85,
		metalness: 0.05,
		flatShading: false
	});
}

/** Approximate ISO date shown for a given scroll progress (for the §1 judge overlay). */
export function dateAtProgress(p: number): string {
	const i = Math.round(p * (data.dates.length - 1));
	return data.dates[Math.min(data.dates.length - 1, Math.max(0, i))];
}

export type { Vector3Tuple };
