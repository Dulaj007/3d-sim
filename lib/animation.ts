import { Euler, Quaternion } from "three";
import type { Easing, Keyframe, SceneObject, Transform, Vec3, View } from "./types";

const easings: Record<Easing, (t: number) => number> = {
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  snappy: (t) => 1 - (1 - t) ** 4,
};

const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Turns on the shortest way. Mixing the three angles one by one would wobble. */
function mixRotation(a: Vec3, b: Vec3, t: number): Vec3 {
  const rotation = new Quaternion().setFromEuler(new Euler(...a)).slerp(new Quaternion().setFromEuler(new Euler(...b)), t);
  const { x, y, z } = new Euler().setFromQuaternion(rotation);
  return [x, y, z];
}

/** Time of every keyframe in seconds, starting at 0. */
export function keyframeTimes(keyframes: Keyframe[]): number[] {
  let time = 0;
  return keyframes.map((keyframe, i) => (time += i === 0 ? 0 : keyframe.duration));
}

export function animationLength(keyframes: Keyframe[]): number {
  return keyframeTimes(keyframes).at(-1) ?? 0;
}

/** Length of the longest animation in the scene. */
export function sceneLength(objects: SceneObject[]): number {
  return objects.reduce((longest, { keyframes }) => Math.max(longest, animationLength(keyframes)), 0);
}

/** Transform and camera at any time. Before the first and after the last keyframe the ends are held. */
export function sample(keyframes: Keyframe[], time: number): (Transform & { view: View }) | null {
  if (keyframes.length === 0) return null;
  const times = keyframeTimes(keyframes);
  const next = times.findIndex((t) => t > time);
  if (next === 0) return keyframes[0];
  if (next === -1) return keyframes[keyframes.length - 1];

  const from = keyframes[next - 1];
  const to = keyframes[next];
  const t = easings[to.easing]((time - times[next - 1]) / (times[next] - times[next - 1]));
  return {
    position: mix(from.position, to.position, t),
    rotation: mixRotation(from.rotation, to.rotation, t),
    scale: mix(from.scale, to.scale, t),
    view: { position: mix(from.view.position, to.view.position, t), target: mix(from.view.target, to.view.target, t) },
  };
}
