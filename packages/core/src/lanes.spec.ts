import { describe, expect, it } from 'vitest';
import { firstRejection, SharedLanes, settleInLanes } from './lanes';

const tick = () => new Promise((resolve) => setTimeout(resolve, 2));

/** A task that records how many of it run at once. */
function gauge() {
  const seen = { now: 0, peak: 0, started: [] as number[] };
  const task = async (item: number) => {
    seen.started.push(item);
    seen.now += 1;
    seen.peak = Math.max(seen.peak, seen.now);
    await tick();
    seen.now -= 1;
    return item * 10;
  };
  return { seen, task };
}

describe('settleInLanes', () => {
  it('fills the lanes and keeps the results in item order', async () => {
    const { seen, task } = gauge();
    const results = await settleInLanes([1, 2, 3, 4, 5, 6], new SharedLanes(4), task);
    expect(seen.peak).toBe(4);
    expect(results.map((r) => r?.status === 'fulfilled' && r.value)).toEqual([
      10, 20, 30, 40, 50, 60,
    ]);
  });

  it('runs one at a time, in order, without lanes', async () => {
    const { seen, task } = gauge();
    await settleInLanes([1, 2, 3], undefined, task);
    expect(seen).toMatchObject({ peak: 1, started: [1, 2, 3] });
  });

  it('bounds the calls together: extra lanes only up to the capacity, never fewer than one each', async () => {
    const { seen, task } = gauge();
    const lanes = new SharedLanes(4);
    const items = [1, 2, 3, 4, 5, 6];
    const calls = [1, 2, 3].map(() => settleInLanes(items, lanes, task));
    // The first takes all 4 lanes; the other two still get their own.
    expect(seen.now).toBe(6);
    await Promise.all(calls);
    expect(seen.peak).toBe(6);
    expect(seen.started).toHaveLength(18);

    // Every lane was returned.
    const after = gauge();
    await settleInLanes(items, lanes, after.task);
    expect(after.seen.peak).toBe(4);
  });

  it('drops its extra lanes once other calls need the room', async () => {
    const lanes = new SharedLanes(2);
    const { seen, task } = gauge();
    const long = settleInLanes([1, 2, 3, 4, 5, 6, 7, 8], lanes, task);
    expect(seen.now).toBe(2);
    lanes.enter();
    await tick();
    await tick();
    expect(seen.now).toBeLessThanOrEqual(1);
    lanes.leave();
    await long;
    expect(seen.started).toHaveLength(8);
  });

  it('starts nothing after a failure, awaits what runs, and reports the first in item order', async () => {
    const started: number[] = [];
    const lanes = new SharedLanes(3);
    const results = await settleInLanes([1, 2, 3, 4, 5], lanes, async (item) => {
      started.push(item);
      if (item === 3) throw new Error('fast');
      await tick();
      if (item === 2) throw new Error('slow');
      return item;
    });
    expect(started).toEqual([1, 2, 3]);
    expect(results.map((r) => r?.status)).toEqual([
      'fulfilled',
      'rejected',
      'rejected',
      undefined,
      undefined,
    ]);
    expect(firstRejection(results)?.reason).toEqual(new Error('slow'));
    expect(lanes.tryEnter() && lanes.tryEnter() && lanes.tryEnter()).toBe(true);
  });
});
