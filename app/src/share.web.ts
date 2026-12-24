export const URL = 'https://davidalgis.github.io/CarteQuestion/CarteQuestion.html';
export const linkOf = (code: string) => `${URL}#p=${code}`;
async function copy(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true; } catch { /* page ouverte depuis un fichier, ou accès refusé */ }
  const a = document.createElement('textarea');
  a.value = s; a.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text';
  document.body.append(a); a.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { a.remove(); }
}
/** Partage du téléphone sur un écran tactile, copie du lien sur un ordinateur. Renvoie true si le texte a été copié. */
export async function share(text: string, code: string): Promise<boolean> {
  const s = `${text}\n${linkOf(code)}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text: s }); return false; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  return copy(s);
}
/** Lit le code placé après « # », puis l'efface pour qu'un rechargement ne relance pas le défi. */
export function onLink(cb: (url: string) => void): () => void {
  const read = () => { if (!location.hash.startsWith('#p=')) return; cb(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* page ouverte depuis un fichier */ } };
  read();
  addEventListener('hashchange', read);
  return () => removeEventListener('hashchange', read);
}
export const openApp: ((code: string) => void) | null = /Android/.test(navigator.userAgent) ? (code) => { location.href = `cartequestion://p/${code}`; } : null;
