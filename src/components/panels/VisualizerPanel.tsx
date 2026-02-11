interface VisualizerPanelProps {
  bars: number[];
  enabled: boolean;
}

export function VisualizerPanel({ bars, enabled }: VisualizerPanelProps): JSX.Element {
  return (
    <section className="visualizer-panel panel-surface panel-scanline" aria-label="响度条">
      <div className="visualizer-bars" data-enabled={enabled}>
        {bars.map((bar, index) => (
          <span
            key={index}
            className="bar"
            style={{
              height: `${Math.max(8, Math.round(bar * 100))}%`
            }}
          />
        ))}
      </div>
      <div className="visualizer-label">响度条</div>
    </section>
  );
}
