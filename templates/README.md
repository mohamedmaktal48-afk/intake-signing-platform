# Templates folder

This folder is a placeholder. **Your blank signable PDFs do not live in this repo** —
they live in a Google Drive folder (`TEMPLATE_FOLDER_ID` in `apps-script/Code.gs`).

To set up:

1. Put your own blank intake PDFs (consent form, intake form, release of information,
   etc.) in a Drive folder.
2. For each form, work out where the client signature and the pre-filled fields go,
   using `tools/extract_fields.py`, and add an entry to `FILL_MAP` in
   `apps-script/Index.html` keyed by the **exact PDF filename**.
3. Only map **client** signature lines. Leave staff / witness / guardian / representative
   lines unmapped so they stay blank.

The app stamps ink onto the original PDF bytes (via pdf-lib) — it never rebuilds the
form — so your letterhead, layout and legal text are preserved exactly.

> Tip: you can drop copies of your blank PDFs in this local folder while you work out the
> `FILL_MAP` coordinates, then upload them to Drive. They're git-ignored by default
> (see `.gitignore`) so you don't accidentally commit them.
