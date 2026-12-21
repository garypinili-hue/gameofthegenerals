# Game of the Generals — Salpakan

Static, no-build website for the Filipino board game. Four files carry everything:

- `index.html` — page structure and copy (hero, play, rules, ranks, history, strategy).
- `styles.css` — all styling: ink/paper/brass "field dossier" theme, responsive board, overlays.
- `game.js` — the playable 9×8 hidden-rank engine and UI in one IIFE.
- `server.py` — dependency-free static server plus the room API used by two-device play.

## Run

```bash
python3 server.py
```

Serves on port 12000 (override with `PORT`). Plain `python3 -m http.server` still serves the
one-device game, but the "2 devices" mode needs `server.py`.

## Play modes

- **1 device** — hot-seat pass-and-play; the engine runs in the browser.
- **2 devices** — one player creates a four-character room, the other opens the invite link or
  enters the code. Moves post to `server.py`, which referees and returns a per-player view with
  the opponent's ranks stripped. Browsers poll for changes with a 20-second long poll.

## Remote board orientation

- `isFlipped()` is true only in remote play when `remote.side === NORTH`. `renderBoard()` walks
  display rows/columns and maps each back to authoritative `data-r` / `data-c` values, so clicks,
  legal moves, setup swaps and server payloads always use the fixed south/north coordinates.
- The file strip is reversed for a flipped board, the first display column carries the rank labels,
  and `displaySquareName()` / `orientText()` translate square names for labels, aria text and the
  arbiter log. The battle lunge vector is also inverted so a north player's attacker still moves
  toward the enemy. Local hot-seat keeps the fixed South-at-bottom view.

## Commander names

- Local names live in `state.names` and `localStorage["gg.names"]`; the Commander panel edits both.
- Remote names are stored on the room (`Room.names`), returned in every view, and changed with
  `POST /api/rooms/<code>/name`. The client debounces the edit, sends it with the room token, and
  only enables the player's own input. Server log lines use the room's display names.
- `sideName()` is the single display helper; do not hardcode "Army of the South" in new UI copy.

## Deployment phase

Both modes open in `phase: 'setup'`. Each player freely rearranges the 21 pieces inside their own
three rows (rows 5–7 for South, 0–2 for North): tap two pieces to swap, or a piece then an empty
square to slide it. `Ready` locks that line. In local play the device passes to the other player
between lines; in a room each client debounces its line to `POST /api/rooms/:code/setup` and then
calls `POST /api/rooms/:code/ready`. The server validates the placement against the exact 21-piece
army, redacts enemy ranks as usual, and only flips to `phase: 'play'` when both lines are set.
`Rematch` returns a room to deployment. Moves, resign and rematch are rejected during setup.

## Game rules encoded

- 21 pieces per side: five generals, seven officers, two spies, six privates, one flag.
- Every piece moves one square orthogonally; no diagonals or jumping.
- Higher rank wins a challenge; equal ranks remove both pieces.
- Spy beats every officer but loses to a private; a private loses to everything except the spy and the flag.
- Flag loses every challenge. Win by capturing the enemy flag or marching your own flag to the far edge.

## Private intel (guesses)

- `state.guesses` holds a separate `{ "r,c": rank }` map for each side. `guessMode` is a board
  tool; tapping an enemy piece opens `#guessBar`, where the player chooses a rank to save, edit or
  remove. The marker is a small `?ABBR` tag on the enemy piece.
- Local play shows only the active side's guesses; the other side's notes stay hidden.
- Remote guesses live in `Room.guesses`. `POST /api/rooms/<code>/guess` accepts
  `{token, row, col, rank}` (rank `null` removes); the room view includes only the caller's map.
  Never add the opponent's guesses to a view.
- `shift_guesses()` in `Room.move` and `shiftGuesses()` in the local engine move a note with its
  piece and drop notes on captured pieces. Rematch clears all notes.

## Board and battle dressing

- The board is a top-down plains field: layered grass/dirt gradients plus grain on `.board`, a
  `minmax(0, 1fr)` 9×8 grid so every tile stays square, and a thin grid. Dirt deployment zones,
  a dashed front line at the zone edges, and grass tufts/pebbles on the neutral rows are CSS
  only. The board keeps `aspect-ratio: 9 / 8`; check square tiles after changing piece fonts.
- Pieces render an SVG insignia above the rank word (`insignia()` / `.piece-icon`, `.piece-name`).
  The name contains a full span and an abbreviation span; the full word shows on desktop and the
  compact abbreviation (PVT, SGT, 5★, …) takes over below 720px so labels never clip. Insignia sizes
  use container queries against the square; check the smallest phone layout after changing width or
  padding.
- Challenges play out on the board (`playBout()`), not in a modal. The attacker lunges, the
  defender braces, a spark/ring flashes at the target, and the loser fades before the server or
  local board applies the outcome. The battle payload carries `from`/`to` so remote clients can
  animate the same squares. Both pieces keep their existing face-up/face-down treatment; no rank
  is revealed by the bout. The arbiter log records only the outcome (attacker wins, defender wins,
  both fall); `prefers-reduced-motion` settles instantly.
- Every piece carries a `wins` count. The surviving piece increments it in local play and in
  `Room.move`; the room view publishes wins even for hidden enemy pieces. The room battle payload
  sends only each side, never a rank. With the Orders
  `Battle stains` switch on, each win adds a rust splatter to the piece corner (max four).

## Notes

- `?debug=1` exposes `window.__gg` (state, remote, duel, render) for browser tests; it is not
  loaded otherwise.
- Tests live outside the repo (temporary `/tmp/ggtest3` here): `test.js` (local flow, square
  tiles, verdict tags, stains toggle, split), `api_test.py` and `test_server.py` (room API and
  engine, including wins), `remote_test.js` (two browsers, deployment, battle, stains, reload).
- No dependencies and no build step; fonts come from Google Fonts with system fallbacks.

## Deployment

- `render.yaml` runs the single Python process on Render's free web plan; it serves the site and the
  room API on one origin. `Dockerfile` covers other container hosts.
- The static site is also published on GitHub Pages (`garypinili-hue.github.io/gameofthegenerals`).
  `game.js` detects a `github.io` host and points the room API at the Render service; local and Render
  origins use same-origin requests. Override with `window.SALPAKAN_API`.
- The room API sends `Access-Control-Allow-Origin: *` and answers `OPTIONS` so the Pages frontend can
  use it. Only the site files are served; source, docs, and deploy files are not.
- Free Render instances sleep after inactivity; the first room request can take about a minute.

