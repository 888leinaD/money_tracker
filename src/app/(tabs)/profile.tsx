import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Card, Screen } from '@/components/screen';
import { deleteAllTransactions } from '@/db/queries';
import { addSampleData } from '@/db/seed';
import { confirmDestructive } from '@/lib/confirm';
import { useSettings, type ThemePreference } from '@/lib/settings';

const themes: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const confirmDelete = () =>
  confirmDestructive({
    title: 'Delete all transactions?',
    message: 'Every transaction on this device will be gone. Categories, tags, budgets and loans stay. This cannot be undone.',
    action: 'Delete all',
    onConfirm: deleteAllTransactions,
  });

export default function ProfileScreen() {
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  return (
    <Screen title="Profile">
      <Card>
        <AppText weight="semi" className="pb-3 text-lg">
          Appearance
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          {themes.map(({ value, label }) => (
            <Chip key={value} label={label} selected={theme === value} onPress={() => setTheme(value)} />
          ))}
        </View>
      </Card>
      <Card>
        <AppText weight="semi" className="text-lg">
          Your data
        </AppText>
        <AppText tone="muted" className="pt-1 text-base">
          Everything you enter is stored on this device only.
        </AppText>
      </Card>
      {__DEV__ && (
        <Card>
          <AppText weight="semi" className="pb-3 text-lg">
            Developer tools
          </AppText>
          <Button variant="secondary" label="Add sample data" onPress={addSampleData} />
          <Button className="mt-3" variant="secondary" label="Delete all transactions" onPress={confirmDelete} />
        </Card>
      )}
    </Screen>
  );
}
