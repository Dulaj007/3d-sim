"use client";

import { useGLTF } from "@react-three/drei";
import { useLoader } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { Box3, DoubleSide, Material, Mesh, MeshStandardMaterial, Object3D, Vector3 } from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { assetUrl } from "@/lib/assets";
import { getViewport } from "@/lib/viewport";
import type { Shape, Source } from "@/lib/types";

const SIZE = 2; // Models come in all units, so the longest side becomes 2

/** Puts a loaded model on the ground, in the middle, at a handy size. */
function Fitted({ object }: { object: Object3D }) {
  const { copy, scale, position } = useMemo(() => {
    const copy = clone(object); // The loader shares one instance, every object needs its own
    copy.traverse((child) => {
      if (child instanceof Mesh) child.castShadow = child.receiveShadow = true;
    });
    const box = new Box3().setFromObject(copy);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    const scale = longest > 0 && Number.isFinite(longest) ? SIZE / longest : 1;
    const position = Number.isFinite(center.x) ? ([-center.x * scale, -box.min.y * scale, -center.z * scale] as const) : ([0, 0, 0] as const);
    return { copy, scale, position };
  }, [object]);

  useLayoutEffect(() => getViewport()?.invalidate(), [copy]);

  return (
    <group name="fit" scale={scale} position={position}>
      <primitive object={copy} />
    </group>
  );
}

function GltfModel({ url }: { url: string }) {
  return <Fitted object={useGLTF(url).scene} />;
}

function ObjModel({ url }: { url: string }) {
  const object = useLoader(OBJLoader, url);
  // OBJ files come without materials that react to the environment light
  const prepared = useMemo(() => {
    const material: Material = new MeshStandardMaterial({ color: "#c9ccd3", roughness: 0.55, side: DoubleSide });
    const copy = object.clone();
    copy.traverse((child) => {
      if (child instanceof Mesh) child.material = material;
    });
    return copy;
  }, [object]);
  return <Fitted object={prepared} />;
}

const geometries: Record<Shape, React.ReactNode> = {
  box: <boxGeometry />,
  sphere: <sphereGeometry args={[0.5, 48, 32]} />,
  cylinder: <cylinderGeometry args={[0.5, 0.5, 1, 48]} />,
  cone: <coneGeometry args={[0.5, 1, 48]} />,
  torus: <torusGeometry args={[0.38, 0.12, 24, 64]} />,
  plane: <planeGeometry args={[2, 2]} />,
};

function ShapeModel({ shape, color }: { shape: Shape; color: string }) {
  const flat = shape === "plane";
  return (
    <mesh castShadow receiveShadow position={[0, flat ? 0.002 : 0.5, 0]} rotation={[flat ? -Math.PI / 2 : 0, 0, 0]}>
      {geometries[shape]}
      <meshStandardMaterial color={color} roughness={0.5} side={flat ? DoubleSide : undefined} />
    </mesh>
  );
}

export default function Model({ source }: { source: Source }) {
  if (source.kind === "shape") return <ShapeModel shape={source.shape} color={source.color} />;
  const url = source.kind === "file" ? assetUrl(source.asset) : source.url;
  if (!url) throw new Error("The file of this object is missing.");
  return source.format === "obj" ? <ObjModel url={url} /> : <GltfModel url={url} />;
}
