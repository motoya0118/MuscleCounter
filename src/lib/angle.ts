import type {Pose} from '@tensorflow-models/pose-detection';

type PoseKeypoint = Pose['keypoints'][number];

const MIN_POINT_EPSILON = 0.000001;

function hasValidPoint(point: PoseKeypoint | undefined, minScore: number): point is PoseKeypoint {
  if (!point) return false;
  if (typeof point.x !== 'number' || typeof point.y !== 'number') return false;
  if ((point.score ?? 0) < minScore) return false;
  return true;
}

export function calculateAngleDegrees(
  a: {x: number; y: number},
  b: {x: number; y: number},
  c: {x: number; y: number}
): number {
  const ab = {x: a.x - b.x, y: a.y - b.y};
  const cb = {x: c.x - b.x, y: c.y - b.y};

  const abNorm = Math.hypot(ab.x, ab.y);
  const cbNorm = Math.hypot(cb.x, cb.y);
  if (abNorm < MIN_POINT_EPSILON || cbNorm < MIN_POINT_EPSILON) {
    return 180;
  }

  const dot = ab.x * cb.x + ab.y * cb.y;
  const cos = Math.max(-1, Math.min(1, dot / (abNorm * cbNorm)));
  const radians = Math.acos(cos);
  return (radians * 180) / Math.PI;
}

export function getAngleFromPoseByIndexes(
  pose: Pose | null,
  indexes: [number, number, number],
  minScore = 0.2
): number | null {
  if (!pose?.keypoints?.length) return null;
  const [aIndex, bIndex, cIndex] = indexes;
  const a = pose.keypoints[aIndex];
  const b = pose.keypoints[bIndex];
  const c = pose.keypoints[cIndex];

  if (!hasValidPoint(a, minScore) || !hasValidPoint(b, minScore) || !hasValidPoint(c, minScore)) {
    return null;
  }

  return calculateAngleDegrees(a, b, c);
}

export function getLeftRightAngles(
  pose: Pose | null,
  leftIndexes: [number, number, number],
  rightIndexes: [number, number, number],
  minScore = 0.2
): {leftAngle: number | null; rightAngle: number | null} {
  return {
    leftAngle: getAngleFromPoseByIndexes(pose, leftIndexes, minScore),
    rightAngle: getAngleFromPoseByIndexes(pose, rightIndexes, minScore),
  };
}
