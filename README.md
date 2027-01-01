<div align="center">

# INK SHONEN

### Drawn in ink. Built to fight.

**An anime-inspired stickman fighting project, beginning with a quiet training ground.**

![Stage: Scene Foundation](https://img.shields.io/badge/STAGE-SCENE_FOUNDATION-526F57?style=for-the-badge)
![Platform: Browser](https://img.shields.io/badge/PLATFORM-PC_%2B_MOBILE_BROWSER-516E88?style=for-the-badge)
![Combat: Planned](https://img.shields.io/badge/COMBAT-PLANNED-B15D50?style=for-the-badge)

*Four colors. One court. Before the first strike.*

</div>

---

> [!IMPORTANT]
> **This is an early static scene, not a playable fighting game.** The first implementation adds an arena, four standing stickmen and camera inspection controls. It has **not been built, run or device-tested yet**. No public demo, verified browser build or gameplay download is available.

## 🖋️ The first training ground

The starting scene is a stone practice court set in a stylized mountain garden. Its raised platform, tiled floor, entrance steps, timber gateway and surrounding trees give the stage real depth while keeping the figures simple and readable.

Four original, color-coded stickmen stand on the court:

| Green | Yellow | Blue | Red |
| :---: | :---: | :---: | :---: |
| 🟢 | 🟡 | 🔵 | 🔴 |

Each figure uses thin limbs and a hollow circular head. **There is no orange character.** The environment and figures are created procedurally; no downloaded character models or animation assets are included.

### Included in the initial implementation

- A depth-bearing training court with stonework, rails, a gateway and mountain scenery.
- Four stationary, colored stickmen with simple silhouettes.
- A constrained, orthographic inspection camera: court overview, individual close-ups, rotation and zoom.
- An English interface arranged for desktop and mobile screens, including keyboard-accessible controls.
- A reduced-motion camera preference and rendering requested when the view changes rather than continuous scene rendering.

These describe the source implementation, **not verified behavior or performance**. Browser compatibility, loading size, frame rate and visual quality have not been measured.

## 🎮 Playing and controls

**There is no public live URL yet.** Nothing has been deployed, and no download has been published. The intended first platform is a web browser on PC or mobile; native apps are deferred.

When a public scene is available, it will open in the browser without a game installation. A current browser with **WebGL 2, hardware acceleration and JavaScript** will be required. Exact supported devices and minimum specifications are not established.

| Inspect the scene | Intended control |
| :--- | :--- |
| Look around | Drag the court with a mouse or one finger. |
| Zoom | Mouse wheel, two-finger pinch, or the **+ / −** buttons. |
| Inspect a figure | Select its color in the bottom row. |
| Return to the whole court | Select **Court view**. |
| Keyboard camera | Focus the scene; use arrow keys, **+ / −**, and **Home**. |

**These controls move the camera, not the fighters.** No movement, attacks, idle animation, character outfits or abilities are implemented.

## ⚔️ Where it is heading

INK SHONEN aims to capture the expressive movement and impact of stickman fight animation in an anime-inspired fighting game. The longer-term direction is **2.5D combat**: real scene depth with action organized around a readable fighting plane, rather than a freely roaming 3D arena.

| Future work | Creative goal |
| :--- | :--- |
| **Animation** | Authored poses, readable anticipation, fast exchanges and convincing impacts. |
| **Movement & combat** | Responsive approaches, evasions, strikes and aerial interactions. |
| **Distinct fighters** | Character outfits, individual fighting styles and ability sets. |
| **Effects** | Carefully timed energy, trails and dramatic finishing moments. |

These are goals, not available features or a release schedule. No finished roster, game modes or final mechanics are confirmed.

<details>
<summary><strong>Animation and anime influences</strong></summary>

<br>

Alan Becker, Jhanzou / Combat Gods and PIERCE are references for the ambition of expressive stickman animation—not affiliated developers or suppliers of this project's assets.

Potential anime combat influences include Naruto, Dragon Ball, Jujutsu Kaisen, Bleach, One Piece, Demon Slayer and Hunter × Hunter. This is **not a confirmed crossover roster**. Named characters, techniques and other protected material remain subject to the relevant rights and permissions.

</details>

## 🔒 Privacy

The current source does not implement accounts, analytics, advertising, multiplayer, remote asset fetching or persistent player storage. Scene art is generated locally in the browser. There is no game backend or service worker.

A future hosting provider may process ordinary connection information to deliver the site. Hosting and any future online features will be documented before a public release. GitHub and the badge provider may receive normal requests when this README is viewed; those are separate from the scene.

## 📜 Rights and credits

Created by **[Tanjim](https://github.com/jakariatanjim-svg)**.

INK SHONEN is an independent project. It is not an official crossover, licensed anime game or endorsed product of the referenced creators, studios or publishers. Fan-project status does not grant permission to reuse protected material.

The current scene's geometry, stickmen, interface and favicon are original project work. No external art, music or animation assets are included.

| Technology | License |
| :--- | :--- |
| [PlayCanvas Engine](https://github.com/playcanvas/engine) | MIT |
| [Vite](https://github.com/vitejs/vite) | MIT |
| [TypeScript](https://github.com/microsoft/TypeScript) | Apache-2.0 |

Third-party software remains under its own licenses, including applicable transitive dependency notices. No license has been selected for this project's original code or art; no reuse permission for those materials is granted here.

---

<div align="center">

**INK SHONEN**

*For everyone who watched a stickman fight and wished they could take control.*

</div>
