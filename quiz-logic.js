/* Pure logic for test.html (no DOM): picking questions per mode. Works in browser (window.QuizLogic) and node. */
(function (root) {
  function shuffle(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function general(data) { return data.filter(function (q) { return !q.s; }); }
  function state(data, s) { return data.filter(function (q) { return q.s === s; }); }
  // modes: r30 = 30 random general; exam = 30 random general + 3 random Berlin (like the real test, pass at 17/33); all = all general in order + Berlin
  function pick(data, mode, rnd) {
    rnd = rnd || Math.random;
    if (mode === 'r30') return shuffle(general(data), rnd).slice(0, 30);
    if (mode === 'exam') return shuffle(general(data), rnd).slice(0, 30).concat(shuffle(state(data, 'BE'), rnd).slice(0, 3));
    if (mode === 'all') return general(data).concat(state(data, 'BE'));
    throw new Error('unknown mode ' + mode);
  }
  var api = { pick: pick, shuffle: shuffle, PASS: 17 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.QuizLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
