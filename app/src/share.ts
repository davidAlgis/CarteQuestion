import { Linking, Share } from 'react-native';
export const URL = 'https://davidalgis.github.io/CarteQuestion/CarteQuestion.html';
export const linkOf = (code: string) => `${URL}#p=${code}`;
/** Ouvre le partage du téléphone. Renvoie true si le texte a été copié à la place. */
export async function share(text: string, code: string): Promise<boolean> {
  try { await Share.share({ message: `${text}\n${linkOf(code)}` }); } catch { /* partage fermé */ }
  return false;
}
/** Prévient quand un lien « cartequestion://p/… » ouvre l'application. */
export function onLink(cb: (url: string) => void): () => void {
  void Linking.getInitialURL().then((u) => { if (u) cb(u); }).catch(() => {});
  const l = Linking.addEventListener('url', (e) => cb(e.url));
  return () => l.remove();
}
/** Sur le web seulement : passer de la page à l'application installée. */
export const openApp: ((code: string) => Promise<boolean>) | null = null;
