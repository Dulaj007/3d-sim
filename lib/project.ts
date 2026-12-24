import { getAsset, registerAsset } from "./assets";
import {
  defaultLighting, defaultView, presets, SceneDocument, SceneObject, shapes, Source, Vec3, View,
} from "./types";

/** A saved project. Files are embedded, so one .json holds the complete scene. */
export type ProjectFile = {
  format: "threejs-layout";
  version: 2;
  savedAt: string;
  view: View;
  scene: SceneDocument;
  assets: { id: string; name: string; data: string }[]; // data URLs
};

/** Ids of all files a scene needs. */
export function usedAssets({ objects, lighting }: SceneDocument): Set<string> {
  const ids = objects.flatMap(({ source }) => (source.kind === "file" ? [source.asset] : []));
  return new Set(lighting.asset ? [...ids, lighting.asset] : ids);
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export async function createProject(scene: SceneDocument, view: View): Promise<ProjectFile> {
  const files = [...usedAssets(scene)].flatMap((id) => getAsset(id) ?? []);
  return {
    format: "threejs-layout",
    version: 2,
    savedAt: new Date().toISOString(),
    view,
    scene,
    assets: await Promise.all(files.map(async ({ id, name, blob }) => ({ id, name, data: await toDataUrl(blob) }))),
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const vec3 = (value: unknown, fallback: Vec3): Vec3 =>
  Array.isArray(value) && value.length === 3 && value.every((n) => typeof n === "number" && Number.isFinite(n))
    ? (value as Vec3)
    : fallback;

const view = (value: unknown): View => {
  const { position, target } = isRecord(value) ? value : {};
  return { position: vec3(position, defaultView.position), target: vec3(target, defaultView.target) };
};

const text = (value: unknown, fallback: string) => (typeof value === "string" && value ? value : fallback);

function readSource(value: unknown): Source | null {
  if (!isRecord(value)) return null;
  const format = value.format === "obj" ? "obj" : "gltf";
  if (value.kind === "shape") {
    const shape = shapes.find((name) => name === value.shape);
    return shape ? { kind: "shape", shape, color: text(value.color, "#c9ccd3") } : null;
  }
  if (value.kind === "file" && typeof value.asset === "string") {
    return { kind: "file", asset: value.asset, format, fileName: text(value.fileName, "model") };
  }
  // Only files of this site: a project from somebody else must not call other servers
  if (value.kind === "url" && typeof value.url === "string" && /^\/(?!\/)/.test(value.url)) {
    return { kind: "url", url: value.url, format };
  }
  return null;
}

function readObject(value: unknown, i: number): SceneObject | null {
  if (!isRecord(value)) return null;
  const source = readSource(value.source);
  if (!source) return null;
  const transform = (item: Record<string, unknown>) => ({
    position: vec3(item.position, [0, 0, 0]),
    rotation: vec3(item.rotation, [0, 0, 0]),
    scale: vec3(item.scale, [1, 1, 1]),
  });
  return {
    ...transform(value),
    id: crypto.randomUUID(),
    name: text(value.name, `Object ${i + 1}`),
    visible: value.visible !== false,
    source,
    keyframes: (Array.isArray(value.keyframes) ? value.keyframes : []).filter(isRecord).map((item, k) => ({
      ...transform(item),
      id: crypto.randomUUID(),
      name: text(item.name, `Keyframe ${k + 1}`),
      view: view(item.view),
      duration: typeof item.duration === "number" && item.duration > 0 ? item.duration : 1,
      easing: item.easing === "linear" || item.easing === "snappy" ? item.easing : "smooth",
    })),
  };
}

/** Opens a saved project. Throws an error with a message for the visitor if that is not possible. */
export async function readProject(json: string): Promise<{ scene: SceneDocument; view: View }> {
  let file: unknown;
  try {
    file = JSON.parse(json);
  } catch {
    throw new Error("This file is not a valid project. It may be damaged.");
  }
  if (!isRecord(file)) throw new Error("This file is not a project of this editor.");
  if (Array.isArray(file.models)) {
    throw new Error("This export comes from the first version, which did not include the models. Please add them again.");
  }
  if (file.format !== "threejs-layout" || !isRecord(file.scene)) throw new Error("This file is not a project of this editor.");

  for (const item of Array.isArray(file.assets) ? file.assets : []) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.data !== "string") continue;
    if (!item.data.startsWith("data:")) continue;
    registerAsset(text(item.name, "file"), await (await fetch(item.data)).blob(), item.id);
  }

  const light = isRecord(file.scene.lighting) ? file.scene.lighting : {};
  const asset = typeof light.asset === "string" && getAsset(light.asset) ? light.asset : null;
  const objects = Array.isArray(file.scene.objects) ? file.scene.objects : [];
  return {
    view: view(file.view),
    scene: {
      objects: objects.flatMap((item, i) => readObject(item, i) ?? []),
      lighting: {
        preset: asset ? null : (presets.find((name) => name === light.preset) ?? defaultLighting.preset),
        asset,
        assetFormat: asset ? (light.assetFormat === "exr" ? "exr" : "hdr") : null,
        background: light.background === true,
        intensity: typeof light.intensity === "number" ? Math.min(Math.max(light.intensity, 0), 4) : 1,
      },
    },
  };
}
