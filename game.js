(() => {
  'use strict';

  const COLS = 9;
  const ROWS = 8;
  const SOUTH = 'south';
  const NORTH = 'north';
  const FILES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];

  const RANKS = {
    five:     { name: 'Five-Star General',   abbr: '5\u2605', short: 'Five-Star',  power: 13 },
    four:     { name: 'Four-Star General',   abbr: '4\u2605', short: 'Four-Star',  power: 12 },
    three:    { name: 'Three-Star General',  abbr: '3\u2605', short: 'Three-Star', power: 11 },
    two:      { name: 'Two-Star General',    abbr: '2\u2605', short: 'Two-Star',   power: 10 },
    one:      { name: 'One-Star General',    abbr: '1\u2605', short: 'One-Star',   power: 9 },
    colonel:  { name: 'Colonel',             abbr: 'COL', short: 'Colonel',   power: 8 },
    ltcol:    { name: 'Lieutenant Colonel',  abbr: 'LTC', short: 'Lt. Col.',  power: 7 },
    major:    { name: 'Major',               abbr: 'MAJ', short: 'Major',     power: 6 },
    captain:  { name: 'Captain',             abbr: 'CPT', short: 'Captain',   power: 5 },
    firstlt:  { name: 'First Lieutenant',    abbr: '1LT', short: '1st Lt.',   power: 4 },
    secondlt: { name: 'Second Lieutenant',   abbr: '2LT', short: '2nd Lt.',   power: 3 },
    sergeant: { name: 'Sergeant',            abbr: 'SGT', short: 'Sergeant',  power: 2 },
    private:  { name: 'Private',             abbr: 'PVT', short: 'Private',   power: 1 },
    spy:      { name: 'Spy',                 abbr: 'SPY', short: 'Spy',       power: 0 },
    flag:     { name: 'Flag',                abbr: 'FLAG', short: 'Flag',     power: -1 }
  };

  function starPath(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.42;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${(cx + Math.cos(ang) * rad).toFixed(2)} ${(cy + Math.sin(ang) * rad).toFixed(2)}`);
    }
    return `M${pts.join('L')}Z`;
  }

  const INSIGNIA = (() => {
    const wrap = (inner) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${inner}</svg>`;
    const stars = (spots) => wrap(spots.map(([x, y, r]) => `<path d="${starPath(x, y, r)}"/>`).join(''));
    const chevron = (cy, w = 2.7) =>
      `<path d="M5 ${cy + 3.3}L12 ${cy - 3.3}L19 ${cy + 3.3}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="square"/>`;
    const bar = (y) => `<rect x="4.6" y="${y}" width="14.8" height="2.8" rx="1.4"/>`;
    const pip = (cx, cy) => `<rect x="${cx - 3.9}" y="${cy - 3.9}" width="7.8" height="7.8" transform="rotate(45 ${cx} ${cy})"/>`;
    return {
      five: stars([[6.5, 7, 3.7], [17.5, 7, 3.7], [12, 12, 3.7], [6.5, 17, 3.7], [17.5, 17, 3.7]]),
      four: stars([[7.4, 7.4, 4.1], [16.6, 7.4, 4.1], [7.4, 16.6, 4.1], [16.6, 16.6, 4.1]]),
      three: stars([[12, 6.4, 4.4], [7.2, 16.4, 4.4], [16.8, 16.4, 4.4]]),
      two: stars([[7.8, 12, 4.8], [16.2, 12, 4.8]]),
      one: stars([[12, 12, 7]]),
      colonel: wrap(pip(12, 6.4) + pip(6.8, 16.4) + pip(17.2, 16.4)),
      ltcol: wrap(pip(7.6, 12) + pip(16.4, 12)),
      major: wrap(pip(12, 12)),
      captain: wrap(bar(5.8) + bar(10.6) + bar(15.4)),
      firstlt: wrap(bar(8.2) + bar(13.6)),
      secondlt: wrap(bar(10.9)),
      sergeant: wrap(chevron(7) + chevron(14, 2.5)),
      private: wrap(chevron(12, 2.9)),
      spy: wrap('<path d="M12 2.4l2.4 3.3v8.3l-2.4 2.8-2.4-2.8V5.7z"/><rect x="7.4" y="14.6" width="9.2" height="1.9" rx=".95"/><rect x="10.85" y="16.5" width="2.3" height="4.9" rx="1.15"/>'),
      flag: wrap('<path d="M6.9 2.6v18.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M8.3 3.3h9.6l-2.6 3.7 2.6 3.7H8.3z"/>')
    };
  })();

  const insignia = (key) => INSIGNIA[key] || '';
  const API_BASE = window.SALPAKAN_API !== undefined
    ? window.SALPAKAN_API
    : (location.hostname.endsWith('github.io') ? 'https://gameofthegenerals.onrender.com' : '');

  if (API_BASE) {
    fetch(`${API_BASE}/`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
  }

  const BACK_MARK = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.2" fill="none" stroke="currentColor" stroke-width="1" opacity=".45"/><path d="${starPath(12, 12, 7.6)}"/></svg>`;

  const ARMY = [
    'five', 'four', 'three', 'two', 'one',
    'colonel', 'ltcol', 'major', 'captain', 'firstlt', 'secondlt', 'sergeant',
    'spy', 'spy',
    'private', 'private', 'private', 'private', 'private', 'private',
    'flag'
  ];

  // [rowOffsetFromHomeEdge, column]
  const SLOTS = [
    [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8],
    [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8],
    [2, 2], [2, 4], [2, 6]
  ];

  const COUNTS = ARMY.reduce((acc, r) => {
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {});

  const $ = (sel) => document.querySelector(sel);
  const boardEl = $('#board');
  const filesEl = $('#files');
  const logEl = $('#log');
  const turnLabel = $('#turnLabel');
  const turnDot = $('#turnDot');
  const countSouth = $('#countSouth');
  const countNorth = $('#countNorth');
  const hintEl = $('#boardHint');
  const undoBtn = $('#undo');
  const nameSouthInput = $('#nameSouth');
  const nameNorthInput = $('#nameNorth');
  const guessModeBtn = $('#guessMode');
  const guessBar = $('#guessBar');
  const guessTargetLabel = $('#guessTargetLabel');
  const guessRankSelect = $('#guessRank');
  const guessSaveBtn = $('#guessSave');
  const guessRemoveBtn = $('#guessRemove');
  const guessCloseBtn = $('#guessClose');
  const tallySouth = $('#tallySouth');
  const tallyNorth = $('#tallyNorth');
  const nameHint = $('#nameHint');
  const passOverlay = $('#passOverlay');
  const passTitle = $('#passTitle');
  const passBody = $('#passBody');
  const passReady = $('#passReady');
  const deployBar = $('#deployBar');
  const deployText = $('#deployText');
  const shuffleBtn = $('#shuffleLine');
  const readyBtn = $('#readyLine');
  const arbiterToggle = $('#arbiterToggle');
  const privacyToggle = $('#privacyToggle');
  const stainToggle = $('#stainToggle');
  const modeButtons = [...document.querySelectorAll('[data-mode]')];
  const boardCard = $('#boardCard');
  const lobbyCard = $('#lobbyCard');
  const lobbyActions = $('#lobbyActions');
  const lobbyStatus = $('#lobbyStatus');
  const lobbyTitle = $('#lobbyTitle');
  const lobbyLede = $('#lobbyLede');
  const roomWait = $('#roomWait');
  const waitCode = $('#waitCode');
  const waitCopy = $('#waitCopy');
  const createBtn = $('#createRoom');
  const joinBtn = $('#joinRoom');
  const joinInput = $('#joinCode');
  const roomCodeText = $('#roomCodeText');
  const roomMeta = $('#roomMeta');
  const roomOpponent = $('#roomOpponent');
  const roomStatus = $('#roomStatus');
  const roomPanel = $('#roomPanel');
  const remoteResignBtn = $('#remoteResign');
  const rematchBtn = $('#rematch');

  const MODE_LOCAL = 'local';
  const MODE_REMOTE = 'remote';

  const state = {
    mode: MODE_LOCAL,
    mySide: SOUTH,
    names: loadNames(),
    guesses: { south: {}, north: {} },
    guessMode: false,
    guessTarget: null,
    phase: 'setup',
    setupSide: SOUTH,
    ready: { south: false, north: false },
    board: [],
    turn: SOUTH,
    selected: null,
    over: false,
    winner: null,
    log: [],
    history: [],
    lastMove: null,
    privacy: true,
    arbiter: false,
    stains: true,
    busy: false,
    bouting: false,
    notice: ''
  };

  const remote = {
    active: false,
    code: null,
    token: null,
    side: null,
    version: 0,
    lastBattleVersion: 0,
    initialized: false,
    abort: null,
    players: { south: false, north: false }
  };

  const other = (side) => (side === SOUTH ? NORTH : SOUTH);
  const sideName = (side) => state.names[side] || (side === SOUTH ? 'South' : 'North');
  const sideShort = (side) => sideName(side);
  const squareName = (r, c) => `${FILES[c]}${ROWS - r}`;
  const isFlipped = () => state.mode === MODE_REMOTE && remote.side === NORTH;
  const displaySquareName = (r, c) => (isFlipped() ? `${FILES[COLS - 1 - c]}${r + 1}` : squareName(r, c));
  function orientText(text) {
    if (!isFlipped()) return text;
    return text.replace(/\b([A-I])([1-8])\b/g, (match, file, rank) => {
      const c = FILES.indexOf(file);
      const r = ROWS - Number(rank);
      return `${FILES[COLS - 1 - c]}${r + 1}`;
    });
  }
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function cleanName(value) {
    return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 18);
  }

  function loadNames() {
    try {
      const saved = JSON.parse(localStorage.getItem('gg.names') || '{}');
      return {
        south: cleanName(saved.south) || 'South',
        north: cleanName(saved.north) || 'North'
      };
    } catch (err) {
      return { south: 'South', north: 'North' };
    }
  }

  function saveNames() {
    try { localStorage.setItem('gg.names', JSON.stringify(state.names)); } catch (err) { /* storage is optional */ }
  }

  function renderNames() {
    if (nameSouthInput && document.activeElement !== nameSouthInput) nameSouthInput.value = state.names.south;
    if (nameNorthInput && document.activeElement !== nameNorthInput) nameNorthInput.value = state.names.north;
    if (tallySouth) tallySouth.textContent = state.names.south;
    if (tallyNorth) tallyNorth.textContent = state.names.north;
  }

  function applyName(side, value, sync) {
    state.names[side] = cleanName(value) || (side === SOUTH ? 'South' : 'North');
    saveNames();
    renderNames();
    renderStatus();
    if (sync) queueRemoteName(state.names[side]);
  }

  let nameTimer = null;
  function queueRemoteName(name) {
    if (!remote.active) return;
    clearTimeout(nameTimer);
    nameTimer = setTimeout(() => sendRemoteName(name), 350);
  }

  async function sendRemoteName(name) {
    if (!remote.active) return;
    try {
      const res = await fetch(`${API_BASE}/api/rooms/${remote.code}/name`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: remote.token, name })
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.names) {
        state.names = {
          south: cleanName(data.names.south) || 'South',
          north: cleanName(data.names.north) || 'North'
        };
        renderNames();
        renderStatus();
      }
    } catch (err) { /* the poll will reconcile */ }
  }

  const activeSide = () => {
    if (state.mode === MODE_REMOTE) return state.mySide;
    return state.phase === 'setup' ? state.setupSide : state.turn;
  };
  const inHomeZone = (side, row) => (side === SOUTH ? row >= ROWS - 3 : row <= 2);

  /* ------------------------------------------------------------
     Setup / deployment
     ------------------------------------------------------------ */
  function newGame() {
    state.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    placeArmy(NORTH);
    placeArmy(SOUTH);
    state.phase = 'setup';
    state.setupSide = SOUTH;
    state.ready = { south: false, north: false };
    state.turn = SOUTH;
    state.selected = null;
    state.over = false;
    state.winner = null;
    state.log = [];
    state.history = [];
    state.lastMove = null;
    state.busy = false;
    state.bouting = false;
    state.notice = '';
    state.guesses = { south: {}, north: {} };
    state.guessMode = false;
    state.guessTarget = null;
    addLog('system', `Deployment. ${sideName(SOUTH)} arranges its line first.`);
    hidePass();
    setPhaseUI();
    render();
  }

  function placeArmy(side) {
    const pieces = ARMY.slice();
    const backSlots = SLOTS.map((slot, i) => (slot[0] === 0 ? i : -1)).filter((i) => i >= 0);
    const flagSlot = backSlots[Math.floor(Math.random() * backSlots.length)];
    const flagIndex = pieces.indexOf('flag');
    [pieces[flagSlot], pieces[flagIndex]] = [pieces[flagIndex], pieces[flagSlot]];

    SLOTS.forEach(([offset, col], i) => {
      const row = side === SOUTH ? ROWS - 1 - offset : offset;
      const column = side === SOUTH ? col : COLS - 1 - col;
      state.board[row][column] = { id: `${side}-${i}`, side, rank: pieces[i], wins: 0 };
    });
  }

  function shuffleArray(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function shuffleLine() {
    if (state.phase !== 'setup') return;
    const side = activeSide();
    if (state.ready[side]) return;
    const pieces = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = state.board[r][c];
        if (p && p.side === side) pieces.push(p);
      }
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = state.board[r][c];
        if (p && p.side === side) state.board[r][c] = null;
      }
    }
    const start = side === SOUTH ? ROWS - 1 : 0;
    const slots = SLOTS.map(([offset, col]) => [side === SOUTH ? start - offset : start + offset, side === SOUTH ? col : COLS - 1 - col]);
    shuffleArray(pieces);
    slots.forEach(([r, c], i) => { state.board[r][c] = pieces[i]; });
    state.selected = null;
    if (state.mode === MODE_REMOTE) queueRemotePlacement();
    else render();
  }

  function swapSquares(r1, c1, r2, c2) {
    const a = state.board[r1][c1];
    state.board[r1][c1] = state.board[r2][c2];
    state.board[r2][c2] = a;
  }

  function onSetupClick(r, c, piece) {
    const side = activeSide();
    if (state.ready[side]) {
      state.notice = 'Your line is set. Wait for the other army.';
      render();
      return;
    }
    const selected = state.selected;
    if (!selected) {
      if (piece && piece.side === side && inHomeZone(side, r)) {
        state.selected = [r, c];
        state.notice = '';
        render();
      }
      return;
    }
    const [sr, sc] = selected;
    if (sr === r && sc === c) {
      state.selected = null;
      render();
      return;
    }
    if (piece && piece.side === side && inHomeZone(side, r)) {
      swapSquares(sr, sc, r, c);
    } else if (!piece && inHomeZone(side, r)) {
      state.board[r][c] = state.board[sr][sc];
      state.board[sr][sc] = null;
    } else {
      return;
    }
    state.selected = null;
    state.notice = '';
    if (state.mode === MODE_REMOTE) queueRemotePlacement();
    else render();
  }

  function setPhaseUI() {
    document.body.classList.toggle('phase-setup', state.phase === 'setup');
    const side = activeSide();
    const mine = Boolean(state.ready[side]);
    const both = remote.players.south && remote.players.north;
    deployBar.hidden = state.phase !== 'setup';
    readyBtn.disabled = mine || (state.mode === MODE_REMOTE && !both);
    shuffleBtn.disabled = mine || (state.mode === MODE_REMOTE && !both);
    readyBtn.textContent = mine ? 'Ready \u2713' : 'Ready';
    if (state.phase !== 'setup') return;
    if (state.mode === MODE_REMOTE) {
      if (!both) deployText.textContent = 'Waiting for the second player to join the room\u2026';
      else if (mine) deployText.textContent = 'Line set \u2014 waiting for your opponent to ready.';
      else if (state.ready[other(side)]) deployText.textContent = 'Opponent is ready. Arrange your line, then click Ready.';
      else deployText.textContent = 'Select two pieces to swap, or move one into an empty square.';
    } else {
      deployText.textContent = mine
        ? 'Line set.'
        : `${sideShort(side)} \u2014 select two pieces to swap, or move one into an empty square.`;
    }
  }

  function readyLocal() {
    if (state.mode !== MODE_LOCAL || state.phase !== 'setup') return;
    const side = state.setupSide;
    if (state.ready[side]) return;
    state.ready[side] = true;
    state.selected = null;
    addLog('system', `${sideName(side)} has set its line.`);
    render();

    if (side === SOUTH) {
      const advance = () => {
        state.setupSide = NORTH;
        state.selected = null;
        render();
      };
      if (state.privacy && !state.arbiter) {
        showPass(sideName(NORTH), `${sideName(SOUTH)} is set. Pass the device to ${sideName(NORTH)}, then arrange your own line.`, advance);
      } else {
        advance();
      }
    } else {
      if (state.privacy && !state.arbiter) {
        showPass(sideName(SOUTH), `Both lines are set. Pass the device back to ${sideName(SOUTH)} to open the war.`, startPlay);
      } else {
        startPlay();
      }
    }
  }

  function startPlay() {
    state.phase = 'play';
    state.turn = SOUTH;
    state.ready = { south: true, north: true };
    state.selected = null;
    state.busy = false;
    state.lastMove = null;
    state.notice = '';
    addLog('system', `Both lines are set. ${sideName(SOUTH)} opens the war.`);
    setPhaseUI();
    render();
  }

  /* ------------------------------------------------------------
     Rules engine
     ------------------------------------------------------------ */
  function legalMoves(r, c) {
    const piece = state.board[r][c];
    if (state.phase !== 'play' || !piece || piece.side !== activeSide() || state.over) return [];
    const moves = [];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      const target = state.board[nr][nc];
      if (target && target.side === piece.side) continue;
      moves.push([nr, nc]);
    }
    return moves;
  }

  function hasMoves(side) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = state.board[r][c];
        if (!p || p.side !== side) continue;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
          const t = state.board[nr][nc];
          if (!t || t.side !== side) return true;
        }
      }
    }
    return false;
  }

  function duel(attacker, defender) {
    const a = attacker.rank;
    const b = defender.rank;

    if (a === 'flag' || b === 'flag') {
      if (a === 'flag' && b === 'flag') return { aDies: false, bDies: true, winner: attacker.side };
      if (a === 'flag') return { aDies: true, bDies: false, winner: defender.side };
      return { aDies: false, bDies: true, winner: attacker.side };
    }

    if (a === 'spy' || b === 'spy') {
      if (a === 'spy' && b === 'spy') return { aDies: true, bDies: true, winner: null };
      if (a === 'spy') {
        return b === 'private'
          ? { aDies: true, bDies: false, winner: defender.side }
          : { aDies: false, bDies: true, winner: attacker.side };
      }
      return a === 'private'
        ? { aDies: false, bDies: true, winner: attacker.side }
        : { aDies: true, bDies: false, winner: defender.side };
    }

    const pa = RANKS[a].power;
    const pb = RANKS[b].power;
    if (pa === pb) return { aDies: true, bDies: true, winner: null };
    return pa > pb
      ? { aDies: false, bDies: true, winner: attacker.side }
      : { aDies: true, bDies: false, winner: defender.side };
  }

  function isEnemyBackRow(side, row) {
    return side === SOUTH ? row === 0 : row === ROWS - 1;
  }

  function shiftGuesses(fr, fc, tr, tc, attackerMoves, attackerRemoved, defenderRemoved) {
    const src = `${fr},${fc}`;
    const dst = `${tr},${tc}`;
    for (const side of [SOUTH, NORTH]) {
      const notes = state.guesses[side] || (state.guesses[side] = {});
      if (Object.prototype.hasOwnProperty.call(notes, src)) {
        const rank = notes[src];
        delete notes[src];
        if (attackerMoves) notes[dst] = rank;
        else if (!attackerRemoved) notes[src] = rank;
      }
      if (defenderRemoved) delete notes[dst];
    }
  }

  /* ------------------------------------------------------------
     Turn flow
     ------------------------------------------------------------ */
  async function doMove(sr, sc, tr, tc) {
    const attacker = state.board[sr][sc];
    const defender = state.board[tr][tc];
    if (!attacker || state.over || state.busy) return;

    if (state.mode === MODE_REMOTE) {
      return remoteMove(sr, sc, tr, tc);
    }

    pushHistory();
    state.selected = null;

    if (!defender) {
      state.board[tr][tc] = attacker;
      state.board[sr][sc] = null;
      shiftGuesses(sr, sc, tr, tc, true, false, false);
      state.lastMove = { from: [sr, sc], to: [tr, tc] };
      addLog(attacker.side, `A piece advances ${squareName(sr, sc)} \u2192 ${squareName(tr, tc)}.`);

      if (attacker.rank === 'flag' && isEnemyBackRow(attacker.side, tr)) {
        render();
        endGame(attacker.side, 'the flag reached the far edge');
        return;
      }
      render();
      switchTurn();
      return;
    }

    state.busy = true;
    state.bouting = true;
    render();
    const outcome = duel(attacker, defender);
    await playBout(attacker, defender, outcome, [sr, sc], [tr, tc]);

    state.lastMove = { from: [sr, sc], to: [tr, tc] };
    const attackerDies = outcome.aDies;
    const defenderDies = outcome.bDies;

    if (!attackerDies) attacker.wins = (attacker.wins || 0) + 1;
    if (!defenderDies) defender.wins = (defender.wins || 0) + 1;
    if (attackerDies) state.board[sr][sc] = null;
    if (defenderDies) state.board[tr][tc] = null;
    if (!attackerDies && defenderDies) {
      state.board[tr][tc] = attacker;
      state.board[sr][sc] = null;
    }
    shiftGuesses(sr, sc, tr, tc, !attackerDies && defenderDies, attackerDies, defenderDies);

    addLog(attacker.side, battleVerdict(outcome));
    state.busy = false;
    state.bouting = false;
    render();

    if (defender.rank === 'flag' && defenderDies) {
      endGame(attacker.side, 'the enemy flag was captured');
      return;
    }
    if (attacker.rank === 'flag' && attackerDies) {
      endGame(defender.side, 'the enemy flag was captured');
      return;
    }
    if (!attackerDies && attacker.rank === 'flag' && isEnemyBackRow(attacker.side, tr)) {
      endGame(attacker.side, 'the flag reached the far edge');
      return;
    }
    switchTurn();
  }

  function switchTurn() {
    if (state.over) return;
    const next = other(state.turn);
    state.turn = next;
    state.selected = null;
    state.guessMode = false;
    state.guessTarget = null;

    if (!hasMoves(next)) {
      addLog('system', `${sideName(next)} has no legal orders. The turn passes.`);
      if (!hasMoves(other(next))) {
        render();
        endGame(null, 'neither army can move');
        return;
      }
      state.turn = other(next);
    }

    render();
    if (state.privacy && !state.arbiter) {
      showPass(sideName(state.turn), `Hand the device to ${sideName(state.turn)}. The board is covered until they are ready.`);
    }
  }

  function endGame(winner, reason) {
    state.over = true;
    state.winner = winner;
    state.selected = null;
    state.busy = false;
    passCallback = null;
    hidePass();
    addLog('system', winner
      ? `${sideName(winner)} wins \u2014 ${reason}.`
      : `Draw \u2014 ${reason}.`);
    render();
  }

  /* ------------------------------------------------------------
     Rendering
     ------------------------------------------------------------ */
  function render() {
    setPhaseUI();
    renderBoard();
    buildFiles(isFlipped());
    renderStatus();
    renderNames();
    renderGuessBar();
    renderLog();
    undoBtn.disabled = state.over || state.history.length === 0 || state.busy;
  }

  function renderBoard() {
    const setup = state.phase === 'setup';
    const side = activeSide();
    const moves = !setup && state.selected ? legalMoves(state.selected[0], state.selected[1]) : [];
    const moveSet = new Set(moves.map(([r, c]) => `${r},${c}`));
    const selected = state.selected;
    const setupTarget = (r, c) => {
      if (!setup || !selected) return false;
      if (selected[0] === r && selected[1] === c) return false;
      if (!inHomeZone(side, r)) return false;
      const p = state.board[r][c];
      return !p || p.side === side;
    };
    const focused = document.activeElement;
    const focusSquare = focused && focused.classList && focused.classList.contains('sq')
      ? [focused.dataset.r, focused.dataset.c]
      : null;
    const frag = document.createDocumentFragment();
    const flip = isFlipped();

    for (let dr = 0; dr < ROWS; dr++) {
      for (let dc = 0; dc < COLS; dc++) {
        const r = flip ? ROWS - 1 - dr : dr;
        const c = flip ? COLS - 1 - dc : dc;
        const piece = state.board[r][c];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sq' + ((r + c) % 2 ? ' dark' : '');
        btn.dataset.r = r;
        btn.dataset.c = c;
        if (r < 3 || r > ROWS - 4) btn.classList.add('zone');
        if (setup && inHomeZone(side, r)) btn.classList.add('home');
        if (setup && setupTarget(r, c)) btn.classList.add(piece ? 'swap' : 'move');

        if (!setup && state.lastMove) {
          const [fr, fc] = state.lastMove.from;
          const [tr, tc] = state.lastMove.to;
          if ((r === fr && c === fc) || (r === tr && c === tc)) btn.classList.add('last');
        }

        if (selected && selected[0] === r && selected[1] === c) {
          btn.classList.add('sel');
        }

        if (!setup && moveSet.has(`${r},${c}`)) {
          btn.classList.add(piece ? 'capture' : 'move');
        }

        if (dc === 0) {
          const coord = document.createElement('span');
          coord.className = 'coord';
          coord.textContent = String(ROWS - r);
          btn.appendChild(coord);
        }

        if (state.guessTarget && state.guessTarget[0] === r && state.guessTarget[1] === c) {
          btn.classList.add('is-guess-target');
        }

        if (piece) {
          const info = piece.rank ? RANKS[piece.rank] : null;
          const visible = Boolean(info) && (state.over || state.arbiter || piece.side === side);
          const el = document.createElement('span');
          el.className = `piece ${piece.side}` + (visible ? '' : ' back');
          if (visible) {
            const icon = document.createElement('span');
            icon.className = 'piece-icon';
            icon.innerHTML = insignia(piece.rank);
            const name = document.createElement('span');
            name.className = 'piece-name';
            const full = document.createElement('span');
            full.className = 'piece-name-full';
            full.textContent = info.short;
            const abbr = document.createElement('span');
            abbr.className = 'piece-name-abbr';
            abbr.textContent = info.abbr;
            name.append(full, abbr);
            el.append(icon, name);
            el.title = info.name;
          } else {
            const mark = document.createElement('span');
            mark.className = 'piece-back-mark';
            mark.innerHTML = BACK_MARK;
            el.appendChild(mark);
            el.title = 'Enemy piece';
          }
          if (state.stains && piece.wins) {
            const stains = Math.min(piece.wins, 4);
            for (let i = 0; i < stains; i++) {
              const stain = document.createElement('span');
              stain.className = `piece-stain stain-${i}`;
              stain.setAttribute('aria-hidden', 'true');
              el.appendChild(stain);
            }
          }
          const note = piece.side !== side ? (state.guesses[side] || {})[`${r},${c}`] : null;
          if (note) {
            const tag = document.createElement('span');
            tag.className = 'guess-tag';
            tag.textContent = `?${RANKS[note].abbr}`;
            el.appendChild(tag);
          }
          btn.appendChild(el);
        }

        let label = `${displaySquareName(r, c)}. `;
        if (piece) {
          const info = piece.rank ? RANKS[piece.rank] : null;
          const visible = Boolean(info) && (state.over || state.arbiter || piece.side === side);
          label += visible
            ? `${sideShort(piece.side)} ${info.name}`
            : `${sideShort(piece.side)} piece, hidden`;
        } else {
          label += 'Empty';
        }
        if (!setup && moveSet.has(`${r},${c}`)) label += piece ? '. Capture available' : '. Move available';
        if (setup && setupTarget(r, c)) label += piece ? '. Swap with selected' : '. Move selected here';
        if (piece && piece.wins) label += `. ${piece.wins} bout ${piece.wins === 1 ? 'win' : 'wins'}`;
        const note = piece && piece.side !== side ? (state.guesses[side] || {})[`${r},${c}`] : null;
        if (note) label += `. Your private guess: ${RANKS[note].name}`;
        btn.setAttribute('aria-label', label);
        frag.appendChild(btn);
      }
    }

    boardEl.replaceChildren(frag);
    boardEl.classList.toggle('is-locked', state.busy || state.over || (setup && Boolean(state.ready[side])));
    if (focusSquare) {
      boardEl.querySelector(`.sq[data-r="${focusSquare[0]}"][data-c="${focusSquare[1]}"]`)
        ?.focus({ preventScroll: true });
    }
  }

  function renderGuessBar() {
    if (!guessModeBtn) return;
    const play = state.phase === 'play' && !state.over;
    guessModeBtn.disabled = !play;
    guessModeBtn.classList.toggle('is-active', state.guessMode);
    guessModeBtn.setAttribute('aria-pressed', state.guessMode ? 'true' : 'false');
    guessModeBtn.textContent = state.guessMode ? 'Guess mode: on' : 'Mark guesses';

    let target = state.guessTarget;
    if (target) {
      const [r, c] = target;
      const piece = state.board[r] ? state.board[r][c] : null;
      if (!play || !piece || piece.side === activeSide()) {
        target = null;
        state.guessTarget = null;
      }
    }
    if (!target) {
      guessBar.hidden = true;
      return;
    }
    const [r, c] = target;
    const side = activeSide();
    const existing = (state.guesses[side] || {})[`${r},${c}`] || '';
    guessTargetLabel.textContent = `${displaySquareName(r, c)} — enemy piece`;
    guessRankSelect.value = existing;
    guessSaveBtn.disabled = !guessRankSelect.value;
    guessRemoveBtn.hidden = !existing;
    guessBar.hidden = false;
  }

  function buildGuessOptions() {
    const frag = document.createDocumentFragment();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Choose rank';
    frag.appendChild(placeholder);
    Object.keys(RANKS).forEach((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = `${RANKS[key].name} (${RANKS[key].abbr})`;
      frag.appendChild(opt);
    });
    guessRankSelect.replaceChildren(frag);
  }

  function toggleGuessMode() {
    if (state.phase !== 'play') return;
    state.guessMode = !state.guessMode;
    state.guessTarget = null;
    state.selected = null;
    state.notice = '';
    render();
  }

  function setLocalGuess(r, c, rank) {
    const side = activeSide();
    const piece = state.board[r] ? state.board[r][c] : null;
    if (state.phase !== 'play' || !piece || piece.side === side) return;
    if (!state.guesses[side]) state.guesses[side] = {};
    const key = `${r},${c}`;
    if (rank) state.guesses[side][key] = rank;
    else delete state.guesses[side][key];
    state.guessTarget = null;
    render();
  }

  async function saveRemoteGuess(r, c, rank) {
    if (!remote.active) return;
    state.notice = '';
    try {
      const res = await fetch(`${API_BASE}/api/rooms/${remote.code}/guess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: remote.token, row: r, col: c, rank })
      });
      const data = await res.json();
      if (!res.ok) {
        state.notice = data.error || 'Could not save the note.';
        state.guessTarget = null;
        render();
        return;
      }
      state.guessTarget = null;
      await applyRemote(data, false);
    } catch (err) {
      state.notice = 'Could not reach the room server.';
      render();
    }
  }

  function saveGuess(rank) {
    const target = state.guessTarget;
    if (!target) return;
    const [r, c] = target;
    if (state.mode === MODE_REMOTE) {
      saveRemoteGuess(r, c, rank);
    } else {
      setLocalGuess(r, c, rank);
    }
  }

  function renderStatus() {
    const sub = turnLabel.parentElement.querySelector('.turn-sub');
    const side = activeSide();
    turnDot.classList.toggle('is-north', side === NORTH);
    const myReady = Boolean(state.ready[side]);
    if (state.phase === 'setup') {
      turnLabel.textContent = 'Deployment';
      sub.textContent = `${sideName(side)}'s line`;
      const both = remote.players.south && remote.players.north;
      if (state.mode === MODE_REMOTE && !both) {
        hintEl.textContent = 'Waiting for the second player to join the room\u2026';
      } else if (myReady) {
        hintEl.textContent = state.mode === MODE_REMOTE
          ? 'Line set \u2014 waiting for your opponent to ready.'
          : 'Line set.';
      } else if (state.selected) {
        const [r, c] = state.selected;
        const piece = state.board[r][c];
        hintEl.textContent = piece && piece.rank
          ? `${RANKS[piece.rank].name} selected \u2014 choose another of your pieces to swap, or an empty square in your zone.`
          : 'Choose another of your pieces to swap.';
      } else if (state.mode === MODE_REMOTE && state.ready[other(side)]) {
        hintEl.textContent = 'Opponent is ready. Arrange your line, then click Ready.';
      } else {
        hintEl.textContent = `${sideShort(side)}, arrange your line \u2014 select two pieces to swap, or move one into an empty square.`;
      }
    } else if (state.over) {
      turnLabel.textContent = state.winner ? `${sideName(state.winner)} wins` : 'Draw';
      sub.textContent = '';
      if (state.mode === MODE_REMOTE) {
        hintEl.textContent = state.winner
          ? `${sideName(state.winner)} takes the field. Rematch or leave the room.`
          : 'Neither army can move. The war ends in a draw.';
      } else {
        hintEl.textContent = state.winner
          ? `${sideName(state.winner)} takes the field. Start a new game to redeploy.`
          : 'Neither army can move. The war ends in a draw.';
      }
    } else if (state.mode === MODE_REMOTE) {
      turnLabel.textContent = sideName(state.turn);
      sub.textContent = state.turn === state.mySide ? 'your move' : 'thinking';
      if (!remote.players.north || !remote.players.south) {
        hintEl.textContent = 'Waiting for the second player to join the room\u2026';
      } else if (state.notice) {
        hintEl.textContent = state.notice;
      } else if (state.bouting) {
        hintEl.textContent = 'The arbiter is resolving the challenge\u2026';
      } else if (state.busy) {
        hintEl.textContent = 'Sending your order\u2026';
      } else if (state.guessMode) {
        hintEl.textContent = state.guessTarget
          ? 'Choose a rank for your private note, then Save.'
          : 'Guess mode \u2014 tap an enemy piece to leave a private rank note.';
      } else if (state.turn !== state.mySide) {
        hintEl.textContent = 'Waiting for your opponent to move\u2026';
      } else if (state.selected) {
        const [r, c] = state.selected;
        const piece = state.board[r][c];
        hintEl.textContent = piece && piece.rank
          ? `${RANKS[piece.rank].name} selected \u2014 choose a highlighted square.`
          : 'Choose a highlighted square.';
      } else {
        hintEl.textContent = 'Your move \u2014 select one of your pieces.';
      }
    } else {
      turnLabel.textContent = sideName(state.turn);
      sub.textContent = 'to move';
      if (state.busy) {
        hintEl.textContent = 'The arbiter is resolving a challenge\u2026';
      } else if (state.guessMode) {
        hintEl.textContent = state.guessTarget
          ? 'Choose a rank for your private note, then Save.'
          : 'Guess mode \u2014 tap an enemy piece to leave a private rank note.';
      } else if (state.selected) {
        const [r, c] = state.selected;
        const piece = state.board[r][c];
        hintEl.textContent = piece
          ? `${RANKS[piece.rank].name} selected \u2014 choose a highlighted square.`
          : 'Choose a highlighted square.';
      } else {
        hintEl.textContent = 'Select one of your pieces, then a highlighted square.';
      }
    }

    let south = 0;
    let north = 0;
    for (const row of state.board) {
      for (const p of row) {
        if (!p) continue;
        if (p.side === SOUTH) south++;
        else north++;
      }
    }
    countSouth.textContent = south;
    countNorth.textContent = north;
  }

  function renderLog() {
    logEl.replaceChildren();
    if (!state.log.length) {
      const li = document.createElement('li');
      li.className = 'log-empty';
      li.textContent = 'No orders yet.';
      logEl.appendChild(li);
      return;
    }
    for (let i = state.log.length - 1; i >= 0; i--) {
      const entry = state.log[i];
      const li = document.createElement('li');
      li.className = `log-item log-item--${entry.side}`;
      const tag = document.createElement('b');
      tag.textContent = entry.side === 'system' ? 'ARB ' : `${entry.side === SOUTH ? 'S' : 'N'} `;
      li.appendChild(tag);
      li.appendChild(document.createTextNode(orientText(entry.text)));
      logEl.appendChild(li);
    }
  }

  /* ------------------------------------------------------------
     Interaction
     ------------------------------------------------------------ */
  function onBoardClick(event) {
    const sq = event.target.closest('.sq');
    if (!sq || state.over || state.busy) return;
    const r = Number(sq.dataset.r);
    const c = Number(sq.dataset.c);
    const piece = state.board[r][c];

    if (state.phase === 'setup') {
      onSetupClick(r, c, piece);
      return;
    }

    if (state.guessMode) {
      if (piece && piece.side !== activeSide()) {
        state.guessTarget = [r, c];
        state.selected = null;
        state.notice = '';
      } else {
        state.guessTarget = null;
      }
      render();
      return;
    }

    if (state.mode === MODE_REMOTE && state.turn !== state.mySide) {
      state.selected = null;
      state.notice = 'Waiting for your opponent to move.';
      render();
      return;
    }

    if (state.selected) {
      const [sr, sc] = state.selected;
      if (sr === r && sc === c) {
        state.selected = null;
        render();
        return;
      }
      const legal = legalMoves(sr, sc).some(([mr, mc]) => mr === r && mc === c);
      if (legal) {
        state.notice = '';
        doMove(sr, sc, r, c);
        return;
      }
    }

    if (piece && piece.side === activeSide()) {
      state.selected = [r, c];
      state.notice = '';
    } else {
      state.selected = null;
    }
    render();
  }

  boardEl.addEventListener('click', onBoardClick);

  /* ------------------------------------------------------------
     On-board bout
     ------------------------------------------------------------ */
  function battleVerdict(outcome) {
    if (outcome.aDies && outcome.bDies) return 'Both pieces fall \u2014 the square is left empty.';
    if (outcome.aDies) return 'Defender wins \u2014 the attacker is removed.';
    return 'Attacker wins \u2014 the defender is removed.';
  }

  function playBout(attacker, defender, outcome, from, to) {
    const [fr, fc] = Array.isArray(from) ? from : [];
    const [tr, tc] = Array.isArray(to) ? to : [];
    const fromSq = boardEl.querySelector(`.sq[data-r="${fr}"][data-c="${fc}"]`);
    const toSq = boardEl.querySelector(`.sq[data-r="${tr}"][data-c="${tc}"]`);
    const aEl = fromSq && fromSq.querySelector('.piece');
    const dEl = toSq && toSq.querySelector('.piece');
    if (!aEl || !dEl || fr == null || tr == null) return Promise.resolve();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();

    const flip = isFlipped() ? -1 : 1;
    const dx = (tc - fc) * flip;
    const dy = (tr - fr) * flip;
    for (const el of [aEl, dEl]) {
      el.style.setProperty('--bx', dx);
      el.style.setProperty('--by', dy);
    }
    boardEl.classList.add('is-bouting');
    fromSq.classList.add('is-bout-from');
    toSq.classList.add('is-bout-to');
    aEl.classList.add('is-attacker');
    dEl.classList.add('is-defender');

    const spark = document.createElement('span');
    spark.className = 'bout-spark';
    spark.setAttribute('aria-hidden', 'true');
    toSq.appendChild(spark);

    const timer = window.setTimeout(() => {
      if (outcome.aDies) aEl.classList.add('is-loser');
      if (outcome.bDies) dEl.classList.add('is-loser');
      if (!outcome.aDies && !outcome.bDies) {
        aEl.classList.add('is-winner');
        dEl.classList.add('is-winner');
      } else if (!outcome.aDies) {
        aEl.classList.add('is-winner');
      } else if (!outcome.bDies) {
        dEl.classList.add('is-winner');
      }
    }, 380);

    return sleep(980).then(() => {
      clearTimeout(timer);
      spark.remove();
      boardEl.classList.remove('is-bouting');
      fromSq.classList.remove('is-bout-from');
      toSq.classList.remove('is-bout-to');
      for (const el of [aEl, dEl]) {
        el.classList.remove('is-attacker', 'is-defender', 'is-loser', 'is-winner');
        el.style.removeProperty('--bx');
        el.style.removeProperty('--by');
      }
    });
  }

  /* ------------------------------------------------------------
     Pass-and-play overlay
     ------------------------------------------------------------ */
  let passCallback = null;

  function showPass(title, copy, onDone) {
    if (state.over) return;
    passTitle.textContent = title || sideName(state.turn);
    passBody.textContent = copy || 'Hand the device to your opponent. The board is covered until they are ready.';
    passCallback = onDone || null;
    passOverlay.hidden = false;
    state.busy = true;
    render();
    passReady.focus({ preventScroll: true });
  }

  function hidePass() {
    if (passOverlay.hidden) return;
    passOverlay.hidden = true;
    state.busy = false;
    const cb = passCallback;
    passCallback = null;
    render();
    if (cb) cb();
  }

  passReady.addEventListener('click', () => {
    hidePass();
    boardEl.querySelector('.sq')?.focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------
     Two devices: lobby, room, polling
     ------------------------------------------------------------ */
  function updateModeUI() {
    modeButtons.forEach((btn) => {
      const on = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const remoteMode = state.mode === MODE_REMOTE;
    if (nameSouthInput) nameSouthInput.disabled = remoteMode && state.mySide !== SOUTH;
    if (nameNorthInput) nameNorthInput.disabled = remoteMode && state.mySide !== NORTH;
    if (nameHint) {
      nameHint.textContent = remoteMode
        ? 'Your commander name syncs to the opponent. The other side is read-only.'
        : 'Names appear in the turn banner, the log and the final result.';
    }
    renderNames();
  }

  function showLobby() {
    lobbyActions.hidden = false;
    roomWait.hidden = true;
    waitCode.textContent = '----';
    lobbyTitle.textContent = 'Open a room';
    lobbyLede.textContent = 'Create a room and share the four-character code, or join one your opponent has opened.';
    if (remote.active && remote.code) {
      lobbyTitle.textContent = 'Room open';
      lobbyLede.textContent = 'Share the code or the invite link. The board unlocks when the second player joins.';
      lobbyActions.hidden = true;
      roomWait.hidden = false;
      waitCode.textContent = remote.code;
      const both = remote.players.south && remote.players.north;
      waitCopy.textContent = both
        ? 'Connected. Loading the board\u2026'
        : 'Waiting for the second player to join\u2026';
    }
  }

  function updateRemotePanel() {
    roomPanel.hidden = !remote.active;
    if (!remote.active) return;
    const both = remote.players.south && remote.players.north;
    roomCodeText.textContent = remote.code || '\u2014';
    roomMeta.textContent = remote.side ? `You command ${sideName(remote.side)}` : 'Not connected';
    const foe = remote.side ? sideName(other(remote.side)) : 'Opponent';
    if (state.phase === 'setup') {
      const mine = Boolean(state.ready[remote.side]);
      const theirs = Boolean(state.ready[other(remote.side)]);
      roomOpponent.textContent = both
        ? (theirs ? `${foe} is ready.` : `${foe} is deploying.`)
        : 'Waiting for the other player\u2026';
      roomStatus.textContent = !both ? 'Waiting for opponent'
        : mine ? (theirs ? 'Both lines set' : 'Ready \u2014 waiting')
        : 'Deploying';
      roomStatus.classList.toggle('is-live', both && mine && theirs);
      return;
    }
    roomOpponent.textContent = both ? `${foe} connected.` : 'Waiting for the other player\u2026';
    roomStatus.textContent = both ? 'Live \u2014 server refereeing' : 'Waiting for opponent';
    roomStatus.classList.toggle('is-live', both);
  }

  function setConnected(on) {
    document.body.classList.toggle('remote-connected', on);
    if (on) {
      boardCard.classList.add('in');
      lobbyCard.classList.add('in');
    }
  }

  function resetRemote() {
    clearTimeout(placementTimer);
    placementSeq += 1;
    remote.active = false;
    if (remote.abort) {
      try { remote.abort.abort(); } catch (e) { /* ignore */ }
      remote.abort = null;
    }
    remote.code = null;
    remote.token = null;
    remote.side = null;
    remote.version = 0;
    remote.lastBattleVersion = 0;
    remote.initialized = false;
    remote.players = { south: false, north: false };
    setConnected(false);
    roomPanel.hidden = true;
  }

  async function enterRoom(code, token, side, initial) {
    remote.active = true;
    remote.code = code;
    remote.token = token;
    remote.side = side;
    remote.version = 0;
    remote.lastBattleVersion = 0;
    remote.initialized = false;
    state.mode = MODE_REMOTE;
    state.mySide = side;
    state.selected = null;
    state.busy = false;
    state.notice = '';
    document.body.classList.add('mode-remote');
    document.body.classList.remove('remote-connected');
    saveRoomToken(code, token);
    history.replaceState(null, '', `?room=${code}`);
    updateModeUI();
    updateRemotePanel();
    await applyRemote(initial, false);
    const preferred = loadNames()[side];
    const defaultName = side === SOUTH ? 'South' : 'North';
    if (preferred && preferred !== defaultName && state.names[side] === defaultName) {
      state.names[side] = preferred;
      renderNames();
      queueRemoteName(preferred);
    }
    if (remote.players.south && remote.players.north) {
      setConnected(true);
      showLobby();
    } else {
      showLobby();
      setConnected(false);
      render();
    }
    pollRemote();
  }

  function applyRemote(data, live) {
    if (!data) return Promise.resolve();
    if (remote.initialized && data.version <= remote.version) return Promise.resolve();

    const battle = data.battle && data.battleVersion > remote.lastBattleVersion ? data.battle : null;
    if (data.battleVersion) remote.lastBattleVersion = Math.max(remote.lastBattleVersion, data.battleVersion);
    remote.version = Math.max(remote.version, data.version);
    remote.initialized = true;
    if (data.players) remote.players = data.players;
    if (data.names) {
      state.names = {
        south: cleanName(data.names.south) || 'South',
        north: cleanName(data.names.north) || 'North'
      };
    }

    const after = () => {
      state.board = data.board.map((row) => row.map((p) => (p ? { side: p.side, rank: p.rank, wins: p.wins || 0 } : null)));
      if (remote.side) {
        state.guesses[remote.side] = data.guesses ? { ...data.guesses } : {};
        state.guesses[other(remote.side)] = {};
      }
      state.guessTarget = null;
      state.phase = data.phase === 'setup' ? 'setup' : 'play';
      if (state.phase === 'setup') remote.lastBattleVersion = 0;
      state.ready = data.ready ? { ...data.ready } : { south: true, north: true };
      state.setupSide = remote.side || SOUTH;
      state.turn = data.turn;
      state.over = data.over;
      state.winner = data.winner;
      state.log = data.log || [];
      state.lastMove = data.lastMove || null;
      state.selected = null;
      state.busy = false;
      state.bouting = false;
      renderNames();
      updateRemotePanel();
      setConnected(Boolean(remote.players.south && remote.players.north));
      showLobby();
      render();
    };

    if (!battle || !live) {
      after();
      return Promise.resolve();
    }

    state.busy = true;
    state.bouting = true;
    render();
    return playBout(
      { side: battle.attacker.side },
      { side: battle.defender.side },
      battle.outcome,
      battle.from,
      battle.to
    ).then(after);
  }

  async function pollRemote() {
    while (remote.active) {
      const controller = new AbortController();
      remote.abort = controller;
      try {
        const url = `${API_BASE}/api/rooms/${remote.code}/state?since=${remote.version}` +
          `&token=${encodeURIComponent(remote.token)}`;
        const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!remote.active) return;
        if (res.status === 403 || res.status === 404) {
          remoteLost('This room is no longer available.');
          return;
        }
        if (!res.ok) {
          await sleep(1500);
          continue;
        }
        const data = await res.json();
        if (!remote.active) return;
        await applyRemote(data, true);
      } catch (err) {
        if (!remote.active) return;
        await sleep(1500);
      }
    }
  }

  function remoteLost(message) {
    resetRemote();
    history.replaceState(null, '', location.pathname);
    state.mode = MODE_REMOTE;
    document.body.classList.add('mode-remote');
    updateModeUI();
    showLobby();
    lobbyStatus.textContent = message;
    render();
  }

  async function remoteMove(sr, sc, tr, tc) {
    if (!remote.active || state.busy || state.over || state.phase !== 'play') return;
    state.busy = true;
    state.selected = null;
    state.notice = '';
    render();
    try {
      const res = await fetch(`${API_BASE}/api/rooms/${remote.code}/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: remote.token, from: [sr, sc], to: [tr, tc] })
      });
      const data = await res.json();
      if (!res.ok) {
        state.notice = data.error || 'That move was rejected.';
        state.busy = false;
        render();
        return;
      }
      await applyRemote(data, true);
    } catch (err) {
      state.notice = 'Connection lost \u2014 try again.';
    }
    state.busy = false;
    render();
  }

  let placementSeq = 0;
  let placementTimer = null;
  let saveChain = Promise.resolve();

  function zonePlacement(side) {
    const rows = [];
    for (let offset = 0; offset < 3; offset++) {
      const r = side === SOUTH ? ROWS - 1 - offset : offset;
      const row = [];
      for (let c = 0; c < COLS; c++) {
        const p = state.board[r][c];
        row.push(p && p.side === side ? p.rank : null);
      }
      rows.push(row);
    }
    return rows;
  }

  async function postPlacement(placement, seq, apply = true) {
    const res = await fetch(`${API_BASE}/api/rooms/${remote.code}/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: remote.token, placement })
    });
    const data = await res.json();
    if (!res.ok) {
      if (!state.ready[remote.side]) {
        state.notice = data.error || 'Could not save your line.';
        render();
      }
      return;
    }
    if (!apply || seq !== placementSeq || state.ready[remote.side]) return;
    await applyRemote(data, false);
  }

  function queueRemotePlacement() {
    render();
    if (state.phase !== 'setup' || state.ready[remote.side]) return;
    clearTimeout(placementTimer);
    placementTimer = setTimeout(() => {
      const seq = ++placementSeq;
      const placement = zonePlacement(remote.side);
      saveChain = saveChain.then(() => postPlacement(placement, seq)).catch(() => {});
    }, 180);
  }

  async function remoteReady() {
    if (state.phase !== 'setup' || state.ready[remote.side] || state.busy) return;
    clearTimeout(placementTimer);
    state.busy = true;
    render();
    const seq = ++placementSeq;
    const placement = zonePlacement(remote.side);
    saveChain = saveChain.then(() => postPlacement(placement, seq, false)).catch(() => {});
    await saveChain;
    try {
      const res = await fetch(`${API_BASE}/api/rooms/${remote.code}/ready`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: remote.token })
      });
      const data = await res.json();
      if (!res.ok) {
        state.notice = data.error || 'Could not set your line.';
      } else {
        await applyRemote(data, false);
      }
    } catch (err) {
      state.notice = 'Connection lost \u2014 try again.';
    }
    state.busy = false;
    render();
  }

  async function remoteAction(action) {
    if (!remote.active) return;
    try {
      const res = await fetch(`${API_BASE}/api/rooms/${remote.code}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: remote.token })
      });
      const data = await res.json();
      if (!res.ok) {
        state.notice = data.error || 'That action was rejected.';
        render();
        return;
      }
      if (action === 'rematch') {
        remote.lastBattleVersion = 0;
        state.notice = '';
      }
      await applyRemote(data, true);
    } catch (err) {
      state.notice = 'Connection lost \u2014 try again.';
      render();
    }
  }

  function inviteLink() {
    return `${location.origin}${location.pathname}?room=${remote.code}`;
  }

  function readRoomToken(code) {
    try { return sessionStorage.getItem('gg:token:' + code); } catch (e) { return null; }
  }

  function saveRoomToken(code, token) {
    try { sessionStorage.setItem('gg:token:' + code, token); } catch (e) { /* private mode */ }
  }

  async function copyText(text, button) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (e) {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      copied = document.execCommand('copy');
      area.remove();
    }
    if (!copied) return;
    const old = button.textContent;
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = old; }, 1500);
  }

  function setMode(mode) {
    if (mode === state.mode) return;
    if (mode === MODE_LOCAL) {
      resetRemote();
      state.mode = MODE_LOCAL;
      state.mySide = SOUTH;
      state.notice = '';
      document.body.classList.remove('mode-remote', 'remote-connected');
      history.replaceState(null, '', location.pathname);
      newGame();
      updateModeUI();
      return;
    }
    resetRemote();
    state.mode = MODE_REMOTE;
    state.phase = 'setup';
    state.guesses = { south: {}, north: {} };
    state.guessMode = false;
    state.guessTarget = null;
    state.ready = { south: false, north: false };
    state.selected = null;
    state.busy = false;
    state.over = false;
    state.winner = null;
    state.notice = '';
    state.log = [];
    document.body.classList.add('mode-remote');
    document.body.classList.remove('remote-connected');
    boardCard.classList.add('in');
    lobbyCard.classList.add('in');
    updateModeUI();
    showLobby();
    render();
  }

  function leaveRoom() {
    resetRemote();
    state.phase = 'setup';
    state.guesses = { south: {}, north: {} };
    state.guessMode = false;
    state.guessTarget = null;
    state.ready = { south: false, north: false };
    state.selected = null;
    state.busy = false;
    state.over = false;
    state.notice = '';
    state.log = [];
    state.mode = MODE_REMOTE;
    document.body.classList.add('mode-remote');
    document.body.classList.remove('remote-connected');
    history.replaceState(null, '', location.pathname);
    roomCodeText.textContent = '\u2014';
    roomMeta.textContent = 'Not connected';
    roomOpponent.textContent = 'Waiting for the other player\u2026';
    roomStatus.textContent = 'Not connected';
    roomStatus.classList.remove('is-live');
    lobbyStatus.textContent = 'You left the room.';
    showLobby();
    updateModeUI();
    render();
  }

  async function createRoom() {
    createBtn.disabled = true;
    lobbyStatus.textContent = 'Opening a room\u2026';
    try {
      const res = await fetch(`${API_BASE}/api/rooms`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not open a room.');
      await enterRoom(data.code, data.token, data.side, data.state);
      lobbyStatus.textContent = '';
    } catch (err) {
      lobbyStatus.textContent = err.message || 'Could not open a room.';
    } finally {
      createBtn.disabled = false;
    }
  }

  async function joinRoom(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) {
      lobbyStatus.textContent = 'Enter the four-character room code.';
      return;
    }
    joinBtn.disabled = true;
    lobbyStatus.textContent = `Joining room ${code}\u2026`;
    const saved = readRoomToken(code);
    try {
      const res = await fetch(`${API_BASE}/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saved ? { token: saved } : {})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not join that room.');
      await enterRoom(code, data.token, data.side, data.state);
      lobbyStatus.textContent = '';
    } catch (err) {
      lobbyStatus.textContent = err.message || 'Could not join that room.';
    } finally {
      joinBtn.disabled = false;
    }
  }

  async function initFromUrl() {
    const params = new URLSearchParams(location.search);
    const code = (params.get('room') || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) return;

    state.mode = MODE_REMOTE;
    document.body.classList.add('mode-remote');
    document.body.classList.remove('remote-connected');
    updateModeUI();
    joinInput.value = code;
    lobbyActions.hidden = true;
    roomWait.hidden = false;
    waitCode.textContent = code;
    waitCopy.textContent = 'Connecting to the room\u2026';

    const saved = readRoomToken(code);

    try {
      if (saved) {
        const res = await fetch(`${API_BASE}/api/rooms/${code}/state?since=0&token=${encodeURIComponent(saved)}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          await enterRoom(code, saved, data.you, data);
          return;
        }
      }
      const res = await fetch(`${API_BASE}/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not join that room.');
      await enterRoom(code, data.token, data.side, data.state);
    } catch (err) {
      showLobby();
      lobbyStatus.textContent = err.message || 'Could not join that room.';
    }
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });
  createBtn.addEventListener('click', createRoom);
  joinBtn.addEventListener('click', () => joinRoom(joinInput.value));
  joinInput.addEventListener('input', () => {
    joinInput.value = joinInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  });
  joinInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      joinRoom(joinInput.value);
    }
  });
  $('#copyRoomLink').addEventListener('click', (e) => {
    if (remote.code) copyText(inviteLink(), e.currentTarget);
  });
  $('#copyWaitLink').addEventListener('click', (e) => {
    if (remote.code) copyText(inviteLink(), e.currentTarget);
  });
  $('#cancelRoom').addEventListener('click', leaveRoom);
  $('#leaveRoom').addEventListener('click', leaveRoom);
  shuffleBtn.addEventListener('click', shuffleLine);
  readyBtn.addEventListener('click', () => {
    if (state.mode === MODE_REMOTE) remoteReady();
    else readyLocal();
  });
  remoteResignBtn.addEventListener('click', () => {
    if (!remote.active || state.over) return;
    if (window.confirm(`Resign from this room? ${sideName(remote.side)} loses.`)) {
      remoteAction('resign');
    }
  });
  rematchBtn.addEventListener('click', () => {
    if (!remote.active) return;
    if (!state.over && !window.confirm('Restart for both players? The current game will be abandoned.')) return;
    remoteAction('rematch');
  });

  /* ------------------------------------------------------------
     History / controls
     ------------------------------------------------------------ */
  function pushHistory() {
    state.history.push({
      board: state.board.map((row) => row.map((p) => (p ? { ...p } : null))),
      turn: state.turn,
      over: state.over,
      winner: state.winner,
      log: state.log.map((e) => ({ ...e })),
      lastMove: state.lastMove ? { from: [...state.lastMove.from], to: [...state.lastMove.to] } : null,
      guesses: {
        south: { ...state.guesses.south },
        north: { ...state.guesses.north }
      }
    });
    if (state.history.length > 120) state.history.shift();
  }

  function undo() {
    if (!state.history.length) return;
    const snap = state.history.pop();
    state.board = snap.board;
    state.turn = snap.turn;
    state.over = snap.over;
    state.winner = snap.winner;
    state.log = snap.log;
    state.lastMove = snap.lastMove;
    if (snap.guesses) state.guesses = { south: { ...snap.guesses.south }, north: { ...snap.guesses.north } };
    state.selected = null;
    state.busy = false;
    passOverlay.hidden = true;
    render();
  }

  function addLog(side, text) {
    state.log.push({ side, text });
    if (state.log.length > 200) state.log.shift();
  }

  $('#newGame').addEventListener('click', newGame);
  undoBtn.addEventListener('click', undo);
  $('#resign').addEventListener('click', () => {
    if (state.over) return;
    const loser = state.turn;
    const ok = window.confirm(`${sideName(loser)} resigns. Confirm?`);
    if (!ok) return;
    pushHistory();
    endGame(other(loser), `${sideShort(loser)} resigned`);
  });

  arbiterToggle.addEventListener('change', () => {
    state.arbiter = arbiterToggle.checked;
    if (state.arbiter && !passOverlay.hidden) {
      hidePass();
    }
    render();
  });

  privacyToggle.addEventListener('change', () => {
    state.privacy = privacyToggle.checked;
    if (!state.privacy) hidePass();
  });

  stainToggle.addEventListener('change', () => {
    state.stains = stainToggle.checked;
    render();
  });

  /* ------------------------------------------------------------
     Decorative hero board
     ------------------------------------------------------------ */
  const HERO_PIECES = [
    [1, 1, NORTH, 'colonel'], [1, 3, NORTH, 'five'], [1, 6, NORTH, 'spy'],
    [2, 2, NORTH, 'private'], [2, 4, NORTH, 'flag'], [2, 7, NORTH, 'major'],
    [3, 0, NORTH, 'sergeant'], [3, 5, NORTH, 'captain'],
    [4, 1, SOUTH, 'private'], [4, 3, SOUTH, 'one'], [4, 7, SOUTH, 'spy'],
    [5, 0, SOUTH, 'ltcol'], [5, 4, SOUTH, 'colonel'], [5, 6, SOUTH, 'private'],
    [6, 2, SOUTH, 'flag'], [6, 5, SOUTH, 'two'], [6, 8, SOUTH, 'sergeant']
  ];

  function buildHeroBoard() {
    const host = document.getElementById('heroBoard');
    if (!host) return;
    const map = new Map(HERO_PIECES.map(([r, c, side, rank]) => [`${r},${c}`, { side, rank }]));
    const frag = document.createDocumentFragment();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const sq = document.createElement('div');
        sq.className = 'hero-sq' + ((r + c) % 2 ? ' dark' : '');
        const piece = map.get(`${r},${c}`);
        if (piece) {
          const el = document.createElement('span');
          el.className = `hero-piece ${piece.side}`;
          el.textContent = RANKS[piece.rank].abbr;
          sq.appendChild(el);
        }
        frag.appendChild(sq);
      }
    }
    host.replaceChildren(frag);
  }

  /* ------------------------------------------------------------
     Rank ladder + files
     ------------------------------------------------------------ */
  const LADDER_NOTES = {
    spy: 'Kills every officer. Dies to any private.',
    private: 'Dies to everything except the spy and the flag.',
    flag: 'Loses every challenge. Hide it, or race it home.'
  };

  function buildLadder() {
    const host = document.getElementById('ladder');
    if (!host) return;
    const order = ['five', 'four', 'three', 'two', 'one', 'colonel', 'ltcol', 'major',
      'captain', 'firstlt', 'secondlt', 'sergeant', 'private', 'spy', 'flag'];
    const frag = document.createDocumentFragment();
    order.forEach((key, i) => {
      const rank = RANKS[key];
      const li = document.createElement('li');
      if (LADDER_NOTES[key]) li.classList.add('is-special');

      const num = document.createElement('span');
      num.className = 'ladder-rank';
      num.textContent = String(i + 1).padStart(2, '0');

      const chip = document.createElement('span');
      chip.className = 'ladder-chip';
      chip.textContent = rank.abbr;

      const name = document.createElement('span');
      name.className = 'ladder-name';
      name.textContent = rank.name;

      const count = document.createElement('span');
      count.className = 'ladder-count';
      count.textContent = `\u00d7${COUNTS[key]}`;

      li.append(num, chip, name, count);
      if (LADDER_NOTES[key]) {
        const note = document.createElement('span');
        note.className = 'ladder-note';
        note.textContent = LADDER_NOTES[key];
        li.appendChild(note);
      }
      frag.appendChild(li);
    });
    host.replaceChildren(frag);
  }

  function buildFiles(flip) {
    const frag = document.createDocumentFragment();
    const letters = flip ? [...FILES].reverse() : FILES;
    letters.forEach((letter) => {
      const span = document.createElement('span');
      span.textContent = letter;
      frag.appendChild(span);
    });
    filesEl.replaceChildren(frag);
  }

  /* ------------------------------------------------------------
     Scroll reveals
     ------------------------------------------------------------ */
  function setupReveals() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const siblings = Array.from(el.parentElement.children).filter((n) => n.classList.contains('reveal'));
        const index = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = `${Math.min(index, 5) * 70}ms`;
        el.classList.add('in');
        observer.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el) => observer.observe(el));
  }

  nameSouthInput.addEventListener('input', () => {
    if (state.mode === MODE_REMOTE && state.mySide !== SOUTH) return;
    applyName(SOUTH, nameSouthInput.value, state.mode === MODE_REMOTE);
  });
  nameSouthInput.addEventListener('blur', () => {
    if (state.mode === MODE_REMOTE && state.mySide !== SOUTH) return;
    applyName(SOUTH, nameSouthInput.value, state.mode === MODE_REMOTE);
  });
  nameNorthInput.addEventListener('input', () => {
    if (state.mode === MODE_REMOTE && state.mySide !== NORTH) return;
    applyName(NORTH, nameNorthInput.value, state.mode === MODE_REMOTE);
  });
  nameNorthInput.addEventListener('blur', () => {
    if (state.mode === MODE_REMOTE && state.mySide !== NORTH) return;
    applyName(NORTH, nameNorthInput.value, state.mode === MODE_REMOTE);
  });

  guessModeBtn.addEventListener('click', toggleGuessMode);
  guessRankSelect.addEventListener('change', () => {
    guessSaveBtn.disabled = !guessRankSelect.value;
  });
  guessSaveBtn.addEventListener('click', () => {
    if (guessRankSelect.value) saveGuess(guessRankSelect.value);
  });
  guessRemoveBtn.addEventListener('click', () => saveGuess(null));
  guessCloseBtn.addEventListener('click', () => {
    state.guessTarget = null;
    render();
  });

  /* ------------------------------------------------------------
     Boot
     ------------------------------------------------------------ */
  buildGuessOptions();
  buildHeroBoard();
  buildLadder();
  buildFiles();
  setupReveals();

  const bootRoom = new URLSearchParams(location.search).get('room');
  if (bootRoom) {
    state.mode = MODE_REMOTE;
    document.body.classList.add('mode-remote');
    updateModeUI();
  }
  newGame();
  if (bootRoom) initFromUrl();

  if (new URLSearchParams(location.search).has('debug')) {
    window.__gg = { state, remote, duel, RANKS, render, newGame, legalMoves, applyRemote, enterRoom };
  }
})();
