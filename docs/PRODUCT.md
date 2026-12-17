# Money Tracker: product plan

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

## 3. Categories

**In the transaction form** (✅)

- Show only some categories, not all of them.
- A **+** button at the end of the row creates a new category.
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
- A graph button opens Insights with the same categories and tags already selected (see section 8).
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

- ✅ **Bottom bar:** floating, with Home, Insights, +, Budgets and Profile.
- ✅ **Side menu:** slides out from the left and holds everything that does not belong in the bottom bar. It contains Lending, Categories and Tags, and other ideas will follow.
- *Suggestion:* open it with a menu button at the top left of every main screen (built), or by swiping from the left edge (not built).
- *Suggestion:* it could also hold backup and export, and settings.

## 8. Filtering and stats

✅ Because every transaction has a category and tags, the user can filter well and get great stats.

- A full list of transactions.
- Filter by category, tags, dates and place.

**Insights** (✅)

- Works like budgets, with a combination of categories and tags, but shows more stats and graphs.
- The graph button on a budget screen opens Insights with that budget's categories and tags filled in.
- *Suggestion:* it receives the budget's time window and limit too, so a graph can show spending against the limit.
- *Suggestion:* once there, the filter can be changed freely without changing the budget.
- *Suggestion:* first graphs: spending over time, split by category, split by tag, top places, and comparison with the previous period.

**One shared filter.** *Suggestion:* budgets, Insights and the transaction list all use the same filter (categories, tags, dates) in the code. That makes passing a filter from a budget to Insights simple, and the numbers always agree.

## 9. Currency

✅ Euro is the default and the only currency for now.

## 10. Later

- **Receipt scanning:** photograph a shop receipt and fill in the transaction with computer vision. Reading it on the phone is preferred, so images are not sent to servers.
- **AI features:** possible, but they would probably not be local, which conflicts with the privacy promise and means uploading many images.
- **Encryption and app lock:** left out for now so the app runs in Expo Go. *Suggestion:* add both before release.
- **Backup:** *Suggestion:* an export file, because data that lives only on the phone is lost with the phone.
- **Ideas from the earlier demo app:** Daniel will add these as he remembers them.

## 11. Suggested build order

1. ✅ **Transactions:** place, time under Advanced options, edit and delete.
2. ✅ **Category picker:** short list, +, Show all with search.
3. ✅ **Budgets:** the shared filter, many budgets, the budget screen and editing.
4. ✅ **Full transaction list** with filters.
5. ✅ **Insights,** including the graph button on budget screens.
6. ✅ **Side menu:** Categories, Tags and Lending.

*Suggestion*, what to build next:

7. **Backup and restore.** Data lives only on the phone, so losing the phone loses everything.
8. **Recurring transactions** for rent, salary and subscriptions.
9. **App lock** with fingerprint or face.
10. **Receipt scanning** on the phone. It needs a build of our own, because Expo Go does not include text recognition.

## 12. Open questions

1. Several tags in one budget: **any** of them or **all** of them? Until decided: any, with a switch for all.
2. Does a week start on Monday? Until decided: yes.
3. What else belongs in the side menu?
