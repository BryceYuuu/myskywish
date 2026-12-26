export type MapConnection = { saveData?: boolean; effectiveType?: string };

/** Only used until the first map mount, on a direct city visit. */
export function shouldStartShortcutMap(
  phase: 'preparing' | 'visible' | 'leaving' | undefined,
  preparing: boolean,
  staticMap: boolean,
  connection?: MapConnection,
): boolean {
  if (phase === 'leaving' || (!phase && !preparing)) return true;
  if (phase !== 'visible' || staticMap || connection?.saveData) return false;
  return !['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '');
}
