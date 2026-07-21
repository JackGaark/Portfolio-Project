// The 3D viewport is client-only (Threlte/WebGL touches `window` and the GPU). Disable
// SSR and prerendering for the §1 motion route so nothing tries to render it on the server.
export const ssr = false;
export const prerender = false;
