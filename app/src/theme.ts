import { Platform } from 'react-native';
// Couleurs tirées de Couleurs.md, plus deux crèmes chaudes pour les fonds.
export const C = {
  cream: '#FFF4E3', paper: '#FFFCF6',
  ink: '#412032', shadow: '#8c7357', slate: '#4c5f6b',
  gold: '#ffb500', orange: '#ff8400', coral: '#FF6F59', red: '#DB504A',
  green: '#6AB547', fern: '#5a7849', tea: '#D9F2B4',
  sky: '#8cc9e5', teal: '#1f9cba',
};
export const F = { title: 'Fredoka_600SemiBold', mid: 'Fredoka_500Medium', body: 'Nunito_600SemiBold', bold: 'Nunito_800ExtraBold' };
export const isWeb = Platform.OS === 'web';
/** Mélange opaque de deux couleurs : évite au téléphone de calculer des transparences. */
export const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
