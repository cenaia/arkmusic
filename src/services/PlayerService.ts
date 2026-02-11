import type { PlaybackMode, TrackRef } from "../types/domain";

interface PlayerHandlers {
  onTimeUpdate?: (positionMs: number, durationMs: number) => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  onEnded?: () => void;
  onAutoplayBlocked?: () => void;
}

export class PlayerService {
  private audio?: HTMLAudioElement;
  private audioContext?: AudioContext;
  private analyser?: AnalyserNode;
  private sourceNode?: MediaElementAudioSourceNode;
  private objectUrl?: string;
  private handlers: PlayerHandlers = {};
  private volume = 0.72;

  private readonly onTimeUpdate = (): void => {
    if (!this.audio) {
      return;
    }

    const positionMs = Math.round((this.audio.currentTime || 0) * 1000);
    const durationMs = Math.round((this.audio.duration || 0) * 1000);
    this.handlers.onTimeUpdate?.(positionMs, durationMs);
  };

  private readonly onPlay = (): void => {
    this.handlers.onPlayStateChange?.(true);
  };

  private readonly onPause = (): void => {
    this.handlers.onPlayStateChange?.(false);
  };

  private readonly onEnded = (): void => {
    this.handlers.onEnded?.();
  };

  setHandlers(handlers: PlayerHandlers): void {
    this.handlers = handlers;
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.audio) {
      this.audio.volume = volume;
    }
  }

  async initFromUserGesture(): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }

    if (this.audioContext.state === "suspended") {
      await this.audioContext.resume();
    }
  }

  private bindAudioEvents(audio: HTMLAudioElement): void {
    audio.addEventListener("timeupdate", this.onTimeUpdate);
    audio.addEventListener("durationchange", this.onTimeUpdate);
    audio.addEventListener("play", this.onPlay);
    audio.addEventListener("pause", this.onPause);
    audio.addEventListener("ended", this.onEnded);
  }

  private unbindAudioEvents(audio: HTMLAudioElement): void {
    audio.removeEventListener("timeupdate", this.onTimeUpdate);
    audio.removeEventListener("durationchange", this.onTimeUpdate);
    audio.removeEventListener("play", this.onPlay);
    audio.removeEventListener("pause", this.onPause);
    audio.removeEventListener("ended", this.onEnded);
  }

  // 切歌前严格释放旧资源，避免长时运行下的内存与分析节点堆积。
  private releaseCurrentTrackResources(): void {
    if (this.audio) {
      this.audio.pause();
      this.unbindAudioEvents(this.audio);
      this.audio.src = "";
      this.audio.load();
      this.audio = undefined;
    }

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = undefined;
    }

    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = undefined;
    }

    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = undefined;
    }
  }

  private connectAudioGraph(audio: HTMLAudioElement): void {
    if (!this.audioContext) {
      return;
    }

    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8;

    this.sourceNode = this.audioContext.createMediaElementSource(audio);
    this.sourceNode.connect(this.analyser);
    this.analyser.connect(this.audioContext.destination);
  }

  async playTrack(track: TrackRef, fromUserGesture = false): Promise<void> {
    if (!track.file) {
      return;
    }

    if (fromUserGesture) {
      await this.initFromUserGesture();
    }

    this.releaseCurrentTrackResources();

    const audio = new Audio();
    audio.preload = "auto";
    audio.volume = this.volume;

    this.objectUrl = URL.createObjectURL(track.file);
    audio.src = this.objectUrl;

    this.bindAudioEvents(audio);
    this.audio = audio;
    this.connectAudioGraph(audio);

    try {
      await audio.play();
    } catch {
      this.handlers.onAutoplayBlocked?.();
      throw new Error("AUTOPLAY_BLOCKED");
    }
  }

  async resume(fromUserGesture = false): Promise<void> {
    if (!this.audio) {
      return;
    }

    if (fromUserGesture) {
      await this.initFromUserGesture();
    }

    try {
      await this.audio.play();
    } catch {
      this.handlers.onAutoplayBlocked?.();
      throw new Error("AUTOPLAY_BLOCKED");
    }
  }

  pause(): void {
    this.audio?.pause();
  }

  seek(ms: number): void {
    if (!this.audio || !Number.isFinite(ms)) {
      return;
    }

    this.audio.currentTime = Math.max(0, ms / 1000);
    this.onTimeUpdate();
  }

  getAnalyser(): AnalyserNode | undefined {
    return this.analyser;
  }

  async close(): Promise<void> {
    this.releaseCurrentTrackResources();

    if (this.audioContext && this.audioContext.state !== "closed") {
      await this.audioContext.close();
      this.audioContext = undefined;
    }
  }

  hasActiveAudio(): boolean {
    return Boolean(this.audio);
  }

  pickNextTrackId(trackIds: string[], currentTrackId: string | undefined, mode: PlaybackMode): string | undefined {
    if (trackIds.length === 0) {
      return undefined;
    }

    if (!currentTrackId) {
      return trackIds[0];
    }

    if (mode === "repeat-one") {
      return currentTrackId;
    }

    const currentIndex = trackIds.indexOf(currentTrackId);
    if (currentIndex < 0) {
      return trackIds[0];
    }

    if (mode === "shuffle") {
      if (trackIds.length === 1) {
        return currentTrackId;
      }

      let candidate = currentTrackId;
      let attempts = 0;
      while (candidate === currentTrackId && attempts < 8) {
        candidate = trackIds[Math.floor(Math.random() * trackIds.length)];
        attempts += 1;
      }
      return candidate;
    }

    const nextIndex = currentIndex + 1;
    return nextIndex < trackIds.length ? trackIds[nextIndex] : undefined;
  }

  pickPrevTrackId(trackIds: string[], currentTrackId: string | undefined): string | undefined {
    if (trackIds.length === 0) {
      return undefined;
    }

    if (!currentTrackId) {
      return trackIds[0];
    }

    const currentIndex = trackIds.indexOf(currentTrackId);
    if (currentIndex <= 0) {
      return trackIds[0];
    }

    return trackIds[currentIndex - 1];
  }
}
