import { Box3, Object3D, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import type { OrbitControls } from "three-stdlib";
import { defaultView, Vec3, View } from "./types";

type Viewport = {
  gl: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  controls: OrbitControls;
  invalidate: () => void;
};

/**
 * Connection between the interface and the running 3D scene.
 * The camera moves many times per second, so it lives here and not in React's state.
 */
let viewport: Viewport | null = null;
const nodes = new Map<string, Object3D>(); // Scene nodes by object id

export const setViewport = (next: Viewport | null) => {
  viewport = next;
};
export const getViewport = () => viewport;

export const setNode = (id: string, node: Object3D | null) => {
  if (node) nodes.set(id, node);
  else nodes.delete(id);
};
export const getNode = (id: string) => nodes.get(id);

export function getView(): View {
  if (!viewport) return defaultView;
  return { position: viewport.camera.position.toArray() as Vec3, target: viewport.controls.target.toArray() as Vec3 };
}

export function setView({ position, target }: View) {
  if (!viewport) return;
  viewport.camera.position.set(...position);
  viewport.controls.target.set(...target);
  viewport.controls.update();
  viewport.invalidate();
}

/** Moves the camera so that one object, or the whole scene, fills the picture. */
export function frame(id: string | null) {
  if (!viewport) return;
  const box = new Box3();
  for (const [key, node] of nodes) if ((id === null || key === id) && node.visible) box.expandByObject(node);
  if (box.isEmpty()) return setView(defaultView);

  const center = box.getCenter(new Vector3());
  const radius = Math.max(box.getSize(new Vector3()).length() / 2, 0.1);
  const { camera, controls } = viewport;
  // The narrower side of the picture decides how far away the camera has to be
  const angle = Math.min(1, camera.aspect) * Math.sin((camera.fov * Math.PI) / 360);
  const direction = camera.position.clone().sub(controls.target).normalize();
  setView({
    target: center.toArray() as Vec3,
    position: center.clone().addScaledVector(direction, (radius * 1.15) / angle).toArray() as Vec3,
  });
}
