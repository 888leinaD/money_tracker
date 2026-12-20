import { Redirect, router, useLocalSearchParams } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import Trash from 'lucide-react-native/icons/trash-2';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { DateTimeButton } from '@/components/date-time-button';
import { AmountInput, FormRow } from '@/components/form-screen';
import { GoalBar, goalDueText } from '@/components/goal-progress';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { Card } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { addDeposit, deleteDeposit, getGoal, type Goal } from '@/db/goals';
import { useDbQuery } from '@/db/use-db-query';
import { confirmDestructive } from '@/lib/confirm';
import { dayLabel } from '@/lib/dates';
import { amountInput, parseAmount, useMoney } from '@/lib/money';

type Direction = 'in' | 'out';

export default function GoalScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const money = useMoney();
  const [moving, setMoving] = useState<Direction | null>(null);
  const data = useDbQuery(async () => ({ goal: getGoal(id) }), [id]);

  if (!data) return <View className="flex-1 bg-bg" />;
  const { goal } = data;
  if (!goal) return <Redirect href="/goals" />;

  return (
    <Page
      title={goal.name}
      actions={
        <IconButton
          label="Edit goal"
          Icon={Pencil}
          onPress={() => router.push({ pathname: '/goal/edit', params: { id } })}
        />
      }>
      <Card>
        <AppText tone="muted" className="text-sm">
          {goal.leftCents === 0 ? 'Goal reached' : 'Saved so far'}
        </AppText>
        <AppText weight="strong" adjustsFontSizeToFit numberOfLines={1} className="pb-4 pt-1 text-4xl">
          {money(goal.savedCents)}
        </AppText>
        <GoalBar goal={goal} />
        <AppText tone="muted" className="pt-3 text-sm">
          {goal.leftCents === 0
            ? `${money(goal.targetCents)} goal reached`
            : `${money(goal.leftCents)} to go of ${money(goal.targetCents)} · ${goalDueText(goal)}`}
        </AppText>
        <View className="flex-row gap-3 pt-5">
          <Button className="flex-1" label="Add money" onPress={() => setMoving('in')} />
          {goal.savedCents > 0 && (
            <Button className="flex-1" variant="secondary" label="Take out" onPress={() => setMoving('out')} />
          )}
        </View>
      </Card>
      {goal.deposits.length > 0 && (
        <Card>
          <AppText weight="semi" accessibilityRole="header" className="pb-2 text-lg">
            History
          </AppText>
          {goal.deposits.map((deposit) => (
            <View key={deposit.id} className="flex-row items-center gap-3 py-1">
              <View className="flex-1">
                <AppText weight="medium" tone={deposit.amountCents < 0 ? 'negative' : 'content'} className="text-base">
                  {deposit.amountCents < 0 ? 'Took out ' : 'Added '}
                  {money(Math.abs(deposit.amountCents))}
                </AppText>
                <AppText tone="muted" className="text-sm">
                  {dayLabel(deposit.occurredAt)}
                </AppText>
              </View>
              <IconButton
                label="Delete from history"
                Icon={Trash}
                onPress={() =>
                  confirmDestructive({
                    title: 'Delete this from the history?',
                    message: 'The goal is worked out again without it.',
                    action: 'Delete',
                    onConfirm: () => deleteDeposit(deposit.id),
                  })
                }
              />
            </View>
          ))}
        </Card>
      )}
      {moving && <MoveSheet goal={goal} direction={moving} onClose={() => setMoving(null)} />}
    </Page>
  );
}

/** Adding starts empty. Taking out starts with everything saved, so emptying the goal is one tap. */
function MoveSheet({ goal, direction, onClose }: { goal: Goal; direction: Direction; onClose: () => void }) {
  const [amount, setAmount] = useState(direction === 'out' ? amountInput(goal.savedCents) : '');
  const [date, setDate] = useState(new Date());
  const cents = parseAmount(amount);
  const tooMuch = direction === 'out' && cents !== null && cents > goal.savedCents;

  return (
    <Sheet visible onClose={onClose} title={direction === 'in' ? 'Add money' : 'Take money out'}>
      <View className="gap-3 px-5">
        <AmountInput autoFocus value={amount} onChangeText={setAmount} />
        <FormRow label="Date">
          <DateTimeButton mode="date" value={date} onChange={setDate} />
        </FormRow>
        <Button
          label={cents === null ? 'Enter an amount' : tooMuch ? 'More than is saved' : 'Save'}
          disabled={cents === null || tooMuch}
          onPress={() => {
            if (cents === null) return;
            addDeposit(goal.id, direction === 'in' ? cents : -cents, date);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
