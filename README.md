# Three.js Layout Tool

[![CI](https://github.com/Dulaj007/3d-sim/actions/workflows/ci.yml/badge.svg)](https://github.com/Dulaj007/3d-sim/actions/workflows/ci.yml)

A 3D scene editor that runs in the browser. Drop in models, arrange them, animate them with keyframes, and take the
result with you as a 3D file, a picture or React Three Fiber code.

**[Open the editor](https://threejs-sim.ydulaj.com)** · [Guide](https://threejs-sim.ydulaj.com/documentation)

![Two butterflies circle a branch while the playhead runs over their keyframes](docs/images/animation.webp)

## What it does

- **Models:** `.glb`, `.gltf` with its extra files, `.obj`, and six simple shapes. Drop them anywhere.
- **Placement:** move, rotate and scale with handles, in even steps, or with exact numbers. Undo and redo for everything.
- **Animation:** keyframes on a timeline, with three kinds of movement. The camera can fly along.
- **Light:** ten environments, or your own `.hdr` and `.exr` files.
- **Export:** a project file, a `.glb` with the animation, a 2560 px picture, or code to paste.
- **Private:** files stay on your device. The last scene is still there after a reload.

| Start | Export |
| --- | --- |
| ![Start screen with a place to drop files](docs/images/start.webp) | ![Export menu with project, 3D file, picture and code](docs/images/export.webp) |

It also works on phones and tablets:

<p>
  <img src="docs/images/phone-objects.webp" width="240" alt="List of objects on a phone">
  <img src="docs/images/phone-inspector.webp" width="240" alt="Inspector on a phone">
  <img src="docs/images/phone-timeline.webp" width="240" alt="Timeline on a phone">
</p>

## Shortcuts

| Key | Action | Key | Action |
| --- | --- | --- | --- |
| `W` `E` `R` | Move, rotate, scale | `K` | Add keyframe |
| `S` | Even steps | `Space` | Play or pause |
| `F` | Show in the middle | `Ctrl` `Z` | Undo |
| `Ctrl` `D` | Duplicate | `?` | All shortcuts |

## Run it on your computer

Needs Node.js 22.

```bash
git clone https://github.com/Dulaj007/3d-sim.git
cd 3d-sim
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the page |
| `npm run lint` | Checks the code style |
| `npm run typecheck` | Checks the types |
| `npm test` | Tests animation, undo and project files |

The name and the GitHub link can be changed with `NEXT_PUBLIC_APP_NAME` and `NEXT_PUBLIC_GITHUB_URL`.

## How it is built

```text
app/                 Editor page, guide, colors and fonts
components/editor/   Panels, timeline, toolbar, dialogs, shortcuts
components/scene/    Everything inside the 3D view
components/ui/       Buttons, number field, dialog
lib/                 Animation, import, export, project files, autosave
store/               Scene with undo, state of the editor, playback
tests/               Unit tests
```

- The scene is plain data (`lib/types.ts`), so undo, autosave and the project file all use the same object.
- Playback changes the 3D objects directly. React does not render again for every frame.
- The view is only drawn when something changes, which saves battery.
- The Studio light is built in the browser. The other environments are downloaded when they are chosen.

Built with Next.js 16, React 19, three.js, React Three Fiber, drei, zustand and Tailwind CSS 4.
