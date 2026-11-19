/**
 * Decides which Vet Locator map this device should get:
 *   - mode 'lite'  -> no WebGL: the Leaflet raster map (ClinicMapLite)
 *   - mode 'gl'    -> MapLibre vector map; `lowPower` starts it flat (2D, no buildings)
 *
 * lowPower is true when WebGL runs in software (SwiftShader, llvmpipe, Microsoft Basic Render)
 * or the browser warns that WebGL would be slow,
 * the device reports <= 4 GB memory or <= 2 CPU cores, or the user prefers reduced motion.
 * The user can still switch to 3D with the toggle. ClinicMap also measures the frame rate on the
 * first 3D camera move and drops to 2D if it is too low.
 *
 * Testing override: ?map=lite | 2d | 3d on the /vets URL.
 */

const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i

/** Tries to create a WebGL context; returns { ok, renderer }. */
function probeWebGL(options) {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)
    if (!gl) return { ok: false }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')
    gl.getExtension('WEBGL_lose_context')?.loseContext() // free it straight away
    return { ok: true, renderer }
  } catch {
    return { ok: false }
  }
}

export function detectMapSupport(override) {
  if (override === 'lite') return { mode: 'lite', lowPower: true, reason: 'forced' }
  const gl = probeWebGL()
  if (!gl.ok) return { mode: 'lite', lowPower: true, reason: 'no-webgl' }
  if (override === '2d') return { mode: 'gl', lowPower: true, reason: 'forced' }
  if (override === '3d') return { mode: 'gl', lowPower: false, reason: 'forced' }

  const slowGpu = SOFTWARE_RENDERER.test(gl.renderer) || !probeWebGL({ failIfMajorPerformanceCaveat: true }).ok
  const memory = navigator.deviceMemory // Chrome/Edge only
  const cores = navigator.hardwareConcurrency
  const smallDevice = (memory !== undefined && memory <= 4) || (cores !== undefined && cores <= 2)
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

  const lowPower = slowGpu || smallDevice || reducedMotion
  return {
    mode: 'gl',
    lowPower,
    reason: slowGpu ? 'slow-gpu' : smallDevice ? 'small-device' : reducedMotion ? 'reduced-motion' : 'ok',
  }
}
