import {Link} from 'react-router-dom';
import {EXERCISE_LABEL, type ExerciseType} from '../types/exercise';

const EXERCISES: ExerciseType[] = ['push-up', 'squat'];

export default function HomePage() {
  return (
    <main className="page">
      <div className="container">
        <header className="header">
          <h1>Muscle Counter</h1>
          <p>種目を選択して目標回数を入力し、カメラ許可後にセッションを開始します。</p>
        </header>

        <section className="card-grid">
          {EXERCISES.map((exerciseType) => (
            <Link key={exerciseType} to={`/${exerciseType}`} className="card-link">
              <p className="card-title">{EXERCISE_LABEL[exerciseType]}</p>
              <p className="card-description">この種目でカウントを開始する</p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
