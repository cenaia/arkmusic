const AUDIO_EXTENSIONS = new Set(["mp3", "wav", "aac", "flac", "m4a", "ogg"]);

export function normalizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\/+/, "");
}

export function getFileExtension(path: string): string {
  const normalized = normalizePath(path);
  const idx = normalized.lastIndexOf(".");
  return idx >= 0 ? normalized.slice(idx + 1).toLowerCase() : "";
}

export function removeFileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(0, idx) : name;
}

export function isAudioFile(path: string): boolean {
  return AUDIO_EXTENSIONS.has(getFileExtension(path));
}

export function isLyricFile(path: string): boolean {
  return getFileExtension(path) === "lrc";
}

export function isPlaylistOrderFile(path: string): boolean {
  return normalizePath(path).toLowerCase().endsWith("playlist-order.json");
}

export function getBasePath(relativePath: string): string {
  return removeFileExtension(normalizePath(relativePath)).toLowerCase();
}

export function deriveTitleArtist(fileName: string): { title: string; artist?: string } {
  const baseName = removeFileExtension(fileName).trim();
  const dashIndex = baseName.indexOf(" - ");

  if (dashIndex < 1 || dashIndex >= baseName.length - 3) {
    return { title: baseName || "未知歌曲" };
  }

  const artist = baseName.slice(0, dashIndex).trim();
  const title = baseName.slice(dashIndex + 3).trim();

  return {
    title: title || baseName,
    artist: artist || undefined
  };
}
