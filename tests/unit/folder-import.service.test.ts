import { describe, expect, it } from "vitest";
import { FolderImportService } from "../../src/services/FolderImportService";
import type { PickedFile } from "../../src/types/domain";

function audioFile(name: string, relativePath = name): PickedFile {
  return {
    file: new File(["audio"], name, { type: "audio/mpeg" }),
    relativePath
  };
}

describe("FolderImportService", () => {
  it("imports with filename default sorting (numeric aware)", async () => {
    const files: PickedFile[] = [audioFile("10.mp3"), audioFile("2.mp3"), audioFile("1.mp3")];

    const bundle = await FolderImportService.importFolderAsFixedPlaylist(files, "music");
    const orderedNames = bundle.playlist.trackIds.map((id) => bundle.tracksById[id].fileName);

    expect(orderedNames).toEqual(["1.mp3", "2.mp3", "10.mp3"]);
  });

  it("applies playlist-order.json and appends missing tracks", async () => {
    const files: PickedFile[] = [
      audioFile("1.mp3", "a/1.mp3"),
      audioFile("2.mp3", "a/2.mp3"),
      audioFile("10.mp3", "a/10.mp3"),
      {
        file: new File(
          [
            JSON.stringify({
              version: 1,
              generatedAt: "2026-02-11T15:00:00Z",
              tracks: ["a/10.mp3", "a/1.mp3"]
            })
          ],
          "playlist-order.json",
          { type: "application/json" }
        ),
        relativePath: "playlist-order.json"
      }
    ];

    const bundle = await FolderImportService.importFolderAsFixedPlaylist(files, "music");
    const orderedPaths = bundle.playlist.trackIds.map((id) => bundle.tracksById[id].relativePath);

    expect(orderedPaths).toEqual(["a/10.mp3", "a/1.mp3", "a/2.mp3"]);
    expect(bundle.warnings).toEqual([]);
  });
});
