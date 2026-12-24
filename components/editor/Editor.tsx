"use client";

import { LayoutList, SlidersHorizontal, Spline } from "lucide-react";
import dynamic from "next/dynamic";
import { DragEvent, ReactNode, useState } from "react";
import { addFiles } from "@/lib/actions";
import { Panel, useEditorStore } from "@/store/useEditorStore";
import { useSceneStore } from "@/store/useSceneStore";
import Dialogs from "./Dialogs";
import Inspector from "./Inspector";
import Messages from "./Messages";
import ObjectsPanel from "./ObjectsPanel";
import { useShortcuts } from "./shortcuts";
import Timeline from "./Timeline";
import Toolbar from "./Toolbar";
import TopBar from "./TopBar";
import Tour from "./Tour";
import { useAutosave } from "./useAutosave";
import Welcome from "./Welcome";

// WebGL only exists in the browser
const Viewport = dynamic(() => import("../scene/Viewport"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-sm text-soft">Starting the 3D view</p>,
});

const tabs = [
  { panel: "objects", label: "Objects", icon: LayoutList },
  { panel: "inspector", label: "Inspector", icon: SlidersHorizontal },
  { panel: "timeline", label: "Timeline", icon: Spline },
] satisfies { panel: Panel; label: string; icon: typeof Spline }[];

/** Files can be dropped anywhere. Without this the browser would leave the page and open the file. */
function DropZone({ children }: { children: ReactNode }) {
  const [over, setOver] = useState(false);
  const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");

  return (
    <div
      className="h-dvh"
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        addFiles(event.dataTransfer.files);
      }}
    >
      {children}
      {over && (
        <div className="pointer-events-none fixed inset-3 z-40 grid place-items-center rounded-2xl border-2 border-dashed border-accent bg-black/60 text-lg font-semibold">
          Drop to add
        </div>
      )}
    </div>
  );
}

export default function Editor() {
  useShortcuts();
  useAutosave();
  const panels = useEditorStore((state) => state.panels);
  const sheet = useEditorStore((state) => state.sheet);
  const { setSheet } = useEditorStore.getState();
  const isEmpty = useSceneStore((state) => state.objects.length === 0);

  // Docked beside the scene on large screens, one at a time from the bottom on small ones
  const panel = (name: Panel, large: string) =>
    `${sheet === name ? "max-lg:block" : "max-lg:hidden"} max-lg:col-start-1 max-lg:row-start-3 max-lg:h-[42dvh] max-lg:border-t border-line bg-panel min-h-0 ${panels[name] ? large : "lg:hidden"}`;

  return (
    <DropZone>
      <div className="grid h-full grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto_auto] overflow-hidden lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:grid-rows-[auto_minmax(0,1fr)_auto]">
        <TopBar />
        <div className={panel("objects", "lg:col-start-1 lg:row-start-2 lg:w-64 lg:border-r")}>
          <ObjectsPanel />
        </div>
        <main className="relative min-h-0 min-w-0 bg-stage max-lg:row-start-2 lg:col-start-2 lg:row-start-2">
          <Viewport />
          {isEmpty ? <Welcome /> : <Toolbar />}
          <Messages />
        </main>
        <div className={panel("inspector", "lg:col-start-3 lg:row-start-2 lg:w-72 lg:border-l")}>
          <Inspector />
        </div>
        <div className={panel("timeline", "lg:col-span-full lg:row-start-3 lg:h-44 lg:border-t")}>
          <Timeline />
        </div>
        <nav aria-label="Panels" className="row-start-4 grid grid-cols-3 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
          {tabs.map(({ panel: name, label, icon: Icon }) => (
            <button
              key={name}
              type="button"
              aria-expanded={sheet === name}
              onClick={() => setSheet(name)}
              className={`grid justify-items-center gap-1 py-2.5 text-xs ${sheet === name ? "text-accent" : "text-soft"}`}
            >
              <Icon size={19} aria-hidden /> {label}
            </button>
          ))}
        </nav>
      </div>
      <Dialogs />
      <Tour />
    </DropZone>
  );
}
