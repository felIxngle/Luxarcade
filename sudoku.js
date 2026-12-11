/* lux.arcade – Sudoku: reine Spiellogik (Generator + Solver).
 * Absichtlich ohne DOM-Zugriff: unter Node testbar (require) und im
 * Browser als window.LuxSudoku nutzbar. Die UI lebt in sudoku.html. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LuxSudoku = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SAVE_KEY = 'lux-sudoku-save';
  var DIFFICULTY = {
    leicht: { name: 'Leicht', holes: 38, base: 300 },
    mittel: { name: 'Mittel', holes: 48, base: 600 },
    schwer: { name: 'Schwer', holes: 54, base: 1000 }
  };

  function clone(a) { return a.slice(); }
  function emptyGrid() { return new Array(81).fill(0); }
  function rowOf(i) { return Math.floor(i / 9); }
  function colOf(i) { return i % 9; }
  function boxOf(i) { return Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3); }

  function peers(i) {
    var r = rowOf(i), c = colOf(i), b = boxOf(i), out = [], seen = {};
    var k, j;
    for (k = 0; k < 9; k++) { j = r * 9 + k; if (j !== i) { out.push(j); seen[j] = 1; } }
    for (k = 0; k < 9; k++) { j = k * 9 + c; if (j !== i && !seen[j]) { out.push(j); seen[j] = 1; } }
    var br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
    for (var dr = 0; dr < 3; dr++) for (var dc = 0; dc < 3; dc++) {
      j = (br + dr) * 9 + (bc + dc);
      if (j !== i && !seen[j]) { out.push(j); seen[j] = 1; }
    }
    return out;
  }

  function candidates(grid, i) {
    var used = {}, ps = peers(i), k;
    for (k = 0; k < ps.length; k++) if (grid[ps[k]]) used[grid[ps[k]]] = 1;
    var out = [];
    for (var v = 1; v <= 9; v++) if (!used[v]) out.push(v);
    return out;
  }

  function isValidPlacement(grid, i, v) {
    var ps = peers(i);
    for (var k = 0; k < ps.length; k++) if (grid[ps[k]] === v) return false;
    return true;
  }

  function isValidGrid(grid) {
    for (var i = 0; i < 81; i++) {
      if (!grid[i]) continue;
      var v = grid[i]; grid[i] = 0;
      var ok = isValidPlacement(grid, i, v);
      grid[i] = v;
      if (!ok) return false;
    }
    return true;
  }

  /* Zählt Lösungen bis zum Limit (Standard 2). MRV-Heuristik: zuerst die
   * Zelle mit den wenigsten Kandidaten. Liefert {count, solution}. */
  function solve(grid, limit) {
    limit = limit || 2;
    /* Widerspruch in den Vorgaben (z. B. zwei gleiche Zahlen in einer Zeile)
     * würde die Suche sonst in einen praktisch endlosen Baum treiben: Die
     * festen Zellen werden nie geprüft, ein Abschluss existiert gar nicht
     * (Schubfach-Beweis). Darum: ungültiges Brett sofort als unlösbar melden. */
    if (!grid || grid.length !== 81 || !isValidGrid(grid)) return { count: 0, solution: null };
    var g = clone(grid), count = 0, firstSolution = null;
    function search() {
      if (count >= limit) return;
      var best = -1, bestCands = null;
      for (var i = 0; i < 81; i++) {
        if (g[i]) continue;
        var c = candidates(g, i);
        if (c.length === 0) return;
        if (!bestCands || c.length < bestCands.length) { best = i; bestCands = c; if (c.length === 1) break; }
      }
      if (best === -1) { count++; if (!firstSolution) firstSolution = clone(g); return; }
      for (var k = 0; k < bestCands.length; k++) {
        g[best] = bestCands[k];
        search();
        g[best] = 0;
        if (count >= limit) return;
      }
    }
    search();
    return { count: count, solution: firstSolution };
  }

  function shuffle(arr, rnd) {
    rnd = rnd || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  /* Vollständiges Brett per Backtracking (Ziffern in Zufallsreihenfolge). */
  function createSolved(rnd) {
    var g = emptyGrid();
    function fill() {
      var best = -1, bestCands = null;
      for (var i = 0; i < 81; i++) {
        if (g[i]) continue;
        var c = candidates(g, i);
        if (c.length === 0) return false;
        if (!bestCands || c.length < bestCands.length) { best = i; bestCands = c; if (c.length === 1) break; }
      }
      if (best === -1) return true;
      shuffle(bestCands, rnd);
      for (var k = 0; k < bestCands.length; k++) {
        g[best] = bestCands[k];
        if (fill()) return true;
        g[best] = 0;
      }
      return false;
    }
    if (!fill()) throw new Error('Sudoku: kein vollständiges Brett erzeugbar');
    return g;
  }

  /* Löcher graben: nach jedem Loch per Solver die Eindeutigkeit prüfen.
   * Nur Löcher, die die Eindeutigkeit erhalten, bleiben. */
  function generate(difficulty, rnd) {
    var key = DIFFICULTY[difficulty] ? difficulty : 'mittel';
    var target = DIFFICULTY[key].holes;
    var solution = createSolved(rnd);
    var puzzle = clone(solution);
    var order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), rnd);
    var removed = 0;
    for (var n = 0; n < order.length && removed < target; n++) {
      var i = order[n];
      var backup = puzzle[i];
      puzzle[i] = 0;
      var res = solve(puzzle, 2);
      if (res.count !== 1) puzzle[i] = backup;
      else removed++;
    }
    var given = puzzle.map(function (v) { return v !== 0; });
    var givens = given.filter(Boolean).length;
    return { difficulty: key, puzzle: puzzle, solution: solution, given: given, givens: givens };
  }

  function scoreFor(difficulty, seconds) {
    var base = (DIFFICULTY[difficulty] || DIFFICULTY.mittel).base;
    var s = Math.max(0, Math.floor(Number(seconds)) || 0);
    return base + Math.max(0, 600 - s);
  }

  function isComplete(values, solution) {
    if (!values || !solution || values.length !== 81 || solution.length !== 81) return false;
    for (var i = 0; i < 81; i++) if (values[i] !== solution[i]) return false;
    return true;
  }

  /* ---- Speicherstand (reine Daten, storage ist ein localStorage-artiges
   * Objekt mit getItem/setItem/removeItem) ---- */
  function newSave(puzzle) {
    return {
      v: 1, difficulty: puzzle.difficulty,
      puzzle: clone(puzzle.puzzle), solution: clone(puzzle.solution),
      given: clone(puzzle.given),
      values: clone(puzzle.puzzle),
      notes: Array.from({ length: 81 }, function () { return []; }),
      elapsedMs: 0, mistakes: 0, submitted: false, createdAt: Date.now()
    };
  }

  function serializeSave(state) {
    return JSON.stringify({
      v: 1, difficulty: state.difficulty, puzzle: state.puzzle,
      solution: state.solution, given: state.given, values: state.values,
      notes: state.notes, elapsedMs: state.elapsedMs || 0,
      mistakes: state.mistakes || 0, submitted: !!state.submitted,
      createdAt: state.createdAt || Date.now()
    });
  }

  function parseSave(raw) {
    if (!raw) return null;
    var d;
    try { d = JSON.parse(raw); } catch (e) { return null; }
    if (!d || d.v !== 1 || !Array.isArray(d.puzzle) || d.puzzle.length !== 81 ||
        !Array.isArray(d.solution) || d.solution.length !== 81 ||
        !Array.isArray(d.values) || d.values.length !== 81) return null;
    if (!DIFFICULTY[d.difficulty]) d.difficulty = 'mittel';
    var okInt = function (a) { return Array.isArray(a) && a.length === 81 && a.every(function (v) { return Number.isInteger(v) && v >= 0 && v <= 9; }); };
    if (!okInt(d.puzzle) || !okInt(d.solution) || !okInt(d.values)) return null;
    if (!isValidGrid(d.puzzle) || !isValidGrid(d.solution)) return null;
    if (d.solution.some(function (v) { return v === 0; })) return null;
    for (var i = 0; i < 81; i++) if (d.puzzle[i] && d.puzzle[i] !== d.solution[i]) return null; // Rätsel widerspricht der Lösung -> korrupt
    // Das Rätsel muss eindeutig lösbar sein und die gespeicherte Lösung muss
    // genau diese einzige Lösung sein – sonst ist der Save manipuliert
    // (z. B. beliebiges leeres Brett + fremde Lösung). solve() ist hier
    // sicher: Das Brett hat isValidGrid bereits bestanden.
    var chk = solve(d.puzzle, 2);
    if (chk.count !== 1 || !chk.solution) return null;
    for (var q = 0; q < 81; q++) if (chk.solution[q] !== d.solution[q]) return null;
    if (!Array.isArray(d.given) || d.given.length !== 81) d.given = d.puzzle.map(function (v) { return v !== 0; });
    for (var j = 0; j < 81; j++) { if (typeof d.given[j] !== 'boolean') d.given[j] = !!d.given[j]; if (d.given[j] !== (d.puzzle[j] !== 0)) return null; }
    if (!Array.isArray(d.notes) || d.notes.length !== 81) d.notes = Array.from({ length: 81 }, function () { return []; });
    for (var k = 0; k < 81; k++) { if (!Array.isArray(d.notes[k])) d.notes[k] = []; d.notes[k] = d.notes[k].filter(function (v) { return Number.isInteger(v) && v >= 1 && v <= 9; }).filter(function (v, ix, arr) { return arr.indexOf(v) === ix; }); }
    d.elapsedMs = Math.max(0, Math.min(86400000, Number(d.elapsedMs) || 0));
    d.mistakes = Math.max(0, Math.min(9999, Math.floor(Number(d.mistakes) || 0)));
    d.submitted = !!d.submitted;
    d.createdAt = Number(d.createdAt) || Date.now();
    // Vorgegebene Zahlen dürfen im Save nicht verändert worden sein.
    for (var m = 0; m < 81; m++) if (d.given[m]) d.values[m] = d.puzzle[m];
    return d;
  }

  function saveGame(state, storage) {
    storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!storage) return false;
    try { storage.setItem(SAVE_KEY, serializeSave(state)); return true; } catch (e) { return false; }
  }

  function loadGame(storage) {
    storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!storage) return null;
    try { return parseSave(storage.getItem(SAVE_KEY)); } catch (e) { return null; }
  }

  function clearSave(storage) {
    storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!storage) return;
    try { storage.removeItem(SAVE_KEY); } catch (e) {}
  }

  return {
    SAVE_KEY: SAVE_KEY, DIFFICULTY: DIFFICULTY,
    emptyGrid: emptyGrid, peers: peers, candidates: candidates,
    isValidPlacement: isValidPlacement, isValidGrid: isValidGrid,
    solve: solve, createSolved: createSolved, generate: generate,
    scoreFor: scoreFor, isComplete: isComplete,
    newSave: newSave, serializeSave: serializeSave, parseSave: parseSave,
    saveGame: saveGame, loadGame: loadGame, clearSave: clearSave
  };
});
