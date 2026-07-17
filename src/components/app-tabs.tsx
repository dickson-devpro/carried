import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Icon, Label, NativeTabs, VectorIcon } from 'expo-router/unstable-native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundSelected}
      iconColor={{ default: colors.textSecondary, selected: colors.primary }}
      labelStyle={{
        default: { color: colors.textSecondary },
        selected: { color: colors.primary },
      }}>
      <NativeTabs.Trigger name="index">
        <Label>Today</Label>
        <Icon sf="sun.max" androidSrc={<VectorIcon family={MaterialIcons} name="wb-sunny" />} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="quiet-room">
        <Label>Quiet Room</Label>
        <Icon sf="heart" androidSrc={<VectorIcon family={MaterialIcons} name="favorite" />} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="yours">
        <Label>Yours</Label>
        <Icon sf="person" androidSrc={<VectorIcon family={MaterialIcons} name="person" />} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
