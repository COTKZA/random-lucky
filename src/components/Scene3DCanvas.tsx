import { memo, useEffect, useImperativeHandle, useRef } from "react";
import { GachaScene3D } from "@/engines/gachaScene3D";
import type { SoundEngine } from "@/engines/soundEngine";
import type {
  DrawSequenceOptions,
  MachineHudSnapshot,
} from "@/types/luckyDraw";

export interface Scene3DCanvasHandle {
  playDrawSequence: (
    sound: SoundEngine,
    options?: DrawSequenceOptions,
  ) => Promise<void>;
  resetCamera: () => void;
  resetHeroCapsule: () => void;
}

interface Scene3DCanvasProps {
  ref?: React.Ref<Scene3DCanvasHandle>;
  snapshot: MachineHudSnapshot;
  onKnobClick: () => void;
}

export const Scene3DCanvas = memo(function Scene3DCanvas({
  ref,
  snapshot,
  onKnobClick,
}: Scene3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<GachaScene3D | null>(null);
  const onKnobClickRef = useRef(onKnobClick);
  const initialSnapshotRef = useRef(snapshot);

  useEffect(() => {
    onKnobClickRef.current = onKnobClick;
  }, [onKnobClick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new GachaScene3D(container, {
      initialSnapshot: initialSnapshotRef.current,
      onKnobClick: () => onKnobClickRef.current(),
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.updateHud(snapshot);
  }, [snapshot]);

  useImperativeHandle(
    ref,
    () => ({
      playDrawSequence: (
        sound: SoundEngine,
        options?: DrawSequenceOptions,
      ) => {
        if (!sceneRef.current) {
          return Promise.resolve();
        }
        return sceneRef.current.playDrawSequence(sound, options);
      },
      resetCamera: () => {
        sceneRef.current?.resetCamera();
      },
      resetHeroCapsule: () => {
        sceneRef.current?.resetHeroCapsule();
      },
    }),
    [],
  );

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-10 h-full w-full"
      aria-label="ตู้กาชาปองสุ่มรางวัล 3 มิติ"
    />
  );
});
