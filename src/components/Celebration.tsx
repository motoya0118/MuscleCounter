import {useEffect, type CSSProperties} from 'react';

type Props = {
  active: boolean;
  goal: number;
};

function playCelebrationSound() {
  const audioContext = new AudioContext();
  const now = audioContext.currentTime;
  const notes = [523.25, 659.25, 783.99];

  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.0001;
    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    const start = now + index * 0.12;
    const end = start + 0.18;
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  });
}

export default function Celebration({active, goal}: Props) {
  useEffect(() => {
    if (!active) return;
    playCelebrationSound();
  }, [active]);

  if (!active) return null;

  return (
    <div className="celebration-overlay" role="status" aria-live="polite">
      <div className="celebration-card">
        <p className="celebration-title">Goal Reached!</p>
        <p className="celebration-subtitle">目標 {goal} 回を達成しました</p>
      </div>
      <div className="confetti-layer" aria-hidden="true">
        {Array.from({length: 12}).map((_, index) => (
          <span
            key={index}
            className="confetti-piece"
            style={
              {
                '--x': `${(index % 6) * 18 + 6}%`,
                '--delay': `${(index % 4) * 0.08}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
