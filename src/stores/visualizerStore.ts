import { create } from "zustand";

interface VisualizerStore {
  bars: number[];
  enabled: boolean;
  setBars: (bars: number[]) => void;
  setEnabled: (enabled: boolean) => void;
}

export const useVisualizerStore = create<VisualizerStore>((set) => ({
  bars: new Array(48).fill(0),
  enabled: false,

  setBars: (bars) => set({ bars }),
  setEnabled: (enabled) => set({ enabled })
}));
