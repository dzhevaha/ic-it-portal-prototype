"""Merge Figma export data into data.js for the clickable prototype.

Inputs (same folder): admin-frames.json, admin-hot.json, employee.json
Output: ../data.js  (window.PROTO = {...})
"""
import json, os, re

here = os.path.dirname(os.path.abspath(__file__))
load = lambda n: json.load(open(os.path.join(here, n), encoding="utf-8"))

admin = {"frames": load("admin-frames.json"), **load("admin-hot.json")}
employee = load("employee.json")

screens, order, by_name = {}, [], {}
for data in (admin, employee):
    for fr in data["frames"]:
        name, nid, w, h, section, base = fr
        key = nid.replace(":", "-")
        by_name[name] = key

for data in (admin, employee):
    for fr, hot in zip(data["frames"], data["hot"]):
        name, nid, w, h, section, base = fr
        key = nid.replace(":", "-")
        role, rest = name.split(" / ", 1)
        title, device = rest.rsplit(" — ", 1)
        spots = []
        for x, y, ww, hh, t in hot:
            target = data["targets"][t]
            if target in by_name:
                spots.append([x, y, ww, hh, by_name[target]])
        screens[key] = {
            "name": name, "title": title, "role": role, "device": device,
            "section": re.sub(r"^\d+ · ", "", section), "sectionOrder": int(section.split(" ")[0]),
            "base": by_name.get(base, key), "w": w, "h": h,
            "img": f"screens/{key}.png", "hot": spots,
        }
        order.append(key)

# Manual links that the automatic Figma pass cannot infer (list rows, notification items,
# and "what the employee sees next" after an HR decision).
EXTRA = [
    ("Admin / Me — Mobile", [17, 191, 356, 60], "Employee / Dashboard — Mobile"),
    ("Admin / Me — Mobile", [17, 251, 356, 61], "Admin / News & posts — Mobile"),
    ("Admin / Me — Mobile", [17, 312, 356, 61], "Admin / Settings · Document rules — Mobile"),
    ("Admin / Me — Mobile", [17, 373, 356, 45], "Employee / Settings — Mobile"),
    ("Admin / News & posts — Desktop", [273, 226, 1134, 61], "Admin / News & posts · Post menu — Desktop"),
    ("Admin / News & posts — Desktop", [273, 287, 1134, 61], "Admin / News & posts · Post menu — Desktop"),
    ("Admin / News & posts — Desktop", [273, 348, 1134, 61], "Admin / News & posts · Post menu — Desktop"),
    ("Admin / Settings · Document rules — Desktop", [273, 295, 338, 54], "Admin / Settings · Document rules · External — Desktop"),
    ("Admin / Settings · Document rules · External — Desktop", [273, 241, 338, 54], "Admin / Settings · Document rules — Desktop"),
]
for dev, pre in (("Desktop", (1017, 398)), ("Mobile", (17, 356))):
    x, w = pre
    ys = [148, 212, 276, 340, 404, 468] if dev == "Desktop" else [159, 223, 287, 351, 415, 479]
    tg = ["Vacation · New request" if dev == "Desktop" else "Vacation", "My profile", "My profile · Change rejected",
          "Post", "My documents · Document rejected", "Vacation · New request" if dev == "Desktop" else "Vacation"]
    for y, t in zip(ys, tg):
        EXTRA.append((f"Employee / Notifications — {dev}", [x, y, w, 64], f"Employee / {t} — {dev}"))
RETARGET = [
    ("Admin / Vacation · Review request — Desktop", [1253, 848, 163, 36], "Employee / Vacation · Request declined — Desktop"),
    ("Admin / Vacation · Review request — Mobile", [200, 784, 174, 36], "Employee / Vacation · Request declined — Mobile"),
    ("Admin / Employee page · Reject changes — Desktop", [814, 587, 162, 36], "Employee / My profile · Change rejected — Desktop"),
    ("Admin / Employee page · Reject document — Desktop", [751, 660, 225, 36], "Employee / My documents · Document rejected — Desktop"),
    ("Admin / Employee page · Reject changes — Mobile", [200, 784, 174, 36], "Employee / My profile · Change rejected — Mobile"),
    ("Admin / Employee page · Reject document — Mobile", [200, 784, 174, 36], "Employee / My documents · Document rejected — Mobile"),
]
for name, rect, target in EXTRA:
    screens[by_name[name]]["hot"].append(rect + [by_name[target]])
for name, rect, target in RETARGET:
    for h in screens[by_name[name]]["hot"]:
        if h[:4] == rect:
            h[4] = by_name[target]
            break
    else:
        raise SystemExit(f"retarget not found: {name} {rect}")

# Sort: role, device, section, then base screens before their states, keep Figma order otherwise
idx = {k: i for i, k in enumerate(order)}
def sort_key(k):
    s = screens[k]
    base = s["base"]
    return (s["role"] != "Admin", s["device"] != "Desktop", s["sectionOrder"], idx[base], k != base, idx[k])
order.sort(key=sort_key)

out = {"order": order, "screens": screens}
with open(os.path.join(here, "..", "data.js"), "w", encoding="utf-8") as f:
    f.write("window.PROTO = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")

missing = [s["img"] for s in screens.values() if not os.path.exists(os.path.join(here, "..", s["img"]))]
print(f"screens: {len(screens)}, hotspots: {sum(len(s['hot']) for s in screens.values())}, missing images: {missing}")
