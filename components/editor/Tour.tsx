"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { useEditorStore } from "@/store/useEditorStore";
import { useSceneStore } from "@/store/useSceneStore";

const steps = [
  { target: "tools", title: "Move, rotate, scale", text: "Choose a tool, then drag the arrows or rings on the selected object. The magnet moves it in even steps." },
  { target: "add", title: "Add more", text: "Bring in as many models as you like, or start with simple shapes. You can also drop files anywhere." },
  { target: "inspector", title: "Exact numbers", text: "Type a value, or drag the letter in front of it to the left or right." },
  { target: "timeline", title: "Animate", text: "Add a keyframe, move the object, add the next one. Then press play." },
  { target: "export", title: "Take it with you", text: "Save the project, a 3D file with the animation, a picture, or code for your page." },
];

const DONE = "aether3d_tour_completed"; // Same key as before, so nobody sees the tour twice
const storage = {
  isDone: () => {
    try {
      return localStorage.getItem(DONE) === "1";
    } catch {
      return true;
    }
  },
  finish: () => {
    try {
      localStorage.setItem(DONE, "1");
    } catch {
      // Private window: the tour is offered again next time
    }
  },
};

/** Points at one part of the interface after the other. */
export default function Tour() {
  const step = useEditorStore((state) => state.tourStep);
  const { setTourStep, notify } = useEditorStore.getState();
  const hasObjects = useSceneStore((state) => state.objects.length > 0);
  const [box, setBox] = useState<DOMRect | null>(null);

  // Offered once, as soon as there is something to work with
  useEffect(() => {
    if (!hasObjects || storage.isDone() || window.innerWidth < 1024) return;
    const timer = setTimeout(() => {
      storage.finish();
      notify("First time here?", "info", { label: "Show me around", run: () => setTourStep(0) });
    }, 1200);
    return () => clearTimeout(timer);
  }, [hasObjects, notify, setTourStep]);

  useEffect(() => {
    if (step === null) return;
    const measure = () => setBox(document.querySelector(`[data-tour="${steps[step].target}"]`)?.getBoundingClientRect() ?? null);
    const request = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  if (step === null || !box) return null;
  const { title, text } = steps[step];
  const isLast = step === steps.length - 1;
  const width = 300;
  const below = box.bottom + 200 < window.innerHeight;
  const left = Math.min(Math.max(box.left, 12), window.innerWidth - width - 12);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label={title}>
      <div
        className="pointer-events-none absolute rounded-xl outline-2 outline-accent transition-all duration-300"
        style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8, boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.6)" }}
      />
      <div className="absolute rounded-xl border border-line bg-panel p-4 shadow-2xl" style={{ width, left, ...(below ? { top: box.bottom + 14 } : { bottom: Math.max(12, Math.min(window.innerHeight - box.top + 14, window.innerHeight - 200)) }) }}>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-soft">{text}</p>
        <div className="mt-4 flex items-center gap-2">
          <span className="mr-auto text-xs text-soft">{step + 1} of {steps.length}</span>
          <Button onClick={() => setTourStep(null)}>Close</Button>
          {!isLast && <Button look="primary" autoFocus key={step} onClick={() => setTourStep(step + 1)}>Next</Button>}
        </div>
      </div>
    </div>
  );
}
