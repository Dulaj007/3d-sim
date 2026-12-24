"use client";

import { Pause, Play, Plus, Repeat, Square, Video } from "lucide-react";
import { PointerEvent, useEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { addKeyframe, goToKeyframe } from "@/lib/actions";
import { keyframeTimes, sceneLength } from "@/lib/animation";
import type { SceneObject } from "@/lib/types";
import IconButton from "@/components/ui/IconButton";
import { useEditorStore } from "@/store/useEditorStore";
import { usePlayback } from "@/store/usePlayback";
import { useSceneStore } from "@/store/useSceneStore";

const NAMES = 128; // Width of the column with the names
const EDGE = 14; // Space at both ends, so the first and last keyframe are not cut off

const at = (time: number, span: number) => `calc(${EDGE}px + (100% - ${EDGE * 2}px) * ${span ? time / span : 0})`;

/** Moves with every frame, so it is updated directly and not through React. */
function Playhead({ span }: { span: number }) {
  const line = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const show = ({ time }: { time: number }) => {
      if (line.current) line.current.style.left = at(Math.min(time, span), span);
      if (label.current) label.current.textContent = time.toFixed(1);
    };
    show(usePlayback.getState());
    return usePlayback.subscribe(show);
  }, [span]);

  return (
    <div ref={line} className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-accent">
      <span ref={label} className="absolute top-0.5 left-1/2 -translate-x-1/2 rounded bg-accent px-1.5 font-mono text-[11px] font-semibold text-black" />
    </div>
  );
}

function Track({ object, span, selected }: { object: SceneObject; span: number; selected: boolean }) {
  const keyframeId = useEditorStore((state) => state.keyframeId);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; duration: number; moved: boolean } | null>(null);
  const times = keyframeTimes(object.keyframes);

  return (
    <div className="flex h-9">
      <button
        type="button"
        onClick={() => useSceneStore.getState().select(object.id)}
        style={{ width: NAMES }}
        className={`shrink-0 truncate px-3 text-left text-xs ${selected ? "text-ink" : "text-soft hover:text-ink"}`}
      >
        {object.name}
      </button>
      <div ref={track} className="relative flex-1 border-t border-line">
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded bg-hover" style={{ left: at(0, span), right: `calc(100% - ${at(times.at(-1) ?? 0, span)})` }} />
        {object.keyframes.map((keyframe, i) => (
          <button
            key={keyframe.id}
            type="button"
            aria-label={`${object.name}, ${keyframe.name}, ${times[i].toFixed(1)} seconds`}
            aria-pressed={keyframe.id === keyframeId}
            title={i === 0 ? keyframe.name : `${keyframe.name}. Drag to change the time`}
            style={{ left: at(times[i], span) }}
            className="group absolute top-1/2 grid size-7 -translate-1/2 touch-none place-items-center"
            onClick={() => {
              if (!drag.current?.moved) goToKeyframe(object.id, keyframe.id);
              drag.current = null;
            }}
            onPointerDown={(event) => {
              drag.current = { x: event.clientX, duration: keyframe.duration, moved: false };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!drag.current || i === 0 || !event.buttons || !track.current) return;
              const distance = event.clientX - drag.current.x;
              if (Math.abs(distance) > 3) drag.current.moved = true;
              if (!drag.current.moved) return;
              const seconds = (distance / (track.current.clientWidth - EDGE * 2)) * span;
              const duration = Math.max(0.1, Math.round((drag.current.duration + seconds) * 20) / 20);
              useSceneStore.getState().updateKeyframe(object.id, keyframe.id, { duration }, `drag time ${keyframe.id}`);
            }}
          >
            <span className={`size-3 rotate-45 rounded-[3px] transition-transform group-hover:scale-125 ${keyframe.id === keyframeId ? "bg-accent" : "bg-ink"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Timeline() {
  const objects = useSceneStore((state) => state.objects);
  const selectedId = useSceneStore((state) => state.selectedId);
  // Everything except the time, which changes with every frame
  const { playing, previewing, loop, moveCamera } = usePlayback(
    useShallow(({ playing, previewing, loop, moveCamera }) => ({ playing, previewing, loop, moveCamera }))
  );
  const { play, pause, stop, seek, toggle } = usePlayback.getState();
  const ruler = useRef<HTMLDivElement>(null);

  const animated = objects.filter(({ keyframes }) => keyframes.length > 0);
  const length = sceneLength(objects);
  const span = Math.max(4, Math.ceil(length * 1.15)); // Seconds that fit on the timeline
  const every = span > 40 ? 10 : span > 16 ? 5 : 1;

  const scrub = (event: PointerEvent) => {
    if (!ruler.current || !length) return;
    const box = ruler.current.getBoundingClientRect();
    pause();
    seek(Math.min(((event.clientX - box.left - EDGE) / (box.width - EDGE * 2)) * span, length));
  };

  return (
    <section aria-label="Timeline" className="flex h-full min-h-0 flex-col" data-tour="timeline">
      <div className="flex h-11 shrink-0 items-center gap-1 px-2">
        <IconButton icon={playing ? Pause : Play} label={playing ? "Pause" : "Play"} shortcut="Space" disabled={!length} onClick={playing ? pause : play} />
        <IconButton icon={Square} label="Stop and return to editing" disabled={!previewing} onClick={stop} />
        <IconButton icon={Repeat} label="Repeat" active={loop} onClick={() => toggle("loop")} className="scale-90" />
        <IconButton icon={Video} label="Move the camera too" active={moveCamera} onClick={() => toggle("moveCamera")} className="scale-90" />
        {previewing && !playing && <span className="ml-2 text-xs text-soft max-sm:hidden">Preview. Press stop to edit again.</span>}
        <button
          type="button"
          disabled={!selectedId || previewing}
          onClick={addKeyframe}
          title="Add keyframe (K)"
          className="ml-auto flex h-8 items-center gap-1.5 rounded-lg bg-field px-3 text-sm hover:bg-hover disabled:opacity-40"
        >
          <Plus size={15} aria-hidden /> Keyframe
        </button>
      </div>

      {animated.length === 0 ? (
        <p className="px-4 py-3 text-sm leading-relaxed text-soft">
          To animate an object, select it and add a keyframe. Then move it and add the next one.
        </p>
      ) : (
        <div className="scroll-slim relative min-h-0 flex-1 overflow-y-auto">
          <div className="sticky top-0 z-20 flex h-6 bg-panel">
            <span style={{ width: NAMES }} className="shrink-0" />
            <div
              ref={ruler}
              className="relative flex-1 cursor-ew-resize touch-none"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                scrub(event);
              }}
              onPointerMove={(event) => event.buttons && scrub(event)}
            >
              {Array.from({ length: Math.floor(span / every) + 1 }, (_, i) => i * every).map((second) => (
                <span key={second} style={{ left: at(second, span) }} className="absolute top-1 -translate-x-1/2 font-mono text-[11px] text-soft select-none">
                  {second}s
                </span>
              ))}
            </div>
          </div>
          {animated.map((object) => (
            <Track key={object.id} object={object} span={span} selected={object.id === selectedId} />
          ))}
          {previewing && (
            <div className="pointer-events-none absolute inset-y-0 right-0 z-30" style={{ left: NAMES }}>
              <Playhead span={span} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
