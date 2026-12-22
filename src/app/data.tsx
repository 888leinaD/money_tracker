import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { BackupError, createBackup, readBackup, restoreBackup } from '@/db/backup';
import { getExportRows, planImport, runImport } from '@/db/transfer';
import { parseTransactionsCsv, transactionsToCsv } from '@/lib/csv';
import { currentLocale, t } from '@/lib/i18n';

const fileDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export default function DataScreen() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const [backupResult, setBackupResult] = useState<string | null>(null);

  const saveBackup = async () => {
    setBusy(true);
    try {
      const file = new File(Paths.cache, `bloceq-backup-${fileDate()}.json`);
      if (file.exists) file.delete();
      file.create();
      await file.write(JSON.stringify(createBackup()));
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        dialogTitle: t('Save or send the backup'),
        UTI: 'public.json',
      });
    } catch {
      Alert.alert(t('Could not save the backup'), t('Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBackupResult(null);
    const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (picked.canceled) return;
    setBusy(true);
    try {
      const { backup, summary } = readBackup(await new File(picked.assets[0].uri).text());
      const made = summary.createdAt.toLocaleDateString(currentLocale(), {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      Alert.alert(
        t('Replace everything with this backup?'),
        t('Backup from {date} with {number} transactions. Everything now in Bloceq will be replaced.', {
          date: made,
          number: summary.transactions,
        }),
        [
          { text: t('Cancel'), style: 'cancel' },
          {
            text: t('Restore'),
            style: 'destructive',
            onPress: () => {
              try {
                restoreBackup(backup);
                setBackupResult(t('Backup restored.'));
              } catch {
                Alert.alert(t('Could not restore'), t('The backup is damaged. Nothing was changed.'));
              }
            },
          },
        ]
      );
    } catch (error) {
      if (error instanceof BackupError && error.reason === 'newer-app') {
        Alert.alert(t('Could not restore'), t('This backup was made by a newer Bloceq. Update the app first.'));
      } else {
        Alert.alert(t('Could not restore'), t('This file is not a Bloceq backup.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    setBusy(true);
    try {
      const rows = await getExportRows();
      if (rows.length === 0) {
        Alert.alert(t('Nothing to export'), t('Add some transactions first.'));
        return;
      }
      const file = new File(Paths.cache, `bloceq-${fileDate()}.csv`);
      if (file.exists) file.delete();
      file.create();
      // The byte order mark makes Excel read letters like "č" correctly.
      await file.write('\uFEFF' + transactionsToCsv(rows));
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/csv',
        dialogTitle: t('Save or send the CSV file'),
        UTI: 'public.comma-separated-values-text',
      });
    } catch {
      Alert.alert(t('Could not export'), t('Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const importCsv = async () => {
    setResult(null);
    const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (picked.canceled) return;
    setBusy(true);
    try {
      const text = await new File(picked.assets[0].uri).text();
      const parsed = parseTransactionsCsv(text);
      if (parsed.missingColumns.length > 0) {
        Alert.alert(
          t('This file can’t be read'),
          t('It needs the columns {columns}. Export a file from Bloceq to see the format.', {
            columns: parsed.missingColumns.join(', '),
          })
        );
        return;
      }
      const plan = await planImport(parsed.rows);
      const notes = [
        plan.duplicates > 0 && t('{count} transactions you already have will be skipped.', { count: plan.duplicates }),
        plan.newCategories.length > 0 && t('New categories: {names}.', { names: plan.newCategories.join(', ') }),
        parsed.badLines.length > 0 &&
          t('{count} lines can’t be read and will be skipped (line {lines}).', {
            count: parsed.badLines.length,
            lines: parsed.badLines.slice(0, 5).join(', ') + (parsed.badLines.length > 5 ? ', …' : ''),
          }),
      ].filter(Boolean);
      if (plan.fresh.length === 0) {
        Alert.alert(t('Nothing new to add'), notes.join('\n\n') || t('The file has no transactions.'));
        return;
      }
      Alert.alert(t('Add {count} transactions?', { count: plan.fresh.length }), notes.join('\n\n') || undefined, [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Add'),
          onPress: () => {
            const added = runImport(plan);
            setResult(t('Added {count} transactions.', { count: added }));
          },
        },
      ]);
    } catch {
      Alert.alert(t('Could not import'), t('The file could not be read. Is it a CSV file?'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title={t('Backup and export')}>
      <Card>
        <AppText weight="semi" className="text-lg">
          {t('Backup')}
        </AppText>
        <AppText tone="muted" className="pb-4 pt-1 text-base">
          {t(
            'Saves everything in Bloceq in one file: transactions, budgets, goals, loans, work hours and settings. Keep it somewhere safe, like Google Drive or your computer, to move to a new phone or recover after losing one. Receipt photos stay in your gallery.'
          )}
        </AppText>
        <Button label={t('Save backup')} disabled={busy} onPress={saveBackup} />
        <Button variant="secondary" label={t('Restore backup')} disabled={busy} onPress={restore} className="mt-3" />
        {backupResult && (
          <AppText tone="positive" className="pt-3 text-base">
            {backupResult}
          </AppText>
        )}
      </Card>
      <Card>
        <AppText weight="semi" className="text-lg">
          {t('Export')}
        </AppText>
        <AppText tone="muted" className="pb-4 pt-1 text-base">
          {t(
            'Saves all your transactions as a CSV file, which opens in Excel or Google Sheets. You choose where it goes: your files, an email, or anywhere else. Receipt photos are not included.'
          )}
        </AppText>
        <Button variant="secondary" label={t('Export CSV')} disabled={busy} onPress={exportCsv} />
      </Card>
      <Card>
        <AppText weight="semi" className="text-lg">
          {t('Import')}
        </AppText>
        <AppText tone="muted" className="pb-4 pt-1 text-base">
          {t(
            'Adds transactions from a CSV file exported by Bloceq, for example from another phone. Transactions you already have are skipped, and missing categories are created.'
          )}
        </AppText>
        <Button variant="secondary" label={t('Import CSV')} disabled={busy} onPress={importCsv} />
        {result && (
          <AppText tone="positive" className="pt-3 text-base">
            {result}
          </AppText>
        )}
      </Card>
      <AppText tone="muted" className="px-2 text-sm">
        {t(
          'Columns: Date, Type, Amount, Category, Place, Note, Tags, Items. Only Date, Amount and Category are needed. Without a Type, negative amounts are spending.'
        )}
      </AppText>
    </Page>
  );
}
