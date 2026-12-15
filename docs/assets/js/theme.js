/* BRVMexa : thème clair / sombre. Chargé tôt (sans defer) pour éviter un éclair de la mauvaise couleur.
   Sombre par défaut ; le choix du visiteur est gardé dans ce navigateur. */
(function () {
  try { if (localStorage.getItem('bx-theme') === 'light') document.documentElement.setAttribute('data-theme', 'light'); } catch (e) {}
})();
