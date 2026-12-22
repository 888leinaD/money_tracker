import { router } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { AppText } from './app-text';
import { IconButton } from './icon-button';

type HeaderProps = { title: string; actions?: ReactNode };

/** Top of a screen that was opened from another one. */
export function PageHeader({ title, actions }: HeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="w-full max-w-xl flex-row items-center gap-3 self-center bg-bg px-5 pb-3"
      style={{ paddingTop: insets.top + 12 }}>
      <IconButton
        label={t('Back')}
        Icon={ArrowLeft}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      <AppText weight="strong" accessibilityRole="header" numberOfLines={1} className="flex-1 text-xl">
        {title}
      </AppText>
      {actions}
    </View>
  );
}

export function Page({ title, actions, children }: HeaderProps & { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg">
      <PageHeader title={title} actions={actions} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View className="w-full max-w-xl gap-4 self-center px-5">{children}</View>
      </ScrollView>
    </View>
  );
}
