"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { sample, sceneLength } from "@/lib/animation";
import { getNode, setView } from "@/lib/viewport";
import type { SceneObject, Transform } from "@/lib/types";
import { usePlayback } from "@/store/usePlayback";
import { useSceneStore } from "@/store/useSceneStore";

function place(id: string, { position, rotation, scale }: Transform) {
  const node = getNode(id);
  node?.position.set(...position);
  node?.rotation.set(...rotation);
  node?.scale.set(...scale);
}

/** The camera follows the selected object, or the first one that is animated. */
function cameraSource(objects: SceneObject[], selectedId: string | null) {
  const animated = objects.filter(({ keyframes }) => keyframes.length > 1);
  return animated.find(({ id }) => id === selectedId) ?? animated[0];
}

/** Moves the objects directly, without React, so playing stays smooth in large scenes. */
export default function Playback() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const show = () => {
      const { previewing, time, moveCamera } = usePlayback.getState();
      const { objects, selectedId } = useSceneStore.getState();
      for (const object of objects) place(object.id, (previewing && sample(object.keyframes, time)) || object);
      const source = previewing && moveCamera ? cameraSource(objects, selectedId) : undefined;
      const view = source && sample(source.keyframes, time)?.view;
      if (view) setView(view);
      invalidate();
    };

    let request = 0;
    let last = 0;
    const step = (now: number) => {
      const { time, loop, pause } = usePlayback.getState();
      const length = sceneLength(useSceneStore.getState().objects);
      let next = time + Math.min((now - last) / 1000, 0.1);
      last = now;
      if (next >= length) {
        if (loop && length > 0) next %= length;
        else {
          next = length;
          pause();
        }
      }
      usePlayback.setState({ time: next });
      request = requestAnimationFrame(step);
    };

    const stopListening = usePlayback.subscribe((state, before) => {
      if (state.playing !== before.playing) {
        cancelAnimationFrame(request);
        last = performance.now();
        if (state.playing) request = requestAnimationFrame(step);
      }
      if (state.time !== before.time || state.previewing !== before.previewing) show();
    });
    return () => {
      cancelAnimationFrame(request);
      stopListening();
      usePlayback.getState().stop();
    };
  }, [invalidate]);

  return null;
}
