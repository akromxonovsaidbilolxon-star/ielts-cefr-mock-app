import { CheckIcon } from './Icons';

export function Stepper({
  steps,
  current,
  completed,
  onStepClick,
}: {
  steps: string[];
  current: number;
  completed: boolean[];
  onStepClick?: (index: number) => void;
}) {
  return (
    <ol className="stepper">
      {steps.map((label, i) => {
        const isCurrent = i === current;
        const isDone = completed[i] && !isCurrent;
        return (
          <li
            key={label}
            className={`stepper__item ${isCurrent ? 'is-current' : ''} ${
              isDone ? 'is-done' : ''
            }`}
          >
            <button
              type="button"
              className="stepper__btn"
              disabled={!onStepClick}
              onClick={() => onStepClick?.(i)}
            >
              <span className="stepper__dot">
                {isDone ? <CheckIcon width={14} height={14} /> : i + 1}
              </span>
              <span className="stepper__label">{label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
