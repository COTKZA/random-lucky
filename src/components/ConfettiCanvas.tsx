import { memo, useEffect, useImperativeHandle, useRef } from "react";
import { ConfettiEngine } from "@/engines/confettiEngine";

export interface ConfettiCanvasHandle {
  burst: (intensity?: number) => void;
}

interface ConfettiCanvasProps {
  ref?: React.Ref<ConfettiCanvasHandle>;
}

export const ConfettiCanvas = memo(function ConfettiCanvas({
  ref,
}: ConfettiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ConfettiEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ConfettiEngine(canvas);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      burst: (intensity?: number) => {
        engineRef.current?.burst(intensity);
      },
    }),
    [],
  );

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
      aria-hidden="true"
    />
  );
});
