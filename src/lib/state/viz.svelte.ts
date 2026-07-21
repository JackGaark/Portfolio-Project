// Global reactive store (Svelte 5 runes). For the §1 motion walking-skeleton this
// holds only what the scroll-camera needs: a normalized scroll progress 0..1.
// Later tasks add mode (story|tool), tool inputs, data grid, derived surface, status.
export const viz = $state({
  /** Normalized scroll position, 0 (start of story) .. 1 (end). Drives the camera. */
  scrollProgress: 0
});
