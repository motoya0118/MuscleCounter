import {useEffect, useMemo, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {EXERCISE_CONFIG} from '../config/exerciseConfig';
import Celebration from '../components/Celebration';
import {getLeftRightAngles} from '../lib/angle';
import {
  isCameraPermissionDenied,
  requestUserCamera,
  stopCameraStream,
} from '../lib/camera';
import {
  createMoveNetDetector,
  disposeMoveNetDetector,
  startMoveNetLoop,
} from '../lib/movenet';
import {
  createReadinessTracker,
  getReadinessProgressMs,
  isReadyPose,
  updateReadinessTracker,
  type CameraReadinessState,
} from '../lib/readiness';
import {RepCounter, type RepState} from '../lib/repCounter';
import {EXERCISE_LABEL, type ExerciseType} from '../types/exercise';

type Props = {
  exerciseType: ExerciseType;
};

type SessionStage = 'goal-input' | 'counting';
type ModelState = 'idle' | 'loading' | 'ready' | 'error';

function parseGoal(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isInteger(value) || value < 1 || value > 999) {
    return null;
  }
  return value;
}

export default function ExercisePage({exerciseType}: Props) {
  const [goalInput, setGoalInput] = useState('10');
  const [goal, setGoal] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const [stage, setStage] = useState<SessionStage>('goal-input');
  const [inputError, setInputError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [modelState, setModelState] = useState<ModelState>('idle');
  const [modelError, setModelError] = useState<string | null>(null);
  const [readinessState, setReadinessState] = useState<CameraReadinessState>('not-ready');
  const [readinessProgressMs, setReadinessProgressMs] = useState(0);
  const [hasCountingStarted, setHasCountingStarted] = useState(false);
  const [repState, setRepState] = useState<RepState>('up');
  const [effectiveAngle, setEffectiveAngle] = useState<number | null>(null);
  const [hasCelebrated, setHasCelebrated] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const detectorRef = useRef<Awaited<ReturnType<typeof createMoveNetDetector>> | null>(null);
  const stopLoopRef = useRef<(() => void) | null>(null);
  const readinessTrackerRef = useRef(createReadinessTracker());
  const repCounterRef = useRef<RepCounter | null>(null);
  const countingStartedRef = useRef(false);
  const celebrationTimerRef = useRef<number | null>(null);

  const isGoalValid = useMemo(() => parseGoal(goalInput) !== null, [goalInput]);
  const readinessPercent = useMemo(
    () => Math.min(100, Math.round((readinessProgressMs / 1000) * 100)),
    [readinessProgressMs]
  );
  const exerciseConfig = EXERCISE_CONFIG[exerciseType];

  const stopInferenceSession = () => {
    if (stopLoopRef.current) {
      stopLoopRef.current();
      stopLoopRef.current = null;
    }
    const detector = detectorRef.current;
    detectorRef.current = null;
    void disposeMoveNetDetector(detector);
  };

  const clearCelebrationTimer = () => {
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = null;
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !cameraStream) return;
    video.srcObject = cameraStream;
    void video.play().catch(() => {
      // autoplay blocked; user interaction continues the flow.
    });
  }, [cameraStream]);

  useEffect(() => {
    return () => {
      stopInferenceSession();
      stopCameraStream(cameraStream);
      clearCelebrationTimer();
    };
  }, [cameraStream]);

  useEffect(() => {
    if (!goal || hasCelebrated || count < goal) {
      return;
    }
    setHasCelebrated(true);
    setShowCelebration(true);
    clearCelebrationTimer();
    celebrationTimerRef.current = window.setTimeout(() => {
      setShowCelebration(false);
      celebrationTimerRef.current = null;
    }, 2000);
  }, [count, goal, hasCelebrated]);

  useEffect(() => {
    if (stage !== 'counting' || !cameraStream || !videoRef.current) {
      return;
    }

    let cancelled = false;
    const video = videoRef.current;

    repCounterRef.current = new RepCounter({
      downThreshold: exerciseConfig.downThreshold,
      upThreshold: exerciseConfig.upThreshold,
    });
    readinessTrackerRef.current = createReadinessTracker();
    countingStartedRef.current = false;
    setCount(0);
    setRepState('up');
    setReadinessState('not-ready');
    setReadinessProgressMs(0);
    setHasCountingStarted(false);
    setEffectiveAngle(null);
    setModelError(null);
    setModelState('loading');
    setHasCelebrated(false);
    setShowCelebration(false);
    clearCelebrationTimer();

    const boot = async () => {
      try {
        const detector = await createMoveNetDetector();
        if (cancelled) {
          void disposeMoveNetDetector(detector);
          return;
        }

        detectorRef.current = detector;
        setModelState('ready');

        stopLoopRef.current = startMoveNetLoop({
          video,
          detector,
          onPose: (pose, timestampMs) => {
            if (!countingStartedRef.current) {
              const readyNow = isReadyPose(pose, exerciseType);
              const tracker = updateReadinessTracker(
                readinessTrackerRef.current,
                readyNow,
                timestampMs
              );
              readinessTrackerRef.current = tracker;
              setReadinessState(tracker.state);
              setReadinessProgressMs(getReadinessProgressMs(tracker, timestampMs));
              if (tracker.state === 'ready') {
                countingStartedRef.current = true;
                setHasCountingStarted(true);
              }
              return;
            }

            const {leftAngle, rightAngle} = getLeftRightAngles(
              pose,
              exerciseConfig.leftTriplet,
              exerciseConfig.rightTriplet
            );
            const result = repCounterRef.current?.update(leftAngle, rightAngle);
            if (!result) return;

            setEffectiveAngle(result.effectiveAngle);
            setRepState((current) => (current === result.state ? current : result.state));
            if (result.incremented) {
              setCount(result.count);
            }
          },
          onError: (error) => {
            console.error(error);
          },
        });
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setModelState('error');
          setModelError('MoveNet の初期化に失敗しました。ページを再読み込みしてください。');
        }
      }
    };

    void boot();

    return () => {
      cancelled = true;
      stopInferenceSession();
    };
  }, [stage, cameraStream, exerciseType, exerciseConfig]);

  const handleStartSession = async () => {
    const parsedGoal = parseGoal(goalInput);
    if (parsedGoal === null) {
      setInputError('目標回数は 1-999 の整数で入力してください。');
      return;
    }

    setInputError(null);
    setCameraError(null);
    setModelError(null);
    setShowCelebration(false);
    setHasCelebrated(false);
    clearCelebrationTimer();
    stopInferenceSession();
    stopCameraStream(cameraStream);

    try {
      const stream = await requestUserCamera();
      setCameraStream(stream);
      setGoal(parsedGoal);
      setStage('counting');
    } catch (error) {
      if (isCameraPermissionDenied(error)) {
        setCameraError('カメラ利用が拒否されました。ブラウザ設定から許可してください。');
      } else {
        setCameraError('カメラを起動できませんでした。ブラウザ設定を確認してください。');
      }
    }
  };

  const handleRestart = () => {
    stopInferenceSession();
    stopCameraStream(cameraStream);
    clearCelebrationTimer();
    setCameraStream(null);
    setStage('goal-input');
    setGoal(null);
    setCount(0);
    setCameraError(null);
    setModelError(null);
    setModelState('idle');
    setReadinessState('not-ready');
    setReadinessProgressMs(0);
    setHasCountingStarted(false);
    setRepState('up');
    setEffectiveAngle(null);
    setHasCelebrated(false);
    setShowCelebration(false);
  };

  return (
    <main className="page">
      <div className="container">
        <header className="header">
          <Link to="/" className="back-link">
            ← 種目選択に戻る
          </Link>
          <h1>{EXERCISE_LABEL[exerciseType]}</h1>
          <p>目標回数を入力し、正面姿勢を1秒維持すると自動で集計を開始します。</p>
        </header>

        <section className="panel">
          <Celebration active={showCelebration} goal={goal ?? 0} />

          {stage === 'goal-input' && (
            <div className="panel-content">
              <label htmlFor="goal" className="input-label">
                目標回数（1-999）
              </label>
              <input
                id="goal"
                value={goalInput}
                onChange={(event) => setGoalInput(event.target.value)}
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="例: 20"
                className="text-input"
              />
              {inputError && <p className="error-text">{inputError}</p>}
              {cameraError && <p className="error-text">{cameraError}</p>}
              <button
                type="button"
                onClick={handleStartSession}
                disabled={!isGoalValid}
                className="primary-button"
              >
                カメラを許可して開始
              </button>
            </div>
          )}

          {stage === 'counting' && (
            <div className="panel-content">
              <div className="session-layout">
                <div className="session-metrics">
                  <p>
                    目標回数: <strong>{goal ?? '-'}</strong>
                  </p>
                  <p>
                    現在回数: <strong>{count}</strong>
                  </p>
                  <p>
                    状態: <strong>{repState}</strong>
                  </p>
                  <p>
                    角度: <strong>{effectiveAngle === null ? '-' : `${Math.round(effectiveAngle)}°`}</strong>
                  </p>
                  <p>
                    判定キーポイント: <strong>{exerciseConfig.keypoints.join(', ')}</strong>
                  </p>
                </div>

                <div className="video-shell">
                  <video ref={videoRef} className="session-video" playsInline muted />
                </div>
              </div>

              {modelState === 'loading' && <p>MoveNet モデルを読み込み中...</p>}
              {modelError && <p className="error-text">{modelError}</p>}
              {modelState === 'ready' && !hasCountingStarted && (
                <div className="panel-content">
                  <p>
                    正面姿勢を維持してください（準備状態: {readinessState} / {readinessPercent}%）。
                  </p>
                  <div className="progress-shell">
                    <div className="progress-bar" style={{width: `${readinessPercent}%`}} />
                  </div>
                </div>
              )}
              {modelState === 'ready' && hasCountingStarted && (
                <p>集計中: `down → up` 遷移で1回加算します（達成後も継続）。</p>
              )}

              {cameraError && <p className="error-text">{cameraError}</p>}
              <button type="button" onClick={handleRestart} className="secondary-button">
                目標入力に戻る
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
