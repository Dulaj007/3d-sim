import { useEffect } from "react";
import { keepOnly } from "@/lib/assets";
import { loadScene, saveScene } from "@/lib/autosave";
import { usedAssets } from "@/lib/project";
import { getView, setView } from "@/lib/viewport";
import { clearScene } from "@/lib/actions";
import { useEditorStore } from "@/store/useEditorStore";
import { useSceneStore } from "@/store/useSceneStore";

const DELAY = 700; // Milliseconds without a change before the scene is written

/** Opens the last scene and keeps it up to date in this browser. */
export function useAutosave() {
  useEffect(() => {
    let timer = 0;
    let warned = false;
    let stopped = false;

    const save = () => {
      const { objects, lighting, past, future } = useSceneStore.getState();
      // Files that neither the scene nor a step of the history needs can go
      keepOnly(new Set([{ objects, lighting }, ...past, ...future].flatMap((scene) => [...usedAssets(scene)])));
      saveScene({ scene: { objects, lighting }, view: getView() }).catch(() => {
        // Private windows and full disks refuse to store anything
        if (!warned) useEditorStore.getState().notify("Your browser does not allow saving. Export the project before you leave.", "error");
        warned = true;
      });
    };

    loadScene()
      .then((saved) => {
        if (!saved || stopped || useSceneStore.getState().objects.length) return;
        useSceneStore.getState().load(saved.scene, { keepHistory: false });
        setView(saved.view);
        useEditorStore.getState().notify("Your last scene is back.", "info", { label: "Start new", run: clearScene });
      })
      .catch(() => undefined);

    const unsubscribe = useSceneStore.subscribe((state, before) => {
      if (state.objects === before.objects && state.lighting === before.lighting) return;
      clearTimeout(timer);
      timer = window.setTimeout(save, DELAY);
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);
}
