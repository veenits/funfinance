# Item 21 visual treatment

Shipped on branch `item-21-future-day-amounts`. The parent includes item 12 (`52135c2`), which was already live when this was built. The calendar change itself is only `month.ts`, `CalendarGrid.tsx`, and one legend string.

## What a future day does

It shows the same day value as an elapsed day: daily allowance minus that day's spend. With no spend, that is Earned / day (`+$12,903.23` for $400,000 over 31 days). It does not show the rest-of-month rate.

The day does not open. The button stays disabled, so Add on this day is not offered and the day is not a tab stop. A zero value still shows `$0.00` (`$0` under 400px).

## Colour, border, type

- Frame: the existing dashed stone border and stone-50 fill (`border-dashed border-stone-200 bg-stone-50`). Unchanged from the empty upcoming cell.
- Day number: stone-600, same as before.
- Amount, positive: emerald-800 (`#065f46`) on stone-50 (`#fafaf9`). Contrast 7.36:1.
- Amount, negative: rose-800 (`#9f1239`) on stone-50. Contrast 7.68:1. The minus sign is also there.
- Amount, zero: stone-700 (`#44403c`) on stone-50. Contrast 9.84:1.
- `disabled:opacity-100` so the figure stays at full strength.
- Legend adds "Still ahead" next to a dashed swatch.

Elapsed days are unchanged: solid emerald, rose, or stone fill, and they still open.
