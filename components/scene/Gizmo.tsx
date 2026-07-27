"use client";

import { TransformControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Box3, Box3Helper, Object3D } from "three";
import type { Vec3 } from "@/lib/types";
import { getNode } from "@/lib/viewport";
import { useEditorStore } from "@/store/useEditorStore";
import { useSceneStore } from "@/store/useSceneStore";

export const ACCENT = "#ffb224";

/** Thin frame around the selected object. Follows it, also while its model is still loading. */
function SelectionFrame({ node }: { node: Object3D }) {
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const box = new Box3();
    const helper = new Box3Helper(box, ACCENT);
    helper.raycast = () => {}; // Clicks go through to the object
    // The helper reads the box each time the scene is drawn
    const update = helper.updateMatrixWorld.bind(helper);
    helper.updateMatrixWorld = (force) => {
      box.setFromObject(node);
      update(force);
    };
    scene.add(helper);
    invalidate();
    return () => {
      scene.remove(helper);
      helper.dispose();
    };
  }, [node, scene, invalidate]);

  return null;
}

/** Arrows, rings or boxes on the selected object. One drag is one step in the history. */
export default function Gizmo() {
  const id = useSceneStore((state) => state.selectedId);
  const visible = useSceneStore((state) => state.objects.some((object) => object.id === id && object.visible));
  const mode = useEditorStore((state) => state.mode);
  const snap = useEditorStore((state) => state.snap);
  const [node, setNode] = useState<Object3D | undefined>();
  const drag = useRef(0);
  const invalidate = useThree((state) => state.invalidate);

  // The node exists one moment after its object was added
  useEffect(() => {
    const request = requestAnimationFrame(() => {
      setNode(id ? getNode(id) : undefined);
      invalidate();
    });
    return () => cancelAnimationFrame(request);
  }, [id, invalidate]);

  if (!id || !node || !visible) return null;

  const handleChange = () => {
    const { position, rotation, scale } = node;
    const change = {
      translate: { position: position.toArray() as Vec3 },
      rotate: { rotation: [rotation.x, rotation.y, rotation.z] as Vec3 },
      scale: { scale: scale.toArray() as Vec3 },
    }[mode];
    useSceneStore.getState().update(id, change, `drag ${drag.current}`);
  };

  return (
    <>
      <SelectionFrame node={node} />
      <TransformControls
        object={node}
        mode={mode}
        size={0.85}
        translationSnap={snap ? 0.25 : null}
        rotationSnap={snap ? Math.PI / 12 : null}
        scaleSnap={snap ? 0.1 : null}
        onMouseDown={() => {
          drag.current++;
        }}
        onObjectChange={handleChange}
      />
    </>
  );
}
