# 🌿 Poshan — Ayurvedic Nutrition & Supplement Tracker

Plan your daily **nuts, seeds and supplements**, see the **vitamins & minerals** you're getting,
follow **Ayurvedic combining + timing guidance**, and get **intake reminders**.

Runs **100% locally** on your machine — no accounts, no external/paid APIs, works offline.

## Run it

```bash
npm install
npm run dev
```

Then open **http://localhost:5181**.

- API (local Express) runs on `http://localhost:5180`
- Your data is saved in `data/db.json` on your own computer

For a production build:

```bash
npm run build   # builds the web app into dist/
npm start       # serves everything from http://localhost:5180
```

## What it does

- **My Week** — a 7-day board (Mon–Sun) with **Morning** and **Evening** for each day (nuts/seeds in the morning, dried fruit on its own in the evening). Add items, adjust servings, remove with one tap. Each day shows a **potency badge** (🔥 heating / ❄️ cooling / 🌿 light / ⚠️ mixed).
- **How much to take** — every item shows its serving as **grams + a count** (e.g. "6–8 soaked (~15 g)", "2 dates (~16 g)", "1 tbsp (~12 g)"), on the board and in the picker.
- **Auto-fill week** — one tap builds a balanced rotation that keeps **heating and cooling on separate days** (never mixed), places **dry fruit in its own evening sitting** (Ayurveda: don't eat fruit with nuts/seeds), is biased to the current season, anchors each day-group on familiar staples (almonds, cashews, flax…), and repeats key items across the week. "Clear" empties it.
- **Day focus** — click a day to see its **nutrient coverage** (which item gives which vitamin/mineral, and gaps) and **Ayurveda insights**.
- **Ayurveda insights** — warns on **heating 🔥 + cooling ❄️** in one day, **fruit + nuts/seeds** in one sitting, too many heavy nuts at once, **iron + calcium** clashes, soak reminders, and seasonal/dosha balance.
- **Best time + why** — every item suggests its ideal time of day with a reason (nuts in the morning when digestion is strongest; magnesium/pumpkin seeds in the evening for sleep; iron on an empty stomach with vitamin C…).
- **Reminders** — native Windows notifications fired by the local server at the times you set, listing that weekday's items. They appear no matter which tab or app you're in — even with the browser closed — as long as Poshan is running. The app also shows an in-app banner at intake time.
- **Glossary** — plain-language meanings of Vata, Pitta, Kapha, Dosha, Virya, Agni, soaking and tridoshic.
- **Custom supplements** — add your own with the nutrients they contain.

## Note

Educational guidance only. The Ayurvedic notes and reference daily intakes are general and **not
medical advice** — check with a professional for your personal needs.
