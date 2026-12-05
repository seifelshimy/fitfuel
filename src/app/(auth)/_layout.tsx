// Screens shown only while nobody is signed in (Seif Elshimy).
import { Stack } from 'expo-router';
import { colors } from '@/theme';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
