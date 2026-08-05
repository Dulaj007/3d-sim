"use client";

import { Box, Copy, Eye, EyeOff, FileBox, Trash2 } from "lucide-react";
import { useState } from "react";
import type { SceneObject } from "@/lib/types";
import { useSceneStore } from "@/store/useSceneStore";
import AddMenu from "./AddMenu";

const small = "grid size-7 shrink-0 place-items-center rounded-md text-soft hover:bg-field hover:text-ink";

function Row({ object, selected }: { object: SceneObject; selected: boolean }) {
  const [renaming, setRenaming] = useState(false);
  const { select, update, remove, duplicate } = useSceneStore.getState();
  const { id, name, visible, source, keyframes } = object;
  const Icon = source.kind === "shape" ? Box : FileBox;

  const finish = (value: string) => {
    if (value.trim()) update(id, { name: value.trim() });
    setRenaming(false);
  };

  return (
    <li className={`group flex h-10 items-center gap-1 rounded-lg pr-1 ${selected ? "bg-hover" : "hover:bg-field"}`}>
      {renaming ? (
        <input
          autoFocus
          aria-label="Name"
          defaultValue={name}
          onFocus={(event) => event.target.select()}
          onBlur={(event) => finish(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") finish(event.currentTarget.value);
            if (event.key === "Escape") setRenaming(false);
            event.stopPropagation();
          }}
          className="mx-1 h-8 min-w-0 flex-1 rounded-md bg-field px-2 text-sm"
        />
      ) : (
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => select(id)}
          onDoubleClick={() => setRenaming(true)}
          title="Double click to rename"
          className={`flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-lg pl-2.5 text-left text-sm ${visible ? "" : "opacity-45"}`}
        >
          <Icon size={16} className={selected ? "shrink-0 text-accent" : "shrink-0 text-soft"} aria-hidden />
          <span className="truncate">{name}</span>
          {keyframes.length > 0 && <span className="ml-auto text-xs whitespace-nowrap text-soft">{keyframes.length} keys</span>}
        </button>
      )}
      <span className={selected ? "flex" : "hidden group-focus-within:flex group-hover:flex max-lg:flex"}>
        <button type="button" className={small} aria-label={`Duplicate ${name}`} title="Duplicate (Ctrl+D)" onClick={() => duplicate(id)}>
          <Copy size={15} aria-hidden />
        </button>
        <button type="button" className={small} aria-label={`${visible ? "Hide" : "Show"} ${name}`} title={visible ? "Hide (H)" : "Show (H)"} onClick={() => update(id, { visible: !visible })}>
          {visible ? <Eye size={15} aria-hidden /> : <EyeOff size={15} aria-hidden />}
        </button>
        <button type="button" className={small} aria-label={`Delete ${name}`} title="Delete (Del)" onClick={() => remove(id)}>
          <Trash2 size={15} aria-hidden />
        </button>
      </span>
    </li>
  );
}

export default function ObjectsPanel() {
  const objects = useSceneStore((state) => state.objects);
  const selectedId = useSceneStore((state) => state.selectedId);

  return (
    <section aria-label="Objects" className="flex h-full min-h-0 flex-col" data-tour="objects">
      <div className="border-b border-line p-3">
        <AddMenu />
      </div>
      <ul className="scroll-slim min-h-0 flex-1 overflow-y-auto p-2">
        {objects.map((object) => (
          <Row key={object.id} object={object} selected={object.id === selectedId} />
        ))}
        {objects.length === 0 && <li className="px-3 py-6 text-sm leading-relaxed text-soft">Your objects will be listed here. Add a model or a shape to begin.</li>}
      </ul>
    </section>
  );
}
