"use client";

import { useRef, useEffect, useCallback } from "react";
import { useCityStore } from "@/lib/store";
import {
  getCommitsInRange,
  buildSnapshotAtTime,
  getReplayKeyframes,
} from "@/lib/replay-engine";

/**
 * Drives the replay animation loop.
 * Only recomputes the heavy layout when new commits cross the threshold.
 * Progress/time updates are lightweight (just numbers).
 */
export function useReplay() {
  const snapshot = useCityStore((s) => s.snapshot);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayPlaying = useCityStore((s) => s.replayPlaying);
  const replaySpeed = useCityStore((s) => s.replaySpeed);
  const replayStartTime = useCityStore((s) => s.replayStartTime);
  const replayEndTime = useCityStore((s) => s.replayEndTime);
  const updateReplayState = useCityStore((s) => s.updateReplayState);
  const setReplayProgressLight = useCityStore((s) => s.setReplayProgress);
  const addConstructionSite = useCityStore((s) => s.addConstructionSite);
  const pushReplayCommits = useCityStore((s) => s.pushReplayCommits);

  const animFrameRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);
  const keyframesRef = useRef<number[]>([]);
  const commitsInRangeRef = useRef<ReturnType<typeof getCommitsInRange>>([]);
  const commitsBeforeRangeRef = useRef<ReturnType<typeof getCommitsInRange>>([]);
  const lastCommitCountRef = useRef<number>(0);

  // Pre-compute keyframes and commits when replay starts or range changes
  useEffect(() => {
    if (!replayActive || !snapshot) return;

    const commitsInRange = getCommitsInRange(
      snapshot.commits,
      replayStartTime,
      replayEndTime
    );
    commitsInRangeRef.current = commitsInRange;

    commitsBeforeRangeRef.current = snapshot.commits.filter(
      (c) => new Date(c.date).getTime() < replayStartTime
    );

    keyframesRef.current = getReplayKeyframes(commitsInRange);
    lastCommitCountRef.current = 0;
    lastTickRef.current = 0;
  }, [replayActive, snapshot, replayStartTime, replayEndTime]);

  // Animation loop
  useEffect(() => {
    if (!replayActive || !replayPlaying || !snapshot) return;

    const totalDuration = replayEndTime - replayStartTime;
    if (totalDuration <= 0) return;

    const baseDurationSec = 30;

    const tick = (timestamp: number) => {
      if (lastTickRef.current === 0) {
        lastTickRef.current = timestamp;
      }

      const deltaSec = (timestamp - lastTickRef.current) / 1000;
      lastTickRef.current = timestamp;

      const timeAdvance =
        (totalDuration / baseDurationSec) * replaySpeed * deltaSec;

      const currentTime = useCityStore.getState().replayCurrentTime;
      let newTime = currentTime + timeAdvance;

      if (newTime >= replayEndTime) {
        newTime = replayEndTime;
      }

      // Count commits that have happened by this time
      const commitCount = commitsInRangeRef.current.filter(
        (c) => new Date(c.date).getTime() <= newTime
      ).length;

      const commitCountChanged = commitCount !== lastCommitCountRef.current;

      // Collect new commits for activity feed + construction effects
      if (commitCountChanged) {
        const prevTime = currentTime;
        const newCommits: typeof commitsInRangeRef.current = [];

        for (const commit of commitsInRangeRef.current) {
          const t = new Date(commit.date).getTime();
          if (t > prevTime && t <= newTime) {
            newCommits.push(commit);
            for (const fc of commit.filesChanged) {
              addConstructionSite(fc.file);
            }
          }
        }

        if (newCommits.length > 0) {
          pushReplayCommits(newCommits);
        }

        // HEAVY: only recompute layout when commits change
        const replaySnap = buildSnapshotAtTime(
          snapshot,
          commitsInRangeRef.current,
          newTime,
          commitsBeforeRangeRef.current
        );

        lastCommitCountRef.current = commitCount;

        updateReplayState(
          newTime,
          replaySnap,
          commitCount,
          commitsInRangeRef.current.length
        );
      } else {
        // LIGHT: just update progress/time (no layout recompute)
        const progress = (newTime - replayStartTime) / totalDuration;
        useCityStore.setState({
          replayCurrentTime: newTime,
          replayProgress: Math.min(1, progress),
          replayPlaying: progress < 1,
        });
      }

      if (newTime < replayEndTime) {
        animFrameRef.current = requestAnimationFrame(tick);
      }
    };

    lastTickRef.current = 0;
    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [
    replayActive,
    replayPlaying,
    replaySpeed,
    snapshot,
    replayStartTime,
    replayEndTime,
    updateReplayState,
    setReplayProgressLight,
    addConstructionSite,
    pushReplayCommits,
  ]);

  // Seek handler
  const seekTo = useCallback(
    (progress: number) => {
      if (!snapshot || !replayActive) return;

      const totalDuration = replayEndTime - replayStartTime;
      const newTime = replayStartTime + progress * totalDuration;

      const commitCount = commitsInRangeRef.current.filter(
        (c) => new Date(c.date).getTime() <= newTime
      ).length;

      const replaySnap = buildSnapshotAtTime(
        snapshot,
        commitsInRangeRef.current,
        newTime,
        commitsBeforeRangeRef.current
      );

      lastCommitCountRef.current = commitCount;

      updateReplayState(
        newTime,
        replaySnap,
        commitCount,
        commitsInRangeRef.current.length
      );
    },
    [snapshot, replayActive, replayStartTime, replayEndTime, updateReplayState]
  );

  return { seekTo };
}
