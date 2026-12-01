# ic-it portal — clickable prototype (v2)

Static prototype of the redesigned IC-IT internal portal, built from the Figma file
`ic-it portal (work)`, pages **v2 · Admin / HR** and **v2 · Employee**.

- 136 screens (Admin/HR + Employee, desktop + mobile), every button, link, tab, filter and menu leads
  to its screen or state (menus, dialogs, sheets, toasts).
- Top bar: switch role (Admin / HR ↔ Employee) and device (Desktop ↔ Mobile); left: all screens by section.
- `H` — show clickable areas, `Backspace` — back. Each screen has its own URL (`#<figma-node-id>`).

## Run locally

```
python -m http.server 8621
```
then open http://localhost:8621

## Update after Figma changes

1. Re-export changed frames into `screens/<node-id>.png` (1×).
2. Update hotspot data in `src/*.json` (exported from Figma) and manual links in `src/build.py`.
3. `python src/build.py` → regenerates `data.js`.
