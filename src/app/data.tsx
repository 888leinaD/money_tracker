import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { getExportRows, planImport, runImport } from '@/db/transfer';
import { parseTransactionsCsv, transactionsToCsv } from '@/lib/csv';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const fileDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export default function DataScreen() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const exportCsv = async () => {
    setBusy(true);
    try {
      const rows = await getExportRows();
      if (rows.length === 0) {
        Alert.alert('Nothing to export', 'Add some transactions first.');
        return;
      }
      const file = new File(Paths.cache, `money-tracker-${fileDate()}.csv`);
      if (file.exists) file.delete();
      file.create();
      // The byte order mark makes Excel read letters like "č" correctly.
      await file.write('\uFEFF' + transactionsToCsv(rows));
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/csv',
        dialogTitle: 'Save or send the CSV file',
        UTI: 'public.comma-separated-values-text',
      });
    } catch {
      Alert.alert('Could not export', 'Please try again.');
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
          'This file can’t be read',
          `It needs the columns ${parsed.missingColumns.join(', ')}. Export a file from Money Tracker to see the format.`
        );
        return;
      }
      const plan = await planImport(parsed.rows);
      const notes = [
        plan.duplicates > 0 && `${plural(plan.duplicates, 'transaction')} you already have will be skipped.`,
        plan.newCategories.length > 0 && `New categories: ${plan.newCategories.join(', ')}.`,
        parsed.badLines.length > 0 &&
          `${plural(parsed.badLines.length, 'line')} can’t be read and will be skipped (line ${parsed.badLines.slice(0, 5).join(', ')}${parsed.badLines.length > 5 ? ', …' : ''}).`,
      ].filter(Boolean);
      if (plan.fresh.length === 0) {
        Alert.alert('Nothing new to add', notes.join('\n\n') || 'The file has no transactions.');
        return;
      }
      Alert.alert(`Add ${plural(plan.fresh.length, 'transaction')}?`, notes.join('\n\n') || undefined, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: () => {
            const added = runImport(plan);
            setResult(`Added ${plural(added, 'transaction')}.`);
          },
        },
      ]);
    } catch {
      Alert.alert('Could not import', 'The file could not be read. Is it a CSV file?');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Import and export">
      <Card>
        <AppText weight="semi" className="text-lg">
          Export
        </AppText>
        <AppText tone="muted" className="pb-4 pt-1 text-base">
          Saves all your transactions as a CSV file, which opens in Excel or Google Sheets. You choose where it goes:
          your files, an email, or anywhere else. Receipt photos are not included.
        </AppText>
        <Button label="Export CSV" disabled={busy} onPress={exportCsv} />
      </Card>
      <Card>
        <AppText weight="semi" className="text-lg">
          Import
        </AppText>
        <AppText tone="muted" className="pb-4 pt-1 text-base">
          Adds transactions from a CSV file exported by Money Tracker, for example from another phone. Transactions you
          already have are skipped, and missing categories are created.
        </AppText>
        <Button variant="secondary" label="Import CSV" disabled={busy} onPress={importCsv} />
        {result && (
          <AppText tone="positive" className="pt-3 text-base">
            {result}
          </AppText>
        )}
      </Card>
      <AppText tone="muted" className="px-2 text-sm">
        Columns: Date, Type, Amount, Category, Place, Note, Tags, Items. Only Date, Amount and Category are needed.
        Without a Type, negative amounts are spending.
      </AppText>
    </Page>
  );
}
