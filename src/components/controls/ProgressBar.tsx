interface ProgressBarProps {
  positionMs: number;
  durationMs: number;
  onSeek: (ms: number) => void;
}

export function ProgressBar({ positionMs, durationMs, onSeek }: ProgressBarProps): JSX.Element {
  const max = Math.max(durationMs, 1);

  return (
    <label className="progress-bar" aria-label="播放进度条">
      <input
        type="range"
        min={0}
        max={max}
        value={Math.min(positionMs, max)}
        onChange={(event) => onSeek(Number(event.target.value))}
      />
    </label>
  );
}
