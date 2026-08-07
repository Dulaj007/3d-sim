"use client";

import { Crosshair, Diamond, Plus, RefreshCw, Trash2 } from "lucide-react";
import { ReactNode, useState } from "react";
import { addKeyframe, frameSelection } from "@/lib/actions";
import { getView } from "@/lib/viewport";
import { Easing, Keyframe, Lighting, Preset, presets, SceneObject, Vec3 } from "@/lib/types";
import Button from "@/components/ui/Button";
import NumberField from "@/components/ui/NumberField";
import { useEditorStore } from "@/store/useEditorStore";
import { usePlayback } from "@/store/usePlayback";
import { useSceneStore } from "@/store/useSceneStore";
import { LIGHT_ACCEPT, UploadButton } from "./AddMenu";

const axes = ["X", "Y", "Z"] as const;
const axisColors = ["var(--color-axis-x)", "var(--color-axis-y)", "var(--color-axis-z)"];
const degrees = (radians: number) => (radians * 180) / Math.PI;
const radians = (value: number) => (value * Math.PI) / 180;

const field = "h-8 w-full rounded-md bg-field px-2 text-sm";

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-b border-line p-4">
      <header className="mb-3 flex h-6 items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </header>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

type VectorProps = { label: string; value: Vec3; step: number; unit?: string; min?: number; digits?: number; onChange: (value: Vec3, axis: number) => void };

function VectorField({ label, value, step, unit, min, digits, onChange }: VectorProps) {
  return (
    <div role="group" aria-label={label}>
      <span className="mb-1.5 block text-xs text-soft">{label}</span>
      <div className="grid grid-cols-3 gap-1.5">
        {axes.map((axis, i) => (
          <NumberField
            key={axis}
            label={axis}
            name={`${label} ${axis}`}
            color={axisColors[i]}
            value={value[i]}
            step={step}
            min={min}
            unit={unit}
            digits={digits}
            onChange={(next) => onChange(value.map((old, k) => (k === i ? next : old)) as Vec3, i)}
          />
        ))}
      </div>
    </div>
  );
}

function TransformSection({ object }: { object: SceneObject }) {
  const [uniform, setUniform] = useState(true);
  const { update } = useSceneStore.getState();
  const { id, position, rotation, scale, source } = object;

  return (
    <Section
      title={object.name}
      action={
        <button type="button" onClick={frameSelection} title="Show in the middle (F)" className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-soft hover:text-ink">
          <Crosshair size={14} aria-hidden /> Focus
        </button>
      }
    >
      <VectorField label="Position" value={position} step={0.1} onChange={(value, i) => update(id, { position: value }, `position ${id} ${i}`)} />
      <VectorField
        label="Rotation"
        value={rotation.map(degrees) as Vec3}
        step={5}
        unit="°"
        digits={1}
        onChange={(value, i) => update(id, { rotation: value.map(radians) as Vec3 }, `rotation ${id} ${i}`)}
      />
      <VectorField
        label="Scale"
        value={scale}
        step={0.05}
        min={0.001}
        onChange={(value, i) => {
          const factor = value[i] / scale[i];
          const next = uniform ? (scale.map((old) => old * factor) as Vec3) : value;
          update(id, { scale: next }, `scale ${id} ${i}`);
        }}
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={uniform} onChange={() => setUniform(!uniform)} className="size-4 accent-accent" />
        Keep proportions
      </label>
      {source.kind === "shape" && (
        <label className="flex items-center justify-between text-sm">
          Color
          <input
            type="color"
            value={source.color}
            onChange={(event) => update(id, { source: { ...source, color: event.target.value } }, `color ${id}`)}
            className="h-8 w-14 cursor-pointer rounded-md bg-field p-1"
          />
        </label>
      )}
    </Section>
  );
}

const easingNames: Record<Easing, string> = { smooth: "Smooth", linear: "Steady", snappy: "Snappy" };

function KeyframeSection({ object, keyframe }: { object: SceneObject; keyframe: Keyframe }) {
  const { updateKeyframe, removeKeyframe } = useSceneStore.getState();
  const isFirst = object.keyframes[0].id === keyframe.id;
  const change = (edit: Partial<Keyframe>, step?: string) => updateKeyframe(object.id, keyframe.id, edit, step);

  return (
    <Section title="Keyframe">
      <input aria-label="Keyframe name" className={field} value={keyframe.name} onChange={(event) => change({ name: event.target.value }, `keyframe name ${keyframe.id}`)} />
      {!isFirst && (
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="Time" name="Seconds to get here" value={keyframe.duration} min={0.05} step={0.1} unit="s" onChange={(duration) => change({ duration }, `duration ${keyframe.id}`)} />
          <select aria-label="Movement" className={field} value={keyframe.easing} onChange={(event) => change({ easing: event.target.value as Easing })}>
            {Object.entries(easingNames).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button
          title="Store the current position, rotation, scale and camera in this keyframe"
          onClick={() => change({ position: object.position, rotation: object.rotation, scale: object.scale, view: getView() })}
        >
          <RefreshCw size={15} aria-hidden /> Update
        </Button>
        <Button onClick={() => removeKeyframe(object.id, keyframe.id)}>
          <Trash2 size={15} aria-hidden /> Delete
        </Button>
      </div>
    </Section>
  );
}

const presetNames: Record<Preset, string> = {
  studio: "Studio", dawn: "Dawn", sunset: "Sunset", city: "City", night: "Night", warehouse: "Warehouse", forest: "Forest", apartment: "Apartment", park: "Park", lobby: "Lobby",
};

function LightSection({ lighting }: { lighting: Lighting }) {
  const { setLighting } = useSceneStore.getState();
  return (
    <Section title="Light">
      <select
        aria-label="Environment"
        className={field}
        value={lighting.preset ?? "custom"}
        onChange={(event) => setLighting({ preset: event.target.value as Preset, asset: null, assetFormat: null })}
      >
        {presets.map((preset) => (
          <option key={preset} value={preset}>{presetNames[preset]}</option>
        ))}
        {!lighting.preset && <option value="custom">Your file</option>}
      </select>
      <label className="grid gap-1.5 text-xs text-soft">
        <span className="flex justify-between">
          Brightness <span className="font-mono text-ink">{Math.round(lighting.intensity * 100)}%</span>
        </span>
        <input type="range" min={0} max={2.5} step={0.05} value={lighting.intensity} onChange={(event) => setLighting({ intensity: Number(event.target.value) }, "brightness")} className="accent-accent" />
      </label>
      {lighting.preset !== "studio" && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={lighting.background} onChange={(event) => setLighting({ background: event.target.checked })} className="size-4 accent-accent" />
          Show as background
        </label>
      )}
      <UploadButton accept={LIGHT_ACCEPT} className="flex min-h-9 items-center justify-center gap-2 rounded-lg bg-field text-sm hover:bg-hover">
        <Plus size={16} aria-hidden /> Use your own .hdr or .exr
      </UploadButton>
    </Section>
  );
}

export default function Inspector() {
  const object = useSceneStore((state) => state.objects.find(({ id }) => id === state.selectedId));
  const lighting = useSceneStore((state) => state.lighting);
  const keyframeId = useEditorStore((state) => state.keyframeId);
  const previewing = usePlayback((state) => state.previewing);
  const keyframe = object?.keyframes.find(({ id }) => id === keyframeId);

  return (
    <aside aria-label="Inspector" className="scroll-slim h-full overflow-y-auto" data-tour="inspector">
      {object ? (
        <fieldset disabled={previewing} className="min-w-0 disabled:opacity-50">
          <TransformSection key={object.id} object={object} />
          {keyframe && <KeyframeSection object={object} keyframe={keyframe} />}
          <div className="border-b border-line p-4">
            <Button className="w-full" onClick={addKeyframe} title="Store where the object and the camera are now (K)">
              <Diamond size={14} className="text-accent" aria-hidden /> Add keyframe
            </Button>
          </div>
        </fieldset>
      ) : (
        <p className="border-b border-line p-4 text-sm leading-relaxed text-soft">Select an object in the scene to move it by exact numbers.</p>
      )}
      <LightSection lighting={lighting} />
    </aside>
  );
}
