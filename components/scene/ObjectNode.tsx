"use client";

import { ThreeEvent } from "@react-three/fiber";
import { memo, Suspense, useCallback } from "react";
import type { Group } from "three";
import { setNode } from "@/lib/viewport";
import type { SceneObject } from "@/lib/types";
import { useEditorStore } from "@/store/useEditorStore";
import { useSceneStore } from "@/store/useSceneStore";
import LoadBoundary from "./LoadBoundary";
import Model from "./Model";

/** Stands in for a model that is still loading or could not be loaded. */
function Placeholder({ failed = false }: { failed?: boolean }) {
  return (
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry />
      <meshBasicMaterial color={failed ? "#ff6b5e" : "#8b8e96"} wireframe />
    </mesh>
  );
}

function ObjectNode({ object, selectable = true }: { object: SceneObject; selectable?: boolean }) {
  const { id, name, source } = object;
  const register = useCallback((group: Group | null) => setNode(id, group), [id]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!selectable || event.delta > 4) return; // The pointer moved, so this was turning the view
    event.stopPropagation();
    useSceneStore.getState().select(id);
  };

  return (
    <group
      ref={register}
      name={name}
      position={object.position}
      rotation={object.rotation}
      scale={object.scale}
      visible={object.visible}
      onClick={handleClick}
    >
      <LoadBoundary
        key={source.kind === "file" ? source.asset : source.kind}
        fallback={<Placeholder failed />}
        onError={() => useEditorStore.getState().notify(`${name} could not be loaded. The file may be damaged.`, "error")}
      >
        <Suspense fallback={<Placeholder />}>
          <Model source={source} />
        </Suspense>
      </LoadBoundary>
    </group>
  );
}

export default memo(ObjectNode);
