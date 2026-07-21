// Pure finance core — the two-stage par → spot → forward derivation. NO Threlte, NO DOM,
// NO $lib imports: this module is verifiable headless in Node before it ever touches the mesh.
//
// Conventions (see openspec curve-fitting spec + design.md):
//   • All rates are PERCENT at the boundary (5.48 = 5.48%); we convert to decimals internally.
//   • Treasury CMT par yields are bond-equivalent semiannual-coupon yields → semiannual
//     compounding. A par bond trades at 100, so its annual coupon rate == its par yield.
//   • Nodes are exact 0.5-year steps starting at 0.5y (a documented day-count simplification,
//     not full actual/actual). Sub-6-month CMT points (1/2/3/4 Mo) are dropped before
//     bootstrapping because the recursion needs a clean 0.5y grid.

export interface DenseParCurve {
	/** Node maturities in YEARS, ascending, on exact 0.5y steps starting at 0.5. */
	tenors: number[];
	/** Par yield (%) at each tenor. */
	par: number[];
}

export interface DerivedCurves {
	/** Node maturities in years (0.5, 1.0, 1.5, …). */
	tenors: number[];
	/** Stage-1 par yields (%), echoed for the "par" render mode. */
	par: number[];
	/** Bootstrapped zero-coupon spot rates (%), semiannually compounded. */
	spot: number[];
	/**
	 * Implied 6-month forward rates (%). `forward[i]` is the rate for the period
	 * tenors[i] → tenors[i] + 0.5, so it is defined for i in [0, n-2]; the final
	 * element repeats the last computable forward so array lengths stay aligned.
	 */
	forward: number[];
	/** Discount factors D(t_i) — the raw bootstrap output, kept for repricing/tests. */
	discount: number[];
}

const EPS = 1e-12;

/**
 * Stage 2 — bootstrap the spot (zero) curve from a dense par curve and derive forwards.
 *
 * Recursion (decimals): with coupon-per-period c_i/2 and node index n (0-based, so the
 * number of semiannual periods is n+1):
 *   D(t_0) = 1 / (1 + c_0/2)
 *   D(t_n) = [1 − (c_n/2)·Σ_{i<n} D(t_i)] / (1 + c_n/2)
 *   spot z_n    = 2·( D(t_n)^(−1/(n+1)) − 1 )
 *   forward f_n = 2·( D(t_n)/D(t_{n+1}) − 1 )
 */
export function bootstrap(curve: DenseParCurve): DerivedCurves {
	const { tenors, par } = curve;
	const n = tenors.length;
	if (n === 0) {
		return { tenors: [], par: [], spot: [], forward: [], discount: [] };
	}

	const discount = new Array<number>(n);
	const spot = new Array<number>(n);
	let sumD = 0; // running Σ_{i<k} D(t_i)

	for (let k = 0; k < n; k++) {
		const c = par[k] / 100; // annual coupon rate in decimals
		const cp = c / 2; // coupon per semiannual period
		const D = (1 - cp * sumD) / (1 + cp);
		discount[k] = D;
		sumD += D;

		const periods = k + 1; // tenors[k] / 0.5
		spot[k] = 2 * (Math.pow(D, -1 / periods) - 1) * 100;
	}

	// Implied 6-month forwards between adjacent spot nodes.
	const forward = new Array<number>(n);
	for (let k = 0; k < n - 1; k++) {
		forward[k] = 2 * (discount[k] / discount[k + 1] - 1) * 100;
	}
	// Keep lengths aligned: the last node has no node beyond it, so repeat the prior forward.
	forward[n - 1] = n >= 2 ? forward[n - 2] : spot[n - 1];

	return { tenors: tenors.slice(), par: par.slice(), spot, forward, discount };
}

/**
 * Canonical repricing of the par bond at node i from discount factors — written from the
 * cashflow definition, independent of the bootstrap recursion, so it can validate it.
 * A correct bootstrap makes every par bond reprice to exactly 1.0 (i.e., 100).
 */
export function repriceParBond(i: number, par: number[], discount: number[]): number {
	const cp = par[i] / 100 / 2;
	let price = 0;
	for (let k = 0; k <= i; k++) price += cp * discount[k];
	price += discount[i]; // principal redemption at maturity
	return price;
}

/**
 * Local maturity-axis slope at each node (Δpar per year), for the inversion signifier.
 * Negative slope = short-end rate above long-end rate = inverted. Uses centered
 * differences on the interior, one-sided at the ends.
 */
export function localSlope(tenors: number[], rates: number[]): number[] {
	const n = rates.length;
	const slope = new Array<number>(n);
	for (let i = 0; i < n; i++) {
		if (i === 0) {
			slope[i] = n > 1 ? (rates[1] - rates[0]) / (tenors[1] - tenors[0] + EPS) : 0;
		} else if (i === n - 1) {
			slope[i] = (rates[i] - rates[i - 1]) / (tenors[i] - tenors[i - 1] + EPS);
		} else {
			slope[i] = (rates[i + 1] - rates[i - 1]) / (tenors[i + 1] - tenors[i - 1] + EPS);
		}
	}
	return slope;
}
