export class VisualizerService {
  private rafId?: number;
  private lastBars: number[] = [];

  stop(onFrame?: (bars: number[]) => void): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = undefined;
    }

    if (!onFrame || this.lastBars.length === 0) {
      return;
    }

    const start = performance.now();
    const initial = [...this.lastBars];
    const duration = 220;

    const settle = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) * (1 - progress);
      const next = initial.map((bar) => Math.max(0, bar * (1 - eased)));
      this.lastBars = next;
      onFrame(next);

      if (progress < 1) {
        this.rafId = requestAnimationFrame(settle);
      }
    };

    this.rafId = requestAnimationFrame(settle);
  }

  start(analyser: AnalyserNode, barCount: number, onFrame: (bars: number[]) => void): void {
    this.stop();

    const freq = new Uint8Array(analyser.frequencyBinCount);
    this.lastBars = new Array(barCount).fill(0);

    const render = (): void => {
      analyser.getByteFrequencyData(freq);

      const nextBars = new Array(barCount).fill(0).map((_, index) => {
        const startRatio = Math.pow(index / barCount, 1.6);
        const endRatio = Math.pow((index + 1) / barCount, 1.6);
        const start = Math.floor(startRatio * freq.length);
        const end = Math.max(start + 1, Math.floor(endRatio * freq.length));

        let sum = 0;
        for (let i = start; i < end; i += 1) {
          sum += freq[i];
        }

        const average = sum / (end - start);
        const normalized = average / 255;
        const previous = this.lastBars[index] ?? 0;

        return previous * 0.64 + normalized * 0.36;
      });

      this.lastBars = nextBars;
      onFrame(nextBars);
      this.rafId = requestAnimationFrame(render);
    };

    this.rafId = requestAnimationFrame(render);
  }
}
