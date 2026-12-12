# TryTime

**[Play TryTime in your browser](https://kimm790672.github.io/TryTime/)**

Rugby simulation based on the Claremont Colleges Rugby Club's formation & plays.

A simulation for the Claremont Colleges Lions.

A browser-based rugby training game built with principles learned from CSCI006: Intro to Computer Science with AI

## Play locally

From this directory, run:

```sh
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080 in a browser. The game has no build step or JavaScript dependencies. You can also open `dist/index.html` directly. Google Fonts are optional; system fonts are used when unavailable.

## Features

- 1–3–3–1 and 1–4–2–1 forward formations.
- Player-based rucks, receiver selection, and unlimited phases.
- Pod roles numbered by distance from the scrum-half, separately from shirt numbers.
- Hit lines, tips, and pull-back passes while steering.
- Five reference lineout presets, Silver/Gold delivery to 9 or 10, and controllable mauls.
- Chase-down defence, covering angles, and support runners that arrive at the clear-out.
- Continuous simulation pace from 0.15× to 2×.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move the controlled player |
| Click teammate / Q / E | Pass to teammate / nearest receiver left or right |
| 1–4 | Choose a pod receiver when the ruck is ready |
| H | Run a hit line |
| T | Pod 2 tips to 3; in the four-player pod, 3 tips to 4 |
| B | Pull behind to a back; pod 3 in 1–4–2–1 pulls to the left back |
| P | Pause / resume |
| Space | Start / resume |

Movement controls remain active during a pull. A pull may be queued while the incoming pass is in flight. On-screen buttons provide touch controls.

## Tests

With Node.js installed:

```sh
node test.cjs
```

The regression suite covers formations, rucks, pod decisions, movement and passing, lineout continuity, phase recycling, pursuit, and support-runner arrival. It uses Node's built-in modules and needs no package installation.

## Files

- `dist/index.html`: game interface and instructions.
- `dist/style.css`: responsive styling.
- `dist/game.js`: simulation, controls, and rendering.
- `test.cjs`: simulation and input regression tests.
- `.openai/hosting.json`: existing private Sites deployment configuration; not needed to run locally.

This is a simplified training simulation, not a complete rugby laws engine. Full lineouts use seven players plus the hooker. Middle and Maul movements are illustrative extensions of the supplied playbook.
