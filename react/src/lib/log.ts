/* Journal d'erreurs local (50 dernières entrées) : permet de diagnostiquer un problème sur un téléphone sans accès à ses outils. */
const KEY = 'carnet.log', MAX = 50;
export interface Entry { t: string; k: string; m: string }
export const readLog = (): Entry[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch { return []; } };
export function logEvent(kind: string, err: unknown) {
  const e = err as { name?: string; message?: string } | string | null;
  const m = typeof e === 'string' ? e : e ? [e.name, e.message].filter(Boolean).join(': ') : 'inconnu';
  const list = readLog(); list.push({ t: new Date().toISOString(), k: kind, m: m.slice(0, 300) });
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch { /* quota */ }
}
export const clearLog = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
export function installGlobalLog() {
  window.addEventListener('error', e => logEvent('erreur', e.message));
  window.addEventListener('unhandledrejection', e => logEvent('promesse', (e.reason as Error) || 'rejet'));
}
export function report(visitsCount: number): string {
  let used = 0; try { for (const k of Object.keys(localStorage)) used += (localStorage.getItem(k) || '').length; } catch { /* ignore */ }
  const head = ['L\'apPréfet — journal', 'Appareil : ' + navigator.userAgent, 'Visites : ' + visitsCount, 'Stockage utilisé : ' + Math.round(used / 1024) + ' Ko',
    'Écran : ' + screen.width + 'x' + screen.height + ' @' + devicePixelRatio, ''];
  const lines = readLog().map(e => e.t + ' [' + e.k + '] ' + e.m);
  return head.concat(lines.length ? lines : ['(aucune erreur enregistrée)']).join('\n');
}
