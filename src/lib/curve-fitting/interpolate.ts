// Stage 1 — interpolate the discrete CMT par yields across maturities into a DENSE par
// curve on exact 0.5-year nodes, which stage 2 (bootstrap) requires. This file holds the
// linear method; cubic-spline and Nelson-Siegel are added in later slices (tasks 3.3/3.4).
//
// Short-end handling: CMT publishes 1/2/3/4-month points below the first 0.5y node. The
// bootstrap needs a clean 0.5y grid, so we start the dense curve at 0.5y and DROP sub-6mo
// points from the node set (they can still inform the 0.5y value via interpolation).

import type { DenseParCurve } from './bootstrap';

export type FitMethod = 'linear' | 'spline' | 'nelson-siegel';

/** A discrete observation: maturity in years + par yield (%). Nulls are dropped upstream. */
export interface ParPoint {
	years: number;
	rate: number;
}

/** Build the 0.5y node grid from 0.5 up to and including `maxYears`. */
export function nodeGrid(maxYears: number): number[] {
	const nodes: number[] = [];
	for (let t = 0.5; t <= maxYears + 1e-9; t += 0.5) nodes.push(Math.round(t * 2) / 2);
	return nodes;
}

/**
 * Linear interpolation of discrete par points onto the 0.5y node grid. Points must be
 * sorted ascending by maturity. Extrapolation beyond the known range clamps to the nearest
 * endpoint (flat), matching the rough behavior we already use for the walking-skeleton.
 */
export function densifyLinear(points: ParPoint[], maxYears?: number): DenseParCurve {
	const pts = points.filter((p) => Number.isFinite(p.rate)).sort((a, b) => a.years - b.years);
	if (pts.length === 0) return { tenors: [], par: [] };

	const top = maxYears ?? pts[pts.length - 1].years;
	const tenors = nodeGrid(top);
	const par = tenors.map((t) => interpAt(pts, t));
	return { tenors, par };
}

/** Linear value at maturity `t` across sorted points, clamping outside the known range. */
function interpAt(pts: ParPoint[], t: number): number {
	if (t <= pts[0].years) return pts[0].rate;
	const last = pts[pts.length - 1];
	if (t >= last.years) return last.rate;
	for (let i = 1; i < pts.length; i++) {
		if (t <= pts[i].years) {
			const a = pts[i - 1];
			const b = pts[i];
			const w = (t - a.years) / (b.years - a.years);
			return a.rate + w * (b.rate - a.rate);
		}
	}
	return last.rate;
}
