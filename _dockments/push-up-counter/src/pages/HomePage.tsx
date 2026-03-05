import {Link} from 'react-router-dom';
import {EXERCISE_LABEL, type ExerciseType} from '../types/exercise';

const EXERCISES: ExerciseType[] = ['push-up', 'squat'];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-50 px-4 py-10">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Muscle Counter</h1>
          <p className="text-sm text-zinc-400 md:text-base">
            種目を選択して目標回数を入力し、カメラ許可後にセッションを開始します。
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          {EXERCISES.map((exerciseType) => (
            <Link
              key={exerciseType}
              to={`/${exerciseType}`}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition-colors hover:border-emerald-500/60 hover:bg-zinc-800"
            >
              <p className="text-xl font-semibold">{EXERCISE_LABEL[exerciseType]}</p>
              <p className="mt-2 text-sm text-zinc-400">この種目でカウントを開始する</p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
