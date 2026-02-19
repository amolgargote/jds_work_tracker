export function ProgressBar({ progress }: { progress: number }) {
  return (
    <div className="progress-wrapper" aria-label={`Progress ${progress}%`}>
      <div className="progress-fill" style={{ width: `${progress}%` }} />
      <span className="progress-label">{progress}%</span>
    </div>
  );
}
