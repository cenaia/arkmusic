import { describe, expect, it } from "vitest";
import { LyricsService } from "../../src/services/LyricsService";

describe("LyricsService", () => {
  it("parses enhanced LRC word timestamps and token rules", () => {
    const lrc = `[00:01.00]<00:01.00>你<00:01.50>好，<00:02.00>world!\n[00:04.00]第二行`;
    const timeline = LyricsService.parseLrc(lrc, 7000);

    expect(timeline.lines).toHaveLength(2);
    expect(timeline.lines[0].words.map((word) => word.text)).toEqual(["你", "好，", "world!"]);
    expect(timeline.lines[0].words[0].startMs).toBe(1000);
    expect(timeline.lines[0].words[1].startMs).toBe(1500);
    expect(timeline.lines[0].words[2].startMs).toBe(2000);
  });

  it("returns active line and word with <=100ms tolerance-friendly boundaries", () => {
    const lrc = `[00:01.00]<00:01.00>A<00:01.40>B\n[00:03.00]line2`;
    const timeline = LyricsService.parseLrc(lrc, 6000);

    expect(LyricsService.getActivePosition(timeline, 1050)).toEqual({ lineIndex: 0, wordIndex: 0 });
    expect(LyricsService.getActivePosition(timeline, 1450)).toEqual({ lineIndex: 0, wordIndex: 1 });
    expect(LyricsService.getActivePosition(timeline, 3100)).toEqual({ lineIndex: 1, wordIndex: -1 });
  });
});
