// Orchestration for the two-stage derivation: a discrete CMT par row (one date) → dense
// par curve (stage 1) → spot + forward (stage 2). This is the interface the surface builder
// and tool call; the curve-type selector chooses which output feeds the mesh.

import { densifyLinear, type FitMethod, type ParPoint } from './interpolate';
import { bootstrap, localSlope, type DerivedCurves } from './bootstrap';

export type CurveType = 'par' | 'spot' | 'forward';

export interface DeriveInput {
	/** Maturities in MONTHS aligned to `rates` (snapshot convention). */
	maturitiesMonths: number[];
	/** Par yields (%) for one date; null/NaN entries are treated as missing. */
	rates: (number | null)[];
	/** Stage-1 fitting method. Only 'linear' is implemented in this slice. */
	method?: FitMethod;
	/** Cap the long end (years); defaults to the longest available maturity. */
	maxYears?: number;
}

export interface DerivedDate extends DerivedCurves {
	/** Local maturity slope of the *selected* curve; negative = inverted. */
	slope: number[];
}

/** Derive par/spot/forward for a single date's discrete par row. */
export function deriveDate(input: DeriveInput, curveType: CurveType = 'spot'): DerivedDate {
	const { maturitiesMonths, rates, method = 'linear', maxYears } = input;

	const points: ParPoint[] = [];
	for (let i = 0; i < maturitiesMonths.length; i++) {
		const r = rates[i];
		if (r != null && Number.isFinite(r)) points.push({ years: maturitiesMonths[i] / 12, rate: r });
	}

	// Stage 1 (only linear wired in this slice; spline/NS land in tasks 3.3/3.4).
	if (method !== 'linear') {
		throw new Error(`fit method "${method}" not implemented yet (slice builds linear first)`);
	}
	const dense = densifyLinear(points, maxYears);

	// Stage 2.
	const derived = bootstrap(dense);

	const selected =
		curveType === 'par' ? derived.par : curveType === 'forward' ? derived.forward : derived.spot;
	const slope = localSlope(derived.tenors, selected);

	return { ...derived, slope };
}
