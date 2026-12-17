#!/usr/bin/env python3
"""Builds website/menus.js: fast food and quick-service menu items with company and item names.

Sources, newest first. A newer source wins for the same chain.
  2026  github.com/dailyappslab/fast-food-protein-us        fast-food-protein-us.csv (CC BY 4.0)
  2021+ Kaggle "Fast Food Nutrition Menu", copy in github.com/glo1on/fast-food-nutrition-eda (xlsx)
  2018  openintro "fastfood", copy in github.com/hisubhendu18/Fast-Food-Nutrition-Analysis (fastfood.csv)
  2013  NYC Health Department MenuStat, copy in github.com/lwu/MenuStat-data (csv)
The year of each item is kept so the page can say how old a number is. Needs openpyxl.

Usage: build_menus.py <folder holding those four clones> <out menus.js>
"""
import csv, json, re, sys, unicodedata
from collections import Counter
import openpyxl

src, out = sys.argv[1], sys.argv[2]

# Fast food, fast casual, pizza, coffee and dessert chains. Sit-down restaurants are left out.
CHAINS = {"McDonald's": "McDonald's", "Burger King": "Burger King", "Wendy's": "Wendy's", "Taco Bell": "Taco Bell",
  "KFC": "KFC", "Pizza Hut": "Pizza Hut", "Subway": "Subway", "Starbucks": "Starbucks", "Chipotle": "Chipotle",
  "Arby's": "Arby's", "Arbys": "Arby's", "Sonic": "Sonic", "Dairy Queen": "Dairy Queen", "Chick Fil-A": "Chick-fil-A",
  "Chick-Fil-A": "Chick-fil-A", "Mcdonalds": "McDonald's", "Checker's Drive-In/Rallys": "Checkers and Rally's",
  "In-N-Out Burger": "In-N-Out Burger", "Baskin Robbins": "Baskin-Robbins", "Bojangles": "Bojangles",
  "Boston Market": "Boston Market", "Captain D's": "Captain D's", "Carl's Jr.": "Carl's Jr.",
  "Church's Chicken": "Church's Chicken", "Ci Ci's Pizza": "Cicis Pizza", "Culver's": "Culver's", "Del Taco": "Del Taco",
  "Dominos": "Domino's", "Dunkin' Donuts": "Dunkin'", "Einstein Bros": "Einstein Bros. Bagels",
  "El Pollo Loco": "El Pollo Loco", "Five Guys": "Five Guys", "Hardee's": "Hardee's", "Jack in the Box": "Jack in the Box",
  "Jamba Juice": "Jamba Juice", "Jason's Deli": "Jason's Deli", "Jimmy John's": "Jimmy John's", "Krystal": "Krystal",
  "Little Caesars": "Little Caesars", "Long John Silver's": "Long John Silver's", "Panda Express": "Panda Express",
  "Panera Bread": "Panera Bread", "Papa John's": "Papa John's", "Papa Murphy's": "Papa Murphy's", "Popeyes": "Popeyes",
  "Qdoba": "Qdoba", "Quiznos": "Quiznos", "Steak 'N Shake": "Steak 'n Shake", "Tim Hortons": "Tim Hortons",
  "Whataburger": "Whataburger", "White Castle": "White Castle", "Zaxby's": "Zaxby's"}
# kcal, protein, carbs, fat, sugar, fiber, saturated fat, sodium, caffeine
ORDER = ["kcal", "p", "c", "f", "sugar", "fiber", "sat", "na", "caf"]

def clean(text):
    text = str(text or "")
    if "â" in text or "Â" in text:
        try: text = text.encode("cp1252").decode("utf-8")
        except UnicodeError: pass
    text = re.sub(r"[®™©†*]", "", unicodedata.normalize("NFC", text))
    return re.sub(r"\s+", " ", text.replace("\u2019", "'")).strip()[:90]

def num(v):
    if v is None: return None
    s = str(v).strip().replace(",", "")
    if s.startswith("<"): s = str(float(s[1:]) / 2)
    try: x = float(s)
    except ValueError: return None
    return int(x) if x == int(x) else round(x, 1)

rows, seen, newer = [], set(), set()
def add(chain, name, year, serving, **n):
    chain, name = CHAINS.get(clean(chain)), clean(name)
    values = [num(n.get(k)) for k in ORDER]
    if not chain or not name or values[0] is None or not 0 <= values[0] <= 5000: return
    if any(v is not None and v < 0 for v in values): return
    key = (chain, re.sub(r"[^a-z0-9]", "", name.lower()))
    if key in seen: return
    seen.add(key); rows.append([chain, name, year, serving, values])

for r in csv.DictReader(open(f"{src}/fast-food-protein-us/fast-food-protein-us.csv", encoding="utf-8-sig")):
    add(r["chain"], r["item"], 2026, "", kcal=r["calories"], p=r["protein_g"], c=r["carbs_g"], f=r["fat_g"],
        sugar=r["sugars_g"], na=r["sodium_mg"], caf=r["caffeine_mg"])

book = openpyxl.load_workbook(f"{src}/fast-food-nutrition-eda/FastFood_EDA_Analysis.xlsx", read_only=True)
for x in list(book["RAW DATA"].iter_rows(values_only=True))[1:]:
    add(x[0], x[1], 2021, "", kcal=x[2], f=x[4], sat=x[5], na=x[8], c=x[9], fiber=x[10], sugar=x[11], p=x[12])

for r in csv.DictReader(open(f"{src}/Fast-Food-Nutrition-Analysis/fastfood.csv", encoding="utf-8-sig")):
    add(r["restaurant"], r["item"], 2018, "", kcal=r["calories"], p=r["protein"], c=r["total_carb"], f=r["total_fat"],
        sugar=r["sugar"], fiber=r["fiber"], sat=r["sat_fat"], na=r["sodium"])

# Chains with a full menu from 2021 or later don't get 2013 items. The others keep them for drinks, sides and desserts.
newer = {r[0] for r in rows if r[2] == 2021}
def dash(v): return str(v or "").replace('="', "").replace('"', "")
for r in csv.DictReader(open(f"{src}/MenuStat-data/menustat-search-results-1385156374.csv", encoding="utf-8", errors="replace")):
    r = {k.strip(): dash(v).strip() for k, v in r.items()}
    if CHAINS.get(clean(r["Restaurant"])) in newer: continue
    g = lambda k: r.get(k + " 2013")
    size, unit, text = g("Serving Size"), g("Serving Size Unit"), g("Servings Size Text")
    serving = text if text and text not in ("-",) else f"{size} {unit}" if num(size) and unit != "-" else ""
    add(r["Restaurant"], r["Item_Name"], 2013, serving[:30], kcal=g("Calories"), p=g("Protein (g)"),
        c=g("Carbohydrates (g)"), f=g("Total Fat (g)"), sugar=g("Sugar (g)"), fiber=g("Fiber (g)"),
        sat=g("Saturated Fat (g)"), na=g("Sodium (mg)"))

rows.sort(key=lambda r: (r[0], -r[2], r[1]))
chains = sorted({r[0] for r in rows})
data = {"chains": chains, "rows": [[chains.index(c), n, y, s, v] for c, n, y, s, v in rows]}
with open(out, "w") as f:
    f.write("// Built by tools/build_menus.py. Values are per serving as the chain listed them in the year shown.\n")
    f.write("window.MENU_DATA=" + json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/") + ";\n")
print(len(rows), "items,", len(chains), "chains", Counter(r[2] for r in rows))
