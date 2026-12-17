import { desc, eq } from 'drizzle-orm';

import { db } from './client';
import { loanPayments, loans, type LoanDirection } from './schema';

const withPayments = { payments: { orderBy: [desc(loanPayments.occurredAt)] } };

const withTotals = <T extends { amountCents: number; payments: { amountCents: number }[] }>(loan: T) => {
  const paidCents = loan.payments.reduce((sum, payment) => sum + payment.amountCents, 0);
  return { ...loan, paidCents, leftCents: Math.max(0, loan.amountCents - paidCents) };
};

export async function getLoans() {
  const rows = await db.query.loans.findMany({
    with: withPayments,
    orderBy: [desc(loans.occurredAt), desc(loans.id)],
  });
  return rows.map(withTotals);
}

export function getLoan(id: number): Loan | undefined {
  const row = db.query.loans.findFirst({ with: withPayments, where: eq(loans.id, id) }).sync();
  return row && withTotals(row);
}

export type Loan = Awaited<ReturnType<typeof getLoans>>[number];

/** Lending lowers the balance until it is paid back. Borrowing raises it. */
export function loanEffect(all: Loan[], before?: Date) {
  const counts = (date: Date) => !before || date < before;
  return all.reduce((total, loan) => {
    const sign = loan.direction === 'lent' ? -1 : 1;
    const amount = counts(loan.occurredAt) ? loan.amountCents : 0;
    const paid = loan.payments.reduce((sum, p) => sum + (counts(p.occurredAt) ? p.amountCents : 0), 0);
    return total + sign * (amount - paid);
  }, 0);
}

export type LoanInput = {
  direction: LoanDirection;
  person: string;
  amountCents: number;
  occurredAt: Date;
  dueAt: Date | null;
  note: string | null;
};

export function saveLoan(id: number | null, input: LoanInput) {
  if (id === null) db.insert(loans).values(input).run();
  else db.update(loans).set(input).where(eq(loans.id, id)).run();
}

export const deleteLoan = (id: number) => void db.delete(loans).where(eq(loans.id, id)).run();

export const addLoanPayment = (loanId: number, amountCents: number, occurredAt: Date) =>
  void db.insert(loanPayments).values({ loanId, amountCents, occurredAt }).run();

export const deleteLoanPayment = (id: number) =>
  void db.delete(loanPayments).where(eq(loanPayments.id, id)).run();
