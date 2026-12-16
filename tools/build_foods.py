"""Build website/foods.js from the USDA FoodData Central "FNDDS" survey foods JSON (public domain).
Usage: python3 -I build_foods.py FoodData_Central_survey_food_json_*.json ../website/foods.js"""
import json, re, sys

# Order matters: nutrition.js reads nutrients by position. Values are per 100 g.
IDS = [1008, 1003, 1005, 1004, 2000, 1079, 1258, 1093, 1057,          # kcal protein carbs fat sugar fiber satfat sodium caffeine
       1106, 1162, 1114, 1109, 1185, 1175, 1178, 1190, 1087, 1089, 1090, 1092, 1095]  # A C D E K B6 B12 folate Ca Fe Mg K Zn
SKIP = re.compile(r'^(Baby|Formula|Human milk)')
PASTA = re.compile(r'^Pasta(?P<whole>, whole grain,)? with cream sauce(?P<rest>.*?), (?:from )?(?P<src>restaurant|home recipe|ready-to-heat)$')
EXTRA = [(r'poultry', 'chicken turkey'), (r'seafood', 'shrimp fish'), (r'soft drink, cola', 'coke pepsi soda pop'),
         (r'soft drink', 'soda pop'), (r'french fries', 'fries'), (r'^frankfurter', 'hot dog'), (r'ground beef', 'hamburger'),
         (r'^sports drink', 'gatorade powerade'), (r'nutritional powder mix', 'protein shake powder'), (r'^egg', 'eggs')]

def friendly(name):
    """Give pasta in cream sauce the names people actually search for."""
    m = PASTA.match(name)
    if not m:
        return name
    rest = m['rest']
    base = ('Chicken Alfredo pasta' if 'poultry' in rest else 'Shrimp or seafood Alfredo pasta' if 'seafood' in rest
            else 'Alfredo pasta with meat' if 'meat' in rest else 'Fettuccine Alfredo')
    if 'vegetables' in rest:
        base += ' with vegetables'
    if m['whole']:
        base += ', whole wheat'
    return base + ', ' + {'restaurant': 'restaurant', 'home recipe': 'homemade', 'ready-to-heat': 'frozen or canned'}[m['src']]

def num(v):
    v = float(v or 0)
    return int(round(v)) if v >= 100 else round(v, 1) if v >= 10 else round(v, 2)

foods = json.load(open(sys.argv[1], encoding='utf-8'))['SurveyFoods']
cats, rows, seen = [], [], set()
for f in foods:
    cat = f['wweiaFoodCategory']['wweiaFoodCategoryDescription']
    name = f['description'].strip()
    if SKIP.match(cat) or SKIP.match(name):
        continue
    vals = {n['nutrient']['id']: n.get('amount', 0) for n in f['foodNutrients']}
    shown = friendly(name)
    if shown in seen:
        shown = name
    seen.add(shown)
    words = ' '.join(a.get('value', '') for a in f.get('foodAttributes', [])
                     if (a.get('foodAttributeType') or {}).get('name') == 'Additional Description')
    for pattern, extra in EXTRA:
        if re.search(pattern, name, re.I):
            words += ' ' + extra
    portions = []
    for p in sorted(f.get('foodPortions', []), key=lambda p: p.get('sequenceNumber', 99)):
        grams, label = p.get('gramWeight', 0), p.get('portionDescription', '')
        if grams <= 0:
            continue
        label = 'typical serving' if label == 'Quantity not specified' else label
        entry = [label, num(grams)]
        if label == 'typical serving':
            portions.insert(0, entry)
        else:
            portions.append(entry)
    if cat not in cats:
        cats.append(cat)
    rows.append([shown, name if shown != name else '', words.strip()[:300], cats.index(cat), portions[:6],
                 [num(vals.get(i, 0)) for i in IDS]])
rows.sort(key=lambda r: r[0].lower())
with open(sys.argv[2], 'w', encoding='utf-8') as out:
    out.write('// Foods and drinks from USDA FoodData Central (FNDDS 2019-2020), public domain. Built by tools/build_foods.py.\n')
    out.write('window.FOOD_DATA=' + json.dumps({'cats': cats, 'rows': rows}, separators=(',', ':')) + ';\n')
print(len(rows), 'foods', len(cats), 'categories')
