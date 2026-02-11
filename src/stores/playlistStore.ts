import { create } from "zustand";
import type { ImportedPlaylistBundle, Playlist, TrackRef } from "../types/domain";

function recalculateTotalDuration(trackOrder: string[], tracksById: Record<string, TrackRef>): number {
  return trackOrder.reduce((sum, trackId) => {
    return sum + (tracksById[trackId]?.durationMs ?? 0);
  }, 0);
}

interface PlaylistStore {
  fixedPlaylist?: Playlist;
  tracksById: Record<string, TrackRef>;
  trackOrder: string[];
  lrcByTrackId: Record<string, string>;
  currentPlaylistId?: string;
  hasUnexportedOrderChanges: boolean;
  warnings: string[];
  setFixedPlaylist: (bundle: ImportedPlaylistBundle) => void;
  setTrackDuration: (trackId: string, durationMs: number) => void;
  setTrackCover: (trackId: string, coverDataUrl?: string) => void;
  setTrackMetadata: (
    trackId: string,
    updates: { title?: string; artist?: string; durationMs?: number; coverDataUrl?: string }
  ) => void;
  reorderTrack: (from: number, to: number) => void;
  removeTrack: (trackId: string) => void;
  markOrderDirty: () => void;
  confirmOrderExported: () => void;
  setWarnings: (warnings: string[]) => void;
}

export const usePlaylistStore = create<PlaylistStore>((set, get) => ({
  tracksById: {},
  trackOrder: [],
  lrcByTrackId: {},
  hasUnexportedOrderChanges: false,
  warnings: [],

  setFixedPlaylist: (bundle) => {
    const totalDurationMs = recalculateTotalDuration(bundle.playlist.trackIds, bundle.tracksById);

    set({
      fixedPlaylist: {
        ...bundle.playlist,
        totalDurationMs,
        trackIds: [...bundle.playlist.trackIds],
        orderDirty: false
      },
      tracksById: bundle.tracksById,
      trackOrder: [...bundle.playlist.trackIds],
      lrcByTrackId: bundle.lrcByTrackId,
      currentPlaylistId: bundle.playlist.id,
      hasUnexportedOrderChanges: false,
      warnings: bundle.warnings
    });
  },

  setTrackDuration: (trackId, durationMs) => {
    const { tracksById, trackOrder, fixedPlaylist } = get();
    const currentTrack = tracksById[trackId];

    if (!currentTrack) {
      return;
    }

    const nextTracksById = {
      ...tracksById,
      [trackId]: {
        ...currentTrack,
        durationMs
      }
    };

    const totalDurationMs = recalculateTotalDuration(trackOrder, nextTracksById);

    set({
      tracksById: nextTracksById,
      fixedPlaylist: fixedPlaylist
        ? {
            ...fixedPlaylist,
            totalDurationMs
          }
        : undefined
    });
  },

  setTrackCover: (trackId, coverDataUrl) => {
    const currentTrack = get().tracksById[trackId];
    if (!currentTrack) {
      return;
    }

    set((state) => ({
      tracksById: {
        ...state.tracksById,
        [trackId]: {
          ...currentTrack,
          coverDataUrl
        }
      }
    }));
  },

  setTrackMetadata: (trackId, updates) => {
    const { tracksById, trackOrder, fixedPlaylist } = get();
    const currentTrack = tracksById[trackId];
    if (!currentTrack) {
      return;
    }

    const nextTrack: TrackRef = {
      ...currentTrack,
      title: updates.title ?? currentTrack.title,
      artist: updates.artist ?? currentTrack.artist,
      durationMs: updates.durationMs ?? currentTrack.durationMs,
      coverDataUrl: updates.coverDataUrl ?? currentTrack.coverDataUrl
    };

    const nextTracksById = {
      ...tracksById,
      [trackId]: nextTrack
    };

    const shouldRecalcDuration = updates.durationMs !== undefined && updates.durationMs !== currentTrack.durationMs;

    set({
      tracksById: nextTracksById,
      fixedPlaylist: fixedPlaylist
        ? {
            ...fixedPlaylist,
            totalDurationMs: shouldRecalcDuration
              ? recalculateTotalDuration(trackOrder, nextTracksById)
              : fixedPlaylist.totalDurationMs
          }
        : undefined
    });
  },

  reorderTrack: (from, to) => {
    const { trackOrder, tracksById, fixedPlaylist } = get();
    if (from === to || from < 0 || to < 0 || from >= trackOrder.length || to >= trackOrder.length || !fixedPlaylist) {
      return;
    }

    const nextOrder = [...trackOrder];
    const [moved] = nextOrder.splice(from, 1);
    nextOrder.splice(to, 0, moved);

    set({
      trackOrder: nextOrder,
      fixedPlaylist: {
        ...fixedPlaylist,
        trackIds: nextOrder,
        totalDurationMs: recalculateTotalDuration(nextOrder, tracksById),
        orderDirty: true
      },
      hasUnexportedOrderChanges: true
    });
  },

  removeTrack: (trackId) => {
    const { trackOrder, tracksById, fixedPlaylist } = get();
    if (!fixedPlaylist || !(trackId in tracksById)) {
      return;
    }

    const nextTracksById = { ...tracksById };
    delete nextTracksById[trackId];

    const nextOrder = trackOrder.filter((id) => id !== trackId);

    set({
      tracksById: nextTracksById,
      trackOrder: nextOrder,
      fixedPlaylist: {
        ...fixedPlaylist,
        trackIds: nextOrder,
        totalDurationMs: recalculateTotalDuration(nextOrder, nextTracksById),
        orderDirty: true
      },
      hasUnexportedOrderChanges: true
    });
  },

  markOrderDirty: () => {
    const { fixedPlaylist } = get();
    if (!fixedPlaylist) {
      return;
    }

    set({
      fixedPlaylist: {
        ...fixedPlaylist,
        orderDirty: true
      },
      hasUnexportedOrderChanges: true
    });
  },

  confirmOrderExported: () => {
    const fixedPlaylist = get().fixedPlaylist;
    if (!fixedPlaylist) {
      return;
    }

    set({
      fixedPlaylist: {
        ...fixedPlaylist,
        orderDirty: false,
        orderExportedAt: new Date().toISOString()
      },
      hasUnexportedOrderChanges: false
    });
  },

  setWarnings: (warnings) => {
    set({ warnings });
  }
}));
