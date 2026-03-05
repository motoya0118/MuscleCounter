import {Navigate, Route, Routes} from 'react-router-dom';
import ExercisePage from './pages/ExercisePage';
import HomePage from './pages/HomePage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/push-up" element={<ExercisePage exerciseType="push-up" />} />
      <Route path="/squat" element={<ExercisePage exerciseType="squat" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
