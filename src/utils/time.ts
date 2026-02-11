export function formatDuration(ms = 0): string {
  if (!Number.isFinite(ms) || ms <= 0) {
    return "0:00";
  }

  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function parseTimestamp(minutesText: string, secondsText: string, fractionText?: string): number {
  const minutes = Number(minutesText);
  const seconds = Number(secondsText);
  const fraction = fractionText ? Number(`0.${fractionText.padEnd(3, "0")}`) : 0;

  if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || minutes < 0 || seconds < 0) {
    return 0;
  }

  return Math.round((minutes * 60 + seconds + fraction) * 1000);
}
