import type {Pose} from '@tensorflow-models/pose-detection';
import type {ExerciseType} from '../types/exercise';

export type CameraReadinessState = 'not-ready' | 'ready';

type ReadinessTracker = {
  state: CameraReadinessState;
  satisfiedSinceMs: number | null;
};

const KEYPOINT_SCORE_THRESHOLD = 0.2;
const SHOULDER_ALIGNMENT_THRESHOLD = 0.2;
const DEFAULT_HOLD_MS = 1000;

const KEYPOINT_INDEX = {
  leftShoulder: 5,
  rightShoulder: 6,
  leftElbow: 7,
  rightElbow: 8,
  leftWrist: 9,
  rightWrist: 10,
  leftHip: 11,
  rightHip: 12,
  leftKnee: 13,
  rightKnee: 14,
  leftAnkle: 15,
  rightAnkle: 16,
} as const;

const REQUIRED_KEYPOINTS: Record<ExerciseType, {left: number[]; right: number[]}> = {
  'push-up': {
    left: [KEYPOINT_INDEX.leftShoulder, KEYPOINT_INDEX.leftElbow, KEYPOINT_INDEX.leftWrist],
    right: [KEYPOINT_INDEX.rightShoulder, KEYPOINT_INDEX.rightElbow, KEYPOINT_INDEX.rightWrist],
  },
  squat: {
    left: [KEYPOINT_INDEX.leftHip, KEYPOINT_INDEX.leftKnee, KEYPOINT_INDEX.leftAnkle],
    right: [KEYPOINT_INDEX.rightHip, KEYPOINT_INDEX.rightKnee, KEYPOINT_INDEX.rightAnkle],
  },
};

function isValidKeypoint(pose: Pose, index: number, threshold: number): boolean {
  const point = pose.keypoints[index];
  if (!point) return false;
  if (typeof point.x !== 'number' || typeof point.y !== 'number') return false;
  return (point.score ?? 0) >= threshold;
}

function hasRequiredSide(
  pose: Pose,
  indexes: number[],
  scoreThreshold: number
): boolean {
  return indexes.every((index) => isValidKeypoint(pose, index, scoreThreshold));
}

function isShoulderAligned(pose: Pose): boolean {
  const left = pose.keypoints[KEYPOINT_INDEX.leftShoulder];
  const right = pose.keypoints[KEYPOINT_INDEX.rightShoulder];
  const hasBothShoulders =
    isValidKeypoint(pose, KEYPOINT_INDEX.leftShoulder, KEYPOINT_SCORE_THRESHOLD) &&
    isValidKeypoint(pose, KEYPOINT_INDEX.rightShoulder, KEYPOINT_SCORE_THRESHOLD);

  if (!hasBothShoulders || !left || !right) {
    return true;
  }

  const shoulderWidth = Math.abs(left.x - right.x);
  if (shoulderWidth <= 0.000001) {
    return false;
  }
  const shoulderHeightDiff = Math.abs(left.y - right.y);
  return shoulderHeightDiff / shoulderWidth <= SHOULDER_ALIGNMENT_THRESHOLD;
}

export function isReadyPose(
  pose: Pose | null,
  exerciseType: ExerciseType,
  scoreThreshold = KEYPOINT_SCORE_THRESHOLD
): boolean {
  if (!pose?.keypoints?.length) return false;

  const required = REQUIRED_KEYPOINTS[exerciseType];
  const hasLeft = hasRequiredSide(pose, required.left, scoreThreshold);
  const hasRight = hasRequiredSide(pose, required.right, scoreThreshold);
  if (!hasLeft && !hasRight) {
    return false;
  }

  return isShoulderAligned(pose);
}

export function createReadinessTracker(): ReadinessTracker {
  return {
    state: 'not-ready',
    satisfiedSinceMs: null,
  };
}

export function updateReadinessTracker(
  previous: ReadinessTracker,
  isSampleReady: boolean,
  nowMs: number,
  holdMs = DEFAULT_HOLD_MS
): ReadinessTracker {
  if (!isSampleReady) {
    return {
      state: 'not-ready',
      satisfiedSinceMs: null,
    };
  }

  const satisfiedSinceMs = previous.satisfiedSinceMs ?? nowMs;
  const heldMs = nowMs - satisfiedSinceMs;
  if (heldMs >= holdMs) {
    return {
      state: 'ready',
      satisfiedSinceMs,
    };
  }
  return {
    state: 'not-ready',
    satisfiedSinceMs,
  };
}

export function getReadinessProgressMs(
  tracker: ReadinessTracker,
  nowMs: number,
  holdMs = DEFAULT_HOLD_MS
): number {
  if (tracker.satisfiedSinceMs === null) return 0;
  return Math.min(holdMs, Math.max(0, nowMs - tracker.satisfiedSinceMs));
}
