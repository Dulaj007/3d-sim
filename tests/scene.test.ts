import { beforeEach, describe, expect, it } from "vitest";
import { defaultView, emptyDocument } from "@/lib/types";
import { uniqueName, useSceneStore } from "@/store/useSceneStore";

const scene = () => useSceneStore.getState();
const box = { name: "Box", source: { kind: "shape", shape: "box", color: "#fff" } } as const;

beforeEach(() => scene().load(emptyDocument, { keepHistory: false }));

describe("scene", () => {
  it("adds objects with their own names and selects the last one", () => {
    scene().add([box, box]);
    expect(scene().objects.map(({ name }) => name)).toEqual(["Box", "Box 2"]);
    expect(scene().selectedId).toBe(scene().objects[1].id);
    expect(uniqueName("Box 2", ["Box", "Box 2"])).toBe("Box 3");
  });

  it("undoes and redoes", () => {
    scene().add([box]);
    const { id } = scene().objects[0];
    scene().update(id, { position: [1, 2, 3] });
    scene().remove(id);
    expect(scene().objects).toHaveLength(0);
    scene().undo();
    expect(scene().objects[0].position).toEqual([1, 2, 3]);
    scene().undo();
    expect(scene().objects[0].position).toEqual([0, 0, 0]);
    scene().redo();
    expect(scene().objects[0].position).toEqual([1, 2, 3]);
    scene().undo();
    scene().undo();
    scene().undo(); // Nothing left, must not fail
    expect(scene().objects).toHaveLength(0);
    expect(scene().selectedId).toBeNull();
  });

  it("keeps one drag as one step", () => {
    scene().add([box]);
    const { id } = scene().objects[0];
    for (let x = 1; x <= 20; x++) scene().update(id, { position: [x, 0, 0] }, "drag 1");
    scene().update(id, { position: [50, 0, 0] }, "drag 2");
    scene().undo();
    expect(scene().objects[0].position[0]).toBe(20);
    scene().undo();
    expect(scene().objects[0].position[0]).toBe(0);
  });

  it("copies an object with its keyframes", () => {
    scene().add([box]);
    const { id } = scene().objects[0];
    scene().addKeyframe(id, defaultView);
    scene().duplicate(id);
    const [original, copy] = scene().objects;
    expect(copy.name).toBe("Box 2");
    expect(copy.keyframes).toHaveLength(1);
    expect(copy.keyframes[0].id).not.toBe(original.keyframes[0].id);
    scene().removeKeyframe(copy.id, copy.keyframes[0].id);
    expect(scene().objects[0].keyframes).toHaveLength(1);
  });
});
