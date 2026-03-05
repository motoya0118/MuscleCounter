import {useEffect, useMemo, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {
  isCameraPermissionDenied,
  requestUserCamera,
  stopCameraStream,
} from '../lib/camera';
import {EXERCISE_LABEL, type ExerciseType} from '../types/exercise';

type Props = {
  exerciseType: ExerciseType;
};

type SessionStage = 'goal-input' | 'counting';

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
  const [count] = useState(0);
  const [stage, setStage] = useState<SessionStage>('goal-input');
  const [inputError, setInputError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isGoalValid = useMemo(() => parseGoal(goalInput) !== null, [goalInput]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !cameraStream) return;
    video.srcObject = cameraStream;
    void video.play().catch(() => {
      // The user still can start playback manually if autoplay is blocked.
    });
  }, [cameraStream]);

  useEffect(() => {
    return () => {
      stopCameraStream(cameraStream);
    };
  }, [cameraStream]);

  const handleStartSession = async () => {
    const parsedGoal = parseGoal(goalInput);
    if (parsedGoal === null) {
      setInputError('目標回数は 1-999 の整数で入力してください。');
      return;
    }

    setInputError(null);
    setCameraError(null);
    stopCameraStream(cameraStream);

    try {
      const stream = await requestUserCamera();
      setCameraStream(stream);
      setGoal(parsedGoal);
      setStage('counting');
    } catch (error) {
      if (isCameraPermissionDenied(error)) {
        setCameraError('カメラ利用が拒否されました。ブラウザの設定から許可してください。');
      } else {
        setCameraError('カメラを起動できませんでした。ブラウザ設定を確認してください。');
      }
    }
  };

  const handleRestart = () => {
    stopCameraStream(cameraStream);
    setCameraStream(null);
    setStage('goal-input');
    setGoal(null);
    setCameraError(null);
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-50 px-4 py-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <header className="space-y-2">
          <Link to="/" className="inline-flex text-sm text-zinc-400 hover:text-zinc-200">
            ← 種目選択に戻る
          </Link>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            {EXERCISE_LABEL[exerciseType]}
          </h1>
          <p className="text-sm text-zinc-400">
            フロー: 目標回数入力 → カメラ許可 → 集計開始（カウント実装は T05 以降で追加）
          </p>
        </header>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 md:p-6">
          {stage === 'goal-input' && (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-zinc-300" htmlFor="goal">
                目標回数（1-999）
              </label>
              <input
                id="goal"
                inputMode="numeric"
                pattern="[0-9]*"
                value={goalInput}
                onChange={(event) => setGoalInput(event.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-lg text-zinc-50 outline-none focus:border-emerald-500"
                placeholder="例: 20"
              />
              {inputError && (
                <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {inputError}
                </p>
              )}
              {cameraError && (
                <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {cameraError}
                </p>
              )}
              <button
                type="button"
                onClick={handleStartSession}
                disabled={!isGoalValid}
                className="w-full rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
              >
                カメラを許可して開始
              </button>
            </div>
          )}

          {stage === 'counting' && (
            <div className="space-y-4">
              <div className="grid gap-2 rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-sm sm:grid-cols-2">
                <p>
                  目標回数: <span className="font-semibold text-zinc-100">{goal ?? '-'}</span>
                </p>
                <p>
                  現在回数: <span className="font-semibold text-zinc-100">{count}</span>
                </p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950">
                <video ref={videoRef} className="aspect-video w-full object-cover -scale-x-100" playsInline muted />
              </div>
              {cameraError && (
                <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {cameraError}
                </p>
              )}
              <button
                type="button"
                onClick={handleRestart}
                className="w-full rounded-xl border border-zinc-600 px-4 py-3 font-semibold text-zinc-100 transition hover:border-zinc-400 hover:bg-zinc-800"
              >
                目標入力に戻る
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
