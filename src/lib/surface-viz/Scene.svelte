<script lang="ts">
	// §1 walking-skeleton scene: the rough par-yield ribbon + a camera driven imperatively
	// from viz.scrollProgress along hand-placed eased keyframes. This is the motion spike —
	// the whole point is to feel whether the scroll fly-through reads as cinematic (§1.8 gate).
	import { T, useTask } from '@threlte/core';
	import { PerspectiveCamera, type Vector3Tuple } from 'three';
	import { buildSurface, buildMaterial, Z_START, Z_END } from './geometry';
	import { viz } from '$lib/state/viz.svelte';

	const { geometry } = buildSurface();
	const material = buildMaterial();

	let cam = $state<PerspectiveCamera | undefined>(undefined);

	// Hand-placed camera keyframes: [position, look-at target]. The camera flies from the
	// 2000 end (z = Z_START) down through the ribbon and pulls up at the 2025 end (z = Z_END).
	interface Key {
		pos: Vector3Tuple;
		target: Vector3Tuple;
	}
	const keys: Key[] = [
		{ pos: [0, 10, Z_START - 14], target: [0, 2.5, Z_START + 10] }, // establishing, behind & above 2000
		{ pos: [7, 4.5, Z_START + 16], target: [-2, 2, Z_START + 26] }, // dip toward surface, angled right
		{ pos: [-7, 4, 4], target: [2.5, 2, 12] }, // low pass, swung left of centre
		{ pos: [6, 5, Z_END - 18], target: [-2, 2, Z_END - 8] }, // bank back across for the recent years
		{ pos: [0, 9, Z_END + 12], target: [0, 2, Z_END - 8] } // pull up at 2025 end, look back
	];

	function smoothstep(t: number): number {
		return t * t * (3 - 2 * t);
	}

	function sample(p: number, field: 'pos' | 'target'): Vector3Tuple {
		const n = keys.length - 1;
		const seg = Math.min(n - 1, Math.floor(p * n));
		const localT = smoothstep(p * n - seg);
		const a = keys[seg][field];
		const b = keys[seg + 1][field];
		return [
			a[0] + (b[0] - a[0]) * localT,
			a[1] + (b[1] - a[1]) * localT,
			a[2] + (b[2] - a[2]) * localT
		];
	}

	useTask(() => {
		if (!cam) return;
		const p = Math.min(1, Math.max(0, viz.scrollProgress));
		const [px, py, pz] = sample(p, 'pos');
		const [tx, ty, tz] = sample(p, 'target');
		cam.position.set(px, py, pz);
		cam.lookAt(tx, ty, tz);
	});
</script>

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={45} near={0.1} far={400} />

<T.AmbientLight intensity={0.9} />
<T.DirectionalLight position={[12, 20, 8]} intensity={1.4} />
<T.DirectionalLight position={[-10, 8, -12]} intensity={0.5} />

<T.Mesh {geometry} {material} />
