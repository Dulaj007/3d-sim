import { AnimationClip, Euler, Group, Object3D, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { animationLength, sample } from "./animation";
import { createProject } from "./project";
import type { SceneDocument, SceneObject, Vec3 } from "./types";
import { getNode, getView, getViewport } from "./viewport";

const FPS = 30;

function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000); // Safari still reads it after the click
}

export async function exportProject(scene: SceneDocument) {
  const project = await createProject(scene, getView());
  download(new Blob([JSON.stringify(project)], { type: "application/json" }), "scene.json");
}

/** Keyframes as an animation that Blender, Unity and three.js can play. Easing is written frame by frame. */
export function toClip(objects: { object: SceneObject; node: Object3D }[]): AnimationClip | null {
  const tracks = objects.flatMap(({ object, node }) => {
    const length = animationLength(object.keyframes);
    if (length === 0) return [];
    const times = Array.from({ length: Math.ceil(length * FPS) + 1 }, (_, i) => Math.min(i / FPS, length));
    const steps = times.map((time) => sample(object.keyframes, time)!);
    const turns = steps.flatMap(({ rotation }) => new Quaternion().setFromEuler(new Euler(...rotation)).toArray());
    return [
      new VectorKeyframeTrack(`${node.uuid}.position`, times, steps.flatMap(({ position }) => position)),
      new QuaternionKeyframeTrack(`${node.uuid}.quaternion`, times, turns),
      new VectorKeyframeTrack(`${node.uuid}.scale`, times, steps.flatMap(({ scale }) => scale)),
    ];
  });
  return tracks.length ? new AnimationClip("Scene", -1, tracks) : null;
}

/** All visible objects in one .glb, with their animation. */
export async function exportGlb({ objects }: SceneDocument) {
  const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
  const root = new Group();
  const parts = objects.flatMap((object) => {
    const original = getNode(object.id);
    if (!original || !object.visible) return [];
    const node = clone(original);
    node.name = object.name;
    node.position.set(...object.position);
    node.rotation.set(...object.rotation);
    node.scale.set(...object.scale);
    root.add(node);
    return [{ object, node }];
  });
  const clip = toClip(parts);
  const data = await new GLTFExporter().parseAsync(root, { binary: true, animations: clip ? [clip] : [] });
  download(new Blob([data as ArrayBuffer], { type: "model/gltf-binary" }), "scene.glb");
}

/** Picture of the current view, without grid, gizmo and selection frame. */
export async function exportImage(width = 2560) {
  const viewport = getViewport();
  if (!viewport) return;
  const { gl, scene, camera } = viewport;
  const helpers: Object3D[] = [];
  scene.traverse((object) => {
    const isHelper = /Helper|TransformControls/.test(object.type) || object.userData.helper;
    if (isHelper && object.visible) helpers.push(object);
  });

  const ratio = gl.getPixelRatio();
  helpers.forEach((helper) => (helper.visible = false));
  gl.setPixelRatio(width / gl.domElement.clientWidth);
  gl.render(scene, camera);
  // Has to be read before the browser clears the picture
  const picture = new Promise<Blob | null>((resolve) => gl.domElement.toBlob(resolve, "image/png"));
  gl.setPixelRatio(ratio);
  helpers.forEach((helper) => (helper.visible = true));
  viewport.invalidate();

  const blob = await picture;
  if (blob) download(blob, "scene.png");
}

const short = (values: Vec3) => `[${values.map((value) => Number(value.toFixed(3))).join(", ")}]`;

const geometry = {
  box: "<boxGeometry />",
  sphere: "<sphereGeometry args={[0.5, 48, 32]} />",
  cylinder: "<cylinderGeometry args={[0.5, 0.5, 1, 48]} />",
  cone: "<coneGeometry args={[0.5, 1, 48]} />",
  torus: "<torusGeometry args={[0.38, 0.12, 24, 64]} />",
  plane: "<planeGeometry args={[2, 2]} />",
};

/** The scene as a React Three Fiber component, ready to paste. */
export function toCode({ objects }: SceneDocument): string {
  const lines = objects
    .filter(({ visible }) => visible)
    .flatMap(({ id, name, source, position, rotation, scale }) => {
      const place = `position={${short(position)}} rotation={${short(rotation)}} scale={${short(scale)}}`;
      const title = name.replace(/["{}<>]/g, "");
      if (source.kind === "shape") {
        const flat = source.shape === "plane";
        return [
          `      <group name="${title}" ${place}>`,
          `        <mesh ${flat ? "rotation-x={-Math.PI / 2}" : "position-y={0.5}"}>`,
          `          ${geometry[source.shape]}`,
          `          <meshStandardMaterial color="${source.color}" />`,
          `        </mesh>`,
          `      </group>`,
        ];
      }
      // Models are resized when they are added, so the same resize belongs into the code
      const fit = getNode(id)?.getObjectByName("fit");
      const url = source.kind === "url" ? source.url : `/models/${source.fileName}`;
      return [
        `      <group name="${title}" ${place}>`,
        `        <Model url="${url}" position={${short((fit?.position.toArray() ?? [0, 0, 0]) as Vec3)}} scale={${Number((fit?.scale.x ?? 1).toFixed(5))}} />`,
        `      </group>`,
      ];
    });
  const { position, target } = getView();
  const hasModel = objects.some(({ source, visible }) => visible && source.kind !== "shape");

  return `import { ${hasModel ? "Clone, Environment, useGLTF" : "Environment"} } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
${hasModel ? `
function Model({ url, ...props }) {
  return <Clone object={useGLTF(url).scene} {...props} />;
}
` : ""}
export default function Scene() {
  return (
    <Canvas camera={{ position: ${short(position)}, fov: 45 }} onCreated={({ camera }) => camera.lookAt(...${short(target)})}>
      <Environment preset="studio" />
${lines.join("\n")}
    </Canvas>
  );
}
`;
}
