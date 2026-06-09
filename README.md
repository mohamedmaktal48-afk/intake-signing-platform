# One-Signature Intake Platform

A tiny Google Apps Script web app that lets a client **sign once** and applies that signature
to **all** of their intake documents — stamped onto the **exact original PDFs** (real
letterhead, layout and legal text preserved) and saved back to that client's Drive folder.

Staff open a link → pick the client → the client signs on a phone/tablet → the signed PDFs
are filed automatically. Name, date of birth and the signing date are pre-filled, so the only
thing the client does is sign.

No servers, no database — just Google Drive + Apps Script + two small front-end libraries.

---

## How it works

```
Staff opens web app ──▶ getClients()  ── lists sub-folders of your CLIENTS folder (one per client)
        │
   picks a client, client signs once
        │
        ▼
  getTemplates() ── sends your blank PDFs to the browser (base64)
        │
  pdf-lib stamps the signature image + name/DOB/date onto the ORIGINAL PDF bytes
  at fixed coordinates (FILL_MAP) — nothing is rebuilt, only ink is added
        │
        ▼
  saveSigned() ── writes the signed PDFs into  <client folder>/Signed <date>/
```

- **pdf-lib** (browser) stamps ink onto the original PDF — formatting is never touched.
- **pdf.js** (browser) renders in-app previews of each document (blank, or the signed copy).
- **Apps Script** (server) lists clients, hands over the PDFs, and saves the results to Drive.

### Hybrid signing date
- If a client has a date on record (in `CLIENT_DATA`), it's auto-filled, hidden and locked.
- If not, staff are prompted to enter the service start / intake date before signing.

---

## Repository layout

```
apps-script/
  Code.gs          server: list clients, hand over PDFs, save signed PDFs
  Index.html       the whole UI + signing/preview logic (edit FILL_MAP & CLIENT_DATA here)
  appsscript.json  manifest (web-app + OAuth scopes)
tools/
  extract_fields.py  helper: prints PDF field coordinates for FILL_MAP
templates/         (placeholder — your blank PDFs live in Drive, not in git)
demo/
  preview.html     standalone demo with fake data (open it directly in a browser)
```

---

## Setup (~20 min)

### 1. Prep your Drive folders (in the account you'll deploy from)
- A **templates** folder holding your blank signable PDFs.
- A **clients** folder containing **one sub-folder per client** (the folder name is what
  shows in the dropdown and where signed PDFs are saved).

### 2. Map your forms → `FILL_MAP`
For each PDF, find where the client signature and fields go:
```bash
pip install pdfplumber
python tools/extract_fields.py --filter "path/to/your/*.pdf"
```
Copy the `x` / `y` into `FILL_MAP` in `apps-script/Index.html`, keyed by the exact PDF
filename. Map **only client** signature lines; leave staff/witness/guardian lines blank.
Also fill in `DOC_LABELS` (friendly names for the preview list).

### 3. (Optional) Pre-fill data → `CLIENT_DATA`
Add `{dob, intake}` per client (keyed by folder name) so staff don't type them. Anything
omitted falls back to manual date entry at sign time.

### 4. Create the Apps Script project
1. Go to **script.google.com → New project**.
2. Paste `apps-script/Code.gs`. Add an HTML file named **`Index`** → paste `Index.html`.
   Project Settings → "Show appsscript.json" → paste `appsscript.json`.
3. In `Code.gs → CONFIG`, set `TEMPLATE_FOLDER_ID` and `CLIENTS_FOLDER_ID` (the folder IDs
   are the long strings in each folder's Drive URL).

### 5. Deploy
**Deploy → New deployment → Web app** · Execute as **Me** · Who has access **Anyone**
(or restrict to your domain) · authorize the scopes · copy the **web app URL**. That's the
link staff open. To update later: **Manage deployments → edit → New version**.

> Multi-account note: opening an Apps Script URL while signed into several Google accounts
> can throw "unable to open the file" (Google routes through the wrong `/u/N/` account). Use
> an incognito window, or the domain-scoped URL form, or a single-account browser.

---

## Try the demo
Open `demo/preview.html` directly in any browser (no setup, no internet). It uses fake
sample clients — pick **Jane Doe** to see the auto-filled/locked state, or **Sam Patel** to
see the manual date-entry state.

---

## Customize
- **Branding:** change the `<h1>` and intro text in `Index.html` (and `setTitle` in `Code.gs`).
- **Which folders are hidden** from the dropdown: `NON_CLIENT_FOLDERS` in `Code.gs`.
- **Add/remove documents:** add a `FILL_MAP` + `DOC_LABELS` entry and drop the PDF in the
  templates folder — no other code changes.
- **Ink color / font size:** `buildDoc()` in `Index.html`.

## Security / privacy
- `ANYONE_ANONYMOUS` access = no login (easiest in the field); the app runs as the deploying
  account, so only that account's Drive is touched. Tighten access in `appsscript.json` if you
  prefer domain/login.
- This repo contains **no client data** — `CLIENT_DATA` ships empty and your PDFs stay in Drive.
- Treat signed PDFs as the records they are: control sharing on the client folders accordingly.

## License
MIT — see [LICENSE](LICENSE).
