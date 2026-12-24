export type Vec3 = [number, number, number];

export type Transform = { position: Vec3; rotation: Vec3; scale: Vec3 };

/** Where the camera is and what it looks at. */
export type View = { position: Vec3; target: Vec3 };

export type Easing = "linear" | "smooth" | "snappy";

/** One stop of an animation: a transform, the camera at that moment, and how long it takes to get there. */
export type Keyframe = Transform & {
  id: string;
  name: string;
  view: View;
  duration: number; // Seconds from the previous keyframe. Ignored for the first one
  easing: Easing;
};

export const shapes = ["box", "sphere", "cylinder", "cone", "torus", "plane"] as const;
export type Shape = (typeof shapes)[number];

export type ModelFormat = "gltf" | "obj";

export type Source =
  | { kind: "shape"; shape: Shape; color: string }
  | { kind: "file"; asset: string; format: ModelFormat; fileName: string } // `asset` points into lib/assets
  | { kind: "url"; url: string; format: ModelFormat };

export type SceneObject = Transform & {
  id: string;
  name: string;
  visible: boolean;
  source: Source;
  keyframes: Keyframe[];
};

export const presets = ["studio", "dawn", "sunset", "city", "night", "warehouse", "forest", "apartment", "park", "lobby"] as const;
export type Preset = (typeof presets)[number];

export type Lighting = {
  preset: Preset | null; // null when a custom file is used
  asset: string | null; // Custom .hdr or .exr file
  assetFormat: "hdr" | "exr" | null;
  background: boolean; // Show the environment behind the scene
  intensity: number;
};

/** Everything that is saved, exported and covered by undo. */
export type SceneDocument = { objects: SceneObject[]; lighting: Lighting };

export const defaultLighting: Lighting = { preset: "studio", asset: null, assetFormat: null, background: false, intensity: 1 };
export const emptyDocument: SceneDocument = { objects: [], lighting: defaultLighting };
export const defaultView: View = { position: [3.4, 2.4, 5.2], target: [0, 0.7, 0] };
