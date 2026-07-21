// Correctness battery for the finance core. Per the review guidance, these checks are
// deliberately chosen to NOT re-encode the bootstrap recursion, so they can actually
// discriminate correct output from plausible-but-wrong output:
//
//   1. spot(0.5) == par(0.5) exactly            — 6mo bond is a single cashflow.
//   2. flat par curve c → every spot & fwd == c — analytic identity, independent of method.
//   3. directional: upward par → spot > par at the long end; inverted → spot < par.
//   4. canonical reprice → 100 for every node   — the defining property of a bootstrap,
//      computed from an independently-written cashflow price.
//   5. round-trip: choose a spot curve → derive par via the par-yield formula → bootstrap
//      back → must recover the original spot curve.
//
// Run headless:  node --test src/lib/curve-fitting/bootstrap.test.ts

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootstrap, repriceParBond, localSlope, type DenseParCurve } from './bootstrap.ts';
import { densifyLinear, nodeGrid } from './interpolate.ts';

const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;
const flat = (c: number, n: number): DenseParCurve => ({
	tenors: nodeGrid(n * 0.5),
	par: Array(n).fill(c)
});

test('spot(0.5) equals par(0.5) exactly', () => {
	const { spot, par } = bootstrap({ tenors: [0.5], par: [4.73] });
	assert.ok(near(spot[0], par[0], 1e-9), `spot ${spot[0]} vs par ${par[0]}`);
});

test('flat par curve → flat spot and forward at the same level', () => {
	for (const c of [1, 3.5, 6.8]) {
		const { spot, forward } = bootstrap(flat(c, 20));
		for (let i = 0; i < spot.length; i++) {
			assert.ok(near(spot[i], c, 1e-8), `spot[${i}]=${spot[i]} expected ${c}`);
			assert.ok(near(forward[i], c, 1e-8), `fwd[${i}]=${forward[i]} expected ${c}`);
		}
	}
});

test('upward-sloping par → spot rises above par at the long end', () => {
	// Classic upward curve.
	const par = [2.0, 2.4, 2.8, 3.2, 3.6, 4.0];
	const { spot } = bootstrap({ tenors: nodeGrid(3), par });
	const last = par.length - 1;
	assert.ok(spot[last] > par[last], `spot ${spot[last]} should exceed par ${par[last]}`);
	assert.ok(near(spot[0], par[0], 1e-9)); // short end still pinned
});

test('inverted par → spot falls below par at the long end', () => {
	const par = [5.5, 5.3, 5.1, 4.9, 4.7, 4.5];
	const { spot } = bootstrap({ tenors: nodeGrid(3), par });
	const last = par.length - 1;
	assert.ok(spot[last] < par[last], `spot ${spot[last]} should be below par ${par[last]}`);
});

test('every par bond reprices to exactly 100 from the bootstrapped discount factors', () => {
	const par = [2.0, 2.4, 2.9, 3.1, 3.0, 3.4, 4.1, 4.6];
	const curve = { tenors: nodeGrid(4), par };
	const { discount } = bootstrap(curve);
	for (let i = 0; i < par.length; i++) {
		const p = repriceParBond(i, par, discount);
		assert.ok(near(p, 1, 1e-9), `node ${i} reprices to ${(p * 100).toFixed(6)} not 100`);
	}
});

test('round-trip: spot → par (par-yield formula) → bootstrap → recovers spot', () => {
	// A chosen zero curve, semiannually compounded (%).
	const z = [3.0, 3.3, 3.5, 3.8, 4.0, 4.1, 4.15, 4.2];
	const n = z.length;
	// Discount factors from the spot curve: D_i = (1 + z_i/2/100)^-(i+1).
	const D = z.map((zi, i) => Math.pow(1 + zi / 200, -(i + 1)));
	// Par yield from the standard formula: c_i = 2·(1 − D_i) / Σ_{k≤i} D_k  (as %).
	const par: number[] = [];
	let sum = 0;
	for (let i = 0; i < n; i++) {
		sum += D[i];
		par.push((2 * (1 - D[i])) / sum * 100);
	}
	const { spot } = bootstrap({ tenors: nodeGrid(n * 0.5), par });
	for (let i = 0; i < n; i++) {
		assert.ok(near(spot[i], z[i], 1e-7), `node ${i}: recovered ${spot[i]} vs original ${z[i]}`);
	}
});

test('localSlope flags an inverted region as negative', () => {
	const tenors = [0.5, 1, 1.5, 2];
	const inverted = localSlope(tenors, [5.5, 5.3, 5.1, 4.9]);
	assert.ok(inverted.every((s) => s < 0));
	const upward = localSlope(tenors, [2, 2.5, 3, 3.5]);
	assert.ok(upward.every((s) => s > 0));
});

test('densifyLinear lands on a clean 0.5y grid starting at 0.5 and drops sub-6mo points', () => {
	const points = [
		{ years: 1 / 12, rate: 5.0 }, // 1mo — should be dropped from the node set
		{ years: 0.25, rate: 5.1 }, // 3mo — dropped
		{ years: 0.5, rate: 5.2 },
		{ years: 1, rate: 5.6 },
		{ years: 2, rate: 6.0 }
	];
	const dense = densifyLinear(points, 2);
	assert.deepEqual(dense.tenors, [0.5, 1, 1.5, 2]);
	assert.ok(near(dense.par[0], 5.2, 1e-9)); // 0.5y anchored
	assert.ok(near(dense.par[2], 5.8, 1e-9)); // 1.5y = midpoint of 5.6 and 6.0
});
