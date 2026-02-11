export type PlaylistKind = "fixed" | "temporary";
export type PlaybackMode = "order" | "repeat-one" | "shuffle";

export interface TrackRef {
  id: string;
  relativePath: string;
  fileName: string;
  file?: File;
  title?: string;
  artist?: string;
  durationMs?: number;
  coverDataUrl?: string;
}

export interface Playlist {
  id: string;
  name: string;
  kind: PlaylistKind;
  sourceFolderName?: string;
  trackIds: string[];
  totalDurationMs: number;
  mode: PlaybackMode;
  orderDirty: boolean;
  orderExportedAt?: string;
}

export interface PlaylistOrderFile {
  version: 1;
  generatedAt: string;
  tracks: string[];
}

export interface PlaybackState {
  currentPlaylistId?: string;
  currentTrackId?: string;
  isPlaying: boolean;
  positionMs: number;
  volume: number;
  mode: PlaybackMode;
  hasUnexportedOrderChanges: boolean;
}

export interface LyricWord {
  text: string;
  startMs: number;
  endMs: number;
}

export interface LyricLine {
  text: string;
  startMs: number;
  endMs: number;
  words: LyricWord[];
}

export interface LyricTimeline {
  lines: LyricLine[];
}

export interface PickedFile {
  file: File;
  relativePath: string;
}

export interface ImportedPlaylistBundle {
  playlist: Playlist;
  tracksById: Record<string, TrackRef>;
  lrcByTrackId: Record<string, string>;
  warnings: string[];
}
