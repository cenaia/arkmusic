import type { PlaylistOrderFile, TrackRef } from "../types/domain";

export class PlaylistOrderService {
  static buildOrderFile(trackIds: string[], tracksById: Record<string, TrackRef>): PlaylistOrderFile {
    return {
      version: 1,
      generatedAt: new Date().toISOString(),
      tracks: trackIds
        .map((id) => tracksById[id])
        .filter((track): track is TrackRef => Boolean(track))
        .map((track) => track.relativePath)
    };
  }

  static exportOrderFile(trackIds: string[], tracksById: Record<string, TrackRef>): PlaylistOrderFile {
    const payload = PlaylistOrderService.buildOrderFile(trackIds, tracksById);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "playlist-order.json";
    link.click();

    setTimeout(() => URL.revokeObjectURL(link.href), 0);
    return payload;
  }
}
