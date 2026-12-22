// The front page: its language (English, or Swedish for sv browsers), the store buttons and the puzzle.
(function () {
  'use strict';

  // An empty one hides its button. Fill in Google Play when the game is public there:
  // https://play.google.com/store/apps/details?id=com.thunderboot.tangram
  var PLAY_URL = '';
  var APP_STORE_URL = 'https://apps.apple.com/app/id6499522005';

  var TEXTS = {
    en: {
      lead: 'Fit the pieces together until the board is full. 1,700 levels, from beginner to expert, and no timer.',
      app_store: 'Download on the App Store',
      google_play: 'Get it on Google Play',
      play_soon: 'Coming to Google Play.',
      try_it: 'Try a level',
      start: 'Drag the pieces onto the board.',
      going: 'Fill the whole board.',
      solved: 'Solved!',
      last: 'Solved! There are 1,700 levels in the app.',
      reset: 'Start over',
      next: 'Next level',
      again: 'Play again',
      privacy: 'Privacy policy',
      support: 'Support',
      count: function (n, all) { return n + ' of ' + all; },
      piece: function (n) { return 'Piece ' + n + '. Enter moves it to the next free place on the board, Backspace puts it back.'; }
    },
    sv: {
      lead: 'Passa ihop bitarna tills brädet är fullt. 1\u00a0700 nivåer, från nybörjare till expert, och ingen klocka.',
      app_store: 'Hämta i App Store',
      google_play: 'Ladda ned på Google Play',
      play_soon: 'Kommer till Google Play.',
      try_it: 'Prova en nivå',
      start: 'Dra bitarna till brädet.',
      going: 'Fyll hela brädet.',
      solved: 'Löst!',
      last: 'Löst! Det finns 1\u00a0700 nivåer i appen.',
      reset: 'Börja om',
      next: 'Nästa nivå',
      again: 'Spela igen',
      privacy: 'Integritetspolicy',
      support: 'Support',
      count: function (n, all) { return n + ' av ' + all; },
      piece: function (n) { return 'Bit ' + n + '. Enter flyttar den till nästa lediga plats på brädet, Backsteg lägger tillbaka den.'; }
    }
  };

  function $(id) { return document.getElementById(id); }

  // The visitor's first language that the page has
  var language = (navigator.languages || [navigator.language || 'en'])
    .map(function (tag) { return String(tag).slice(0, 2).toLowerCase(); })
    .filter(function (tag) { return TEXTS[tag]; })[0] || 'en';
  var t = TEXTS[language];
  document.documentElement.lang = language;
  document.querySelectorAll('[data-text]').forEach(function (node) { node.textContent = t[node.getAttribute('data-text')]; });

  // iPadOS presents itself as a Mac with touch
  var android = /Android/i.test(navigator.userAgent);
  var ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  $('app-store').hidden = !APP_STORE_URL || (android && !!PLAY_URL);
  $('app-store').href = APP_STORE_URL || '#';
  $('google-play').hidden = !PLAY_URL || ios;
  $('google-play').href = PLAY_URL || '#';
  $('play-soon').hidden = !!PLAY_URL || ios;

  var level = 0, isSolved = false;
  var levels = TangramPuzzle.LEVELS.length;

  function update(puzzle) {
    var placed = puzzle.placed(), all = puzzle.pieces.length;
    isSolved = puzzle.solved();
    $('count').textContent = t.count(placed, all);
    $('pips').textContent = '';
    for (var i = 0; i < all; i++) $('pips').appendChild(document.createElement('i')).className = i < placed ? 'on' : '';
    var last = level === levels - 1;
    var status = isSolved ? (last ? t.last : t.solved) : (placed ? t.going : t.start);
    if ($('status').textContent !== status) $('status').textContent = status;
    $('action').textContent = isSolved ? (last ? t.again : t.next) : t.reset;
    $('action').classList.toggle('primary', isSolved);
    $('action').hidden = !placed;
    if (isSolved && $('game').contains(document.activeElement)) $('action').focus({ preventScroll: true });
  }

  function start() { TangramPuzzle.show($('game'), level, t.piece, update); }

  $('action').addEventListener('click', function () {
    if (isSolved) level = (level + 1) % levels;
    start();
  });
  $('puzzle').hidden = false;
  start();
})();
