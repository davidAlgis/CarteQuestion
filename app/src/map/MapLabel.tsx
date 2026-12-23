import { StyleSheet, Text, View } from 'react-native';
import { C, F } from '../theme';

export function MapLabel({ text, ok }: { text: string; ok: boolean }) {
  return (
    <View style={{ alignItems: 'center', paddingBottom: 8 }} pointerEvents="none">
      <View style={[s.box, { borderColor: ok ? C.green : C.gold }]}><Text style={s.t} numberOfLines={1}>{text}</Text></View>
    </View>
  );
}
const s = StyleSheet.create({
  box: { backgroundColor: C.ink, borderRadius: 14, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 5 },
  t: { color: C.paper, fontFamily: F.mid, fontSize: 15 },
});
