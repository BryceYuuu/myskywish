/** Carry the scheduled deadline forward rather than restarting it at the last
 * drawn frame. Otherwise a slightly early display tick repeatedly adds an
 * entire extra display interval (30 fps can become 20 fps). */
export function createFrameCadence() {
  let deadline = 0, previousRate = 0;
  return (timestamp: number, rate: number, force = false): boolean => {
    const interval = 1000 / rate;
    if (!force && rate === previousRate && deadline && timestamp + 1 < deadline) return false;
    if (force || rate !== previousRate || !deadline || timestamp - deadline > interval * 3) deadline = timestamp + interval;
    else deadline += interval * Math.max(1, Math.floor((timestamp - deadline) / interval) + 1);
    previousRate = rate;
    return true;
  };
}
