import { desc, eq } from 'drizzle-orm';

import { fold } from '@/lib/text';

import { db } from './client';
import { loanPayments, loans, type LoanDirection } from './schema';

const withPayments = { payments: { orderBy: [desc(loanPayments.occurredAt)] } };

const withTotals = <T extends { amountCents: number; repayCents: number | null; payments: { amountCents: number }[] }>(
  loan: T
) => {
  const paidCents = loan.payments.reduce((sum, payment) => sum + payment.amountCents, 0);
  // What has to come back: the amount lent, unless more (or less) was agreed.
  const backCents = loan.repayCents ?? loan.amountCents;
  return { ...loan, paidCents, backCents, leftCents: Math.max(0, backCents - paidCents) };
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
  repayCents: number | null;
  occurredAt: Date;
  dueAt: Date | null;
  note: string | null;
};

export function saveLoan(id: number | null, input: LoanInput) {
  if (id === null) db.insert(loans).values(input).run();
  else db.update(loans).set(input).where(eq(loans.id, id)).run();
}

export const deleteLoan = (id: number) => void db.delete(loans).where(eq(loans.id, id)).run();

export type PaymentInput = { amountCents: number; occurredAt: Date; note: string | null };

export const addLoanPayment = (loanId: number, input: PaymentInput) =>
  void db
    .insert(loanPayments)
    .values({ loanId, ...input })
    .run();

export const updateLoanPayment = (id: number, input: PaymentInput) =>
  void db.update(loanPayments).set(input).where(eq(loanPayments.id, id)).run();

export const deleteLoanPayment = (id: number) => void db.delete(loanPayments).where(eq(loanPayments.id, id)).run();

/** "Peter", "peter " and "Péter" are one person. */
export const personKey = (name: string) => fold(name.trim());

/** Totals with one person, from both sides. */
export type Person = {
  key: string;
  /** As written on the newest loan. */
  name: string;
  loans: Loan[];
  lentCents: number;
  gotBackCents: number;
  borrowedCents: number;
  paidBackCents: number;
  /** Positive: they owe you. Negative: you owe them. */
  netCents: number;
  lastAt: Date;
};

export function groupByPerson(all: Loan[]): Person[] {
  const people = new Map<string, Person>();
  // Newest first, so the first loan seen gives the name and the date.
  for (const loan of all) {
    const key = personKey(loan.person);
    let person = people.get(key);
    if (!person) {
      person = {
        key,
        name: loan.person.trim(),
        loans: [],
        lentCents: 0,
        gotBackCents: 0,
        borrowedCents: 0,
        paidBackCents: 0,
        netCents: 0,
        lastAt: loan.occurredAt,
      };
      people.set(key, person);
    }
    person.loans.push(loan);
    if (loan.direction === 'lent') {
      person.lentCents += loan.amountCents;
      person.gotBackCents += loan.paidCents;
      person.netCents += loan.leftCents;
    } else {
      person.borrowedCents += loan.amountCents;
      person.paidBackCents += loan.paidCents;
      person.netCents -= loan.leftCents;
    }
  }
  return [...people.values()];
}

/** Names already used, newest first, for suggestions when typing a name. */
export const personNames = (all: Loan[]) => groupByPerson(all).map((person) => person.name);
