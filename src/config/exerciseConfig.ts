import type {ExerciseType} from '../types/exercise';

export type AngleTriplet = [number, number, number];

export type ExerciseConfig = {
  keypoints: string[];
  downThreshold: number;
  upThreshold: number;
  leftTriplet: AngleTriplet;
  rightTriplet: AngleTriplet;
};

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

export const EXERCISE_CONFIG: Record<ExerciseType, ExerciseConfig> = {
  'push-up': {
    keypoints: ['leftShoulder', 'leftElbow', 'leftWrist', 'rightShoulder', 'rightElbow', 'rightWrist'],
    downThreshold: 95,
    upThreshold: 155,
    leftTriplet: [KEYPOINT_INDEX.leftShoulder, KEYPOINT_INDEX.leftElbow, KEYPOINT_INDEX.leftWrist],
    rightTriplet: [KEYPOINT_INDEX.rightShoulder, KEYPOINT_INDEX.rightElbow, KEYPOINT_INDEX.rightWrist],
  },
  squat: {
    keypoints: ['leftHip', 'leftKnee', 'leftAnkle', 'rightHip', 'rightKnee', 'rightAnkle'],
    downThreshold: 100,
    upThreshold: 165,
    leftTriplet: [KEYPOINT_INDEX.leftHip, KEYPOINT_INDEX.leftKnee, KEYPOINT_INDEX.leftAnkle],
    rightTriplet: [KEYPOINT_INDEX.rightHip, KEYPOINT_INDEX.rightKnee, KEYPOINT_INDEX.rightAnkle],
  },
};
