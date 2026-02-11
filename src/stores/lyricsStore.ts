import { create } from "zustand";
import type { LyricTimeline } from "../types/domain";

interface LyricsStore {
  lyricTimelineByTrack: Record<string, LyricTimeline>;
  activeLineIndex: number;
  activeWordIndex: number;
  setLyricTimeline: (trackId: string, timeline: LyricTimeline) => void;
  setActivePosition: (lineIndex: number, wordIndex: number) => void;
  resetActivePosition: () => void;
}

export const useLyricsStore = create<LyricsStore>((set) => ({
  lyricTimelineByTrack: {},
  activeLineIndex: -1,
  activeWordIndex: -1,

  setLyricTimeline: (trackId, timeline) => {
    set((state) => ({
      lyricTimelineByTrack: {
        ...state.lyricTimelineByTrack,
        [trackId]: timeline
      }
    }));
  },

  setActivePosition: (lineIndex, wordIndex) => {
    set({ activeLineIndex: lineIndex, activeWordIndex: wordIndex });
  },

  resetActivePosition: () => {
    set({ activeLineIndex: -1, activeWordIndex: -1 });
  }
}));
