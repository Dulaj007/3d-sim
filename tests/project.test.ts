import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { getAsset, keepOnly, registerAsset } from "@/lib/assets";
import { createProject, readProject, usedAssets } from "@/lib/project";
import { defaultLighting, defaultView, SceneDocument } from "@/lib/types";

beforeAll(() => {
  // The one browser feature that Node does not have
  globalThis.FileReader ??= class {
    result = "";
    onload = () => {};
    async readAsDataURL(blob: Blob) {
      this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString("base64")}`;
      this.onload();
    }
  } as unknown as typeof FileReader;
});

const scene = (asset: string): SceneDocument => ({
  lighting: { ...defaultLighting, intensity: 1.5 },
  objects: [
    {
      id: "a", name: "Tree", visible: false, position: [1, 2, 3], rotation: [0, 1, 0], scale: [2, 2, 2],
      source: { kind: "file", asset, format: "gltf", fileName: "tree.glb" },
      keyframes: [{ id: "k", name: "Start", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], duration: 2, easing: "snappy", view: defaultView }],
    },
  ],
});

describe("project file", () => {
  it("opens again with everything in it, also in another browser", async () => {
    const asset = registerAsset("tree.glb", new Blob(["model data"], { type: "model/gltf-binary" }));
    const json = JSON.stringify(await createProject(scene(asset), defaultView));
    keepOnly(new Set()); // Forget the file, as another browser would not have it
    expect(getAsset(asset)).toBeUndefined();

    const opened = await readProject(json);
    const [tree] = opened.scene.objects;
    expect(tree).toMatchObject({ name: "Tree", visible: false, position: [1, 2, 3], scale: [2, 2, 2] });
    expect(tree.keyframes[0]).toMatchObject({ name: "Start", duration: 2, easing: "snappy" });
    expect(opened.scene.lighting.intensity).toBe(1.5);
    expect(await getAsset(asset)?.blob.text()).toBe("model data");
    expect(usedAssets(opened.scene)).toEqual(new Set([asset]));
  });

  it("explains why a file cannot be opened", async () => {
    await expect(readProject("{ broken")).rejects.toThrow("not a valid project");
    await expect(readProject('{"hello":1}')).rejects.toThrow("not a project of this editor");
    await expect(readProject('{"models":[]}')).rejects.toThrow("first version");
  });

  it("ignores damaged values and addresses of other servers", async () => {
    const { scene: opened } = await readProject(JSON.stringify({
      format: "threejs-layout",
      version: 2,
      scene: {
        objects: [
          { source: { kind: "shape", shape: "box" }, position: ["x", null, 1], keyframes: [{ duration: -4 }, null] },
          { source: { kind: "url", url: "https://example.com/track.glb" } },
          { source: { kind: "url", url: "//example.com/track.glb" } },
          { source: { kind: "shape", shape: "dragon" } },
        ],
        lighting: { preset: "moon", intensity: 900 },
      },
    }));
    expect(opened.objects).toHaveLength(1);
    expect(opened.objects[0]).toMatchObject({ name: "Object 1", position: [0, 0, 0], scale: [1, 1, 1] });
    expect(opened.objects[0].keyframes).toMatchObject([{ duration: 1 }]);
    expect(opened.lighting).toMatchObject({ preset: "studio", intensity: 4 });
  });

  it("can read the sample scene", async () => {
    const { scene: sample } = await readProject(readFileSync("public/samples/butterflies.json", "utf8"));
    expect(sample.objects.map(({ name }) => name)).toEqual(["Branch", "Butterfly", "Butterfly 2"]);
  });
});
