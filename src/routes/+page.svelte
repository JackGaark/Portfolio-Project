<script lang="ts">
	// §1 motion walking-skeleton. A fixed full-screen Canvas holds the surface; a tall spacer
	// below provides the scroll distance. Scrolling maps to viz.scrollProgress, which drives
	// the camera fly-through in Scene.svelte. Everything here is throwaway scaffolding for the
	// §1.8 judge gate — does the motion feel cinematic and hold framerate at the full mesh?
	import { Canvas } from '@threlte/core';
	import Scene from '$lib/surface-viz/Scene.svelte';
	import { viz } from '$lib/state/viz.svelte';
	import { dateAtProgress } from '$lib/surface-viz/geometry';

	function onScroll() {
		const max = document.documentElement.scrollHeight - window.innerHeight;
		viz.scrollProgress = max > 0 ? window.scrollY / max : 0;
	}
</script>

<svelte:window on:scroll={onScroll} />

<div class="viewport">
	<Canvas>
		<Scene />
	</Canvas>
</div>

<div class="hud">
	<div class="label">Yield Curve Studio — §1 motion spike</div>
	<div class="readout">
		{dateAtProgress(viz.scrollProgress)} · {(viz.scrollProgress * 100).toFixed(0)}%
	</div>
	<div class="hint">scroll to fly 2000 → 2025</div>
</div>

<!-- Tall scroll spacer: gives the page ~6 screens of scroll distance to drive the camera. -->
<div class="spacer" aria-hidden="true"></div>

<style>
	:global(body) {
		margin: 0;
		background: #05070d;
	}

	.viewport {
		position: fixed;
		inset: 0;
		z-index: 0;
	}

	.spacer {
		height: 600vh;
		pointer-events: none;
	}

	.hud {
		position: fixed;
		top: 1.25rem;
		left: 1.25rem;
		z-index: 10;
		color: #dce6f5;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
		pointer-events: none;
	}

	.label {
		font-size: 0.8rem;
		opacity: 0.7;
		letter-spacing: 0.02em;
	}

	.readout {
		font-size: 1.6rem;
		font-weight: 600;
		margin-top: 0.15rem;
	}

	.hint {
		font-size: 0.72rem;
		opacity: 0.5;
		margin-top: 0.35rem;
	}
</style>
