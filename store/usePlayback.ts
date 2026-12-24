import { create } from "zustand";

type PlaybackState = {
  /** While previewing, objects follow their keyframes instead of their own transform. */
  previewing: boolean;
  playing: boolean;
  time: number;
  loop: boolean;
  moveCamera: boolean;

  play: () => void;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
  toggle: (option: "loop" | "moveCamera") => void;
};

export const usePlayback = create<PlaybackState>((set, get) => ({
  previewing: false,
  playing: false,
  time: 0,
  loop: true,
  moveCamera: false,

  play: () => set({ playing: true, previewing: true }),
  pause: () => set({ playing: false }),
  stop: () => set({ playing: false, previewing: false, time: 0 }),
  seek: (time) => set({ time: Math.max(0, time), previewing: true }),
  toggle: (option) => set({ [option]: !get()[option] }),
}));
