import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Repeat,
  Volume2,
  VolumeX,
} from 'lucide-react';
import VideoTemplate, { SCENE_DURATIONS } from './VideoTemplate';
import { playerBridge } from '@/lib/video/playerBridge';

const SCENE_DETAILS = [
  { title: 'Mohamed / IWC', filePath: 'src/components/video/video_scenes/Scene1.tsx' },
  { title: 'One connected picture', filePath: 'src/components/video/video_scenes/Scene2.tsx' },
  { title: 'Journey planner', filePath: 'src/components/video/video_scenes/Scene3.tsx' },
  { title: 'Traffic and incidents', filePath: 'src/components/video/video_scenes/Scene4.tsx' },
  { title: 'Fleet and road reports', filePath: 'src/components/video/video_scenes/Scene5.tsx' },
  { title: 'Dashboard and boundary', filePath: 'src/components/video/video_scenes/Scene6.tsx' },
  { title: 'Team signature', filePath: 'src/components/video/video_scenes/Scene7.tsx' },
];

const sceneKeys = Object.keys(SCENE_DURATIONS);
const durations = Object.values(SCENE_DURATIONS);
const totalDuration = durations.reduce((sum, duration) => sum + duration, 0);
const sceneStart = durations.map((_, index) => durations.slice(0, index).reduce((sum, duration) => sum + duration, 0));

function formatTime(milliseconds: number) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function VideoWithControls() {
  const isIframed = typeof window !== 'undefined' && window.self !== window.top;
  const state = useSyncExternalStore(playerBridge.subscribe, playerBridge.getState, playerBridge.getState);
  const [collapsed, setCollapsed] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const elapsedBaseRef = useRef(0);
  const lastIndexRef = useRef(state.currentIndex);
  const loopEpochRef = useRef(state.loopEpoch);
  const sensorRef = useRef<HTMLDivElement | null>(null);
  const index = Math.min(state.currentIndex, sceneKeys.length - 1);
  const duration = durations[index] ?? 0;
  const elapsedTotal = Math.min(totalDuration, (sceneStart[index] ?? 0) + Math.min(duration, elapsed));
  const progress = duration ? Math.min(1, elapsed / duration) : 0;
  const audioMuted = state.audioMuted ?? false;

  useEffect(() => {
    if (lastIndexRef.current !== index || state.remountEpoch > 0 && state.startIndex === index) {
      lastIndexRef.current = index;
      elapsedBaseRef.current = 0;
      setElapsed(0);
    }
  }, [index, state.remountEpoch, state.startIndex]);

  useEffect(() => {
    if (state.paused) return;
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      setElapsed(elapsedBaseRef.current + performance.now() - startedAt);
    }, 60);
    return () => {
      window.clearInterval(timer);
      elapsedBaseRef.current += performance.now() - startedAt;
    };
  }, [index, state.paused, state.remountEpoch]);

  useEffect(() => {
    if (loopEpochRef.current === state.loopEpoch) return;
    loopEpochRef.current = state.loopEpoch;
    playerBridge.setStartIndex(state.currentIndex);
    playerBridge.bumpRemountEpoch();
  }, [state.currentIndex, state.loopEpoch]);

  if (!isIframed) return <VideoTemplate />;

  const jumpTo = (nextIndex: number) => {
    playerBridge.setStartIndex(nextIndex);
    playerBridge.setPaused(false);
    playerBridge.bumpRemountEpoch();
    const details = SCENE_DETAILS[nextIndex];
    if (details) {
      window.parent.postMessage(
        {
          type: 'REPLIT_VIDEO_SCENE_SELECTED',
          payload: {
            sceneIndex: nextIndex,
            sceneCount: sceneKeys.length,
            sceneTitle: details.title,
            filePath: details.filePath,
            lineNumber: 1,
          },
        },
        '*',
      );
    }
  };

  const toggleLock = () => {
    playerBridge.setLocked(!state.locked);
    playerBridge.setPaused(false);
    playerBridge.setStartIndex(index);
    playerBridge.bumpRemountEpoch();
  };

  const visible = !collapsed || hovering;
  return (
    <div className="film-root">
      <VideoTemplate key={state.remountEpoch} paused={state.paused} />
      <div
        ref={sensorRef}
        className="film-control-sensor"
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovering(true); }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHovering(false); }}
      >
        <div className="flex-1" aria-hidden="true" />
        <div className={`film-control-bar${visible ? '' : ' is-hidden'}`}>
          <button
            className="film-control-btn"
            type="button"
            onClick={() => playerBridge.setPaused(!state.paused)}
            aria-label={state.paused ? 'Play' : 'Pause'}
            title={state.paused ? 'Play' : 'Pause'}
          >
            {state.paused ? <Play size="2.1vmin" /> : <Pause size="2.1vmin" />}
          </button>
          <button
            className={`film-control-btn${state.locked ? ' bg-white/10 text-white' : ''}`}
            type="button"
            onClick={toggleLock}
            aria-label={state.locked ? 'Loop current scene: on' : 'Loop current scene: off'}
            aria-pressed={state.locked}
            title={state.locked ? 'Loop current scene: on' : 'Loop current scene: off'}
          >
            <Repeat size="2.1vmin" />
          </button>
          {state.audioMuted !== null && (
            <button
              className="film-control-btn"
              type="button"
              onClick={() => playerBridge.setAudioMuted(!audioMuted)}
              aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
              title={audioMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {audioMuted ? <VolumeX size="2.1vmin" /> : <Volume2 size="2.1vmin" />}
            </button>
          )}
          <div className="h-[3vmin] w-px bg-white/20" />
          <div className="film-progress" aria-label="Select a scene">
            {sceneKeys.map((key, sceneIndex) => (
              <button key={key} type="button" onClick={() => jumpTo(sceneIndex)} aria-label={`Jump to scene ${sceneIndex + 1}`}>
                <i style={{ width: sceneIndex < index ? '100%' : sceneIndex === index ? `${progress * 100}%` : '0%' }} />
              </button>
            ))}
          </div>
          <span className="font-mono text-[1.45vmin] text-white/70">{index + 1}/{sceneKeys.length}</span>
          <span className="film-control-time" role="timer">{formatTime(elapsedTotal)} / {formatTime(totalDuration)}</span>
          <button
            className="film-control-btn"
            type="button"
            onClick={() => { setCollapsed((value) => !value); setHovering(false); }}
            aria-label={collapsed ? 'Show controls' : 'Hide controls'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronUp size="2.5vmin" /> : <ChevronDown size="2.5vmin" />}
          </button>
        </div>
      </div>
    </div>
  );
}
