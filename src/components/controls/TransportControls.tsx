interface TransportControlsProps {
  isPlaying: boolean;
  volume: number;
  autoplayBlocked: boolean;
  disabled: boolean;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onResumeAutoplay: () => void;
  onVolumeChange: (value: number) => void;
}

export function TransportControls({
  isPlaying,
  volume,
  autoplayBlocked,
  disabled,
  onPrev,
  onTogglePlay,
  onNext,
  onResumeAutoplay,
  onVolumeChange
}: TransportControlsProps): JSX.Element {
  return (
    <div className="transport-controls">
      <div className="transport-main">
        <button type="button" onClick={onPrev} disabled={disabled}>
          «
        </button>
        <button type="button" onClick={onTogglePlay} disabled={disabled}>
          {isPlaying ? "Ⅱ" : "▶"}
        </button>
        <button type="button" onClick={onNext} disabled={disabled}>
          »
        </button>
      </div>

      <label className="volume-control" aria-label="音量">
        <span>🔊</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(event) => onVolumeChange(Number(event.target.value))}
        />
      </label>

      {autoplayBlocked ? (
        <button type="button" className="danger-btn" onClick={onResumeAutoplay}>
          点击继续播放
        </button>
      ) : null}
    </div>
  );
}
