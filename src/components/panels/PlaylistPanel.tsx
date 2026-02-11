import type { TrackRef } from "../../types/domain";
import { formatDuration } from "../../utils/time";

interface PlaylistPanelProps {
  tracks: TrackRef[];
  currentTrackId?: string;
  totalDurationMs: number;
  orderDirty: boolean;
  exportTip?: string;
  warnings: string[];
  onImportFolder: () => void;
  onExportOrder: () => void;
  onConfirmExported: () => void;
  onPlayTrack: (trackId: string) => void;
  onMoveTrack: (from: number, to: number) => void;
  onDeleteTrack: (trackId: string) => void;
}

export function PlaylistPanel({
  tracks,
  currentTrackId,
  totalDurationMs,
  orderDirty,
  exportTip,
  warnings,
  onImportFolder,
  onExportOrder,
  onConfirmExported,
  onPlayTrack,
  onMoveTrack,
  onDeleteTrack
}: PlaylistPanelProps): JSX.Element {
  return (
    <aside className="playlist-panel panel-surface panel-scanline">
      <div className="playlist-actions">
        <button type="button" onClick={onImportFolder}>
          导入歌单
        </button>
        <button type="button" onClick={onExportOrder} disabled={tracks.length === 0}>
          导出顺序
        </button>
      </div>

      <div className="playlist-actions secondary">
        <button type="button" onClick={onConfirmExported} disabled={!orderDirty}>
          已导出
        </button>
        <span className={orderDirty ? "export-state warning" : "export-state"}>
          {orderDirty ? "顺序已变更，离开前请导出" : "顺序已同步"}
        </span>
      </div>

      {exportTip ? <p className="playlist-tip">{exportTip}</p> : null}
      {warnings.length > 0 ? (
        <div className="playlist-warning" role="status">
          {warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}

      <div className="playlist-meta">
        <span>曲目: {tracks.length}</span>
        <span>总时长: {formatDuration(totalDurationMs)}</span>
      </div>

      <ul className="playlist-list" aria-label="歌曲列表">
        {tracks.map((track, index) => {
          const isActive = track.id === currentTrackId;
          return (
            <li key={track.id} className={isActive ? "is-playing" : undefined}>
              <button type="button" className="track-label" onClick={() => onPlayTrack(track.id)}>
                <span>{track.title || track.fileName}</span>
                <small>{track.artist || "未知作者"}</small>
              </button>

              <div className="track-actions">
                <button type="button" onClick={() => onDeleteTrack(track.id)} aria-label="删除曲目">
                  🗑
                </button>
                <button
                  type="button"
                  onClick={() => onMoveTrack(index, index - 1)}
                  disabled={index === 0}
                  aria-label="上移"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => onMoveTrack(index, index + 1)}
                  disabled={index === tracks.length - 1}
                  aria-label="下移"
                >
                  ↓
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
