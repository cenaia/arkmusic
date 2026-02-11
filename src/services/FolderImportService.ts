import type { ImportedPlaylistBundle, PickedFile, Playlist, PlaylistOrderFile, TrackRef } from "../types/domain";
import { deriveTitleArtist, getBasePath, isAudioFile, isLyricFile, isPlaylistOrderFile, normalizePath } from "../utils/file";
import { supportsDirectoryPicker } from "../utils/browser";

const collator = new Intl.Collator("zh-CN", { numeric: true, sensitivity: "base" });

function sortByFileName(a: PickedFile, b: PickedFile): number {
  return collator.compare(a.file.name, b.file.name);
}

function createTrackId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `track_${Math.random().toString(36).slice(2, 10)}`;
}

type DirectoryEntryLike = {
  kind: "file" | "directory";
  name?: string;
  entries?: () => AsyncIterable<[string, DirectoryEntryLike]>;
  getFile?: () => Promise<File>;
};

type DirectoryHandleLike = {
  name: string;
  entries: () => AsyncIterable<[string, DirectoryEntryLike]>;
};

async function walkDirectory(dirHandle: DirectoryHandleLike, prefix: string, sink: PickedFile[]): Promise<void> {
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === "file") {
      if (!handle.getFile) {
        continue;
      }
      const file = await handle.getFile();
      sink.push({
        file,
        relativePath: normalizePath(`${prefix}${name}`)
      });
      continue;
    }

    if (handle.entries) {
      await walkDirectory(handle as DirectoryHandleLike, `${prefix}${name}/`, sink);
    }
  }
}

async function pickByDirectoryPicker(): Promise<{ folderName: string; files: PickedFile[] }> {
  const picker = (window as unknown as { showDirectoryPicker: () => Promise<DirectoryHandleLike> }).showDirectoryPicker;
  const dir = await picker();
  const files: PickedFile[] = [];
  await walkDirectory(dir, "", files);
  return {
    folderName: dir.name,
    files
  };
}

async function pickByInputDirectory(): Promise<{ folderName: string; files: PickedFile[] }> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    (input as HTMLInputElement & { webkitdirectory?: boolean }).webkitdirectory = true;

    input.addEventListener(
      "change",
      () => {
        const selectedFiles = Array.from(input.files ?? []);
        if (selectedFiles.length === 0) {
          reject(new Error("未选择文件夹"));
          return;
        }

        const files: PickedFile[] = selectedFiles.map((file) => {
          const rawPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
          const normalized = normalizePath(rawPath);
          const parts = normalized.split("/");
          const relativePath = parts.length > 1 ? parts.slice(1).join("/") : parts[0];

          return {
            file,
            relativePath
          };
        });

        const firstPath = normalizePath(
          ((selectedFiles[0] as File & { webkitRelativePath?: string }).webkitRelativePath || selectedFiles[0].name)
        );
        const folderName = firstPath.includes("/") ? firstPath.split("/")[0] : "music";

        resolve({ folderName, files });
      },
      { once: true }
    );

    input.click();
  });
}

function reorderByOrderFile(audioFiles: PickedFile[], orderFile: PlaylistOrderFile, warnings: string[]): PickedFile[] {
  const byPath = new Map(audioFiles.map((entry) => [normalizePath(entry.relativePath), entry]));
  const ordered: PickedFile[] = [];

  for (const rawPath of orderFile.tracks) {
    const normalized = normalizePath(rawPath);
    const file = byPath.get(normalized);

    if (!file) {
      warnings.push(`顺序文件中的路径不存在，已忽略: ${normalized}`);
      continue;
    }

    ordered.push(file);
    byPath.delete(normalized);
  }

  const leftovers = Array.from(byPath.values()).sort(sortByFileName);
  return [...ordered, ...leftovers];
}

async function parseOrderFile(file: File): Promise<PlaylistOrderFile | null> {
  try {
    const parsed = JSON.parse(await file.text()) as Partial<PlaylistOrderFile>;
    if (
      parsed.version !== 1 ||
      typeof parsed.generatedAt !== "string" ||
      !Array.isArray(parsed.tracks) ||
      parsed.tracks.some((item) => typeof item !== "string")
    ) {
      return null;
    }

    return {
      version: 1,
      generatedAt: parsed.generatedAt,
      tracks: parsed.tracks
    };
  } catch {
    return null;
  }
}

function createPlaylist(folderName: string, trackIds: string[]): Playlist {
  return {
    id: "fixed-playlist",
    name: folderName,
    kind: "fixed",
    sourceFolderName: folderName,
    trackIds,
    totalDurationMs: 0,
    mode: "order",
    orderDirty: false
  };
}

export class FolderImportService {
  static async pickFolderFiles(): Promise<{ folderName: string; files: PickedFile[] }> {
    if (supportsDirectoryPicker()) {
      return pickByDirectoryPicker();
    }

    return pickByInputDirectory();
  }

  static async importFolderAsFixedPlaylist(pickedFiles: PickedFile[], folderName: string): Promise<ImportedPlaylistBundle> {
    const warnings: string[] = [];
    const audioFiles = pickedFiles.filter((entry) => isAudioFile(entry.relativePath));
    const lyricFiles = pickedFiles.filter((entry) => isLyricFile(entry.relativePath));
    const orderFileRaw = pickedFiles.find((entry) => isPlaylistOrderFile(entry.relativePath));

    if (audioFiles.length === 0) {
      throw new Error("当前文件夹未发现可播放音频（mp3/wav/aac/flac/m4a/ogg）");
    }

    let sortedAudio = [...audioFiles].sort(sortByFileName);

    if (orderFileRaw) {
      const orderFile = await parseOrderFile(orderFileRaw.file);
      if (!orderFile) {
        warnings.push("playlist-order.json 格式无效，已使用文件名默认排序。");
      } else {
        sortedAudio = reorderByOrderFile(sortedAudio, orderFile, warnings);
      }
    }

    const tracksById: Record<string, TrackRef> = {};
    const lrcByTrackId: Record<string, string> = {};
    const lyricByBasePath = new Map<string, File>();

    for (const lyricFile of lyricFiles) {
      lyricByBasePath.set(getBasePath(lyricFile.relativePath), lyricFile.file);
    }

    const trackIds: string[] = [];

    for (const entry of sortedAudio) {
      const id = createTrackId();
      const normalizedPath = normalizePath(entry.relativePath);
      const meta = deriveTitleArtist(entry.file.name);

      tracksById[id] = {
        id,
        relativePath: normalizedPath,
        fileName: entry.file.name,
        file: entry.file,
        title: meta.title,
        artist: meta.artist
      };

      trackIds.push(id);

      const lyric = lyricByBasePath.get(getBasePath(normalizedPath));
      if (lyric) {
        lrcByTrackId[id] = await lyric.text();
      }
    }

    return {
      playlist: createPlaylist(folderName, trackIds),
      tracksById,
      lrcByTrackId,
      warnings
    };
  }
}
