import * as poseDetection from '@tensorflow-models/pose-detection';
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';

export type MoveNetPose = poseDetection.Pose;
export type MoveNetDetector = poseDetection.PoseDetector;

type MoveNetLoopOptions = {
  video: HTMLVideoElement;
  detector: MoveNetDetector;
  onPose: (pose: MoveNetPose | null, timestampMs: number) => void;
  onError?: (error: unknown) => void;
};

export async function createMoveNetDetector(): Promise<MoveNetDetector> {
  await tf.ready();
  if (tf.getBackend() !== 'webgl') {
    await tf.setBackend('webgl');
  }

  const detector = await poseDetection.createDetector(
    poseDetection.SupportedModels.MoveNet,
    {
      modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
      enableSmoothing: true,
    }
  );
  return detector;
}

export function startMoveNetLoop({
  video,
  detector,
  onPose,
  onError,
}: MoveNetLoopOptions): () => void {
  let rafId = 0;
  let stopped = false;
  let inFlight = false;

  const tick = () => {
    if (stopped) return;
    rafId = requestAnimationFrame(tick);

    if (inFlight || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      return;
    }

    inFlight = true;
    void detector
      .estimatePoses(video)
      .then((poses) => {
        if (stopped) return;
        onPose(poses[0] ?? null, performance.now());
      })
      .catch((error) => {
        if (stopped) return;
        onError?.(error);
      })
      .finally(() => {
        inFlight = false;
      });
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    stopped = true;
    cancelAnimationFrame(rafId);
  };
}

export async function disposeMoveNetDetector(detector: MoveNetDetector | null): Promise<void> {
  if (!detector) return;
  detector.dispose();
}
