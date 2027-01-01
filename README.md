<div align="center">

# INK SHONEN

### Drawn in ink. Built to fight.

**An anime-inspired stickman fighting project, beginning with a quiet training ground.**

![Stage: Movement Study](https://img.shields.io/badge/STAGE-MOVEMENT_STUDY-526F57?style=for-the-badge)
![Platform: Browser](https://img.shields.io/badge/PLATFORM-PC_%2B_MOBILE_BROWSER-516E88?style=for-the-badge)
![Combat: Planned](https://img.shields.io/badge/COMBAT-PLANNED-B15D50?style=for-the-badge)

*Five fighters. One court. Before the first strike.*

</div>

---

> [!IMPORTANT]
> **This is an early movement study, not a complete fighting game.** Five selectable fighters now have solid-color, rounded 3D bodies, skeletal resting animation and left/right walking and running controls. The updated models and movement have **not yet been browser- or device-tested**. No public demo, verified production build or gameplay download is available.

## 🖋️ The first training ground

The starting scene is a stone practice court set in a stylized mountain garden. Its raised platform, tiled floor, entrance steps, timber gateway and surrounding trees give the stage real depth while keeping the figures simple and readable.

Five original, color-coded fighters share the court:

| Green | Yellow | Blue | Red | Black |
| :---: | :---: | :---: | :---: | :---: |
| 🟢 | 🟡 | 🔵 | 🔴 | ⚫ |

Each fighter has a rounded 3D body in its own color: green, yellow, blue, red or black, with small ivory eyes. There are **no glowing body outlines, aura effects or colored borders**. The head, torso and limbs form a continuous surface rather than an extruded cutout or a set of visibly separate cylinders. **There is no orange character.** The environment, models and animation are created procedurally; no downloaded character or animation assets are included.

### Included in the current implementation

- A depth-bearing training court with stonework, rails, a gateway and mountain scenery.
- Five selectable, solid-color fighters with fully rounded bodies and smooth surface shading.
- Articulated shoulders, elbows, spine, hips, knees and ankles, with the body surface bound to an internal skeleton.
- Subtle resting motion and blended walk/run cycles linked to movement speed.
- Directional body turns and leg posing that targets the floor during a stride instead of bending a flat drawing.
- Left/right movement within the court, with spacing around the other fighters.
- A constrained, orthographic camera: court overview, rotation, zoom and close-ups that follow the selected fighter.
- An English interface arranged for desktop and mobile screens, including keyboard-accessible controls.
- Reduced-motion support for the camera and optional resting motion; **Idle: on/off** also lets you change resting animation manually. Movement animation remains available while moving.

These describe the source implementation, **not verified behavior or performance**. Browser compatibility, loading size, frame rate and visual quality have not been measured.

## 🎮 Playing and controls

**There is no public live URL yet.** Nothing has been deployed, and no download has been published. The intended first platform is a web browser on PC or mobile; native apps are deferred.

When a public scene is available, it will open in the browser without a game installation. A current browser with **WebGL 2, hardware acceleration and JavaScript** will be required. Exact supported devices and minimum specifications are not established.

| Explore the court | Control |
| :--- | :--- |
| Look around | Drag the court with a mouse or one finger. |
| Zoom | Mouse wheel, two-finger pinch, or the **+ / −** buttons. |
| Select and inspect a fighter | Select its color in the bottom row. |
| Walk left/right | **A / D**, **← / →**, or hold the on-screen arrow buttons. |
| Run | Hold **Shift** while moving, or hold **Run** together with an on-screen arrow. |
| Toggle resting motion | Select **Idle: on/off**. |
| Return to the whole court | Select **Court view**. |
| Keyboard camera | Focus the scene; use **Alt + arrow keys**, **+ / −**, and **Home**. |

Only the selected fighter moves; the others remain in their resting poses. Walking stays on a shared left/right plane, rather than free-roaming around the arena. Releasing movement eases back into the resting pose.

**No attacks, combat hit detection, jumping, weapons, character outfits, aura effects or abilities are implemented.** Movement currently uses a grounded, kinematic controller with spacing and court bounds—not a dynamic rigid-body or ragdoll simulation.

## ⚔️ Where it is heading

INK SHONEN aims to capture the expressive movement and impact of stickman fight animation in an anime-inspired fighting game. The longer-term direction is **2.5D combat**: real scene depth with action organized around a readable fighting plane, rather than a freely roaming 3D arena.

| Future work | Creative goal |
| :--- | :--- |
| **Combat animation** | Authored action poses, readable anticipation, fast exchanges and convincing impacts. |
| **Expanded movement & combat** | Evasions, strikes, aerial interactions and responsive combat timing. |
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
