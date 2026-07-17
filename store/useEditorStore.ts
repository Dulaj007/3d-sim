import { create } from "zustand";

export type Mode = "translate" | "rotate" | "scale";
export type Panel = "objects" | "inspector" | "timeline";
export type Message = { id: number; text: string; kind: "info" | "error"; action?: { label: string; run: () => void } };

type EditorState = {
  mode: Mode;
  snap: boolean;
  grid: boolean;
  viewLocked: boolean;
  panels: Record<Panel, boolean>;
  sheet: Panel | null; // The one open panel on phones
  keyframeId: string | null;
  dialog: "shortcuts" | "code" | null;
  tourStep: number | null;
  messages: Message[];

  setMode: (mode: Mode) => void;
  toggle: (option: "snap" | "grid" | "viewLocked") => void;
  togglePanel: (panel: Panel) => void;
  setSheet: (panel: Panel | null) => void;
  selectKeyframe: (id: string | null) => void;
  openDialog: (dialog: EditorState["dialog"]) => void;
  setTourStep: (step: number | null) => void;
  notify: (text: string, kind?: Message["kind"], action?: Message["action"]) => void;
  dismiss: (id: number) => void;
};

let messageId = 0;

/** State of the interface. It is not part of the scene and cannot be undone. */
export const useEditorStore = create<EditorState>((set, get) => ({
  mode: "translate",
  snap: false,
  grid: true,
  viewLocked: false,
  panels: { objects: true, inspector: true, timeline: true },
  sheet: null,
  keyframeId: null,
  dialog: null,
  tourStep: null,
  messages: [],

  setMode: (mode) => set({ mode }),
  toggle: (option) => set({ [option]: !get()[option] }),
  togglePanel: (panel) => set({ panels: { ...get().panels, [panel]: !get().panels[panel] } }),
  setSheet: (panel) => set({ sheet: get().sheet === panel ? null : panel }),
  selectKeyframe: (keyframeId) => set({ keyframeId }),
  openDialog: (dialog) => set({ dialog }),
  setTourStep: (tourStep) => set({ tourStep }),

  notify: (text, kind = "info", action) => {
    const id = ++messageId;
    set({ messages: [...get().messages.filter((message) => message.text !== text), { id, text, kind, action }].slice(-3) });
    setTimeout(() => get().dismiss(id), kind === "error" ? 9000 : 5000);
  },
  dismiss: (id) => set({ messages: get().messages.filter((message) => message.id !== id) }),
}));
