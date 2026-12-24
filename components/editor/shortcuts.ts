import { useEffect } from "react";
import { addKeyframe, frameSelection } from "@/lib/actions";
import { sceneLength } from "@/lib/animation";
import type { Vec3 } from "@/lib/types";
import { useEditorStore } from "@/store/useEditorStore";
import { usePlayback } from "@/store/usePlayback";
import { useSceneStore } from "@/store/useSceneStore";

const NUDGE = 0.1;
const nudges: Record<string, Vec3> = {
  ArrowLeft: [-NUDGE, 0, 0],
  ArrowRight: [NUDGE, 0, 0],
  ArrowUp: [0, 0, -NUDGE],
  ArrowDown: [0, 0, NUDGE],
  PageUp: [0, NUDGE, 0],
  PageDown: [0, -NUDGE, 0],
};

const editor = () => useEditorStore.getState();
const scene = () => useSceneStore.getState();

function withSelection(run: (id: string) => void) {
  const { selectedId } = scene();
  if (selectedId && !usePlayback.getState().previewing) run(selectedId);
}

function togglePlay() {
  const { playing, play, pause } = usePlayback.getState();
  if (playing) pause();
  else if (sceneLength(scene().objects)) play();
}

/** `key` is what the keyboard sends, `keys` is what the help shows. */
export const shortcuts: { keys: string; text: string; key?: string; run?: () => void }[] = [
  { keys: "W", key: "w", text: "Move", run: () => editor().setMode("translate") },
  { keys: "E", key: "e", text: "Rotate", run: () => editor().setMode("rotate") },
  { keys: "R", key: "r", text: "Scale", run: () => editor().setMode("scale") },
  { keys: "S", key: "s", text: "Snap to steps", run: () => editor().toggle("snap") },
  { keys: "G", key: "g", text: "Show the grid", run: () => editor().toggle("grid") },
  { keys: "F", key: "f", text: "Show in the middle", run: frameSelection },
  { keys: "K", key: "k", text: "Add keyframe", run: addKeyframe },
  { keys: "Space", key: " ", text: "Play or pause", run: togglePlay },
  { keys: "H", key: "h", text: "Hide or show", run: () => withSelection((id) => scene().update(id, { visible: !scene().objects.find((object) => object.id === id)?.visible })) },
  { keys: "Del", key: "delete", text: "Delete", run: () => withSelection((id) => scene().remove(id)) },
  { keys: "Esc", key: "escape", text: "Stop or deselect", run: () => (usePlayback.getState().previewing ? usePlayback.getState().stop() : scene().select(null)) },
  { keys: "?", key: "?", text: "This list", run: () => editor().openDialog("shortcuts") },
  { keys: "Ctrl+D", key: "ctrl+d", text: "Duplicate", run: () => withSelection((id) => scene().duplicate(id)) },
  { keys: "Ctrl+Z", key: "ctrl+z", text: "Undo", run: () => scene().undo() },
  { keys: "Ctrl+Shift+Z", key: "ctrl+shift+z", text: "Redo", run: () => scene().redo() },
  { keys: "Arrows", text: "Move a little" },
];

export function useShortcuts() {
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.altKey || document.querySelector("dialog[open]")) return;
      // Typing in a field must not move or delete anything
      const isField = target.matches("input:not([type=checkbox]):not([type=color]), select, textarea");
      const command = event.ctrlKey || event.metaKey;
      if (isField && !(target as HTMLInputElement).type?.match(/range/)) return;
      if (event.key === " " && target.matches("button, a, input")) return; // Space presses the button

      const pressed = event.key.toLowerCase();
      const key = `${command ? "ctrl+" : ""}${command && event.shiftKey ? "shift+" : ""}${pressed === "backspace" ? "delete" : pressed}`;
      const shortcut = shortcuts.find((item) => item.key === (key === "ctrl+y" ? "ctrl+shift+z" : key));
      if (shortcut?.run) {
        event.preventDefault();
        shortcut.run();
        return;
      }
      const nudge = nudges[event.key];
      if (nudge && !command && !target.matches("input")) {
        withSelection((id) => {
          event.preventDefault();
          const object = scene().objects.find((item) => item.id === id)!;
          scene().update(id, { position: object.position.map((value, i) => value + nudge[i] * (event.shiftKey ? 10 : 1)) as Vec3 }, `nudge ${id}`);
        });
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
}
