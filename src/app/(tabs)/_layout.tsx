import { StyleSheet, View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { ComposeFab } from '@/components/compose-fab';

export default function TabsLayout() {
  return (
    <View style={styles.container}>
      <AppTabs />
      <ComposeFab />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
