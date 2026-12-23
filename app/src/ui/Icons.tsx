import { Image } from 'react-native';
import { C } from '../theme';
import type { Diff, Entry } from '../types';
import { IMG } from './images';

// Android et iOS : dessins convertis en images, bien plus rapides à afficher que des vecteurs. Le web garde Icons.web.tsx.
const Pic = ({ src, w, h, tint }: { src: number; w: number; h: number; tint?: string }) => <Image source={src} style={{ width: w, height: h }} resizeMode="contain" fadeDuration={0} tintColor={tint} />;
export const ModeArt = ({ m, size = 92 }: { m: Entry; size?: number }) => <Pic src={IMG.mode[m]} w={size} h={size} />;
export const DiffArt = ({ d, size = 70 }: { d: Diff; size?: number }) => <Pic src={IMG.diff[d]} w={size} h={size} />;
export const RegionArt = ({ id, w, h }: { id: string; w: number; h: number }) => <Pic src={IMG.reg[id]} w={w} h={h} />;
export type Glyph = 'back' | 'close' | 'sound' | 'mute' | 'next' | 'star' | 'check' | 'cross' | 'lock';
export const Icon = ({ g, size = 24, color = C.ink }: { g: Glyph; size?: number; color?: string }) => <Pic src={IMG.ic[g]} w={size} h={size} tint={color} />;
