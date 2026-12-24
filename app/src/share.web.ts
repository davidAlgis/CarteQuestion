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
  const read = () => { if (!location.hash.startsWith('#p=')) return; cb(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; /* page ouverte depuis un fichier */ } };
  read();
  addEventListener('hashchange', read);
  return () => removeEventListener('hashchange', read);
}
/** Lien « intent » d'Android : il nomme l'application, là où des navigateurs ignorent un simple « cartequestion:// ». Sans elle, on reste sur la page. */
export const intentOf = (code: string) => `intent://p/${code}#Intent;scheme=cartequestion;package=app.cartequestion;S.browser_fallback_url=${encodeURIComponent(linkOf(code))};end`;
/** Passe à l'application. Renvoie false si la page est toujours affichée peu après : le lien est alors copié, à coller dans l'application. */
export const openApp: ((code: string) => Promise<boolean>) | null = /Android/.test(navigator.userAgent) ? async (code) => {
  let gone = false;
  const hide = () => { gone ||= document.visibilityState === 'hidden'; };
  document.addEventListener('visibilitychange', hide);
  const a = document.createElement('a');
  a.href = intentOf(code); document.body.append(a); a.click(); a.remove();
  await new Promise((r) => setTimeout(r, 2000));
  document.removeEventListener('visibilitychange', hide);
  if (gone) return true;
  await copy(linkOf(code));
  return false;
} : null;
