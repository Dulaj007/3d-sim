import { importFiles } from "./importFiles";
import { readProject } from "./project";
import type { Shape } from "./types";
import { frame, getView, setView } from "./viewport";
import { useEditorStore } from "@/store/useEditorStore";
import { usePlayback } from "@/store/usePlayback";
import { useSceneStore } from "@/store/useSceneStore";

/** Things that can be started from more than one place: a button, a shortcut or a dropped file. */

const { notify } = useEditorStore.getState();

const shapeColors: Record<Shape, string> = {
  box: "#e2694b", sphere: "#5b8def", cylinder: "#54a86b", cone: "#e8b33f", torus: "#a478e0", plane: "#8f949e",
};

export async function openProject(json: string, { keepHistory = true } = {}) {
  try {
    const { scene, view } = await readProject(json);
    usePlayback.getState().stop();
    useSceneStore.getState().load(scene, { keepHistory });
    setView(view);
    return true;
  } catch (error) {
    notify((error as Error).message, "error");
    return false;
  }
}

export async function addFiles(list: Iterable<File>) {
  const { models, light, project, problems } = await importFiles([...list]);
  problems.forEach((problem) => notify(problem, "error"));
  if (project) return void (await openProject(project));

  usePlayback.getState().stop();
  const scene = useSceneStore.getState();
  if (models.length) scene.add(models);
  if (light) scene.setLighting({ preset: null, asset: light.asset, assetFormat: light.format, background: true });
}

export function addShape(shape: Shape) {
  usePlayback.getState().stop();
  const name = shape[0].toUpperCase() + shape.slice(1);
  useSceneStore.getState().add([{ name, source: { kind: "shape", shape, color: shapeColors[shape] } }]);
}

export async function openSample() {
  try {
    const response = await fetch("/samples/butterflies.json");
    if (!response.ok) throw new Error();
    if (await openProject(await response.text())) {
      usePlayback.setState({ moveCamera: false });
      usePlayback.getState().play();
    }
  } catch {
    notify("The sample scene could not be loaded. Check your connection and try again.", "error");
  }
}

export function clearScene() {
  usePlayback.getState().stop();
  useSceneStore.getState().load({ objects: [], lighting: useSceneStore.getState().lighting });
  notify("Scene cleared.", "info", { label: "Undo", run: useSceneStore.getState().undo });
}

export function addKeyframe() {
  const { selectedId, addKeyframe: add } = useSceneStore.getState();
  if (!selectedId || usePlayback.getState().previewing) return;
  useEditorStore.getState().selectKeyframe(add(selectedId, getView()));
  const { panels, togglePanel } = useEditorStore.getState();
  if (!panels.timeline) togglePanel("timeline");
}

/** Puts the object, and if wanted the camera, back to where they were at a keyframe. */
export function goToKeyframe(objectId: string, keyframeId: string) {
  const { objects, select, update } = useSceneStore.getState();
  const keyframe = objects.find(({ id }) => id === objectId)?.keyframes.find(({ id }) => id === keyframeId);
  if (!keyframe) return;
  const { position, rotation, scale, view } = keyframe;
  usePlayback.getState().stop();
  select(objectId);
  useEditorStore.getState().selectKeyframe(keyframeId);
  update(objectId, { position, rotation, scale }, "go to keyframe");
  if (usePlayback.getState().moveCamera) setView(view);
}

export const frameSelection = () => frame(useSceneStore.getState().selectedId);

