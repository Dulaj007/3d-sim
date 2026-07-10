import { describe, expect, it } from "vitest";
import { animationLength, keyframeTimes, sample, sceneLength } from "@/lib/animation";
import type { Keyframe, SceneObject, Vec3 } from "@/lib/types";

const keyframe = (position: Vec3, duration = 1, extra: Partial<Keyframe> = {}): Keyframe => ({
  id: String(position), name: "", position, rotation: [0, 0, 0], scale: [1, 1, 1], duration, easing: "linear",
  view: { position: [0, 0, 5], target: [0, 0, 0] }, ...extra,
});

describe("keyframes", () => {
  const path = [keyframe([0, 0, 0], 9), keyframe([2, 0, 0], 2), keyframe([2, 4, 0], 1)];

  it("start at 0 and add up", () => {
    expect(keyframeTimes(path)).toEqual([0, 2, 3]);
    expect(animationLength(path)).toBe(3);
    expect(animationLength([])).toBe(0);
  });

  it("are mixed in between and held at the ends", () => {
    expect(sample([], 1)).toBeNull();
    expect(sample(path, -1)?.position).toEqual([0, 0, 0]);
    expect(sample(path, 1)?.position).toEqual([1, 0, 0]);
    expect(sample(path, 2.5)?.position).toEqual([2, 2, 0]);
    expect(sample(path, 99)?.position).toEqual([2, 4, 0]);
  });

  it("ease in and out", () => {
    const smooth = [keyframe([0, 0, 0]), keyframe([1, 0, 0], 1, { easing: "smooth" })];
    expect(sample(smooth, 0.1)!.position[0]).toBeLessThan(0.1);
    expect(sample(smooth, 0.5)!.position[0]).toBeCloseTo(0.5);
    expect(sample(smooth, 0.9)!.position[0]).toBeGreaterThan(0.9);
  });

  it("turn the short way around", () => {
    const turn = [keyframe([0, 0, 0], 1, { rotation: [0, 3, 0] }), keyframe([0, 0, 0], 1, { rotation: [0, -3, 0] })];
    // From 172 to -172 degrees passes 180, not 0
    expect(Math.abs(Math.cos(sample(turn, 0.5)!.rotation[1]) * Math.cos(sample(turn, 0.5)!.rotation[0]))).toBeCloseTo(1);
    const [x, y, z] = sample(turn, 0.5)!.rotation;
    expect(Math.abs(x) + Math.abs(y) + Math.abs(z)).toBeGreaterThan(3);
  });

  it("make the scene as long as its longest animation", () => {
    const object = (keyframes: Keyframe[]) => ({ keyframes }) as SceneObject;
    expect(sceneLength([object([]), object(path), object([keyframe([0, 0, 0])])])).toBe(3);
  });
});
