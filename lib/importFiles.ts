import { registerAsset } from "./assets";
import type { ModelFormat, Source } from "./types";

export const MODEL_TYPES = ".glb,.gltf,.obj";
export const LIGHT_TYPES = ".hdr,.exr";
const HELPERS = /\.(bin|png|jpe?g|webp|ktx2|mtl)$/i; // Files that belong to a .gltf

export const extension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const title = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Model";

const toDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

type GltfJson = { buffers?: { uri?: string }[]; images?: { uri?: string }[] };

/** A .gltf often points to other files. They are put into it, so one file is enough from then on. */
async function packGltf(file: File, others: File[]): Promise<Blob> {
  const gltf = JSON.parse(await file.text()) as GltfJson;
  for (const item of [...(gltf.buffers ?? []), ...(gltf.images ?? [])]) {
    if (!item.uri || item.uri.startsWith("data:")) continue;
    const wanted = decodeURIComponent(item.uri).split("/").pop();
    const found = others.find(({ name }) => name === wanted);
    if (!found) throw new Error(`${file.name} also needs ${wanted}. Choose both files together, or use a .glb file.`);
    item.uri = await toDataUrl(found);
  }
  return new Blob([JSON.stringify(gltf)], { type: "model/gltf+json" });
}

export type ImportResult = {
  models: { name: string; source: Source }[];
  light: { asset: string; format: "hdr" | "exr" } | null;
  project: string | null; // Text of a saved project
  problems: string[];
};

/** Sorts dropped or chosen files into models, light and projects. */
export async function importFiles(files: File[]): Promise<ImportResult> {
  const result: ImportResult = { models: [], light: null, project: null, problems: [] };
  for (const file of files) {
    const type = extension(file.name);
    try {
      if (type === "glb" || type === "gltf" || type === "obj") {
        const blob = type === "gltf" ? await packGltf(file, files) : file;
        const format: ModelFormat = type === "obj" ? "obj" : "gltf";
        const asset = registerAsset(file.name, blob);
        result.models.push({ name: title(file.name), source: { kind: "file", asset, format, fileName: file.name } });
      } else if (type === "hdr" || type === "exr") {
        result.light = { asset: registerAsset(file.name, file), format: type };
      } else if (type === "json") {
        result.project = await file.text();
      } else if (!HELPERS.test(file.name) || !files.some(({ name }) => extension(name) === "gltf")) {
        result.problems.push(`${file.name} cannot be opened. Use .glb, .gltf, .obj, .hdr, .exr or a saved project.`);
      }
    } catch (error) {
      result.problems.push(error instanceof SyntaxError ? `${file.name} is damaged.` : (error as Error).message);
    }
  }
  return result;
}
