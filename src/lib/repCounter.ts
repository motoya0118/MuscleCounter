export type RepState = 'up' | 'down';

export type RepCounterConfig = {
  downThreshold: number;
  upThreshold: number;
};

export type RepCounterUpdateResult = {
  count: number;
  state: RepState;
  incremented: boolean;
  effectiveAngle: number | null;
};

export function pickEffectiveAngle(
  leftAngle: number | null,
  rightAngle: number | null
): number | null {
  if (leftAngle !== null && rightAngle !== null) {
    return (leftAngle + rightAngle) / 2;
  }
  return leftAngle ?? rightAngle;
}

export class RepCounter {
  private state: RepState;

  private count: number;

  private readonly downThreshold: number;

  private readonly upThreshold: number;

  constructor(config: RepCounterConfig, initialState: RepState = 'up') {
    this.state = initialState;
    this.count = 0;
    this.downThreshold = config.downThreshold;
    this.upThreshold = config.upThreshold;
  }

  reset(initialState: RepState = 'up'): void {
    this.state = initialState;
    this.count = 0;
  }

  update(leftAngle: number | null, rightAngle: number | null): RepCounterUpdateResult {
    const effectiveAngle = pickEffectiveAngle(leftAngle, rightAngle);
    if (effectiveAngle === null) {
      return {
        count: this.count,
        state: this.state,
        incremented: false,
        effectiveAngle,
      };
    }

    let incremented = false;
    if (this.state === 'up' && effectiveAngle <= this.downThreshold) {
      this.state = 'down';
    } else if (this.state === 'down' && effectiveAngle >= this.upThreshold) {
      this.state = 'up';
      this.count += 1;
      incremented = true;
    }

    return {
      count: this.count,
      state: this.state,
      incremented,
      effectiveAngle,
    };
  }
}
