# Menu Import Report — Bonanza Restaurant

- **Source file:** `data/Item NAme.txt`
- **Generated:** 2026-08-28T18:14:45.456Z
- **Currency:** AED

> This report is generated from the source file only. Nothing in the source is auto-corrected: spellings, item numbers, Bengali names and prices are imported exactly as printed. Anything questionable is listed below for a human to decide on.

## 1. Summary

| Metric | Value |
| --- | --- |
| Total lines read | 265 |
| Total categories | 8 |
| Total sections | 27 |
| Total items imported | 199 |
| Items flagged for review | 0 |
| Item number range | 1 – 238 |
| Errors | 0 |
| Warnings | 1 |

## 2. Categories

| # | Category | Slug | Source tab heading(s) | Sections | Items |
| --- | --- | --- | --- | --- | --- |
| 1 | Snacks | snacks | Snacks | 0 | 20 |
| 2 | Biryani | biryani | Biryani | 3 | 15 |
| 3 | Bengali | bengali | Bengali | 4 | 37 |
| 4 | Asian | asian | Asian | 5 | 31 |
| 5 | African | african | African | 0 | 25 |
| 6 | Thai & Chinese | thai-chinese | Thai & Chinese + THAI/CHINESE2 | 9 | 35 |
| 7 | Naan, Parata, Rice | naan-parata-rice | NAAN,PARATA, RICE | 3 | 14 |
| 8 | Juice and Drinks | juice-drinks | Juice and Drinks | 3 | 22 |

## 3. Sections

| Category | Section (displayed) | Source heading | Items |
| --- | --- | --- | --- |
| asian | Chicken | _(implicit)_ | 8 |
| asian | Beef Curry | BEEF CURRY | 5 |
| asian | Mutton Curry | MUTTON CURRY | 4 |
| asian | Vegetable | VEGETABLE | 9 |
| asian | Dal | DAL | 5 |
| bengali | Bangla Combo | BANGLA COMBO | 8 |
| bengali | Bangla Special | BANGLA SPECIAL | 2 |
| bengali | Bengali Curry / Fish Items | CHICKEN CURRY | 17 |
| bengali | Bhorta | BHORTA | 10 |
| biryani | Biryani | _(implicit)_ | 8 |
| biryani | Pulao | PULAO | 4 |
| biryani | Khichuri | KHICHURI | 3 |
| juice-drinks | Milk Shakes | MILK SHAKES | 6 |
| juice-drinks | Fresh Juices | FRESH JUICES | 12 |
| juice-drinks | Mojito | MOJITO | 4 |
| naan-parata-rice | Rice, Parata & Naan | _(implicit)_ | 9 |
| naan-parata-rice | Sweets | SWEETS | 2 |
| naan-parata-rice | Lassi | LASSI | 3 |
| thai-chinese | Soup | SOUP | 8 |
| thai-chinese | Continental Platter | CONTINENTAL PLATTER | 4 |
| thai-chinese | Pasta | PASTA | 2 |
| thai-chinese | Chow Mein | CHOW MEIN | 3 |
| thai-chinese | Fried Rice | FRIED RICE | 6 |
| thai-chinese | Chicken | CHICKEN | 4 |
| thai-chinese | Beef | BEEF | 3 |
| thai-chinese | Prawn | PRAWN | 3 |
| thai-chinese | Others | OTHERS | 2 |

_45 item(s) sit directly under their category with no section (Snacks and African have no printed sub-headings)._

## 4. Missing item numbers

The source file skips **39** number(s) inside the range 1–238:

```
44, 91, 131-149, 199-210, 229-234
```

**No renumbering was performed.** These are simply numbers that do not appear on the printed menu. If any of them are real dishes that were left out of the file, add them from `/admin/menu`.

## 5. Duplicate item numbers

_No duplicate item numbers._

### 5b. Repeated item names (different item numbers)

These are **not** errors — the printed menu lists them twice. Both were imported.

- The name "chinese vegetable" is used by item numbers 95, 183. Both were imported as printed.

## 6. Missing prices

_Every imported item has a price._

## 7. Suspicious price formats (manual review required)

_No line contained more than one price._ Every `/` found in the file is inside a food name (for example `Chicken Shawarma Regula/Spice`, `Beef Masala/Bhuna`, `Chicken Fry Half/Full`) and was treated as part of the name, never as two prices.

## 8. Unrecognized lines

_Every non-empty line was classified as a category, a section or an item._

## 9. Possible formatting errors and interpretation notes

- **Line 26** — Biryani: Items 21-28 appear before the first printed section heading ("PULAO"). They are grouped into an implicit "Biryani" section.
- **Line 63** — Section heading "CHICKEN CURRY" is displayed as "Bengali Curry / Fish Items" (source heading preserved on the record).
- **Line 97** — Asian: Items 74-81 appear before the first printed section heading ("BEEF CURRY"). They are grouped into an implicit "Chicken" section.
- **Line 194** — Source tab "THAI/CHINESE2" was merged into the single website category "Thai & Chinese".
- **Line 221** — Naan, Parata, Rice: Items 185-193 (rice, parata and naan) appear in one unlabelled block before "SWEETS". They are grouped into a single implicit "Rice, Parata & Naan" section. Split them in /admin/menu if you want Rice / Parata / Naan as three separate sections.

Separator characters found in the source and treated as "name / price" dividers:

```
-    hyphen            e.g. "1. Chicken Burger - 12"
–    en dash           e.g. "16. French Fry – 9"
—    em dash           e.g. "106. Fufu With Egussi Soup—17"
..   double dot        e.g. "107. Fufu with Okro Soup..17"
--   double hyphen     e.g. "108. Fufu With Stew--17"
(none) bare number     e.g. "18. Chicken Fry Half/Full 19"
trailing "AED"         e.g. "152. Vegetable Clear Soup 26 AED"
leading  "AED"         e.g. "47. Deshi Chicken Vuna — দেশি মুরগির ভুনা — AED 18"
```

## 10. Full imported item list

| # | Name | Bengali | Price (AED) | Category | Section | Review |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Chicken Burger |  | 12.00 | snacks |  |  |
| 2 | Beef Burger |  | 18.00 | snacks |  |  |
| 3 | Zinger Chicken Burger |  | 12.00 | snacks |  |  |
| 4 | Chicken Paratha Roll |  | 6.00 | snacks |  |  |
| 5 | Chicken Kabab Paratha Roll |  | 12.00 | snacks |  |  |
| 6 | Egg Paratha Roll |  | 5.00 | snacks |  |  |
| 7 | Chicken Shawarma Regula/Spice |  | 6.00 | snacks |  |  |
| 8 | Chicken Shawarma Big |  | 10.00 | snacks |  |  |
| 9 | Plate Shawarma |  | 15.00 | snacks |  |  |
| 10 | Chicken Sandwich with Fries |  | 10.00 | snacks |  |  |
| 11 | Chicken Club Sandwich with Fries |  | 15.00 | snacks |  |  |
| 12 | Zinger Chicken Club Sandwich |  | 14.00 | snacks |  |  |
| 13 | Chicken Toast |  | 6.00 | snacks |  |  |
| 14 | Egg Toast |  | 4.00 | snacks |  |  |
| 15 | Smash Burger |  | 23.00 | snacks |  |  |
| 16 | French Fry |  | 9.00 | snacks |  |  |
| 17 | Chicken Broast 2pcs |  | 13.00 | snacks |  |  |
| 18 | Chicken Fry Half/Full |  | 19.00 | snacks |  |  |
| 19 | Chicken Lolipops 8pcs |  | 16.00 | snacks |  |  |
| 20 | Peri Peri Chicken Wings BBQ 8pcs |  | 16.00 | snacks |  |  |
| 21 | Hyderabadi Chicken Biriyani |  | 17.00 | biryani | biryani |  |
| 22 | Chicken Tikka Biriyani |  | 18.00 | biryani | biryani |  |
| 23 | Chicken Kebab Biriyani |  | 18.00 | biryani | biryani |  |
| 24 | Beef Biriyani |  | 18.00 | biryani | biryani |  |
| 25 | Hyderabadi Mutton Biriyani |  | 23.00 | biryani | biryani |  |
| 26 | Fish Biriyani |  | 20.00 | biryani | biryani |  |
| 27 | Prawn Biriyani |  | 19.00 | biryani | biryani |  |
| 28 | Vegetable Biriyani |  | 15.00 | biryani | biryani |  |
| 29 | Chicken Pulao |  | 18.00 | biryani | pulao |  |
| 30 | Mutton Pulao |  | 22.00 | biryani | pulao |  |
| 31 | Beef Pulao |  | 19.00 | biryani | pulao |  |
| 32 | Beef Tehari |  | 18.00 | biryani | pulao |  |
| 33 | Chicken Bhuna Khichuri |  | 17.00 | biryani | khichuri |  |
| 34 | Beef Bhuna Khichuri |  | 19.00 | biryani | khichuri |  |
| 35 | Mutton Bhuna Khichuri |  | 23.00 | biryani | khichuri |  |
| 36 | Chicken Masala, Dal, Plain Rice |  | 15.00 | bengali | bangla-combo |  |
| 37 | Beef Masala, Dal, Plain Rice |  | 17.00 | bengali | bangla-combo |  |
| 38 | Beef Kala Bhuna, Dal, Plain Rice |  | 19.00 | bengali | bangla-combo |  |
| 39 | Mutton Masala, Dal, Plain Rice |  | 19.00 | bengali | bangla-combo |  |
| 40 | Pomfret Fry, Dal, Plain Rice |  | 28.00 | bengali | bangla-combo |  |
| 41 | Plain Rice, Vegetable, Dal |  | 12.00 | bengali | bangla-combo |  |
| 42 | Rohu Fish, Dal, Plain Rice |  | 15.00 | bengali | bangla-combo |  |
| 43 | Lau Chingri, Dal, Plain Rice |  | 14.00 | bengali | bangla-combo |  |
| 45 | Beef Mejbani Regular (Rice, Mejbani Beef, Dal Kadu, 2 type Vorta) |  | 21.00 | bengali | bangla-special |  |
| 46 | Beef Mejbani Special (Rice, Mejbani Beef, Dal Kadu, 2 type Vorta, Nola) |  | 29.00 | bengali | bangla-special |  |
| 47 | Deshi Chicken Vuna | দেশি মুরগির ভুনা | 18.00 | bengali | bengali-curry-fish-items |  |
| 48 | Duck Bhuna | হাঁসের ভুনা | 21.00 | bengali | bengali-curry-fish-items |  |
| 49 | Golda Chingri | গলদা চিংড়ি | 27.00 | bengali | bengali-curry-fish-items |  |
| 50 | Rue Fish | রুই মাছ | 13.00 | bengali | bengali-curry-fish-items |  |
| 51 | Koral Fish | কোরাল মাছ | 16.00 | bengali | bengali-curry-fish-items |  |
| 52 | Small Fish | ছোট মাছের তরকারি | 13.00 | bengali | bengali-curry-fish-items |  |
| 53 | Palok With Prawn | পালং শাক চিংড়ি | 10.00 | bengali | bengali-curry-fish-items |  |
| 54 | Lau Chingri | লাউ চিংড়ি | 12.00 | bengali | bengali-curry-fish-items |  |
| 55 | Kola Chingri | কলা চিংড়ি | 13.00 | bengali | bengali-curry-fish-items |  |
| 56 | Loitta Fish Fry | লইট্টা মাছ ভাজা | 13.00 | bengali | bengali-curry-fish-items |  |
| 57 | Loitta Shutki Bhuna | লইট্টা শুঁটকি ভুনা | 15.00 | bengali | bengali-curry-fish-items |  |
| 58 | Hilsha Fish Fry | ইলিশ মাছ ভাজা | 24.00 | bengali | bengali-curry-fish-items |  |
| 59 | Sorisha Hilsha | সরিষা ইলিশ | 27.00 | bengali | bengali-curry-fish-items |  |
| 60 | Hilsha Egg | ইলিশ মাছের ডিম | 25.00 | bengali | bengali-curry-fish-items |  |
| 61 | Prawn Masala 6 Pcs | চিংড়ি ভুনা (৬ পিস) | 19.00 | bengali | bengali-curry-fish-items |  |
| 62 | Pomfret Fry | রূপচাঁদা ভাজা | 23.00 | bengali | bengali-curry-fish-items |  |
| 63 | Pomfret Masala | রূপচাঁদা ভুনা | 26.00 | bengali | bengali-curry-fish-items |  |
| 64 | Alu Bhorta | আলু ভর্তা | 3.00 | bengali | bhorta |  |
| 65 | Tomato Bhorta | টমেটো ভর্তা | 3.00 | bengali | bhorta |  |
| 66 | Begun Bhorta | বেগুন ভর্তা | 4.00 | bengali | bhorta |  |
| 67 | Sim Bhorta | শিম ভর্তা | 4.00 | bengali | bhorta |  |
| 68 | Egg Bhorta | ডিম ভর্তা | 4.00 | bengali | bhorta |  |
| 69 | Shutki Bhorta | শুঁটকি ভর্তা | 5.00 | bengali | bhorta |  |
| 70 | Crab Masala | কাঁকড়া মাসালা | 20.00 | bengali | bhorta |  |
| 71 | Mix Bhorta | মিক্স ভর্তা | 15.00 | bengali | bhorta |  |
| 72 | Hilsha Bhorta | ইলিশ মাছ ভর্তা | 15.00 | bengali | bhorta |  |
| 73 | Fish Bhorta | মাছের ভর্তা | 8.00 | bengali | bhorta |  |
| 74 | Chicken Masala |  | 15.00 | asian | chicken |  |
| 75 | Chicken Keema |  | 15.00 | asian | chicken |  |
| 76 | Chicken Achari |  | 18.00 | asian | chicken |  |
| 77 | Butter Chicken |  | 20.00 | asian | chicken |  |
| 78 | Chicken Karai |  | 14.00 | asian | chicken |  |
| 79 | Chicken Kabab Masala |  | 18.00 | asian | chicken |  |
| 80 | Egg Curry |  | 7.00 | asian | chicken |  |
| 81 | Chicken Roast |  | 12.00 | asian | chicken |  |
| 82 | Beef Masala/Bhuna |  | 17.00 | asian | beef-curry |  |
| 83 | Beef Kala Bhuna |  | 20.00 | asian | beef-curry |  |
| 84 | Beef Achari |  | 19.00 | asian | beef-curry |  |
| 85 | Beef Potato Masala |  | 19.00 | asian | beef-curry |  |
| 86 | Beef Nali |  | 15.00 | asian | beef-curry |  |
| 87 | Mutton Masala |  | 18.00 | asian | mutton-curry |  |
| 88 | Mutton Keema |  | 20.00 | asian | mutton-curry |  |
| 89 | Mutton Karai |  | 21.00 | asian | mutton-curry |  |
| 90 | Mutton Achari |  | 20.00 | asian | mutton-curry |  |
| 92 | Mixed Vegetable |  | 10.00 | asian | vegetable |  |
| 93 | Bhindi Masala |  | 10.00 | asian | vegetable |  |
| 94 | Bhindi Fry |  | 13.00 | asian | vegetable |  |
| 95 | Chinese Vegetable |  | 19.00 | asian | vegetable |  |
| 96 | Begun Vaji 2Pcs |  | 5.00 | asian | vegetable |  |
| 97 | Tit Korola |  | 8.00 | asian | vegetable |  |
| 98 | Alu Dum |  | 10.00 | asian | vegetable |  |
| 99 | Alu Palok |  | 13.00 | asian | vegetable |  |
| 100 | Alo, Matar Gobhi |  | 13.00 | asian | vegetable |  |
| 101 | Plain Dal |  | 4.00 | asian | dal |  |
| 102 | Chana Dal Masala |  | 12.00 | asian | dal |  |
| 103 | Special Dal Tadka |  | 12.00 | asian | dal |  |
| 104 | Dal Makhni |  | 17.00 | asian | dal |  |
| 105 | Chana Butter Fry |  | 13.00 | asian | dal |  |
| 106 | Fufu With Egussi Soup |  | 17.00 | african |  |  |
| 107 | Fufu with Okro Soup |  | 17.00 | african |  |  |
| 108 | Fufu With Stew |  | 17.00 | african |  |  |
| 109 | Rice With Chicken & Plantain |  | 21.00 | african |  |  |
| 110 | Rice With Stew |  | 17.00 | african |  |  |
| 111 | Rice with Egussi Soup |  | 20.00 | african |  |  |
| 112 | Matooke with Beef Soup |  | 25.00 | african |  |  |
| 113 | Plantain, Chips & 2pcs Chicken |  | 21.00 | african |  |  |
| 114 | Telapia Fish Fry With Chips |  | 31.00 | african |  |  |
| 115 | Samolina with Egussi |  | 22.00 | african |  |  |
| 116 | Samolina with Okro Soup |  | 22.00 | african |  |  |
| 117 | Beans with Rice |  | 20.00 | african |  |  |
| 118 | Half Chicken with Plantain |  | 25.00 | african |  |  |
| 119 | Posho with Chicken Soup |  | 25.00 | african |  |  |
| 120 | Posho with Beef |  | 25.00 | african |  |  |
| 121 | Beans with Plantain |  | 25.00 | african |  |  |
| 122 | Jollof Rice with Chicken |  | 22.00 | african |  |  |
| 123 | Indomiw With Tomato Sauce Chicken , Bread |  | 20.00 | african |  |  |
| 124 | Indomiw With Tomato Sauce Beef , Bread |  | 25.00 | african |  |  |
| 125 | Indomiw With Tomato Sauce |  | 15.00 | african |  |  |
| 126 | Fufu |  | 7.00 | african |  |  |
| 127 | Plantain |  | 8.00 | african |  |  |
| 128 | Egussi Soup |  | 13.00 | african |  |  |
| 129 | Okro Soup |  | 13.00 | african |  |  |
| 130 | African Vegetable Soup |  | 17.00 | african |  |  |
| 150 | Creamy Base Soup with Mushroom |  | 26.00 | thai-chinese | soup |  |
| 151 | Creamy Base Soup with Chicken |  | 29.00 | thai-chinese | soup |  |
| 152 | Vegetable Clear Soup |  | 26.00 | thai-chinese | soup |  |
| 153 | Chicken Corn Soup |  | 27.00 | thai-chinese | soup |  |
| 154 | Thai Soup Thick |  | 33.00 | thai-chinese | soup |  |
| 155 | Thai Soup Clear |  | 31.00 | thai-chinese | soup |  |
| 156 | Tom Yum Chicken Soup |  | 28.00 | thai-chinese | soup |  |
| 157 | Tom Yum Seafood Soup |  | 38.00 | thai-chinese | soup |  |
| 158 | Chicken Peri Peri with Fried Rice and Sauteed Vegetables |  | 23.00 | thai-chinese | continental-platter |  |
| 159 | Chicken Steak with Fried Rice and Sauteed Vegetables |  | 22.00 | thai-chinese | continental-platter |  |
| 160 | Chicken Garlic Mushroom with Fried Rice and Sauteed Vegetables |  | 23.00 | thai-chinese | continental-platter |  |
| 161 | Chicken Grilled Salad |  | 18.00 | thai-chinese | continental-platter |  |
| 162 | Chicken Pasta with White Sauce |  | 23.00 | thai-chinese | pasta |  |
| 163 | Chicken Pasta with Red Sauce |  | 22.00 | thai-chinese | pasta |  |
| 164 | Chicken Chow Mein |  | 20.00 | thai-chinese | chow-mein |  |
| 165 | Beef Chow Mein |  | 23.00 | thai-chinese | chow-mein |  |
| 166 | Vegetable Chow Mein |  | 16.00 | thai-chinese | chow-mein |  |
| 167 | Vegetable Fried Rice |  | 27.00 | thai-chinese | fried-rice |  |
| 168 | Chicken Fried Rice |  | 29.00 | thai-chinese | fried-rice |  |
| 169 | Beef Fried Rice |  | 33.00 | thai-chinese | fried-rice |  |
| 170 | Mix Fried Rice |  | 35.00 | thai-chinese | fried-rice |  |
| 171 | Prawn Fried Rice |  | 36.00 | thai-chinese | fried-rice |  |
| 172 | Schezwan Fried Rice |  | 36.00 | thai-chinese | fried-rice |  |
| 173 | Chilli Chicken |  | 22.00 | thai-chinese | chicken |  |
| 174 | Chicken Manchurian |  | 23.00 | thai-chinese | chicken |  |
| 175 | Chicken Sizzling |  | 25.00 | thai-chinese | chicken |  |
| 176 | Sweet & Sour Chicken |  | 22.00 | thai-chinese | chicken |  |
| 177 | Beef Chilli Onion |  | 25.00 | thai-chinese | beef |  |
| 178 | Beef Sizzling |  | 30.00 | thai-chinese | beef |  |
| 179 | Beef Chilli Dry |  | 27.00 | thai-chinese | beef |  |
| 180 | Prawn Manchurian |  | 26.00 | thai-chinese | prawn |  |
| 181 | Prawn Chilli |  | 25.00 | thai-chinese | prawn |  |
| 182 | Prawn Sizzling |  | 28.00 | thai-chinese | prawn |  |
| 183 | Chinese Vegetable |  | 19.00 | thai-chinese | others |  |
| 184 | Cashew Nut Salad |  | 23.00 | thai-chinese | others |  |
| 185 | Biriyani,Pulao,Khichuri Rice |  | 8.00 | naan-parata-rice | rice-parata-and-naan |  |
| 186 | Plain Rice |  | 5.00 | naan-parata-rice | rice-parata-and-naan |  |
| 187 | Plain Parata |  | 1.50 | naan-parata-rice | rice-parata-and-naan |  |
| 188 | Laccha Parata |  | 2.00 | naan-parata-rice | rice-parata-and-naan |  |
| 189 | Alu Parata |  | 5.00 | naan-parata-rice | rice-parata-and-naan |  |
| 190 | Chicken Keema Parata |  | 7.00 | naan-parata-rice | rice-parata-and-naan |  |
| 191 | Plain Naan |  | 1.50 | naan-parata-rice | rice-parata-and-naan |  |
| 192 | Garlic Naan |  | 3.50 | naan-parata-rice | rice-parata-and-naan |  |
| 193 | Butter Naan |  | 3.00 | naan-parata-rice | rice-parata-and-naan |  |
| 194 | Payesh |  | 3.00 | naan-parata-rice | sweets |  |
| 195 | Sweet Yogurt |  | 3.00 | naan-parata-rice | sweets |  |
| 196 | Sweet Lassi |  | 10.00 | naan-parata-rice | lassi |  |
| 197 | Salt Lassi |  | 10.00 | naan-parata-rice | lassi |  |
| 198 | Mint Lassi |  | 10.00 | naan-parata-rice | lassi |  |
| 211 | Mango Milk Shake |  | 15.00 | juice-drinks | milk-shakes |  |
| 212 | Avocado Milk Shake |  | 15.00 | juice-drinks | milk-shakes |  |
| 213 | Banana Milk Shake |  | 15.00 | juice-drinks | milk-shakes |  |
| 214 | Strawberry Milk Shake |  | 15.00 | juice-drinks | milk-shakes |  |
| 215 | Chocolate Milk Shake |  | 15.00 | juice-drinks | milk-shakes |  |
| 216 | Oreo Milk Shake |  | 15.00 | juice-drinks | milk-shakes |  |
| 217 | Avocado Juice |  | 14.00 | juice-drinks | fresh-juices |  |
| 218 | Mango Juice |  | 14.00 | juice-drinks | fresh-juices |  |
| 219 | Orange Juice |  | 12.00 | juice-drinks | fresh-juices |  |
| 220 | Banana Juice |  | 10.00 | juice-drinks | fresh-juices |  |
| 221 | Pineapple Juice |  | 14.00 | juice-drinks | fresh-juices |  |
| 222 | Cocktail Mix Juice |  | 14.00 | juice-drinks | fresh-juices |  |
| 223 | Avocado Mango Mix Juice |  | 14.00 | juice-drinks | fresh-juices |  |
| 224 | Pineapple Orange Mix Juice |  | 12.00 | juice-drinks | fresh-juices |  |
| 225 | Watermelon Juice |  | 12.00 | juice-drinks | fresh-juices |  |
| 226 | Lemon Juice |  | 10.00 | juice-drinks | fresh-juices |  |
| 227 | Lemon Mint Juice |  | 10.00 | juice-drinks | fresh-juices |  |
| 228 | Green Mango Juice |  | 12.00 | juice-drinks | fresh-juices |  |
| 235 | Lemon Mojito |  | 12.00 | juice-drinks | mojito |  |
| 236 | Strawberry Mojito |  | 12.00 | juice-drinks | mojito |  |
| 237 | Blue Lagoon Mojito |  | 12.00 | juice-drinks | mojito |  |
| 238 | Watermelon Mojito |  | 12.00 | juice-drinks | mojito |  |

---

_Generated by `npm run menu:report`. Re-run it after editing the source file. The seed script (`npm run db:seed`) regenerates this report before it writes anything._
