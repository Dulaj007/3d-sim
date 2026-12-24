"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useLoader } from "@react-three/fiber";
import { Suspense, useEffect, useMemo } from "react";
import { EquirectangularReflectionMapping } from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { assetUrl } from "@/lib/assets";
import type { Lighting as LightingSettings } from "@/lib/types";
import { useEditorStore } from "@/store/useEditorStore";
import LoadBoundary from "./LoadBoundary";

/** Soft panels around the scene. Built in the browser, so it is there at once and works offline. */
function Studio({ intensity }: { intensity: number }) {
  return (
    <Environment resolution={256} environmentIntensity={intensity} frames={1}>
      <color attach="background" args={["#17181c"]} />
      <Lightformer intensity={5} position={[0, 5, -1]} rotation-x={Math.PI / 2} scale={[8, 5, 1]} />
      <Lightformer intensity={2.6} position={[-5, 2, 3]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} color="#dfe8ff" />
      <Lightformer intensity={2.2} position={[5, 1.5, 1]} rotation-y={-Math.PI / 2} scale={[6, 2.4, 1]} color="#ffe6cc" />
      <Lightformer intensity={1.6} position={[0, 1.5, 6]} rotation-y={Math.PI} scale={[8, 2, 1]} />
    </Environment>
  );
}

function CustomEnvironment({ url, format, background, intensity }: { url: string; format: "hdr" | "exr"; background: boolean; intensity: number }) {
  const loaded = useLoader(format === "exr" ? EXRLoader : HDRLoader, url);
  const texture = useMemo(() => {
    const copy = loaded.clone();
    copy.mapping = EquirectangularReflectionMapping;
    copy.needsUpdate = true;
    return copy;
  }, [loaded]);
  useEffect(() => () => texture.dispose(), [texture]);

  return <Environment map={texture} background={background} environmentIntensity={intensity} />;
}

export default function Lighting({ lighting }: { lighting: LightingSettings }) {
  const { preset, asset, assetFormat, background, intensity } = lighting;
  const url = asset ? assetUrl(asset) : undefined;
  const studio = <Studio intensity={intensity} />;

  return (
    <>
      <directionalLight
        castShadow
        position={[3.5, 7, 4]}
        intensity={1.4 * intensity}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
      >
        <orthographicCamera attach="shadow-camera" args={[-9, 9, 9, -9, 0.1, 30]} />
      </directionalLight>
      {url && assetFormat ? (
        <LoadBoundary key={url} fallback={studio} onError={() => useEditorStore.getState().notify("This environment file could not be read.", "error")}>
          <Suspense fallback={null}>
            <CustomEnvironment url={url} format={assetFormat} background={background} intensity={intensity} />
          </Suspense>
        </LoadBoundary>
      ) : !preset || preset === "studio" ? (
        studio
      ) : (
        <LoadBoundary key={preset} fallback={studio} onError={() => useEditorStore.getState().notify("This light could not be downloaded. Studio is used instead.", "error")}>
          <Suspense fallback={studio}>
            <Environment preset={preset} background={background} backgroundBlurriness={0.15} environmentIntensity={intensity} />
          </Suspense>
        </LoadBoundary>
      )}
    </>
  );
}
