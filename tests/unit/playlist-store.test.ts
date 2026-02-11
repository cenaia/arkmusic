import { beforeEach, describe, expect, it } from "vitest";
import { usePlaylistStore } from "../../src/stores/playlistStore";

describe("playlistStore orderDirty state", () => {
  beforeEach(() => {
    usePlaylistStore.setState({
      fixedPlaylist: undefined,
      tracksById: {},
      trackOrder: [],
      lrcByTrackId: {},
      currentPlaylistId: undefined,
      hasUnexportedOrderChanges: false,
      warnings: []
    });
  });

  it("marks order dirty after reorder and clears after confirm exported", () => {
    const { setFixedPlaylist, reorderTrack, confirmOrderExported } = usePlaylistStore.getState();

    setFixedPlaylist({
      playlist: {
        id: "fixed-playlist",
        name: "music",
        kind: "fixed",
        sourceFolderName: "music",
        trackIds: ["t1", "t2"],
        totalDurationMs: 0,
        mode: "order",
        orderDirty: false
      },
      tracksById: {
        t1: { id: "t1", fileName: "1.mp3", relativePath: "1.mp3", durationMs: 1000 },
        t2: { id: "t2", fileName: "2.mp3", relativePath: "2.mp3", durationMs: 2000 }
      },
      lrcByTrackId: {},
      warnings: []
    });

    reorderTrack(0, 1);

    const dirtyState = usePlaylistStore.getState();
    expect(dirtyState.fixedPlaylist?.orderDirty).toBe(true);
    expect(dirtyState.hasUnexportedOrderChanges).toBe(true);

    confirmOrderExported();

    const exportedState = usePlaylistStore.getState();
    expect(exportedState.fixedPlaylist?.orderDirty).toBe(false);
    expect(exportedState.hasUnexportedOrderChanges).toBe(false);
  });
});
