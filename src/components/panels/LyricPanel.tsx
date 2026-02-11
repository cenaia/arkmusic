import type { LyricTimeline, PlaybackMode, TrackRef } from "../../types/domain";
import { ModeSwitch } from "../controls/ModeSwitch";
import { TransportControls } from "../controls/TransportControls";

interface LyricPanelProps {
  track?: TrackRef;
  timeline?: LyricTimeline;
  activeLineIndex: number;
  activeWordIndex: number;
  mode: PlaybackMode;
  isPlaying: boolean;
  volume: number;
  autoplayBlocked: boolean;
  controlsDisabled: boolean;
  onLineSeek: (lineStartMs: number) => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onModeChange: (mode: PlaybackMode) => void;
  onVolumeChange: (value: number) => void;
  onResumeAutoplay: () => void;
}

export function LyricPanel({
  track,
  timeline,
  activeLineIndex,
  activeWordIndex,
  mode,
  isPlaying,
  volume,
  autoplayBlocked,
  controlsDisabled,
  onLineSeek,
  onPrev,
  onTogglePlay,
  onNext,
  onModeChange,
  onVolumeChange,
  onResumeAutoplay
}: LyricPanelProps): JSX.Element {
  return (
    <section className="lyric-panel panel-surface panel-scanline">
      <div className="song-meta">
        <h2>{track?.title || "歌名"}</h2>
        <p>{track?.artist || "作者"}</p>
      </div>

      <div className="lyrics-window" role="list" aria-label="歌词">
        {timeline?.lines.length ? (
          timeline.lines.map((line, lineIndex) => {
            const isLineActive = lineIndex === activeLineIndex;

            return (
              <button
                type="button"
                key={`${line.startMs}_${lineIndex}`}
                className={isLineActive ? "lyric-line is-active" : "lyric-line"}
                role="listitem"
                onClick={() => onLineSeek(line.startMs)}
              >
                {line.words.length > 0 ? (
                  line.words.map((word, wordIndex) => {
                    const isWordActive = isLineActive && wordIndex === activeWordIndex;
                    return (
                      <span key={`${word.startMs}_${wordIndex}`} className={isWordActive ? "word is-active" : "word"}>
                        {word.text}
                      </span>
                    );
                  })
                ) : (
                  <span>{line.text}</span>
                )}
              </button>
            );
          })
        ) : (
          <div className="lyric-empty">歌词</div>
        )}
      </div>

      <div className="lyric-controls">
        <TransportControls
          isPlaying={isPlaying}
          volume={volume}
          autoplayBlocked={autoplayBlocked}
          disabled={controlsDisabled}
          onPrev={onPrev}
          onTogglePlay={onTogglePlay}
          onNext={onNext}
          onVolumeChange={onVolumeChange}
          onResumeAutoplay={onResumeAutoplay}
        />
        <ModeSwitch mode={mode} onChange={onModeChange} />
      </div>
    </section>
  );
}
