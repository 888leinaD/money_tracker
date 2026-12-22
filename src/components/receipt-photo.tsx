import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Alert, Image, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n';
import { takeReceiptPhoto, type Photo } from '@/lib/receipt-photo';

import { AppText } from './app-text';
import { Button } from './button';
import { Section } from './section';

type Props = { photo: Photo | null; onChange: (photo: Photo | null) => void };

/** The receipt photo of a transaction. Removing it here keeps the photo in the gallery. */
export function ReceiptPhoto({ photo, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);

  const take = async () => {
    const result = await takeReceiptPhoto().catch(() => null);
    if (result?.status === 'no-camera') {
      Alert.alert(t('No camera access'), t('Allow Bloceq to use the camera in your phone settings.'));
    } else if (result?.status === 'saved') {
      setBroken(false);
      onChange(result.photo);
    }
  };

  return (
    <Section
      title={t('Receipt photo')}
      action={photo ? { label: t('Remove photo'), onPress: () => onChange(null) } : undefined}>
      {photo ? (
        broken ? (
          <AppText tone="muted" className="text-sm">
            The photo can&apos;t be shown. It may have been deleted from the gallery.
          </AppText>
        ) : (
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel={t('Open receipt photo')}
            onPress={() => setOpen(true)}>
            <Image
              source={{ uri: photo.uri }}
              onError={() => setBroken(true)}
              resizeMode="cover"
              className="h-48 w-full rounded-2xl bg-raised"
            />
          </Pressable>
        )
      ) : (
        <Button variant="secondary" label={t('Take a photo')} onPress={take} />
      )}
      {photo && open && <FullPhoto uri={photo.uri} onClose={() => setOpen(false)} />}
    </Section>
  );
}

function FullPhoto({ uri, onClose }: { uri: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View className="flex-1 bg-black">
        <Image source={{ uri }} resizeMode="contain" accessibilityLabel={t('Receipt photo')} style={{ flex: 1 }} />
        {/* Fixed colours: the theme's variables don't reach inside this modal, and the photo is on black anyway. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Close photo')}
          onPress={onClose}
          hitSlop={8}
          className="absolute right-4 h-11 w-11 items-center justify-center rounded-full bg-white active:opacity-70"
          style={{ top: insets.top + 12 }}>
          <X color="#111" size={22} />
        </Pressable>
      </View>
    </Modal>
  );
}
