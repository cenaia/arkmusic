import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MainGrid } from "../components/layout/MainGrid";
import { TopBar } from "../components/layout/TopBar";
import { CoverPanel } from "../components/panels/CoverPanel";
import { LyricPanel } from "../components/panels/LyricPanel";
import { PlaylistPanel } from "../components/panels/PlaylistPanel";
import { VisualizerPanel } from "../components/panels/VisualizerPanel";
import { FolderImportService } from "../services/FolderImportService";
import { LyricsService } from "../services/LyricsService";
import { MetadataService } from "../services/MetadataService";
import { PlayerService } from "../services/PlayerService";
import { PlaylistOrderService } from "../services/PlaylistOrderService";
import { VisualizerService } from "../services/VisualizerService";
import { useLyricsStore } from "../stores/lyricsStore";
import { usePlaybackStore } from "../stores/playbackStore";
import { usePlaylistStore } from "../stores/playlistStore";
import { useVisualizerStore } from "../stores/visualizerStore";
import type { PlaybackMode, TrackRef } from "../types/domain";

function useTrackMetadataHydration(): (tracksById: Record<string, TrackRef>) => void {
  const setTrackMetadata = usePlaylistStore((state) => state.setTrackMetadata);
  const runIdRef = useRef(0);

  return useCallback(
    (tracksById) => {
      const runId = runIdRef.current + 1;
      runIdRef.current = runId;

      void (async () => {
        for (const track of Object.values(tracksById)) {
          if (!track.file || runId !== runIdRef.current) {
            continue;
          }

          const parsed = await MetadataService.parseTrackMetadata(track.file);
          if (runId !== runIdRef.current) {
            return;
          }

          const updates: { title?: string; artist?: string; durationMs?: number; coverDataUrl?: string } = {};
          if (parsed.title?.trim()) {
            updates.title = parsed.title.trim();
          }
          if (parsed.artist?.trim()) {
            updates.artist = parsed.artist.trim();
          }
          if (parsed.coverDataUrl) {
            updates.coverDataUrl = parsed.coverDataUrl;
          }
          if (parsed.durationMs && parsed.durationMs > 0) {
            updates.durationMs = parsed.durationMs;
          }

          if (Object.keys(updates).length > 0) {
            setTrackMetadata(track.id, updates);
          }

          if (!updates.durationMs && !track.durationMs) {
            const fallbackDuration = await MetadataService.readDurationFallback(track.file);
            if (runId !== runIdRef.current) {
              return;
            }

            if (fallbackDuration) {
              setTrackMetadata(track.id, { durationMs: fallbackDuration });
            }
          }
        }
      })();
    },
    [setTrackMetadata]
  );
}

export function App(): JSX.Element {
  const fixedPlaylist = usePlaylistStore((state) => state.fixedPlaylist);
  const tracksById = usePlaylistStore((state) => state.tracksById);
  const trackOrder = usePlaylistStore((state) => state.trackOrder);
  const warnings = usePlaylistStore((state) => state.warnings);
  const hasUnexportedOrderChanges = usePlaylistStore((state) => state.hasUnexportedOrderChanges);
  const setFixedPlaylist = usePlaylistStore((state) => state.setFixedPlaylist);
  const reorderTrack = usePlaylistStore((state) => state.reorderTrack);
  const removeTrack = usePlaylistStore((state) => state.removeTrack);
  const confirmOrderExported = usePlaylistStore((state) => state.confirmOrderExported);

  const currentTrackId = usePlaybackStore((state) => state.currentTrackId);
  const isPlaying = usePlaybackStore((state) => state.isPlaying);
  const positionMs = usePlaybackStore((state) => state.positionMs);
  const durationMs = usePlaybackStore((state) => state.durationMs);
  const volume = usePlaybackStore((state) => state.volume);
  const mode = usePlaybackStore((state) => state.mode);
  const autoplayBlocked = usePlaybackStore((state) => state.autoplayBlocked);
  const setCurrentTrackId = usePlaybackStore((state) => state.setCurrentTrackId);
  const setIsPlaying = usePlaybackStore((state) => state.setIsPlaying);
  const setPosition = usePlaybackStore((state) => state.setPosition);
  const setVolume = usePlaybackStore((state) => state.setVolume);
  const setMode = usePlaybackStore((state) => state.setMode);
  const setAutoplayBlocked = usePlaybackStore((state) => state.setAutoplayBlocked);
  const resetPlayback = usePlaybackStore((state) => state.reset);

  const lyricTimelineByTrack = useLyricsStore((state) => state.lyricTimelineByTrack);
  const activeLineIndex = useLyricsStore((state) => state.activeLineIndex);
  const activeWordIndex = useLyricsStore((state) => state.activeWordIndex);
  const setLyricTimeline = useLyricsStore((state) => state.setLyricTimeline);
  const setActivePosition = useLyricsStore((state) => state.setActivePosition);
  const resetActivePosition = useLyricsStore((state) => state.resetActivePosition);

  const bars = useVisualizerStore((state) => state.bars);
  const visualizerEnabled = useVisualizerStore((state) => state.enabled);
  const setBars = useVisualizerStore((state) => state.setBars);
  const setVisualizerEnabled = useVisualizerStore((state) => state.setEnabled);

  const hydrateMetadata = useTrackMetadataHydration();

  const playerRef = useRef<PlayerService>();
  if (!playerRef.current) {
    playerRef.current = new PlayerService();
  }

  const visualizerRef = useRef<VisualizerService>();
  if (!visualizerRef.current) {
    visualizerRef.current = new VisualizerService();
  }

  const [statusTip, setStatusTip] = useState<string>();
  const [barCount, setBarCount] = useState<number>(() => (window.innerWidth < 1024 ? 32 : 48));

  const trackOrderRef = useRef(trackOrder);
  const currentTrackIdRef = useRef(currentTrackId);
  const modeRef = useRef(mode);
  const lyricTimelineRef = useRef(lyricTimelineByTrack);

  useEffect(() => {
    trackOrderRef.current = trackOrder;
  }, [trackOrder]);

  useEffect(() => {
    currentTrackIdRef.current = currentTrackId;
  }, [currentTrackId]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    lyricTimelineRef.current = lyricTimelineByTrack;
  }, [lyricTimelineByTrack]);

  const tracks = useMemo(() => {
    return trackOrder.map((trackId) => tracksById[trackId]).filter((track): track is TrackRef => Boolean(track));
  }, [trackOrder, tracksById]);

  const currentTrack = currentTrackId ? tracksById[currentTrackId] : undefined;
  const activeTimeline = currentTrackId ? lyricTimelineByTrack[currentTrackId] : undefined;

  const playTrack = useCallback(
    async (trackId: string, fromUserGesture: boolean) => {
      const target = tracksById[trackId];
      if (!target) {
        return;
      }

      try {
        await playerRef.current?.playTrack(target, fromUserGesture);
        setCurrentTrackId(trackId);
        setAutoplayBlocked(false);
      } catch {
        setAutoplayBlocked(true);
        setStatusTip("浏览器限制了自动播放，请点击继续播放");
      }
    },
    [setAutoplayBlocked, setCurrentTrackId, tracksById]
  );

  const playTrackRef = useRef(playTrack);
  useEffect(() => {
    playTrackRef.current = playTrack;
  }, [playTrack]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) {
      return;
    }

    player.setHandlers({
      onTimeUpdate: (nextPositionMs, nextDurationMs) => {
        setPosition(nextPositionMs, nextDurationMs);

        const activeTrackId = currentTrackIdRef.current;
        if (!activeTrackId) {
          setActivePosition(-1, -1);
          return;
        }

        const timeline = lyricTimelineRef.current[activeTrackId];
        const activePos = LyricsService.getActivePosition(timeline, nextPositionMs);
        setActivePosition(activePos.lineIndex, activePos.wordIndex);
      },
      onPlayStateChange: (playing) => {
        setIsPlaying(playing);
      },
      onEnded: () => {
        const nextTrackId = player.pickNextTrackId(trackOrderRef.current, currentTrackIdRef.current, modeRef.current);
        if (!nextTrackId) {
          setIsPlaying(false);
          return;
        }

        void playTrackRef.current(nextTrackId, false);
      },
      onAutoplayBlocked: () => {
        setAutoplayBlocked(true);
      }
    });

    return () => {
      player.setHandlers({});
      void player.close();
    };
  }, [setActivePosition, setAutoplayBlocked, setIsPlaying, setPosition]);

  useEffect(() => {
    const onResize = (): void => {
      setBarCount(window.innerWidth < 1024 ? 32 : 48);
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    setBars(new Array(barCount).fill(0));
  }, [barCount, setBars]);

  useEffect(() => {
    const visualizer = visualizerRef.current;
    const analyser = playerRef.current?.getAnalyser();

    if (!visualizer) {
      return;
    }

    if (isPlaying && analyser) {
      setVisualizerEnabled(true);
      visualizer.start(analyser, barCount, setBars);
      return () => visualizer.stop();
    }

    setVisualizerEnabled(false);
    visualizer.stop(setBars);
    return () => undefined;
  }, [barCount, isPlaying, setBars, setVisualizerEnabled]);

  useEffect(() => {
    if (!hasUnexportedOrderChanges) {
      return;
    }

    const handler = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnexportedOrderChanges]);

  const handleImportFolder = useCallback(async () => {
    try {
      const { folderName, files } = await FolderImportService.pickFolderFiles();
      const bundle = await FolderImportService.importFolderAsFixedPlaylist(files, folderName);

      setFixedPlaylist(bundle);
      resetPlayback();
      setMode(bundle.playlist.mode);
      resetActivePosition();
      setStatusTip(bundle.warnings.length > 0 ? bundle.warnings[0] : `已导入 ${bundle.playlist.trackIds.length} 首歌曲`);

      Object.entries(bundle.lrcByTrackId).forEach(([trackId, lrcText]) => {
        setLyricTimeline(trackId, LyricsService.parseLrc(lrcText));
      });

      hydrateMetadata(bundle.tracksById);

      if (bundle.playlist.trackIds.length > 0) {
        setCurrentTrackId(bundle.playlist.trackIds[0]);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "导入失败";
      setStatusTip(message);
    }
  }, [hydrateMetadata, resetActivePosition, resetPlayback, setCurrentTrackId, setFixedPlaylist, setLyricTimeline, setMode]);

  const handleExportOrder = useCallback(() => {
    if (trackOrder.length === 0) {
      return;
    }

    PlaylistOrderService.exportOrderFile(trackOrder, tracksById);
    setStatusTip("顺序文件已导出，请手动覆盖原文件夹内的 playlist-order.json");
  }, [trackOrder, tracksById]);

  const handleConfirmExported = useCallback(() => {
    confirmOrderExported();
    setStatusTip("顺序状态已标记为已导出");
  }, [confirmOrderExported]);

  const handleSeek = useCallback(
    (nextMs: number) => {
      playerRef.current?.seek(nextMs);
      setPosition(nextMs, durationMs);

      if (currentTrackId) {
        const timeline = lyricTimelineByTrack[currentTrackId];
        const activePos = LyricsService.getActivePosition(timeline, nextMs);
        setActivePosition(activePos.lineIndex, activePos.wordIndex);
      }
    },
    [currentTrackId, durationMs, lyricTimelineByTrack, setActivePosition, setPosition]
  );

  const handleTogglePlay = useCallback(async () => {
    if (trackOrder.length === 0) {
      return;
    }

    const player = playerRef.current;
    if (!player) {
      return;
    }

    if (isPlaying) {
      player.pause();
      return;
    }

    const targetTrackId = currentTrackId ?? trackOrder[0];
    if (!targetTrackId) {
      return;
    }

    if (player.hasActiveAudio()) {
      try {
        await player.resume(true);
        setAutoplayBlocked(false);
        return;
      } catch {
        setAutoplayBlocked(true);
      }
    }

    await playTrack(targetTrackId, true);
  }, [currentTrackId, isPlaying, playTrack, setAutoplayBlocked, trackOrder]);

  const handlePrev = useCallback(() => {
    const player = playerRef.current;
    if (!player || trackOrder.length === 0) {
      return;
    }

    const prevTrackId = player.pickPrevTrackId(trackOrder, currentTrackId);
    if (!prevTrackId) {
      return;
    }

    void playTrack(prevTrackId, true);
  }, [currentTrackId, playTrack, trackOrder]);

  const handleNext = useCallback(() => {
    const player = playerRef.current;
    if (!player || trackOrder.length === 0) {
      return;
    }

    const nextTrackId = player.pickNextTrackId(trackOrder, currentTrackId, mode);
    if (!nextTrackId) {
      return;
    }

    void playTrack(nextTrackId, true);
  }, [currentTrackId, mode, playTrack, trackOrder]);

  const handleResumeAutoplay = useCallback(() => {
    const targetTrackId = currentTrackId ?? trackOrder[0];
    if (!targetTrackId) {
      return;
    }

    void playTrack(targetTrackId, true);
  }, [currentTrackId, playTrack, trackOrder]);

  const handleModeChange = useCallback((nextMode: PlaybackMode) => {
    setMode(nextMode);
  }, [setMode]);

  const handleVolumeChange = useCallback(
    (nextVolume: number) => {
      playerRef.current?.setVolume(nextVolume);
      setVolume(nextVolume);
    },
    [setVolume]
  );

  const handlePlayTrackFromList = useCallback(
    (trackId: string) => {
      void playTrack(trackId, true);
    },
    [playTrack]
  );

  const handleMoveTrack = useCallback(
    (from: number, to: number) => {
      reorderTrack(from, to);
    },
    [reorderTrack]
  );

  const handleDeleteTrack = useCallback(
    (trackId: string) => {
      const willDeleteCurrent = currentTrackId === trackId;
      const currentIndex = trackOrder.indexOf(trackId);

      removeTrack(trackId);

      if (!willDeleteCurrent) {
        return;
      }

      playerRef.current?.pause();
      const fallbackTrackId =
        trackOrder[currentIndex + 1] ?? trackOrder[currentIndex - 1] ?? trackOrder.find((id) => id !== trackId);

      setCurrentTrackId(fallbackTrackId);
      setIsPlaying(false);
      setPosition(0, 0);
      resetActivePosition();
    },
    [currentTrackId, removeTrack, resetActivePosition, setCurrentTrackId, setIsPlaying, setPosition, trackOrder]
  );

  return (
    <div className="app-shell">
      <TopBar />

      <MainGrid>
        <CoverPanel track={currentTrack} positionMs={positionMs} durationMs={durationMs} onSeek={handleSeek} />
        <LyricPanel
          track={currentTrack}
          timeline={activeTimeline}
          activeLineIndex={activeLineIndex}
          activeWordIndex={activeWordIndex}
          mode={mode}
          isPlaying={isPlaying}
          volume={volume}
          autoplayBlocked={autoplayBlocked}
          controlsDisabled={tracks.length === 0}
          onLineSeek={handleSeek}
          onPrev={handlePrev}
          onTogglePlay={handleTogglePlay}
          onNext={handleNext}
          onModeChange={handleModeChange}
          onVolumeChange={handleVolumeChange}
          onResumeAutoplay={handleResumeAutoplay}
        />
        <PlaylistPanel
          tracks={tracks}
          currentTrackId={currentTrackId}
          totalDurationMs={fixedPlaylist?.totalDurationMs ?? 0}
          orderDirty={fixedPlaylist?.orderDirty ?? false}
          warnings={warnings}
          exportTip={statusTip}
          onImportFolder={handleImportFolder}
          onExportOrder={handleExportOrder}
          onConfirmExported={handleConfirmExported}
          onPlayTrack={handlePlayTrackFromList}
          onMoveTrack={handleMoveTrack}
          onDeleteTrack={handleDeleteTrack}
        />
      </MainGrid>

      <VisualizerPanel bars={bars} enabled={visualizerEnabled} />
    </div>
  );
}
