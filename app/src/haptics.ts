import * as H from 'expo-haptics';
import { isWeb } from './theme';
export const buzz = (k: 'tap' | 'good' | 'bad') => {
  if (isWeb) { try { (navigator as any).vibrate?.(k === 'bad' ? [40, 40, 60] : k === 'good' ? 25 : 8); } catch { /* */ } return; }
  void (k === 'tap' ? H.impactAsync(H.ImpactFeedbackStyle.Light) : H.notificationAsync(k === 'good' ? H.NotificationFeedbackType.Success : H.NotificationFeedbackType.Error)).catch(() => {});
};
