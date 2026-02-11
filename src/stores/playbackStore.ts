import { create } from "zustand";
import type { PlaybackMode } from "../types/domain";

interface PlaybackStore {
  currentTrackId?: string;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  volume: number;
  mode: PlaybackMode;
  autoplayBlocked: boolean;
  setCurrentTrackId: (trackId?: string) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setPosition: (positionMs: number, durationMs: number) => void;
  setMode: (mode: PlaybackMode) => void;
  setVolume: (volume: number) => void;
  setAutoplayBlocked: (blocked: boolean) => void;
  reset: () => void;
}

export const usePlaybackStore = create<PlaybackStore>((set) => ({
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  volume: 0.72,
  mode: "order",
  autoplayBlocked: false,

  setCurrentTrackId: (trackId) => {
    set({ currentTrackId: trackId, positionMs: 0 });
  },

  setIsPlaying: (isPlaying) => {
    set({ isPlaying });
  },

  setPosition: (positionMs, durationMs) => {
    set({ positionMs, durationMs: Number.isFinite(durationMs) ? durationMs : 0 });
  },

  setMode: (mode) => {
    set({ mode });
  },

  setVolume: (volume) => {
    set({ volume });
  },

  setAutoplayBlocked: (blocked) => {
    set({ autoplayBlocked: blocked });
  },

  reset: () => {
    set({
      currentTrackId: undefined,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
      autoplayBlocked: false
    });
  }
}));
