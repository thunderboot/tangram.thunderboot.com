// A small copy of the game for the front page: drag the pieces from the tray onto the board until
// it is full. Pieces are never turned, as in the app. The rules are at the top and can be used
// without a page (node); the drawing and the dragging are below them.
(function (root) {
  'use strict';

  // Four levels from the app (Beginner and Easy in Assets/TangramPuzzles/AssetFiles/LevelFiles),
  // with the triangles of each piece joined to an outline. "at" is the place in the app's solution.
  var LEVELS = [
    { size: 5, pieces: [
      {at:[3,2], points:[[2,0],[2,3],[0,3],[0,1]]},
      {at:[0,2], points:[[3,1],[3,3],[0,3],[0,1],[2,0]]},
      {at:[2,0], points:[[3,2],[1,3],[0,2],[0,0],[3,0]]},
      {at:[0,0], points:[[0,0],[2,0],[2,2],[0,3]]}
    ] },
    { size: 6, pieces: [
      {at:[2,3], points:[[4,2],[4,3],[0,3],[1,0]]},
      {at:[0,3], points:[[3,0],[2,3],[0,3],[0,0]]},
      {at:[1,0], points:[[3,0],[2,3],[0,3],[2,0]]},
      {at:[0,0], points:[[0,0],[3,0],[1,3],[0,3]]},
      {at:[3,0], points:[[3,5],[0,3],[1,0],[3,0]]}
    ] },
    { size: 7, pieces: [
      {at:[3,3], points:[[4,0],[4,4],[0,4],[1,1]]},
      {at:[0,3], points:[[4,1],[3,4],[0,4],[2,0]]},
      {at:[2,2], points:[[5,1],[2,2],[0,1],[5,0]]},
      {at:[0,0], points:[[0,0],[1,0],[2,1],[2,3],[0,7]]},
      {at:[2,1], points:[[0,2],[0,0],[5,0],[5,1]]},
      {at:[1,0], points:[[1,1],[0,0],[6,0],[6,1]]}
    ] },
    { size: 8, pieces: [
      {at:[2,4], points:[[2,2],[5,0],[6,1],[6,4],[0,4],[1,2]]},
      {at:[0,3], points:[[3,3],[2,5],[0,5],[0,0],[2,1]]},
      {at:[5,0], points:[[3,5],[0,2],[0,0],[3,0]]},
      {at:[2,3], points:[[2,3],[1,3],[0,1],[2,0]]},
      {at:[4,2], points:[[3,2],[0,4],[0,1],[1,0]]},
      {at:[0,1], points:[[0,0],[4,2],[2,3],[0,2]]},
      {at:[0,0], points:[[0,1],[0,0],[5,0],[5,2],[4,3]]}
    ] }
  ];

  function cross(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); }

  /** Cuts an outline into triangles, so that pieces with an inward corner can be compared too. */
  function triangles(points) {
    var left = points.slice(), out = [], turn = 0;
    points.forEach(function (p, i) {
      var q = points[(i + 1) % points.length];
      turn += p[0] * q[1] - q[0] * p[1];
    });
    if (turn < 0) left.reverse();
    while (left.length > 3) {
      var cut = -1;
      for (var i = 0; i < left.length && cut < 0; i++) {
        var a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length];
        if (cross(a, b, c) <= 0) continue;
        var free = left.every(function (p) {
          return p === a || p === b || p === c || cross(a, b, p) < 0 || cross(b, c, p) < 0 || cross(c, a, p) < 0;
        });
        if (free) { out.push([a, b, c]); cut = i; }
      }
      if (cut < 0) throw new Error('Bad outline');
      left.splice(cut, 1);
    }
    out.push(left);
    return out;
  }

  /** True if two triangles share more than an edge: no edge has one on each side of it. */
  function trianglesOverlap(s, t) {
    function apart(one, other) {
      return one.some(function (a, i) {
        var b = one[(i + 1) % 3];
        return other.every(function (p) { return cross(a, b, p) <= 0; });
      });
    }
    return !apart(s, t) && !apart(t, s);
  }

  function moved(triangle, at) {
    return triangle.map(function (p) { return [p[0] + at[0], p[1] + at[1]]; });
  }

  function Puzzle(level) {
    this.size = level.size;
    this.pieces = level.pieces.map(function (piece) {
      return {
        points: piece.points,
        solution: piece.at,
        width: Math.max.apply(null, piece.points.map(function (p) { return p[0]; })),
        height: Math.max.apply(null, piece.points.map(function (p) { return p[1]; })),
        triangles: triangles(piece.points),
        at: null
      };
    });
  }

  Puzzle.prototype.fits = function (index, at) {
    var piece = this.pieces[index];
    if (at[0] < 0 || at[1] < 0 || at[0] + piece.width > this.size || at[1] + piece.height > this.size) return false;
    return this.pieces.every(function (other, i) {
      if (i === index || !other.at) return true;
      return !piece.triangles.some(function (s) {
        return other.triangles.some(function (t) { return trianglesOverlap(moved(s, at), moved(t, other.at)); });
      });
    });
  };

  /** The free place nearest to a point on the board, at most about a cell away, or null. */
  Puzzle.prototype.nearest = function (index, x, y) {
    var best = null, bestDistance = 1.1;
    for (var cx = Math.floor(x) - 1; cx <= Math.ceil(x) + 1; cx++) {
      for (var cy = Math.floor(y) - 1; cy <= Math.ceil(y) + 1; cy++) {
        var distance = Math.hypot(cx - x, cy - y);
        if (distance < bestDistance && this.fits(index, [cx, cy])) { best = [cx, cy]; bestDistance = distance; }
      }
    }
    return best;
  };

  /** The next free place after the piece's own, row by row, for playing with the keyboard. */
  Puzzle.prototype.next = function (index) {
    var at = this.pieces[index].at, cells = this.size * this.size;
    var from = at ? at[1] * this.size + at[0] : -1;
    for (var i = 1; i <= cells; i++) {
      var cell = (from + i + cells) % cells;
      var place = [cell % this.size, Math.floor(cell / this.size)];
      if (this.fits(index, place)) return place;
    }
    return null;
  };

  Puzzle.prototype.placed = function () {
    return this.pieces.filter(function (piece) { return piece.at; }).length;
  };

  /** The pieces fill the board exactly, so it is solved when all of them lie on it. */
  Puzzle.prototype.solved = function () { return this.placed() === this.pieces.length; };

  // ---- Drawing and dragging ----

  var SVG = 'http://www.w3.org/2000/svg';
  var COLORS = ['#FF6241', '#1AB2BF', '#FFC733', '#AA72EB', '#396FF9', '#F86AB5', '#119465'];
  var SIDES = ['#C4402B', '#12828C', '#DE9A14', '#7C49BA', '#264FBE', '#BE4487', '#0B6B49'];
  // In the drawing's own units: 640 wide, the board on top and the tray under it.
  var WIDTH = 640, MARGIN = 20, FIELD = WIDTH - 2 * MARGIN, TRAY_TOP = WIDTH + 18, TRAY_HEIGHT = 270;

  function make(name, attributes, parent) {
    var element = document.createElementNS(SVG, name);
    for (var key in attributes) element.setAttribute(key, attributes[key]);
    if (parent) parent.appendChild(element);
    return element;
  }

  /** Shows a level in the svg. onChange(puzzle) is called after every move. */
  function show(svg, levelIndex, label, onChange) {
    var puzzle = new Puzzle(LEVELS[levelIndex]);
    var unit = FIELD / puzzle.size;
    var count = puzzle.pieces.length;
    svg.textContent = '';
    svg.classList.remove('solved');
    svg.setAttribute('viewBox', '0 0 ' + WIDTH + ' ' + (TRAY_TOP + TRAY_HEIGHT + 10));

    make('rect', { class: 'board', width: WIDTH, height: WIDTH, rx: 34 }, svg);
    for (var x = 1; x < puzzle.size; x++) {
      for (var y = 1; y < puzzle.size; y++) make('circle', { class: 'dot', cx: MARGIN + x * unit, cy: MARGIN + y * unit, r: 4 }, svg);
    }
    make('rect', { class: 'tray-side', y: TRAY_TOP + 10, width: WIDTH, height: TRAY_HEIGHT, rx: 34 }, svg);
    make('rect', { class: 'tray', y: TRAY_TOP, width: WIDTH, height: TRAY_HEIGHT, rx: 34 }, svg);

    // The tray: two rows, all pieces in the same scale, in an order that says nothing about the solution
    var columns = Math.ceil(count / 2), slotWidth = (WIDTH - 24) / columns, slotHeight = (TRAY_HEIGHT - 16) / 2;
    var small = puzzle.pieces.reduce(function (scale, piece) {
      return Math.min(scale, (slotWidth - 26) / (piece.width * unit), (slotHeight - 22) / (piece.height * unit));
    }, 0.6);

    var views = puzzle.pieces.map(function (piece, i) {
      var slot = (i * 3 + 1) % count;
      if (count % 3 === 0) slot = (i * 5 + 1) % count;
      var row = slot < columns ? 0 : 1, inRow = row ? count - columns : columns;
      var column = row ? slot - columns : slot;
      var home = {
        x: 12 + (column + 0.5 + (columns - inRow) / 2) * slotWidth - piece.width * unit * small / 2,
        y: TRAY_TOP + 5 + (row + 0.5) * slotHeight - piece.height * unit * small / 2
      };
      var path = 'M' + piece.points.map(function (p) { return p[0] * unit + ' ' + p[1] * unit; }).join('L') + 'Z';
      var group = make('g', { class: 'piece', tabindex: 0, role: 'button', 'aria-label': label(i + 1) }, svg);
      group.style.setProperty('--i', i);
      make('path', { class: 'hit', d: path }, group);
      var shape = make('g', { class: 'shape' }, group);
      make('path', { class: 'side', d: path, fill: SIDES[i % SIDES.length] }, shape);
      make('path', { class: 'face', d: path, fill: COLORS[i % COLORS.length] }, shape);
      return { group: group, home: home };
    });

    function put(i, x, y, scale) {
      views[i].group.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    }

    function rest(i) {
      var at = puzzle.pieces[i].at;
      views[i].group.classList.toggle('placed', !!at);
      if (at) put(i, MARGIN + at[0] * unit, MARGIN + at[1] * unit, 1);
      else put(i, views[i].home.x, views[i].home.y, small);
    }

    function changed() {
      if (puzzle.solved()) {
        svg.classList.add('solved');
        views.forEach(function (view) { view.group.setAttribute('tabindex', -1); });
      }
      onChange(puzzle);
    }

    function pointIn(event) {
      var box = svg.getBoundingClientRect();
      return { x: (event.clientX - box.left) * WIDTH / box.width, y: (event.clientY - box.top) * WIDTH / box.width };
    }

    views.forEach(function (view, i) {
      var piece = puzzle.pieces[i], held = null;

      // Keeps the page from scrolling under a held piece: touch-action in the CSS is not enough for shapes in an svg
      view.group.addEventListener('touchstart', function (event) {
        if (!puzzle.solved()) event.preventDefault();
      }, { passive: false });

      view.group.addEventListener('pointerdown', function (event) {
        if (held || event.button > 0 || puzzle.solved()) return;
        var p = pointIn(event), scale = piece.at ? 1 : small;
        var from = piece.at ? { x: MARGIN + piece.at[0] * unit, y: MARGIN + piece.at[1] * unit } : view.home;
        // The same spot of the piece stays under the pointer when it grows; a finger gets it a bit above
        held = { id: event.pointerId, dx: (p.x - from.x) / scale, dy: (p.y - from.y) / scale + (event.pointerType === 'touch' ? 60 : 0) };
        svg.appendChild(view.group);
        view.group.setPointerCapture(event.pointerId);
        view.group.classList.add('held');
        view.group.classList.remove('placed');
        put(i, p.x - held.dx, p.y - held.dy, 1);
      });

      view.group.addEventListener('pointermove', function (event) {
        if (!held || event.pointerId !== held.id) return;
        var p = pointIn(event);
        put(i, p.x - held.dx, p.y - held.dy, 1);
      });

      function drop(event) {
        if (!held || event.pointerId !== held.id) return;
        var p = pointIn(event), x = (p.x - held.dx - MARGIN) / unit, y = (p.y - held.dy - MARGIN) / unit;
        held = null;
        view.group.classList.remove('held');
        if (event.type === 'pointerup') piece.at = puzzle.nearest(i, x, y);
        rest(i);
        changed();
      }
      view.group.addEventListener('pointerup', drop);
      view.group.addEventListener('pointercancel', drop);

      view.group.addEventListener('keydown', function (event) {
        if (held || puzzle.solved()) return;
        if (event.key === 'Enter' || event.key === ' ') piece.at = puzzle.next(i);
        else if (event.key === 'Backspace' || event.key === 'Delete') piece.at = null;
        else return;
        event.preventDefault();
        rest(i);
        changed();
      });
      rest(i);
    });
    onChange(puzzle);
  }

  root.TangramPuzzle = { LEVELS: LEVELS, Puzzle: Puzzle, show: show };
  if (typeof module !== 'undefined') module.exports = root.TangramPuzzle;
})(typeof window !== 'undefined' ? window : globalThis);
