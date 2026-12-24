import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { C } from '../theme';
import type { Entry, Level } from '../types';

export function ModeArt({ m, size = 92 }: { m: Entry; size?: number }) {
  const ink = { stroke: C.ink, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {m === 'drapeau' && <G {...ink}>
        <Path d="M24 14V90" fill="none" strokeWidth={6} />
        <Path d="M27 18c14-9 24 7 50-2v36c-26 9-36-7-50 2z" fill={C.paper} /><Path d="M27 18c6-4 11-3 16-1v34c-5-2-10-2-16 1z" fill={C.teal} /><Path d="M61 19c5 0 10-1 16-3v36c-6 2-11 3-16 3z" fill={C.red} />
      </G>}
      {m === 'capitale' && <G {...ink}>
        <Path d="M12 86H88V78H12z" fill={C.shadow} /><Path d="M20 78V52H80V78z" fill={C.paper} /><Path d="M14 52L50 32 86 52z" fill={C.gold} />
        <Path d="M31 56V76M44 56V76M56 56V76M69 56V76" fill="none" strokeWidth={5} /><Path d="M50 32V12" fill="none" /><Path d="M50 12l16 6-16 6z" fill={C.red} />
      </G>}
      {m === 'pays' && <G {...ink}>
        <Circle cx="50" cy="52" r="36" fill={C.sky} /><Path d="M30 27c10-4 20 0 20 8s-12 7-13 15-9 6-14 1c-6-8-2-19 7-24z" fill={C.green} /><Path d="M60 44c10-5 20-1 24 4 2 10-4 24-14 30-9-2-6-13-11-18s-6-13 1-16z" fill={C.green} />
        <Path d="M50 60c-9-12-14-18-14-26a14 14 0 0128 0c0 8-5 14-14 26z" fill={C.coral} /><Circle cx="50" cy="34" r="5" fill={C.paper} />
      </G>}
      {m === 'fleuve' && <G {...ink}>
        <Path d="M6 50L30 18 48 42 62 26 94 60V84H6z" fill={C.green} /><Path d="M30 18l9 12-9 5-9-5z" fill={C.paper} />
        <Path d="M46 44c18 8-14 14 4 22 10 5-4 12-18 20h34c8-8 14-14 2-22-14-7 6-14-8-20z" fill={C.sky} />
      </G>}
      {m === 'devise' && <G {...ink}>
        <Path d="M12 66v12c0 6 11 10 24 10s24-4 24-10V66" fill={C.orange} /><Ellipse cx="36" cy="66" rx="24" ry="10" fill={C.gold} /><Path d="M12 52v12c0 6 11 10 24 10s24-4 24-10V52" fill={C.orange} /><Ellipse cx="36" cy="52" rx="24" ry="10" fill={C.gold} />
        <Circle cx="64" cy="36" r="23" fill={C.gold} /><Path d="M73 27c-9-7-20-1-20 9s11 16 20 9M48 33h16M48 40h14" fill="none" strokeWidth={4} />
      </G>}
      {m === 'dept' && <G {...ink}>
        <Path d="M46 8L62 20 88 28 82 50 86 72 64 82 44 86 22 78 24 54 8 40 26 32 34 22z" fill={C.paper} /><Path d="M46 8L62 20 58 40 34 40 34 22z" fill={C.teal} /><Path d="M58 40L62 20 88 28 82 50 62 58z" fill={C.gold} /><Path d="M62 58L82 50 86 72 64 82 44 86 46 60z" fill={C.coral} />
      </G>}
      {m === 'france' && <G {...ink}>
        <Path d="M46 8L62 20 88 28 82 50 86 72 64 82 44 86 22 78 24 54 8 40 26 32 34 22z" fill={C.paper} /><Path d="M38 16.500L34 22 26 32 8 40 24 54 22 78 38 83.800z" fill={C.teal} /><Path d="M64 20.600L88 28 82 50 86 72 64 82z" fill={C.red} />
      </G>}
      {m === 'pref' && <G {...ink}>
        <Path d="M50 92C28 66 18 52 18 36a32 32 0 0164 0c0 16-10 30-32 56z" fill={C.coral} /><Path d="M50 17l6 12.500 13.500 1.500-10 9.500 2.800 13.500L50 47.500 37.700 54l2.800-13.500-10-9.500L44 29.500z" fill={C.gold} />
      </G>}
      {m === 'sspref' && <G {...ink}>
        <Path d="M68 90C54 73 47 64 47 53a21 21 0 0142 0c0 11-7 20-21 37z" fill={C.sky} /><Circle cx="68" cy="53" r="7" fill={C.paper} /><Path d="M36 76C19 56 11 45 11 33a25 25 0 0150 0c0 12-8 23-25 43z" fill={C.coral} /><Path d="M36 19l4.500 9 10 1-7.500 7 2 10-9-4.800-9 4.800 2-10-7.500-7 10-1z" fill={C.gold} strokeWidth={2.4} />
      </G>}
      {m === 'villefr' && <G {...ink}>
        <Path d="M6 86V60L22 46 38 60V86z" fill={C.paper} /><Path d="M62 86V56L78 42 94 56V86z" fill={C.sky} /><Path d="M36 86V40H64V86z" fill={C.cream} /><Path d="M34 40L50 10 66 40z" fill={C.coral} /><Circle cx="50" cy="52" r="6" fill={C.gold} /><Path d="M44 86V72a6 6 0 0112 0V86M22 68v6M78 64v6" fill="none" /><Path d="M4 87H96" />
      </G>}
      {m === 'alsace' && <G {...ink}>
        <Path d="M18 88V46H82V88z" fill={C.paper} /><Path d="M8 48L50 10 92 48z" fill={C.coral} /><Path d="M18 66H82M39 46V88M61 46V88M18 66L39 46M82 66L61 46M18 88L39 66M82 88L61 66" fill="none" stroke={C.shadow} strokeWidth={4} /><Path d="M18 88V46H82V88z" fill="none" /><Rect x="43" y="27" width="14" height="13" rx="2" fill={C.gold} />
      </G>}
      {m === 'rues' && <G {...ink}>
        <Rect x="8" y="28" width="84" height="46" rx="5" fill={C.green} /><Rect x="14" y="34" width="72" height="34" rx="2" fill={C.teal} stroke={C.paper} strokeWidth={2.4} /><Path d="M26 47H74M34 58H66" stroke={C.paper} strokeWidth={5} /><Path d="M38 28a12 12 0 0124 0z" fill={C.green} />
      </G>}
      {m === 'metro' && <G {...ink}>
        <Circle cx="50" cy="50" r="40" fill={C.gold} /><Circle cx="50" cy="50" r="31" fill={C.paper} /><Path d="M33 68V33L50 55 67 33V68" fill="none" strokeWidth={8} />
      </G>}
      {m === 'usa' && <G {...ink}>
        <Path d="M50 90C24 78 14 60 16 24c12 4 22 0 34-10 12 10 22 14 34 10 2 36-8 54-34 66z" fill={C.paper} /><Path d="M16 24c12 4 22 0 34-10 12 10 22 14 34 10l0 18H16z" fill={C.teal} /><Path d="M34 44V79M50 44V89M66 44V79" fill="none" stroke={C.red} strokeWidth={6} /><Path d="M16 42H84" /><Path d="M50 20l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill={C.gold} strokeWidth={2} />
      </G>}
      {m === 'us' && <G {...ink}>
        <Path d="M12 20H88V78H12z" fill={C.paper} /><Path d="M12 31H88M12 47H88M12 63H88" fill="none" stroke={C.red} strokeWidth={8} /><Path d="M12 20H50V50H12z" fill={C.teal} /><Path d="M31 25l3.200 6.500 7.200 1-5.200 5 1.200 7.200L31 41.300l-6.400 3.400 1.200-7.200-5.200-5 7.200-1z" fill={C.gold} strokeWidth={2} /><Path d="M12 20H88V78H12z" fill="none" />
      </G>}
      {m === 'usville' && <G {...ink}>
        <Path d="M10 88V52H32V88z" fill={C.sky} /><Path d="M68 88V44H90V88z" fill={C.coral} /><Path d="M34 88V34L42 26H58L66 34V88z" fill={C.gold} /><Path d="M50 26V8" fill="none" strokeWidth={4} /><Path d="M43 44H57M43 56H57M43 68H57M18 62h6M18 74h6M76 56h6M76 68h6" fill="none" /><Path d="M4 88H96" />
      </G>}
      {m === 'liban' && <G {...ink}>
        <Path d="M10 18H90V82H10z" fill={C.paper} /><Path d="M10 18H90V33H10zM10 67H90V82H10z" fill={C.red} /><Path d="M50 28L59 40 55 40 66 50 60 50 72 62H28L40 50 34 50 45 40 41 40z" fill={C.fern} /><Path d="M50 62V71" strokeWidth={6} />
      </G>}
      {m === 'lbreg' && <G {...ink}>
        <Path d="M56 8L84 16 90 36 72 54 62 74 46 92 18 90 26 68 34 48 46 28z" fill={C.paper} /><Path d="M56 8L84 16 90 36 66 40 46 28z" fill={C.coral} /><Path d="M46 28L66 40 60 58 34 48z" fill={C.gold} /><Path d="M34 48L60 58 66 66 62 74 46 92 40 72 26 68z" fill={C.fern} />
      </G>}
      {m === 'lbville' && <G {...ink}>
        <Path d="M50 92C28 66 18 52 18 36a32 32 0 0164 0c0 16-10 30-32 56z" fill={C.red} /><Circle cx="50" cy="37" r="23" fill={C.paper} /><Path d="M50 18L58 29 55 29 64 38 60 38 68 48H32L40 38 36 38 45 29 42 29z" fill={C.fern} strokeWidth={2.400} /><Path d="M50 48V55" strokeWidth={5} />
      </G>}
      {m === 'japon' && <G {...ink}>
        <Path d="M10 18H90V82H10z" fill={C.paper} /><Circle cx="50" cy="50" r="19" fill={C.red} />
      </G>}
      {m === 'jppref' && <G {...ink}>
        <Path d="M66 8L90 20 82 34 66 30 58 20z" fill={C.sky} /><Path d="M66 38L78 40 74 56 64 62 58 52z" fill={C.gold} /><Path d="M58 52L64 62 54 72 38 74 40 62z" fill={C.coral} /><Path d="M40 62L38 74 20 78 18 68z" fill={C.green} /><Path d="M12 74L22 82 18 94 8 90z" fill={C.paper} /><Path d="M30 82L44 80 42 88 32 90z" fill={C.gold} />
      </G>}
      {m === 'jpville' && <G {...ink}>
        <Path d="M8 88H92" /><Path d="M24 88V30H34V88zM66 88V30H76V88z" fill={C.red} /><Path d="M18 42H82V51H18z" fill={C.red} /><Path d="M8 14C30 21 70 21 92 14L88 30H12z" fill={C.coral} /><Path d="M45 30H55V42H45z" fill={C.gold} />
      </G>}
      {m === 'mix' && <G {...ink}>
        <Path d="M12 12H48V24c10-6 16 14 0 10V48H36c6-10-14-16-10 0H12z" fill={C.coral} /><Path d="M48 12H88V48H76c6 10-14 16-10 0H48V34c16 4 10-16 0-10z" fill={C.gold} /><Path d="M12 48H26c-4-16 16-10 10 0H48V62c-10-6-16 14 0 10V88H12z" fill={C.green} /><Path d="M48 48H66c-4 16 16 10 10 0H88V88H48V72c-16 4-10-16 0-10z" fill={C.sky} />
      </G>}
      {m === 'melange' && <G {...ink}>
        <Path d="M38 40L68 28 92 50 82 82 50 90 32 68z" fill={C.sky} /><Path d="M38 40L62 58 92 50M62 58L50 90" fill="none" /><Circle cx="66" cy="42" r="3.500" fill={C.ink} /><Circle cx="72" cy="70" r="3.500" fill={C.ink} /><Circle cx="47" cy="66" r="3.500" fill={C.ink} />
        <Rect x="10" y="12" width="42" height="42" rx="9" fill={C.gold} transform="rotate(-10 31 33)" /><Circle cx="21" cy="25" r="4" fill={C.ink} /><Circle cx="31" cy="33" r="4" fill={C.ink} /><Circle cx="41" cy="41" r="4" fill={C.ink} />
      </G>}
      {m === 'ville' && <G {...ink}>
        <Rect x="12" y="44" width="22" height="42" rx="2" fill={C.coral} /><Rect x="34" y="16" width="28" height="70" rx="2" fill={C.paper} /><Rect x="62" y="36" width="26" height="50" rx="2" fill={C.sky} />
        <Path d="M42 28v5M53 28v5M42 43v5M53 43v5M42 58v5M53 58v5M20 54v5M20 68v5M70 48v5M80 48v5M70 64v5M80 64v5" stroke={C.gold} strokeWidth={5} /><Path d="M6 87H94" />
      </G>}
    </Svg>
  );
}

export function DiffArt({ d, size = 70 }: { d: Level; size?: number }) {
  const ink = { stroke: C.ink, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100"><G {...ink}>
      {d === 'facile' && <><Path d="M10 84c10-26 70-26 80 0z" fill={C.green} /><Path d="M50 64V40" fill="none" /><Path d="M50 46c-4-16-18-18-26-16 1 12 12 20 26 16zM50 40c2-16 16-20 26-18 0 12-10 20-26 18z" fill={C.tea} /></>}
      {d === 'arcade' && <><Path d="M14 66H86V84a4 4 0 01-4 4H18a4 4 0 01-4-4z" fill={C.coral} /><Path d="M46 66V36" fill="none" strokeWidth={7} /><Circle cx="46" cy="26" r="15" fill={C.gold} /><Ellipse cx="72" cy="64" rx="9" ry="6" fill={C.teal} /></>}
      {d === 'quiz' && <><Path d="M14 16H86a6 6 0 016 6V62a6 6 0 01-6 6H52L32 86V68H14a6 6 0 01-6-6V22a6 6 0 016-6z" fill={C.paper} /><Path d="M38 34c0-14 24-14 24 0 0 9-12 8-12 16M50 58v1" fill="none" strokeWidth={6} /></>}
      {d === 'normal' && <><Path d="M8 84L42 34 60 60 68 50 92 84z" fill={C.gold} /><Path d="M42 34V14" fill="none" /><Path d="M42 14l16 6-16 6z" fill={C.red} /></>}
      {d === 'difficile' && <><Path d="M6 86L36 40 50 58 66 14 94 86z" fill={C.coral} /><Path d="M66 14l11 28-8 6-6-6-7 3z" fill={C.paper} /><Path d="M14 22c5-8 16-7 18 1 8-1 9 10 1 10H14c-8 0-8-10 0-11z" fill={C.sky} /></>}
      {d === 'souverainete' && <><Path d="M14 30l22-10 28 10 22-10v52L64 84 36 72 14 82z" fill={C.paper} /><Path d="M36 20v52M64 30v54" fill="none" strokeDasharray="1 9" strokeWidth={5} stroke={C.red} /><Path d="M42 44c0-12 18-12 18 0 0 8-9 7-9 15M51 69v1" fill="none" strokeWidth={6} /></>}
    </G></Svg>
  );
}

export type Glyph = 'back' | 'close' | 'sound' | 'mute' | 'next' | 'star' | 'check' | 'cross' | 'clock' | 'lock' | 'pause' | 'heart' | 'map' | 'share' | 'plus' | 'minus' | 'home';
export function Icon({ g, size = 24, color = C.ink }: { g: Glyph; size?: number; color?: string }) {
  const p = { stroke: color, strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {g === 'back' && <Path {...p} d="M15 5l-7 7 7 7" />}
      {g === 'next' && <Path {...p} d="M9 5l7 7-7 7" />}
      {(g === 'close' || g === 'cross') && <Path {...p} d="M6 6l12 12M18 6L6 18" />}
      {g === 'heart' && <Path d="M12 20.500C5 15 2.500 11.500 2.500 8a5 5 0 019.500-2.300A5 5 0 0121.500 8c0 3.500-2.500 7-9.500 12.500z" fill={color} />}
      {g === 'share' && <><Path {...p} d="M8.200 10.800l7.600-4M8.200 13.200l7.600 4" /><Circle cx="6" cy="12" r="2.800" fill={color} /><Circle cx="18" cy="5.600" r="2.800" fill={color} /><Circle cx="18" cy="18.400" r="2.800" fill={color} /></>}
      {g === 'map' && <Path {...p} d="M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500" />}
      {g === 'pause' && <Path {...p} d="M8.500 6v12M15.500 6v12" />}
      {g === 'check' && <Path {...p} d="M5 13l5 5L19 7" />}
      {(g === 'sound' || g === 'mute') && <Path {...p} fill={color} d="M4 10v4h3l5 4V6L7 10z" />}
      {g === 'sound' && <Path {...p} d="M16 9c1.6 1.8 1.6 4.2 0 6M18.6 6.6c3 3 3 7.800 0 10.800" />}
      {g === 'mute' && <Path {...p} d="M16 10l5 5M21 10l-5 5" />}
      {g === 'star' && <Path d="M12 2.600l2.900 6 6.500.900-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.900z" fill={color} />}
      {g === 'clock' && <><Circle cx="12" cy="12" r="8.500" {...p} /><Path {...p} d="M12 7.500V12l3 2" /></>}
      {g === 'lock' && <><Rect x="5" y="11" width="14" height="9" rx="2.500" fill={color} /><Path {...p} d="M8 11V8a4 4 0 018 0v3" /></>}
      {g === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {g === 'minus' && <Line {...p} x1="5" y1="12" x2="19" y2="12" />}
      {g === 'home' && <Path {...p} d="M4 11l8-7 8 7v8.500H4z" />}
    </Svg>
  );
}
