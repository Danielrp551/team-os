// The memory of the calls the mod refused instead of asking (D-7, D-8). Pure: it imports nothing.
// The first time a call would be asked in a session, the mod refuses it with the reason, so the agent
// reads why; when the agent repeats the same call, the person is asked.
// See docs/initiatives/hooks/phases/F2-carried-hooks-push/PLAN.md.

/** The key of a call: the tool, the folder and the exact text. A changed letter is a new call. */
export const callKey = (tool, folder, text) => `${tool}\u0000${folder ?? ""}\u0000${text}`;

/** What the refusal adds to a guard's reason, so the agent knows how the person can still allow it. */
export const AGAIN =
  " If the person asked for this, or it must run exactly as written, tell them why, and run the same command again: they will be asked to confirm. If it is refused again, stop and tell the person.";

/**
 * Returns seen(key): false the first time a key comes, true after. It keeps the last `limit` keys,
 * so a long session cannot grow it without end; a forgotten key is only refused once more.
 */
export function createOnce(limit = 500) {
  const keys = new Set();
  return function seen(key) {
    if (keys.has(key)) return true;
    keys.add(key);
    if (keys.size > limit) keys.delete(keys.values().next().value);
    return false;
  };
}
