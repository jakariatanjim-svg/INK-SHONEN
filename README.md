<div align="center">

# INK SHONEN

### Drawn in ink. Built to fight.

**An anime-inspired fighting project, beginning with a quiet mountain training ground.**

![Stage: Movement Foundation](https://img.shields.io/badge/STAGE-MOVEMENT_FOUNDATION-526F57?style=for-the-badge)
![Platform: Browser](https://img.shields.io/badge/PLATFORM-PC_%2B_MOBILE_BROWSER-516E88?style=for-the-badge)
![Combat: Not Yet](https://img.shields.io/badge/COMBAT-NOT_YET-B15D50?style=for-the-badge)

*Two fighters. One court. Before the first strike.*

[The scene](#-the-training-ground) · [Controls](#-playing-and-controls) · [Current status](#-current-status-and-limitations) · [Credits](#-rights-and-credits)

</div>

---

> [!IMPORTANT]
> **This is an early movement foundation, not a complete fighting game.** The current scene features **White and Black**, two independently animated instances of one complete rigged humanoid. Walking, running, separate clothing and native foot-contact correction are implemented. The latest local production bundle builds successfully and is available in the development session's live preview; the latest visual and movement revisions still need browser/device review. A successful build is not proof of visual correctness or performance.

## 🖋️ The training ground

A raised stone practice court sits in a stylized mountain garden, framed by tiled paving, entrance steps, timber structures, trees and distant scenery. The scene has real 3D depth, while character movement stays on a readable left/right plane.

### The current pair

| Fighter | Current appearance |
| :--- | :--- |
| **White** | Light training trousers and waist belt; upper-body clothing off by default. |
| **Black** | Dark training trousers and waist belt; black hair, eyebrows and irises; upper-body clothing off by default. |

Both use the same complete athletic body and reusable skeleton. Clothing is a separate layer: hiding a jacket does **not** remove the body beneath it. Each fighter owns its skeleton pose, materials and cloth state while sharing the source assets.

Green, Yellow, Blue and Red remain defined in the source but are currently hidden. They do not appear in the selection row or act as invisible movement blockers. There is no orange fighter, glowing body outline or aura effect.

### Character and movement features

- **Complete rigged characters:** articulated spine, shoulders, elbows, hips, knees, ankles and fingers, with separate hair, eyes, eyebrows and outfit pieces.
- **Blended locomotion:** retargeted idle, walk and jog clips, with acceleration, braking and directional turns.
- **Ground contact:** weighted sole samples, world-space support anchors, two-bone leg IK and reachable pelvis correction against the flat paving surface.
- **Responsive steps:** immediate trailing-foot starts, support release on excessive reach or turning, and time-bounded corrective recovery rather than waiting indefinitely for an old gait phase.
- **Run layering:** opposing hip/chest rotation, delayed torso/head/arm sampling and additive acceleration/braking lean.
- **Sprint stride warping:** actual movement speed adjusts cycle distance and IK landing reach together. This uses the existing **Shift / Run** input, not a separate sprint action or a character-scale change.
- **Separate training outfit:** jacket, trousers and belt share the skeleton. **Top: off/on** changes only the upper-body clothing; trousers remain on.
- **Refined surfaces:** a continuous trousers shell with constrained inner-leg expansion, plus explicit matte skin shading to avoid the unintended oily gloss response.

These describe the current implementation, not a guarantee that every movement transition or pose is free of visual issues.

### Cloth: what is actually simulated

The loose **lower jacket panels** use a small position-based cloth solver with pinned upper edges, gravity, damping, structural/shear/bend constraints, approximate body contacts and floor contact. The panels are visible when the training top is enabled.

The fitted upper jacket and trousers are **skinned meshes, not simulated cloth**. Cloth self-collision, tearing and damage are not implemented. Separate outfit pieces and simulation data leave room for future work without claiming those features are already complete.

## 🎮 Playing and controls

**No public demo URL or downloadable game is linked here yet.** The current runnable build is a session preview, not a permanent public release. PC and mobile browsers are the intended first platforms; native apps are deferred.

Once publicly hosted, the game is intended to open directly in a browser without a native installation. It requires **JavaScript, WebGL 2 and hardware acceleration**. Supported devices and minimum specifications have not been established.

| Action | Control |
| :--- | :--- |
| Select and inspect | Choose **White** or **Black** in the bottom row. |
| Walk left/right | Hold **A / D**, **← / →**, or an on-screen arrow. |
| Run with stride warping | Hold **Shift** while moving, or hold **Run** together with an on-screen arrow. |
| Show/hide the training top | Select **Top: off/on**. Trousers stay on. |
| Toggle resting animation | Select **Idle: on/off**. |
| Look around | Drag the court with a mouse or one finger. |
| Zoom | Mouse wheel, two-finger pinch, or **+ / −**. |
| Return to the overview | Select **Court view** or press **Home** with the scene focused. |
| Keyboard camera | Focus the scene; use **Alt + arrow keys** to rotate and **+ / −** to zoom. |

Only the selected fighter moves. Court bounds and spacing keep the pair apart, and the ground ring identifies the selected fighter. Right-click context menus are suppressed inside the game document.

The interface includes touch controls, keyboard-accessible buttons and selection announcements. Reduced-motion preferences disable optional resting motion by default and reduce camera transition motion; movement animation remains available while moving.

## 🚧 Current status and limitations

| Area | Status |
| :--- | :--- |
| Training court, scenery and camera | Implemented. |
| White/Black pair and selection UI | Implemented. |
| Walking, running and layered motion | Implemented; latest turning/contact revisions await visual review. |
| Foot support and stride warping | Native kinematic/IK implementation for the flat court. |
| Independent clothing and partial jacket physics | Implemented within the scope described above. |
| Local production bundle | Latest build successful. |
| Browser/device compatibility and frame rate | Not systematically verified or measured. |
| Combat, jumping, weapons and abilities | Not implemented. |
| Multiplayer, accounts, saves and game modes | Not implemented. |
| Public release, native installers and updater | Not available from this README. |

> [!NOTE]
> Locomotion is **not** a dynamic rigid-body or ragdoll simulation. The contact solver does not support stairs, uneven terrain or moving platforms. Fast reversals, contact transitions and garment deformation remain areas for visual review. No minimum frame-rate or mobile-performance claim is made.

## ⚔️ Where it is heading

INK SHONEN aims for expressive, anime-inspired **2.5D combat**: real scene depth with action organized around a clear fighting plane.

| Future direction | Creative goal |
| :--- | :--- |
| **Combat animation** | Readable anticipation, strong action poses, fast exchanges and convincing impacts. |
| **Expanded movement** | Evasions, aerial interactions and responsive combat timing. |
| **Original fighters** | Swappable outfits, distinct fighting styles and individual ability sets. |
| **Effects and damage** | Carefully timed visual effects and more advanced clothing behavior. |

These are goals, not available features, a confirmed roster or a release schedule.

<details>
<summary><strong>Creative influences</strong></summary>

Alan Becker, Jhanzou / Combat Gods and PIERCE are references for expressive stickman animation, not affiliated developers or asset suppliers. Anime action is a stylistic influence, not a confirmed crossover roster. Named characters, techniques and other protected material remain subject to their owners' rights and permissions.

</details>

## 🔒 Privacy

The current game source does not implement accounts, analytics, advertising, multiplayer or persistent player storage. There is no game backend or service worker.

Court geometry and scenery are generated in the browser. Character models, textures, motion data and cloth/contact calibration are bundled with the site and loaded from the game's own host. No third-party character-generation or animation service is called during play.

A hosting provider may process ordinary connection information when serving the game. GitHub and the badge provider may also receive ordinary requests when this README is viewed; those requests are separate from the game. Any future online features will need their own privacy documentation.

## 📜 Rights and credits

Created by **[Tanjim](https://github.com/jakariatanjim-svg)**.

INK SHONEN is an independent project, not an official crossover, licensed anime game or endorsed product of the referenced creators, studios or publishers. Fan-project status does not grant permission to reuse protected material.

The court, scenery, interface, favicon, training garment adaptations, motion layers and native cloth/contact solvers are project work. Character assets are credited separately:

| Asset | Creator and rights |
| :--- | :--- |
| Complete male humanoid, skeleton, original skin textures, eyebrows, eyes and Simple Parted hairstyle | [Quaternius — Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html), archived Standard **CC0 1.0** release. [Included license](public/assets/characters/QUATERNIUS-LICENSE.txt). |
| Retargeted idle, walk and jog rotations | [Quaternius — Universal Animation Library](https://quaternius.itch.io/universal-animation-library), Standard **CC0 1.0** release. [Included license](public/assets/characters/ANIMATION-LICENSE.txt). |
| Eye-design study | [AnimeOutline male anime eyes guide](https://www.animeoutline.com/how-to-draw-male-anime-eyes/), visual reference only. No reference artwork is included in the game. |

[Asset sources and modifications](public/assets/characters/SOURCES.json) record the archive evidence, adaptations, iris treatment and simulation limitations. These archived packs carry their own CC0 licenses; this is **not** a claim that every current Quaternius release uses CC0. No external music is included.

| Technology | License |
| :--- | :--- |
| [PlayCanvas Engine](https://github.com/playcanvas/engine) | MIT |
| [Vite](https://github.com/vitejs/vite) | MIT |
| [TypeScript](https://github.com/microsoft/TypeScript) | Apache-2.0 |

Third-party software remains under its own licenses, including applicable transitive dependency notices. No license has been selected for the project's original code or art; no reuse permission for those materials is granted here.

---

<div align="center">

**INK SHONEN**

*For everyone who watched a stickman fight and wished they could take control.*

</div>
