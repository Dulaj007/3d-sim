"use client";

import { AdaptiveDpr, GizmoHelper, GizmoViewport, Grid, OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { PerspectiveCamera } from "three";
import type { OrbitControls as OrbitControlsType } from "three-stdlib";
import { setViewport } from "@/lib/viewport";
import { defaultView } from "@/lib/types";
import { useEditorStore } from "@/store/useEditorStore";
import { usePlayback } from "@/store/usePlayback";
import { useSceneStore } from "@/store/useSceneStore";
import Gizmo from "./Gizmo";
import Lighting from "./Lighting";
import ObjectNode from "./ObjectNode";
import Playback from "./Playback";

/** Tells the interface about the camera and the controls. */
function Connect() {
  const { gl, scene, camera, invalidate } = useThree();
  const controls = useThree((state) => state.controls) as OrbitControlsType | null;

  useEffect(() => {
    if (!controls || !(camera instanceof PerspectiveCamera)) return;
    setViewport({ gl, scene, camera, controls, invalidate });
    return () => setViewport(null);
  }, [gl, scene, camera, controls, invalidate]);

  return null;
}

/** The 3D scene. It draws only when something changes, which saves battery. */
export default function Viewport() {
  const objects = useSceneStore((state) => state.objects);
  const lighting = useSceneStore((state) => state.lighting);
  const grid = useEditorStore((state) => state.grid);
  const viewLocked = useEditorStore((state) => state.viewLocked);
  const previewing = usePlayback((state) => state.previewing);

  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: defaultView.position, fov: 45, near: 0.05, far: 200 }}
      onPointerMissed={(event) => {
        if (event.type === "click") useSceneStore.getState().select(null);
      }}
      aria-label="3D scene"
    >
      <color attach="background" args={["#2b2d33"]} />
      <Lighting lighting={lighting} />
      {objects.map((object) => (
        <ObjectNode key={object.id} object={object} />
      ))}

      <mesh rotation-x={-Math.PI / 2} position-y={-0.002} receiveShadow raycast={() => null}>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.32} />
      </mesh>
      {grid && (
        <Grid
          infiniteGrid
          position-y={-0.004}
          cellSize={0.5}
          sectionSize={2.5}
          cellColor="#41444c"
          sectionColor="#5b5f69"
          fadeDistance={26}
          fadeStrength={1.6}
        />
      )}

      <OrbitControls
        makeDefault
        enableRotate={!viewLocked}
        enablePan={!viewLocked}
        enableZoom={!viewLocked}
        target={defaultView.target}
        dampingFactor={0.12}
        minDistance={0.3}
        maxDistance={80}
      />
      {!previewing && <Gizmo />}
      <Playback />
      <Connect />
      <GizmoHelper alignment="top-right" margin={[52, 52]}>
        <GizmoViewport scale={26} axisColors={["#e5484d", "#46a758", "#3e8ef7"]} labelColor="#fff" />
      </GizmoHelper>
      <AdaptiveDpr />
    </Canvas>
  );
}
