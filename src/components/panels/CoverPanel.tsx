import type { TrackRef } from "../../types/domain";
import { formatDuration } from "../../utils/time";
import { ProgressBar } from "../controls/ProgressBar";

interface CoverPanelProps {
  track?: TrackRef;
  positionMs: number;
  durationMs: number;
  onSeek: (ms: number) => void;
}

export function CoverPanel({ track, positionMs, durationMs, onSeek }: CoverPanelProps): JSX.Element {
  const coverSrc = track?.coverDataUrl || "/assets/default-cover.svg";

  return (
    <section className="cover-panel panel-surface panel-scanline">
      <img src={coverSrc} alt={track?.title ? `${track.title} 封面` : "默认封面"} className="cover-image" />

      <div className="time-box">
        <span>{formatDuration(positionMs)}</span>
        <span>{formatDuration(durationMs)}</span>
      </div>

      <ProgressBar positionMs={positionMs} durationMs={durationMs} onSeek={onSeek} />
    </section>
  );
}
