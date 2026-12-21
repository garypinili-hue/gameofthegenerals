#!/usr/bin/env python3
"""Game of the Generals — static site plus a tiny authoritative room server.

Serves the static site and a small JSON API used by the "2 devices" mode.
Rooms are held in memory; each device polls for state changes and moves are
resolved here, so hidden ranks never reach the opponent's browser.
"""

import json
import os
import random
import re
import secrets
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC_PATHS = {"/", "/index.html", "/styles.css", "/game.js", "/favicon.ico", "/robots.txt"}

COLS, ROWS = 9, 8
SOUTH, NORTH = "south", "north"
FILES = "ABCDEFGHI"

RANKS = {
    "five": {"name": "Five-Star General", "power": 13},
    "four": {"name": "Four-Star General", "power": 12},
    "three": {"name": "Three-Star General", "power": 11},
    "two": {"name": "Two-Star General", "power": 10},
    "one": {"name": "One-Star General", "power": 9},
    "colonel": {"name": "Colonel", "power": 8},
    "ltcol": {"name": "Lieutenant Colonel", "power": 7},
    "major": {"name": "Major", "power": 6},
    "captain": {"name": "Captain", "power": 5},
    "firstlt": {"name": "First Lieutenant", "power": 4},
    "secondlt": {"name": "Second Lieutenant", "power": 3},
    "sergeant": {"name": "Sergeant", "power": 2},
    "private": {"name": "Private", "power": 1},
    "spy": {"name": "Spy", "power": 0},
    "flag": {"name": "Flag", "power": -1},
}

ARMY = [
    "five", "four", "three", "two", "one",
    "colonel", "ltcol", "major", "captain", "firstlt", "secondlt", "sergeant",
    "spy", "spy",
    "private", "private", "private", "private", "private", "private",
    "flag",
]

# (row offset from the home edge, column)
SLOTS = [
    (0, 0), (0, 1), (0, 2), (0, 3), (0, 4), (0, 5), (0, 6), (0, 7), (0, 8),
    (1, 0), (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8),
    (2, 2), (2, 4), (2, 6),
]

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
CODE_RE = re.compile(r"^[A-Z0-9]{4}$")


def other(side):
    return NORTH if side == SOUTH else SOUTH


def side_name(side):
    return "Army of the South" if side == SOUTH else "Army of the North"


def clean_name(value):
    text = " ".join(str(value or "").split())[:18]
    return text or None


def square_name(row, col):
    return f"{FILES[col]}{ROWS - row}"


def is_enemy_back_row(side, row):
    return row == 0 if side == SOUTH else row == ROWS - 1


def place_army(board, side):
    pieces = ARMY[:]
    random.shuffle(pieces)
    back_slots = [i for i, (offset, _) in enumerate(SLOTS) if offset == 0]
    flag_index = pieces.index("flag")
    target = random.choice(back_slots)
    pieces[flag_index], pieces[target] = pieces[target], pieces[flag_index]
    for i, (offset, col) in enumerate(SLOTS):
        row = ROWS - 1 - offset if side == SOUTH else offset
        column = col if side == SOUTH else COLS - 1 - col
        board[row][column] = {"side": side, "rank": pieces[i], "wins": 0}


def new_board():
    board = [[None for _ in range(COLS)] for _ in range(ROWS)]
    place_army(board, NORTH)
    place_army(board, SOUTH)
    return board


def duel(attacker, defender):
    a, b = attacker["rank"], defender["rank"]
    if a == "flag" or b == "flag":
        if a == "flag" and b == "flag":
            return {"aDies": False, "bDies": True, "winner": attacker["side"]}
        if a == "flag":
            return {"aDies": True, "bDies": False, "winner": defender["side"]}
        return {"aDies": False, "bDies": True, "winner": attacker["side"]}

    if a == "spy" or b == "spy":
        if a == "spy" and b == "spy":
            return {"aDies": True, "bDies": True, "winner": None}
        if a == "spy":
            if b == "private":
                return {"aDies": True, "bDies": False, "winner": defender["side"]}
            return {"aDies": False, "bDies": True, "winner": attacker["side"]}
        if a == "private":
            return {"aDies": False, "bDies": True, "winner": attacker["side"]}
        return {"aDies": True, "bDies": False, "winner": defender["side"]}

    pa, pb = RANKS[a]["power"], RANKS[b]["power"]
    if pa == pb:
        return {"aDies": True, "bDies": True, "winner": None}
    if pa > pb:
        return {"aDies": False, "bDies": True, "winner": attacker["side"]}
    return {"aDies": True, "bDies": False, "winner": defender["side"]}


def battle_summary(attacker, defender, outcome):
    if outcome["aDies"] and outcome["bDies"]:
        return "Both pieces fall \u2014 the square is left empty."
    if outcome["aDies"]:
        return "Defender wins \u2014 the attacker is removed."
    return "Attacker wins \u2014 the defender is removed."


def legal_destinations(board, row, col, side):
    moves = []
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nr, nc = row + dr, col + dc
        if 0 <= nr < ROWS and 0 <= nc < COLS:
            target = board[nr][nc]
            if target is None or target["side"] != side:
                moves.append((nr, nc))
    return moves


def has_moves(board, side):
    for row in range(ROWS):
        for col in range(COLS):
            piece = board[row][col]
            if piece and piece["side"] == side and legal_destinations(board, row, col, side):
                return True
    return False


class Room:
    def __init__(self, code):
        self.code = code
        self.tokens = {}
        self.condition = threading.Condition()
        self.version = 0
        self.created = time.time()
        self.last_active = time.time()
        self.phase = "setup"
        self.ready = {SOUTH: False, NORTH: False}
        self.names = {SOUTH: "South", NORTH: "North"}
        self.board = new_board()
        self.turn = SOUTH
        self.over = False
        self.winner = None
        self.log = [{"side": "system", "text": f"Deployment. {self.names[SOUTH]} arranges its line first."}]
        self.last_move = None
        self.battle = None
        self.battle_version = 0
        self.guesses = {SOUTH: {}, NORTH: {}}
        self.version = 1

    # -- helpers -------------------------------------------------
    def touch(self):
        self.last_active = time.time()

    def side_for(self, token):
        for side, value in self.tokens.items():
            if value == token:
                return side
        return None

    def players(self):
        return {"south": SOUTH in self.tokens, "north": NORTH in self.tokens}

    def display_name(self, side):
        return self.names.get(side) or side_name(side)

    def set_name(self, side, name):
        value = clean_name(name)
        if value:
            self.names[side] = value

    def set_guess(self, side, row, col, rank):
        if self.phase != "play":
            return "Both armies must deploy first."
        if self.over:
            return "The game is over."
        if not (0 <= row < ROWS and 0 <= col < COLS):
            return "Bad square."
        piece = self.board[row][col]
        if not piece or piece["side"] == side:
            return "Choose an enemy piece."
        key = f"{row},{col}"
        if rank is None:
            self.guesses[side].pop(key, None)
        elif isinstance(rank, str) and rank in RANKS:
            self.guesses[side][key] = rank
        else:
            return "Unknown rank."
        return None

    def shift_guesses(self, fr, fc, tr, tc, attacker_moves, attacker_removed, defender_removed):
        src = f"{fr},{fc}"
        dst = f"{tr},{tc}"
        for side in (SOUTH, NORTH):
            notes = self.guesses[side]
            if src in notes:
                rank = notes.pop(src)
                if attacker_moves:
                    notes[dst] = rank
                elif not attacker_removed:
                    notes[src] = rank
            if defender_removed:
                notes.pop(dst, None)

    def view(self, side):
        board = []
        for row in self.board:
            out = []
            for piece in row:
                if piece is None:
                    out.append(None)
                else:
                    reveal = self.over or piece["side"] == side
                    out.append({
                        "side": piece["side"],
                        "rank": piece["rank"] if reveal else None,
                        "wins": piece.get("wins", 0),
                    })
            board.append(out)
        return {
            "code": self.code,
            "you": side,
            "board": board,
            "phase": self.phase,
            "ready": {"south": self.ready[SOUTH], "north": self.ready[NORTH]},
            "turn": self.turn,
            "over": self.over,
            "winner": self.winner,
            "log": self.log[-80:],
            "lastMove": self.last_move,
            "battle": self.battle,
            "battleVersion": self.battle_version,
            "version": self.version,
            "players": self.players(),
            "names": {SOUTH: self.names[SOUTH], NORTH: self.names[NORTH]},
            "guesses": dict(self.guesses[side]),
        }

    def bump(self):
        self.version += 1
        self.touch()
        with self.condition:
            self.condition.notify_all()

    def set_line(self, side, placement):
        if not isinstance(placement, list) or len(placement) != 3:
            return "Send three rows of nine squares."
        ranks = []
        rows = []
        for row in placement:
            if not isinstance(row, list) or len(row) != COLS:
                return "Send three rows of nine squares."
            clean = []
            for cell in row:
                if cell is None:
                    clean.append(None)
                    continue
                if not isinstance(cell, str) or cell not in RANKS:
                    return "That is not a valid rank."
                clean.append(cell)
                ranks.append(cell)
            rows.append(clean)
        if sorted(ranks) != sorted(ARMY):
            return "That is not your army."
        for offset, cells in enumerate(rows):
            row = ROWS - 1 - offset if side == SOUTH else offset
            for col, cell in enumerate(cells):
                self.board[row][col] = {"side": side, "rank": cell, "wins": 0} if cell else None
        return None

    def set_ready(self, side):
        if self.phase != "setup" or self.ready[side]:
            return
        self.ready[side] = True
        self.log.append({"side": "system", "text": f"{self.display_name(side)} has set its line."})
        if self.ready[SOUTH] and self.ready[NORTH]:
            self.phase = "play"
            self.turn = SOUTH
            self.log.append({
                "side": "system",
                "text": f"Both lines are set. {self.display_name(SOUTH)} opens the war.",
            })

    # -- game ----------------------------------------------------
    def finish(self, winner, reason):
        self.over = True
        self.winner = winner
        if winner:
            self.log.append({"side": "system", "text": f"{self.display_name(winner)} wins \u2014 {reason}."})
        else:
            self.log.append({"side": "system", "text": f"Draw \u2014 {reason}."})

    def advance_turn(self):
        nxt = other(self.turn)
        self.turn = nxt
        if not has_moves(self.board, nxt):
            self.log.append({
                "side": "system",
                "text": f"{self.display_name(nxt)} has no legal orders. The turn passes.",
            })
            back = other(nxt)
            if not has_moves(self.board, back):
                self.finish(None, "neither army can move")
            else:
                self.turn = back

    def move(self, side, fr, fc, tr, tc):
        self.battle = None
        self.battle_version = 0
        attacker = self.board[fr][fc]
        defender = self.board[tr][tc]

        if defender is None:
            self.board[tr][tc] = attacker
            self.board[fr][fc] = None
            self.shift_guesses(fr, fc, tr, tc, True, False, False)
            self.last_move = {"from": [fr, fc], "to": [tr, tc]}
            self.log.append({
                "side": side,
                "text": f"A piece advances {square_name(fr, fc)} \u2192 {square_name(tr, tc)}.",
            })
            if attacker["rank"] == "flag" and is_enemy_back_row(side, tr):
                self.finish(side, "the flag reached the far edge")
                return
            self.advance_turn()
            return

        outcome = duel(attacker, defender)
        if not outcome["aDies"]:
            attacker["wins"] = attacker.get("wins", 0) + 1
        if not outcome["bDies"]:
            defender["wins"] = defender.get("wins", 0) + 1
        if outcome["aDies"]:
            self.board[fr][fc] = None
        if outcome["bDies"]:
            self.board[tr][tc] = None
        if not outcome["aDies"] and outcome["bDies"]:
            self.board[tr][tc] = attacker
            self.board[fr][fc] = None
        self.shift_guesses(fr, fc, tr, tc, (not outcome["aDies"] and outcome["bDies"]), outcome["aDies"], outcome["bDies"])
        self.last_move = {"from": [fr, fc], "to": [tr, tc]}

        summary = battle_summary(attacker, defender, outcome)
        self.log.append({"side": side, "text": summary})
        self.battle = {
            "attacker": {"side": attacker["side"]},
            "defender": {"side": defender["side"]},
            "outcome": outcome,
            "from": [fr, fc],
            "to": [tr, tc],
            "square": square_name(tr, tc),
            "summary": summary,
        }
        self.battle_version = self.version + 1

        if defender["rank"] == "flag" and outcome["bDies"]:
            self.finish(attacker["side"], "the enemy flag was captured")
        elif attacker["rank"] == "flag" and outcome["aDies"]:
            self.finish(defender["side"], "the enemy flag was captured")
        elif (not outcome["aDies"] and attacker["rank"] == "flag"
              and is_enemy_back_row(attacker["side"], tr)):
            self.finish(attacker["side"], "the flag reached the far edge")
        else:
            self.advance_turn()

    def resign(self, side):
        self.battle = None
        self.battle_version = 0
        self.finish(other(side), f"{self.display_name(side)} resigned")

    def rematch(self):
        self.phase = "setup"
        self.ready = {SOUTH: False, NORTH: False}
        self.board = new_board()
        self.turn = SOUTH
        self.over = False
        self.winner = None
        self.log = [{"side": "system", "text": "New orders. Both armies muster again \u2014 arrange your lines."}]
        self.last_move = None
        self.battle = None
        self.battle_version = 0
        self.guesses = {SOUTH: {}, NORTH: {}}


ROOMS = {}
ROOMS_LOCK = threading.Lock()
MAX_ROOMS = 500


def prune_rooms():
    cutoff = time.time() - 12 * 3600
    stale = [code for code, room in ROOMS.items() if room.last_active < cutoff]
    for code in stale:
        del ROOMS[code]


def new_code():
    while True:
        code = "".join(random.choice(CODE_ALPHABET) for _ in range(4))
        if code not in ROOMS:
            return code


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    # -- plumbing ------------------------------------------------
    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if not length:
            return {}
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return None

    def api_parts(self):
        parsed = urlparse(self.path)
        parts = [p for p in parsed.path.split("/") if p]
        query = parse_qs(parsed.query)
        return parts, query

    def get_room(self, code):
        return ROOMS.get(code)

    # -- routes --------------------------------------------------
    def do_GET(self):
        if not self.path.startswith("/api/"):
            if urlparse(self.path).path not in PUBLIC_PATHS:
                return self.send_error(404)
            return super().do_GET()

        parts, query = self.api_parts()
        # /api/rooms/<code>/state
        if len(parts) == 4 and parts[1] == "rooms" and parts[3] == "state":
            return self.handle_state(parts[2], query)
        self.send_json({"error": "Not found"}, 404)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    def do_HEAD(self):
        if urlparse(self.path).path not in PUBLIC_PATHS:
            return self.send_error(404)
        super().do_HEAD()

    def do_POST(self):
        if not self.path.startswith("/api/"):
            self.send_error(404)
            return

        parts, _ = self.api_parts()
        body = self.read_json()
        if body is None:
            return self.send_json({"error": "Invalid JSON"}, 400)

        if parts == ["api", "rooms"]:
            return self.handle_create()
        if len(parts) == 4 and parts[1] == "rooms":
            code = parts[2].upper()
            action = parts[3]
            if action == "join":
                return self.handle_join(code, body)
            if action == "setup":
                return self.handle_setup(code, body)
            if action == "ready":
                return self.handle_ready(code, body)
            if action == "move":
                return self.handle_move(code, body)
            if action == "resign":
                return self.handle_resign(code, body)
            if action == "guess":
                return self.handle_guess(code, body)
            if action == "rematch":
                return self.handle_rematch(code, body)
            if action == "name":
                return self.handle_name(code, body)
        self.send_json({"error": "Not found"}, 404)

    # -- handlers ------------------------------------------------
    def handle_create(self):
        with ROOMS_LOCK:
            if len(ROOMS) >= MAX_ROOMS:
                prune_rooms()
            if len(ROOMS) >= MAX_ROOMS:
                return self.send_json({"error": "The server is full. Try later."}, 503)
            code = new_code()
            room = Room(code)
            token = secrets.token_urlsafe(18)
            room.tokens[SOUTH] = token
            ROOMS[code] = room
        self.send_json({
            "code": code,
            "token": token,
            "side": SOUTH,
            "state": room.view(SOUTH),
        }, 201)

    def handle_join(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        token = body.get("token")
        with room.condition:
            existing = room.side_for(token) if token else None
            if existing:
                room.touch()
                return self.send_json({
                    "code": code,
                    "token": token,
                    "side": existing,
                    "state": room.view(existing),
                })
            if NORTH in room.tokens:
                return self.send_json({"error": "That room is already full."}, 409)
            token = secrets.token_urlsafe(18)
            room.tokens[NORTH] = token
            room.touch()
            room.version += 1
            room.condition.notify_all()
            state = room.view(NORTH)
        self.send_json({"code": code, "token": token, "side": NORTH, "state": state})

    def handle_setup(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        side = room.side_for(body.get("token"))
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)
        with room.condition:
            if room.phase != "setup":
                return self.send_json({"error": "Deployment is closed."}, 409)
            if room.ready[side]:
                return self.send_json({"error": "Your line is already set."}, 409)
            error = room.set_line(side, body.get("placement"))
            if error:
                return self.send_json({"error": error}, 400)
            room.bump()
            payload = room.view(side)
        self.send_json(payload)

    def handle_ready(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        side = room.side_for(body.get("token"))
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)
        with room.condition:
            if room.phase != "setup":
                return self.send_json({"error": "The game has already begun."}, 409)
            if not room.players()["north"] or not room.players()["south"]:
                return self.send_json({"error": "Waiting for the second player."}, 409)
            if not room.ready[side]:
                room.set_ready(side)
                room.bump()
            payload = room.view(side)
        self.send_json(payload)

    def handle_state(self, code, query):
        room = self.get_room(code.upper())
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        token = (query.get("token") or [""])[0]
        side = room.side_for(token)
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)
        try:
            since = int((query.get("since") or ["0"])[0])
        except ValueError:
            since = 0

        deadline = time.time() + 20
        with room.condition:
            while room.version <= since and time.time() < deadline:
                room.condition.wait(timeout=max(0.05, deadline - time.time()))
            room.touch()
            payload = room.view(side)
        self.send_json(payload)

    def handle_move(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        side = room.side_for(body.get("token"))
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)

        if not room.players()["north"] or not room.players()["south"]:
            return self.send_json({"error": "Waiting for the second player."}, 409)

        if room.phase != "play":
            return self.send_json({"error": "Both armies must deploy first."}, 409)

        try:
            (fr, fc), (tr, tc) = body.get("from"), body.get("to")
            fr, fc, tr, tc = int(fr), int(fc), int(tr), int(tc)
        except (TypeError, ValueError):
            return self.send_json({"error": "Bad move."}, 400)

        with room.condition:
            if room.over:
                return self.send_json({"error": "The game is over."}, 409)
            if room.turn != side:
                return self.send_json({"error": "It is not your turn."}, 409)
            if not (0 <= fr < ROWS and 0 <= fc < COLS and 0 <= tr < ROWS and 0 <= tc < COLS):
                return self.send_json({"error": "Square is off the board."}, 400)
            piece = room.board[fr][fc]
            if not piece or piece["side"] != side:
                return self.send_json({"error": "That is not your piece."}, 400)
            if abs(fr - tr) + abs(fc - tc) != 1:
                return self.send_json({"error": "Pieces move one square orthogonally."}, 400)
            target = room.board[tr][tc]
            if target and target["side"] == side:
                return self.send_json({"error": "That square holds your own piece."}, 400)

            room.move(side, fr, fc, tr, tc)
            room.bump()
            payload = room.view(side)
        self.send_json(payload)

    def handle_name(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        side = room.side_for(body.get("token"))
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)
        with room.condition:
            room.set_name(side, body.get("name"))
            room.bump()
            payload = room.view(side)
        self.send_json(payload)

    def handle_guess(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        side = room.side_for(body.get("token"))
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)
        try:
            row = int(body.get("row"))
            col = int(body.get("col"))
        except (TypeError, ValueError):
            return self.send_json({"error": "Bad square."}, 400)
        rank = body.get("rank")
        if rank in ("", None):
            rank = None
        with room.condition:
            error = room.set_guess(side, row, col, rank)
            if error:
                status = 409 if error in ("Both armies must deploy first.", "The game is over.") else 400
                return self.send_json({"error": error}, status)
            room.bump()
            payload = room.view(side)
        self.send_json(payload)

    def handle_resign(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        side = room.side_for(body.get("token"))
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)
        with room.condition:
            if room.phase != "play":
                return self.send_json({"error": "The game has not started."}, 409)
            if room.over:
                return self.send_json({"error": "The game is over."}, 409)
            room.resign(side)
            room.bump()
            payload = room.view(side)
        self.send_json(payload)

    def handle_rematch(self, code, body):
        room = self.get_room(code)
        if not room:
            return self.send_json({"error": "Room not found."}, 404)
        side = room.side_for(body.get("token"))
        if not side:
            return self.send_json({"error": "Not a player in this room."}, 403)
        with room.condition:
            if room.phase != "play":
                return self.send_json({"error": "The armies are still deploying."}, 409)
            room.rematch()
            room.bump()
            payload = room.view(side)
        self.send_json(payload)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "12000"))
    httpd = Server(("0.0.0.0", port), Handler)
    print(f"Game of the Generals serving on http://0.0.0.0:{port}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
