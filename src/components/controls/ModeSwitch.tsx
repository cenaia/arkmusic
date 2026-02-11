import type { PlaybackMode } from "../../types/domain";

interface ModeSwitchProps {
  mode: PlaybackMode;
  onChange: (mode: PlaybackMode) => void;
}

const MODE_ITEMS: Array<{ mode: PlaybackMode; label: string }> = [
  { mode: "order", label: "顺序" },
  { mode: "repeat-one", label: "单曲循环" },
  { mode: "shuffle", label: "随机" }
];

export function ModeSwitch({ mode, onChange }: ModeSwitchProps): JSX.Element {
  return (
    <div className="mode-switch" role="group" aria-label="播放模式">
      {MODE_ITEMS.map((item) => (
        <button
          key={item.mode}
          type="button"
          className={item.mode === mode ? "is-active" : undefined}
          onClick={() => onChange(item.mode)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
