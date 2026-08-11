"use client";

import { Box, Code, FileBox, FileDown, FilePlus2, FolderOpen, Image as ImageIcon, LayoutList, Lock, LockOpen, Redo2, SlidersHorizontal, Spline, Undo2, Video } from "lucide-react";
import Link from "next/link";
import { ComponentProps, useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { addFiles, clearScene } from "@/lib/actions";
import { exportGlb, exportImage, exportProject } from "@/lib/exporters";
import { appName } from "@/lib/site";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import { useEditorStore } from "@/store/useEditorStore";
import { useSceneStore } from "@/store/useSceneStore";

function MenuItem({ icon: Icon, title, text, ...props }: ComponentProps<"button"> & { icon: LucideIcon; title: string; text: string }) {
  return (
    <button type="button" role="menuitem" className="flex w-full gap-3 rounded-lg p-2.5 text-left hover:bg-hover disabled:opacity-40" {...props}>
      <Icon size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs leading-relaxed text-soft">{text}</span>
      </span>
    </button>
  );
}

function ExportMenu() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const empty = useSceneStore((state) => state.objects.length === 0);
  const { notify, openDialog } = useEditorStore.getState();

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !box.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);

  const run = async (action: () => Promise<void> | undefined, done: string) => {
    setOpen(false);
    setBusy(true);
    try {
      await action();
      notify(done);
    } catch {
      notify("The export did not work. Try hiding objects one by one to find the cause.", "error");
    }
    setBusy(false);
  };
  const scene = () => useSceneStore.getState();

  return (
    <div ref={box} className="relative" data-tour="export">
      <Button look="primary" disabled={empty || busy} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <FileDown size={17} aria-hidden /> {busy ? "Working" : "Export"}
      </Button>
      {open && (
        <div role="menu" className="absolute top-11 right-0 z-30 w-80 animate-rise rounded-xl border border-line bg-panel p-1.5 shadow-2xl">
          <MenuItem icon={FileBox} title="Project" text="One .json with everything in it. Open it here again at any time." onClick={() => run(() => exportProject(scene()), "Project saved.")} />
          <MenuItem icon={Video} title="3D file with animation" text="A .glb for Blender, Unity, Godot or your own page." onClick={() => run(() => exportGlb(scene()), "3D file saved.")} />
          <MenuItem icon={ImageIcon} title="Picture" text="The current view as a large .png." onClick={() => run(() => exportImage(), "Picture saved.")} />
          <MenuItem
            icon={Code}
            title="React Three Fiber code"
            text="A component you can paste into a project."
            onClick={() => {
              setOpen(false);
              openDialog("code");
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function TopBar() {
  const canUndo = useSceneStore((state) => state.past.length > 0);
  const canRedo = useSceneStore((state) => state.future.length > 0);
  const hasObjects = useSceneStore((state) => state.objects.length > 0);
  const viewLocked = useEditorStore((state) => state.viewLocked);
  const panels = useEditorStore((state) => state.panels);
  const { toggle, togglePanel } = useEditorStore.getState();
  const { undo, redo } = useSceneStore.getState();
  const file = useRef<HTMLInputElement>(null);

  return (
    <header className="col-span-full flex h-13 items-center gap-1 border-b border-line bg-panel px-2 sm:px-3">
      <span className="mr-1 flex items-center gap-2 pl-1 text-sm font-semibold whitespace-nowrap">
        <Box size={19} className="text-accent" aria-hidden />
        <span className="max-md:sr-only">{appName}</span>
      </span>

      <IconButton icon={FilePlus2} label="New scene" disabled={!hasObjects} onClick={clearScene} />
      <IconButton icon={FolderOpen} label="Open project" onClick={() => file.current?.click()} />
      <input
        ref={file}
        type="file"
        accept=".json"
        hidden
        onChange={(event) => {
          addFiles(event.target.files ?? []);
          event.target.value = "";
        }}
      />
      <span className="mx-1 h-5 w-px bg-line" />
      <IconButton icon={Undo2} label="Undo" shortcut="Ctrl+Z" disabled={!canUndo} onClick={undo} />
      <IconButton icon={Redo2} label="Redo" shortcut="Ctrl+Shift+Z" disabled={!canRedo} onClick={redo} />

      <nav className="ml-auto flex items-center gap-1">
        <Link href="/documentation" className="rounded-lg px-3 py-2 text-sm text-soft hover:text-ink max-sm:hidden">
          Guide
        </Link>
        <IconButton
          icon={viewLocked ? Lock : LockOpen}
          label={viewLocked ? "Unlock camera" : "Lock camera"}
          active={viewLocked}
          onClick={() => toggle("viewLocked")}
          className="max-sm:hidden"
        />
        <IconButton icon={LayoutList} label="Objects panel" active={panels.objects} onClick={() => togglePanel("objects")} className="max-lg:hidden" />
        <IconButton icon={SlidersHorizontal} label="Inspector panel" active={panels.inspector} onClick={() => togglePanel("inspector")} className="max-lg:hidden" />
        <IconButton icon={Spline} label="Timeline panel" active={panels.timeline} onClick={() => togglePanel("timeline")} className="max-lg:hidden" />
        <span className="ml-1">
          <ExportMenu />
        </span>
      </nav>
    </header>
  );
}
