import { describe, expect, it, vi } from "vitest";
import { PlayerService } from "../../src/services/PlayerService";

describe("PlayerService track picking", () => {
  it("picks next track by order/repeat-one mode", () => {
    const service = new PlayerService();
    const trackIds = ["a", "b", "c"];

    expect(service.pickNextTrackId(trackIds, "b", "order")).toBe("c");
    expect(service.pickNextTrackId(trackIds, "c", "order")).toBeUndefined();
    expect(service.pickNextTrackId(trackIds, "b", "repeat-one")).toBe("b");
  });

  it("shuffle mode avoids immediate repeat when possible", () => {
    const service = new PlayerService();
    const randomSpy = vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValueOnce(0.9);

    const next = service.pickNextTrackId(["a", "b", "c"], "a", "shuffle");

    expect(next).toBe("c");
    randomSpy.mockRestore();
  });

  it("picks previous track from current index", () => {
    const service = new PlayerService();
    expect(service.pickPrevTrackId(["a", "b", "c"], "b")).toBe("a");
    expect(service.pickPrevTrackId(["a", "b", "c"], "a")).toBe("a");
  });
});
