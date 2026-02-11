import { describe, expect, it } from "vitest";
import { PlaylistOrderService } from "../../src/services/PlaylistOrderService";

describe("PlaylistOrderService", () => {
  it("builds playlist-order payload by current order and relative paths", () => {
    const payload = PlaylistOrderService.buildOrderFile(
      ["t2", "t1"],
      {
        t1: {
          id: "t1",
          fileName: "001.mp3",
          relativePath: "music/001.mp3"
        },
        t2: {
          id: "t2",
          fileName: "002.mp3",
          relativePath: "music/002.mp3"
        }
      }
    );

    expect(payload.version).toBe(1);
    expect(payload.generatedAt).toMatch(/T/);
    expect(payload.tracks).toEqual(["music/002.mp3", "music/001.mp3"]);
  });
});
