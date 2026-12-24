/** Qué placa hay, para no colgar una compu sin aceleración. En desarrollo, ?3d fuerza la vista 3D. */
let tier: 'none' | 'soft' | 'ok' | null = null;
export const gpu = (): 'none' | 'soft' | 'ok' => {
  if (tier) return tier;
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('3d')) return (tier = 'ok');
  try {
    const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return (tier = 'none');
    const ext = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    tier = /swiftshader|llvmpipe|software|basic render/i.test(name) ? 'soft' : 'ok'; gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { tier = 'none'; }
  return tier!;
};
