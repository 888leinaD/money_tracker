# Bloceq: product plan

What the app should be and do. Update this file whenever an idea is added or changed.

**How to read it:** plain text is Daniel's idea. Lines marked *Suggestion* are Claude's proposals for details that are still open, and can be changed or dropped.

Status: ✅ built · 🟡 partly built · ⬜ not built

## 1. Principles

- **Private.** Nobody collects or leaks the user's data. This is the main selling point.
- **Local and free.** Data lives on the phone. There is no backend.
- **Organised by category and tag.** This drives filtering, budgets and stats.
- **Modern design.** The first mockup is a starting point, not the target.

## 2. Transactions

| Part | Required | Status |
|---|---|---|
| Amount, expense or income | Yes | ✅ |
| Category (exactly one) | Yes | ✅ |
| Tags (as many as you want) | No | ✅ |
| Name of the place, e.g. "Trattoria Roma" | No | ✅ |
| Date and time | Filled in automatically | ✅ |
| Note | No | ✅ |
| Edit a transaction | | ✅ |
| Delete a transaction | | ✅ |

- The date and time default to the moment the transaction is created.
- The time can be changed under **Advanced options**, a section at the bottom of the form that starts closed.
- When the place is empty, lists show the category name instead.
- Tapping a transaction opens the same form for editing, with Delete at the bottom.
- Advanced options also holds a free-text note.

**Items: one transaction, several categories** (✅ by hand, and from Slovak receipts)

One shop visit is one transaction, but the things in it can belong to different categories.

> Friday, shop with a friend, €24.80 · beer → Alcohol, chips → Food, water → Food

- A transaction can be split into items. Each has a name, an amount and its own category.
- Whatever the items don't cover stays in the transaction's own category.
- Analysis and category budgets count each item in its own category. Tags and the place belong to the whole transaction.
- A Slovak eKasa receipt fills in its items by itself (v0.15). They start in the transaction's category until one is picked.

**Recurring** (✅)

- A new transaction can repeat weekly, monthly or yearly (Advanced options → Repeat). Each one is added on its date.
- A monthly repeat on the 31st lands on the last day of shorter months.
- The Recurring page in the side menu changes the amount of future ones, or stops the repeat. Past ones stay.

**Opening the form** (✅): the keyboard stays closed until the amount is tapped.

**Favourites** (✅)

- The add form has a **Favourites** button that opens a screen of saved favourites. Tapping one fills in the form; anything can still be changed before saving.
- **Save as favourite** in the form saves the category, amount, place, note and tags. A favourite without an amount leaves it to type in.

**Receipt photos** (✅, read since v0.15)

- A round camera button sits above the bottom bar, on the right. It takes a photo, saves it on the phone in an album named **Bloceq**, and opens a new transaction with the photo attached.
- The database keeps the photo's gallery id and its address. Removing the photo from a transaction keeps it in the gallery.
- A transaction's form shows its photo; tapping it opens it full screen. Older transactions can get one with Take a photo.
- If the gallery can't be used (no permission, or Expo Go on Android), the photo is kept in the app's own storage instead.
- Since v0.15 the camera button opens the phone's document scanner (Google's on Android), which crops and straightens the receipt. Phones without it get the plain camera.

**Reading receipts** (✅ v0.15)

- The new transaction opens at once and says "Reading the receipt…". What is found fills in only the fields still empty: amount, place, date and time, items. The category is the one used most at that shop before, if any.
- First the QR code. A Slovak **eKasa** receipt code is looked up at the Financial Administration (Finančná správa): shop, total, date and every item, discounts taken off the right item. Only the receipt code is sent, never the photo. Bloceq asks the first time; the answer can be changed in Profile (Look up Slovak receipts).
- Receipts printed while the register was offline carry the total and time in the code itself; no lookup needed.
- Otherwise ML Kit reads the text on the phone and Bloceq picks out the total (the "to pay" line, not subtotals), date and shop. Works for receipts in all five languages. The printed eKasa id is also found in the text, so a QR code that couldn't be read still gets looked up.
- A note at the top says where the data came from, and asks to check the amount when it was read from a photo.
- Other countries: Czechia and Poland have no public receipt lookup. German receipts may carry a TSE code with the total and time, but no items or shop; reading it is a possible later addition.

## 3. Categories

**In the transaction form** (✅)

- Show only some categories, not all of them.
- A **New** button at the end of the row creates a new category. Show all has one too.
- A **Show all** button opens another layer with every category and a search bar.

```
Category                         Show all >
[Groceries] [Eating out] [Transport] [Home] [+]
```

- *Suggestion:* put "Show all" on the right of the "Category" heading. It opens a sheet that slides up from the bottom.
- *Suggestion:* the short list shows the most used categories, about 5. A category picked from "Show all" appears in the short list, so the choice stays visible.
- *Suggestion:* if a search finds nothing, offer "Create 'coffee'" right there.
- *Suggestion:* a new category needs a name, an icon and a colour. Categories are edited on their own page in the side menu.
- Deleting a category moves its transactions to "Other". "Other" itself cannot be deleted.

## 4. Tags

✅ Built.

A category says **what** the money went on. Tags say anything else about it: who with, which trip, what occasion. One transaction can have several tags.

> Dinner, €54.50 · category **Eating out** · tags **#with-friends** **#vacation**

Tags are used for filtering, for stats, and for budgets (next section).

- Tags have their own page in the side menu.
- Like categories: a New button in the form and in Show all.
- *Suggestion:* that page is where tags are renamed, merged and deleted.

## 5. Budgets

✅ Built.

A budget is **a saved filter with a limit**: chosen categories and tags, over a chosen period.

**Two kinds**

- **The default budget.** There is exactly one. It is monthly and counts all spending.
- **Other budgets.** There can be many. Each needs at least one category or tag, because a budget with neither would be the same as the default one.

| Setting | Default budget | Other budgets |
|---|---|---|
| Limit | An amount | An amount |
| What it counts | Everything | Categories, tags, or a combination. At least one |
| Time window | Month | Week, month, year or custom dates |
| Name and description | Fixed | Name needed, description optional |

**Examples**

| Budget | Counts | Window |
|---|---|---|
| Monthly budget (default) | Everything | Month |
| Eating out | Category: Eating out | Week |
| Out with friends | Tag: #with-friends | Month |
| Summer trip | Tags: #vacation, #flights | Month |

**One transaction can count in several budgets.** The €54.50 dinner above counts in all four: the default counts everything, the category matches the second, and its tags match the other two. Budgets are never added together, so nothing is counted twice.

**Budget screen** (✅)

Tapping a budget opens its own screen:

```
<  Out with friends          [graph] [edit]

€72.50 of €150.00
[==========------------]  resets in 17 days

#with-friends · This month

Trattoria Roma                      -€54.50
Lumen Cinema                        -€18.00
```

- On top is the budget slider, showing how much is used.
- Under it are the transactions that count in this budget, so the budget works as a category and tag filter.
- An edit button changes the budget.
- A graph button opens Analysis with the same categories and tags already selected (see section 8).
- *Suggestion:* tapping a transaction here opens it for editing.
- *Suggestion:* the default budget has the same screen. Its limit can be edited, but it cannot be given categories or tags.

**Rules** (built this way, easy to change)

- *Suggestion:* with several tags, a transaction counts if it has **any** of them. A switch can change that to **all** of them.
- *Suggestion:* with several categories, a transaction counts if it is in any of them, since it only ever has one.
- *Suggestion:* when a budget has both categories and tags, both must match. "Eating out" plus #with-friends means only restaurant spending with friends.
- *Suggestion:* a budget starts again at the beginning of each week or month, and unused money does not carry over.
- *Suggestion:* also offer a year and a custom date range, which suits a trip.

## 6. Lending

✅ Track money lent to someone and money borrowed from someone. It lives in the side menu, not in the bottom tab bar.

- *Suggestion:* each entry has a person, an amount, a date, an optional due date and note, and a status of open or paid back. Paying back in parts is possible.
- Lending money out lowers the total balance until it is paid back.
- *Suggestion:* borrowing works the other way and raises the balance until you pay it back.
- *Suggestion:* neither counts as spending or income, so budgets and stats stay correct.

## 7. Navigation

- ✅ **Bottom bar:** floating, with Home, Analysis, +, Budgets and Profile.
- ✅ **Side menu:** slides out from the left and holds everything that does not belong in the bottom bar. It contains Transactions, Lending, Goals, Recurring, Categories, Tags, Import and export, and Settings.
- Opens with the menu button, or by swiping right on Home. Swiping left closes it.
- ✅ Swiping left and right moves between the bottom bar's tabs.

**Goals** (✅, in the side menu)

- A goal has a name, an amount to reach and an optional date, like "Vacation: €1,000 by June".
- Money is added to it or taken out of it, and the goal shows its progress and history.
- Goals don't change the balance, because the app has no accounts yet.

**Import and export** (✅, in the side menu)

- Export saves every transaction as a CSV file (Date, Type, Amount, Category, Place, Note, Tags, Items), opened in Excel or Google Sheets, and shared wherever the user chooses.
- Import reads such a file. Transactions already in the app are skipped, and missing categories are created. Only Date, Amount and Category are required.
- This is not the server backup, which Daniel wants as the last thing.

**Work hours** (✅ v0.10, turned on in Settings; idea from a friend of Daniel's)

- Off until turned on in Settings. Then it shows in the side menu, and a clock card on Home shows whether you're at work, with one Clock in / Clock out button.
- **Two ways to track:** *Clock in and out* by hand, or *Automatic*, which fills in the usual hours on each workday once it starts. Automatic never fills in the past by itself, and a deleted day doesn't come back.
- **Usual hours:** workdays, start, end and unpaid break. An end before the start is a night shift ending the next morning. The break comes off shifts of six hours or more.
- **Reminders** (manual mode): a notification 10 minutes after the usual start if you haven't clocked in, and 15 minutes after the usual end if you're still clocked in. None on days off. Tapping one opens Work hours.
- **Days off:** vacation, sick day, public holiday, or another day off. They don't count against the usual hours. Vacation days per year are set in the work settings, and the screen shows how many are left.
- **Stats per month:** hours worked, overtime or hours short against the usual hours so far, days worked, average day, usual start and end times, and what the hours earned if an hourly pay is set. A bar per day, and a comparison with last month (up to the same day).
- **Every day can be edited:** tap a day to change its hours, add hours, or mark it as a day off. Each month exports as a CSV, for example for an employer.
- *Idea for later:* **invoices** for income. A Create invoice button opens a form, and the app makes the invoice. Daniel's idea, not started.

## 8. Filtering and stats

✅ Because every transaction has a category and tags, the user can filter well and get great stats.

- A full list of transactions.
- Filter by category, tags, dates and place.

**Analysis** (✅)

- Works like budgets, with a combination of categories and tags, but shows more stats and graphs.
- The graph button on a budget screen opens Analysis with that budget's categories and tags filled in.
- *Suggestion:* it receives the budget's time window and limit too, so a graph can show spending against the limit.
- *Suggestion:* once there, the filter can be changed freely without changing the budget.
- ✅ Each breakdown (category, tag, place) shows its top 3 and Show more. Tapping its title or Show more opens a full screen; By category's screen has the pie chart on top, with the categories under it. Tags get no pie, because one transaction can have several tags.
- ✅ **Compared with last month** (or week, year): each category now and before, with the change. More spending shows red, less shows green. While a period is still running, it is compared with the same part of the one before.
- *Suggestion:* first graphs: spending over time, split by category, split by tag, top places, and comparison with the previous period.

**One shared filter.** *Suggestion:* budgets, Analysis and the transaction list all use the same filter (categories, tags, dates) in the code. That makes passing a filter from a budget to Analysis simple, and the numbers always agree.

## 9. Currency

✅ Euro is the default. Settings can change the currency (EUR, USD, GBP, CHF, CZK, PLN, HUF, RON, SEK, NOK, DKK). This changes only how amounts are shown: nothing is converted, and one currency is used for everything.

## 10. Later

- **Receipt scanning:** ✅ v0.15, see Reading receipts. Later: an item → category memory, and the German TSE code.
- **AI features:** possible, but they would probably not be local, which conflicts with the privacy promise and means uploading many images.
- **Encryption and app lock:** left out for now so the app runs in Expo Go. *Suggestion:* add both before release.
- **Backup on a server:** the last thing to build, as Daniel decided on 2026-12-20. CSV export already exists for now.
- **Remember the place** (typing "Lidl" fills in its usual category): maybe later, Daniel isn't sure yet. Receipts already do this since v0.15; typing a place does not.
- **Ideas from the earlier demo app:** Daniel will add these as he remembers them.

## 11. Suggested build order

1. ✅ **Transactions:** place, time under Advanced options, edit and delete.
2. ✅ **Category picker:** short list, +, Show all with search.
3. ✅ **Budgets:** the shared filter, many budgets, the budget screen and editing.
4. ✅ **Full transaction list** with filters.
5. ✅ **Analysis,** including the graph button on budget screens.
6. ✅ **Side menu:** Categories, Tags and Lending.

*Suggestion*, what to build next:

7. ✅ **Recurring transactions.**
8. ✅ **Items** in a transaction, swiping between tabs, Analysis with pie chart.
9. ✅ **Backup and restore:** one JSON file with all data and settings, saved and restored from Backup and export (v0.12). Receipt photos stay in the gallery.
10. ✅ **App lock** with fingerprint, face or the phone PIN, switched on in Settings (v0.12). Asks at launch and after more than a minute away. Database encryption is still to do.
11. ✅ **Version 0.9:** favourites, goals, currency, month comparison, pie chart on Analysis, CSV import and export, receipt photos, and an Android app file (APK) to install.
12. ✅ **Receipt scanning** (v0.15): eKasa QR lookup first, then ML Kit text recognition on the phone. Needs our own build; in Expo Go only the QR code is read.
13. ✅ **Version 0.10:** work hours, sliding tabs, version number in Settings, filled camera button.
14. ✅ **Languages:** English, Slovak, Czech, German and Polish, chosen in Settings (or the phone's language). Default categories are named in the language of a new install. "Made by Dafob" under the version.
15. ✅ **Version 0.13:** + buttons in Recurring and Tags; Recurring shows a monthly pie and list; a screen per tag with a pie, transactions and edit; loans get notes on payments, Mark as paid back, a reminder on the due day, search by name and a screen per person with totals and history; Bloceq's own date and time pickers.
16. ✅ **Version 0.14:** tabs and the side menu follow the finger while swiping; loans can have a different amount to get back (e.g. 110 for 100) under Other options; a screen per category with a pie by place, transactions and edit.
17. ✅ **Version 0.15:** reading receipts, see item 12 and Reading receipts.
18. **Version 1.0** on Daniel's website, once it works well.
19. **Backup on a server**, last.

## 12. Open questions

1. Several tags in one budget: **any** of them or **all** of them? Until decided: any, with a switch for all.
2. Does a week start on Monday? Until decided: yes.
3. What else belongs in the side menu?
