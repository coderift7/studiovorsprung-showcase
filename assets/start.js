// Runs before the first paint, so it only asks cheap questions. seite.js checks the graphics chip later.
(function () {
  var h = document.documentElement; h.classList.add('js');
  if (window.WebGL2RenderingContext && !matchMedia('(prefers-reduced-motion: reduce)').matches) h.classList.add('hat3d');
})();
