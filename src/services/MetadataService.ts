export interface ParsedTrackMetadata {
  title?: string;
  artist?: string;
  durationMs?: number;
  coverDataUrl?: string;
}

function getFirstArtist(common: { artist?: string; artists?: string[] }): string | undefined {
  if (common.artist?.trim()) {
    return common.artist.trim();
  }

  if (common.artists && common.artists.length > 0) {
    return common.artists.map((item) => item.trim()).filter(Boolean).join(" / ") || undefined;
  }

  return undefined;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error("封面读取失败"));
    reader.readAsDataURL(blob);
  });
}

async function pictureToDataUrl(picture?: { data: Uint8Array; format?: string }): Promise<string | undefined> {
  if (!picture?.data || picture.data.length === 0) {
    return undefined;
  }

  const mime = picture.format?.trim() || "image/jpeg";
  const bytes = picture.data;
  const copied = new Uint8Array(bytes.byteLength);
  copied.set(bytes);
  const blob = new Blob([copied.buffer], { type: mime });
  return blobToDataUrl(blob);
}

export class MetadataService {
  static async parseTrackMetadata(file: File): Promise<ParsedTrackMetadata> {
    try {
      const { parseBlob } = await import("music-metadata-browser");
      const metadata = await parseBlob(file, { duration: true });
      const coverDataUrl = await pictureToDataUrl(metadata.common.picture?.[0]);
      const durationMs = metadata.format.duration ? Math.round(metadata.format.duration * 1000) : undefined;

      return {
        title: metadata.common.title?.trim() || undefined,
        artist: getFirstArtist(metadata.common),
        durationMs,
        coverDataUrl
      };
    } catch {
      return {};
    }
  }

  static async readDurationFallback(file: File): Promise<number | undefined> {
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const audio = new Audio();
      audio.preload = "metadata";

      const cleanup = (): void => {
        audio.removeAttribute("src");
        audio.load();
        URL.revokeObjectURL(objectUrl);
      };

      audio.addEventListener(
        "loadedmetadata",
        () => {
          const ms = Math.round((audio.duration || 0) * 1000);
          cleanup();
          resolve(ms > 0 ? ms : undefined);
        },
        { once: true }
      );

      audio.addEventListener(
        "error",
        () => {
          cleanup();
          resolve(undefined);
        },
        { once: true }
      );

      audio.src = objectUrl;
    });
  }
}
