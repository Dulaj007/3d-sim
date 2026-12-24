"use client";

import { Focus, Grid3x3, Keyboard, Magnet, Move, Rotate3d, Scaling } from "lucide-react";
import { frameSelection } from "@/lib/actions";
import IconButton from "@/components/ui/IconButton";
import { Mode, useEditorStore } from "@/store/useEditorStore";

const modes = [
  { mode: "translate", label: "Move", shortcut: "W", icon: Move },
  { mode: "rotate", label: "Rotate", shortcut: "E", icon: Rotate3d },
  { mode: "scale", label: "Scale", shortcut: "R", icon: Scaling },
] satisfies { mode: Mode; label: string; shortcut: string; icon: typeof Move }[];

/** Tools that lie on top of the 3D scene. */
export default function Toolbar() {
  const mode = useEditorStore((state) => state.mode);
  const snap = useEditorStore((state) => state.snap);
  const grid = useEditorStore((state) => state.grid);
  const { setMode, toggle, openDialog } = useEditorStore.getState();

  return (
    <div className="absolute top-3 left-3 z-10 flex gap-2 max-lg:flex-col" data-tour="tools">
      <div role="group" aria-label="Tool" className="flex gap-0.5 rounded-xl bg-panel p-1 shadow-lg max-lg:flex-col">
        {modes.map((item) => (
          <IconButton key={item.mode} icon={item.icon} label={item.label} shortcut={item.shortcut} active={mode === item.mode} onClick={() => setMode(item.mode)} />
        ))}
      </div>
      <div className="flex gap-0.5 rounded-xl bg-panel p-1 shadow-lg max-lg:flex-col">
        <IconButton icon={Magnet} label="Snap to steps" shortcut="S" active={snap} onClick={() => toggle("snap")} />
        <IconButton icon={Grid3x3} label="Grid" shortcut="G" active={grid} onClick={() => toggle("grid")} />
        <IconButton icon={Focus} label="Show in the middle" shortcut="F" onClick={frameSelection} />
        <IconButton icon={Keyboard} label="Shortcuts" shortcut="?" onClick={() => openDialog("shortcuts")} className="max-lg:hidden" />
      </div>
    </div>
  );
}
