(function () {
  if (window.parent === window) return;
  var arena = location.pathname.split('/').filter(Boolean).slice(-2)[0];
  document.documentElement.dataset.embedded = arena;
})();
