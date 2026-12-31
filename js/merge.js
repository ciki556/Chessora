// Combines the progress of two devices. Pure functions, no browser needed.
const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
/** JSON with sorted keys: the database does not keep the order of keys, so plain JSON cannot be compared. */
export function stable(x) {
  if (Array.isArray(x)) return '[' + x.map(v => stable(v === undefined ? null : v)).join(',') + ']';
  if (isObj(x)) return '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
  return JSON.stringify(x);
}
export const same = (a, b) => a === b || (a !== undefined && b !== undefined && stable(a) === stable(b));
const WHOLE = ['goal', 'mystats', 'gamesDay', 'linked', 'localProf', 'warm'];   // values that only make sense together

/**
 * base: what both devices had when they were last in step (null: unknown); local: this device; remote: the account.
 * A change made on one side only is kept, a deletion too. When both sides changed the same value, `prefer` decides.
 */
export function merge(base, local, remote, prefer = 'local', path = []) {
  if (same(local, remote)) return local;
  if (base !== undefined && base !== null) {
    if (same(local, base)) return remote;
    if (same(remote, base)) return local;
  }
  if (local === undefined) return remote;
  if (remote === undefined) return local;
  const winner = prefer === 'local' ? local : remote;
  if (path.length === 1 && WHOLE.includes(path[0])) return winner;
  if (path.length === 3 && path[0] === 'pz' && path[1] === 'redo') return winner;   // the step and its date belong together
  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
      const v = merge(b[k], local[k], remote[k], prefer, [...path, k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (Array.isArray(local) && Array.isArray(remote)) {
    if ([...local, ...remote].some(x => typeof x === 'number')) return winner;   // plain scores: equal ones cannot be told apart
    const was = new Set((Array.isArray(base) ? base : []).map(stable)), mine = new Set(local.map(stable)), theirs = new Set(remote.map(stable));
    return [...remote.filter(x => mine.has(stable(x)) || !was.has(stable(x))), ...local.filter(x => !theirs.has(stable(x)) && !was.has(stable(x)))];
  }
  if (path[0] === 'days' && typeof local === 'number' && typeof remote === 'number') {   // things done per day: both count
    return typeof base === 'number' ? Math.max(local, remote, local + remote - base) : Math.max(local, remote);
  }
  return winner;
}
