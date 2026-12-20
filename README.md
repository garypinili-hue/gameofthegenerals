# Game of the Generals (Salpakan)

A playable 9×8 hidden-rank Filipino war game. Pass-and-play on one device, or
two-device rooms with a four-character code and a server-refereed board.

## Run locally

```bash
python3 server.py
```

Open <http://127.0.0.1:12000>. No build step and no dependencies.

## Deploy free

The app is one Python process: it serves the static site and the room API.
[Render](https://render.com) can host it on a free permanent `*.onrender.com`
address with `render.yaml`.

[Deploy to Render](https://render.com/deploy?repo=https://github.com/garypinili-hue/game-of-the-generals)

The free instance sleeps after inactivity, so the first open can take about a
minute to wake. A `Dockerfile` is included for other container hosts.
