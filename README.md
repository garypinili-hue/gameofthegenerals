# Game of the Generals (Salpakan)

A playable 9×8 hidden-rank Filipino war game. Pass-and-play on one device, or
two-device rooms with a four-character code and a server-refereed board.
Battles play out on the board itself, both commanders can set their names, and
each player can keep private rank guesses on enemy pieces. In two-device play the
board rotates so your army is always at the bottom.

## Run locally

```bash
python3 server.py
```

Open <http://127.0.0.1:12000>. No build step and no dependencies.

## Deploy free

The static site is published with GitHub Pages:

<https://garypinili-hue.github.io/gameofthegenerals/>

Two-device rooms need the small Python room API. [Render](https://render.com)
hosts it, plus the whole site, on a free permanent `*.onrender.com` address with
`render.yaml`.

[Deploy to Render](https://render.com/deploy?repo=https://github.com/garypinili-hue/gameofthegenerals)

Expected backend: <https://gameofthegenerals.onrender.com>. The Pages build
detects `github.io` and calls that API for rooms. The free instance sleeps after
inactivity, so the first room action can take about a minute to wake. A
`Dockerfile` is included for other container hosts.
