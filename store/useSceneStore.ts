import { create } from "zustand";
import {
  emptyDocument, Keyframe, Lighting, SceneDocument, SceneObject, Source, Transform, View,
} from "@/lib/types";

const HISTORY = 100; // Steps that can be undone
const MERGE_TIME = 900; // Edits of the same field within this many milliseconds are one step. A drag is always one

type SceneState = SceneDocument & {
  selectedId: string | null;
  past: SceneDocument[];
  future: SceneDocument[];

  select: (id: string | null) => void;
  add: (items: { name: string; source: Source }[]) => void;
  /** Edits with the same `step` belong together, for example one drag of the gizmo. */
  update: (id: string, change: Partial<Pick<SceneObject, "name" | "visible" | "source"> & Transform>, step?: string) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  setLighting: (change: Partial<Lighting>, step?: string) => void;

  addKeyframe: (id: string, view: View) => string | null;
  updateKeyframe: (id: string, keyframeId: string, change: Partial<Omit<Keyframe, "id">>, step?: string) => void;
  removeKeyframe: (id: string, keyframeId: string) => void;

  undo: () => void;
  redo: () => void;
  /** Replaces the scene, for example with an opened project. */
  load: (scene: SceneDocument, options?: { keepHistory?: boolean }) => void;
};

let lastStep = { name: "", time: 0 };

/** "Tree" becomes "Tree 2", then "Tree 3". */
export function uniqueName(name: string, taken: string[]): string {
  if (!taken.includes(name)) return name;
  const base = name.replace(/ \d+$/, "");
  let number = 2;
  while (taken.includes(`${base} ${number}`)) number++;
  return `${base} ${number}`;
}

export const useSceneStore = create<SceneState>((set, get) => {
  /** Changes the scene and remembers how it was before. */
  const commit = (change: Partial<SceneDocument>, step = "") => {
    const { objects, lighting, past } = get();
    const now = Date.now();
    const sameStep = step !== "" && step === lastStep.name && past.length > 0;
    const continues = sameStep && (step.startsWith("drag") || now - lastStep.time < MERGE_TIME);
    lastStep = { name: step, time: now };
    set({ ...change, past: continues ? past : [...past, { objects, lighting }].slice(-HISTORY), future: [] });
  };

  const change = (id: string, edit: (object: SceneObject) => SceneObject, step?: string) =>
    commit({ objects: get().objects.map((object) => (object.id === id ? edit(object) : object)) }, step);

  const find = (id: string) => get().objects.find((object) => object.id === id);

  return {
    ...emptyDocument,
    selectedId: null,
    past: [],
    future: [],

    select: (id) => set({ selectedId: id }),

    add: (items) => {
      const objects = [...get().objects];
      for (const { name, source } of items) {
        objects.push({
          id: crypto.randomUUID(),
          name: uniqueName(name, objects.map((object) => object.name)),
          visible: true,
          source,
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          keyframes: [],
        });
      }
      commit({ objects });
      set({ selectedId: objects.at(-1)?.id ?? null });
    },

    update: (id, edit, step) => change(id, (object) => ({ ...object, ...edit }), step),

    remove: (id) => {
      commit({ objects: get().objects.filter((object) => object.id !== id) });
      if (get().selectedId === id) set({ selectedId: null });
    },

    duplicate: (id) => {
      const { objects } = get();
      const original = find(id);
      if (!original) return;
      const copy: SceneObject = {
        ...original,
        id: crypto.randomUUID(),
        name: uniqueName(original.name, objects.map(({ name }) => name)),
        position: [original.position[0] + 0.5, original.position[1], original.position[2] + 0.5],
        keyframes: original.keyframes.map((keyframe) => ({ ...keyframe, id: crypto.randomUUID() })),
      };
      commit({ objects: [...objects, copy] });
      set({ selectedId: copy.id });
    },

    setLighting: (edit, step) => commit({ lighting: { ...get().lighting, ...edit } }, step),

    addKeyframe: (id, view) => {
      const object = find(id);
      if (!object) return null;
      const keyframe: Keyframe = {
        id: crypto.randomUUID(),
        name: uniqueName("Keyframe 1", object.keyframes.map(({ name }) => name)),
        position: object.position,
        rotation: object.rotation,
        scale: object.scale,
        view,
        duration: 1,
        easing: "smooth",
      };
      change(id, (item) => ({ ...item, keyframes: [...item.keyframes, keyframe] }));
      return keyframe.id;
    },

    updateKeyframe: (id, keyframeId, edit, step) =>
      change(
        id,
        (object) => ({
          ...object,
          keyframes: object.keyframes.map((keyframe) => (keyframe.id === keyframeId ? { ...keyframe, ...edit } : keyframe)),
        }),
        step
      ),

    removeKeyframe: (id, keyframeId) =>
      change(id, (object) => ({ ...object, keyframes: object.keyframes.filter((keyframe) => keyframe.id !== keyframeId) })),

    undo: () => {
      const { past, future, objects, lighting, selectedId } = get();
      const previous = past.at(-1);
      if (!previous) return;
      lastStep = { name: "", time: 0 };
      set({
        ...previous,
        past: past.slice(0, -1),
        future: [{ objects, lighting }, ...future],
        selectedId: previous.objects.some(({ id }) => id === selectedId) ? selectedId : null,
      });
    },

    redo: () => {
      const { past, future, objects, lighting, selectedId } = get();
      const next = future[0];
      if (!next) return;
      lastStep = { name: "", time: 0 };
      set({
        ...next,
        past: [...past, { objects, lighting }],
        future: future.slice(1),
        selectedId: next.objects.some(({ id }) => id === selectedId) ? selectedId : null,
      });
    },

    load: (scene, { keepHistory = true } = {}) => {
      if (keepHistory) commit(scene);
      else set({ ...scene, past: [], future: [] });
      set({ selectedId: null });
    },
  };
});
