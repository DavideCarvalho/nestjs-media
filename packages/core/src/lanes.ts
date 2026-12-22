/**
 * How many tasks run in the process, over any number of {@link settleInLanes} calls. A call always
 * gets one lane; more only while fewer than `capacity` run, so under load each call is back to one
 * task at a time and the added parallelism stays bounded for the process, not per call.
 */
export class SharedLanes {
  private running = 0;

  constructor(private readonly capacity: number) {}

  /** The lane every call has, counted even over capacity. */
  enter(): void {
    this.running += 1;
  }

  /** An extra lane, when the process has room for it. */
  tryEnter(): boolean {
    if (this.running >= this.capacity) return false;
    this.running += 1;
    return true;
  }

  leave(): void {
    this.running -= 1;
  }

  /** Whether an extra lane should stop: other calls came in and took its room. */
  get crowded(): boolean {
    return this.running > this.capacity;
  }
}

/**
 * Image conversions. 4 is libuv's default thread pool, where sharp decodes and encodes: more at
 * once would only wait there, holding memory.
 */
export const conversionLanes = new SharedLanes(4);

/**
 * Runs `task` over `items`: one at a time without `lanes`, else in as many lanes as `lanes` has
 * room for (at least one). After a failure no further item starts; the ones running are awaited.
 * Results are in item order, `undefined` for an item that never started.
 */
export async function settleInLanes<T, R>(
  items: readonly T[],
  lanes: SharedLanes | undefined,
  task: (item: T) => Promise<R>,
): Promise<Array<PromiseSettledResult<R> | undefined>> {
  const results = new Array<PromiseSettledResult<R> | undefined>(items.length).fill(undefined);
  let next = 0;
  let failed = false;
  const run = async (extra: boolean): Promise<void> => {
    try {
      while (!failed && next < items.length && !(extra && lanes?.crowded)) {
        const index = next;
        next += 1;
        try {
          results[index] = { status: 'fulfilled', value: await task(items[index] as T) };
        } catch (reason) {
          failed = true;
          results[index] = { status: 'rejected', reason };
        }
      }
    } finally {
      lanes?.leave();
    }
  };
  lanes?.enter();
  const running = [run(false)];
  while (lanes && running.length < items.length && lanes.tryEnter()) running.push(run(true));
  await Promise.all(running);
  return results;
}

/** The first failure in item order, if any. */
export function firstRejection(
  results: ReadonlyArray<PromiseSettledResult<unknown> | undefined>,
): PromiseRejectedResult | undefined {
  return results.find((result): result is PromiseRejectedResult => result?.status === 'rejected');
}
