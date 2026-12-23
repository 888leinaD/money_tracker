// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_init.sql';
import m0001 from './0001_place_and_note.sql';
import m0002 from './0002_drop_title.sql';
import m0003 from './0003_budgets_and_loans.sql';
import m0004 from './0004_recurring_and_items.sql';
import m0005 from './0005_photos_goals_favorites.sql';
import m0006 from './0006_work_hours.sql';
import m0007 from './0007_loan_payment_note.sql';
import m0008 from './0008_loan_repay_amount.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003,
m0004,
m0005,
m0006,
m0007,
m0008
    }
  }
  