// Runs before the first paint: decides once whether this device gets the live 3D model or the still image.
(function () {
  var h = document.documentElement, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  h.classList.add('js');
  try {
    var g = !ruhig && document.createElement('canvas').getContext('webgl2');
    if (!g) return;
    var i = g.getExtension('WEBGL_debug_renderer_info'), n = i ? String(g.getParameter(i.UNMASKED_RENDERER_WEBGL)) : '';
    // Software rendering would only stutter, so those devices keep the still image.
    if (!/swiftshader|llvmpipe|software|basic render/i.test(n)) h.classList.add('hat3d');
    var v = g.getExtension('WEBGL_lose_context'); if (v) v.loseContext();
  } catch (e) { /* still image */ }
})();
