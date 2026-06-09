/**
 * One-Signature Intake Platform — Google Apps Script web app (server side)
 *
 * What it does: a staff member opens the web app, picks a client (each client is a
 * sub-folder of a Drive "clients" folder), the client signs ONCE on a touch pad, and
 * that signature — plus a few pre-filled fields (name, DOB, date) — is stamped onto the
 * ORIGINAL intake PDFs at fixed coordinates and saved back into that client's folder.
 * The source PDFs are never rebuilt — only ink is drawn on top — so the exact
 * formatting, letterhead and legal text are preserved.
 *
 * SETUP — fill the two folder IDs below (see the repo README for the full guide):
 *   TEMPLATE_FOLDER_ID = Drive folder holding your blank signable PDFs
 *   CLIENTS_FOLDER_ID  = Drive folder that contains ONE sub-folder per client
 *
 * The signature/field coordinates live in Index.html (FILL_MAP), keyed by exact PDF
 * filename. Derive them for your own forms with tools/extract_fields.py.
 */
const CONFIG = {
  TEMPLATE_FOLDER_ID: 'PUT_TEMPLATE_FOLDER_ID_HERE',
  CLIENTS_FOLDER_ID:  'PUT_CLIENTS_FOLDER_ID_HERE',
};

// Sub-folders of CLIENTS_FOLDER_ID that are NOT clients (hidden from the dropdown).
// Any folder whose name STARTS WITH one of these is skipped.
const NON_CLIENT_FOLDERS = ['Templates', 'Signed', '_Inactive', '_Review', '_archive'];

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Client Intake Signing')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Client sub-folders -> dropdown (utility folders filtered out). */
function getClients() {
  const it = DriveApp.getFolderById(CONFIG.CLIENTS_FOLDER_ID).getFolders();
  const out = [];
  while (it.hasNext()) {
    const f = it.next(), nm = f.getName();
    if (NON_CLIENT_FOLDERS.some(s => nm.indexOf(s) === 0)) continue;
    out.push({ id: f.getId(), name: nm });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Send the blank PDFs to the browser (base64) so pdf-lib can stamp them client-side. */
function getTemplates() {
  const it = DriveApp.getFolderById(CONFIG.TEMPLATE_FOLDER_ID).getFilesByType(MimeType.PDF);
  const out = [];
  while (it.hasNext()) {
    const f = it.next();
    out.push({ name: f.getName(), b64: Utilities.base64Encode(f.getBlob().getBytes()) });
  }
  return out;
}

/** Save the signed PDFs (base64) into the client's folder under "Signed <date>". */
function saveSigned(clientFolderId, files) {
  const client = DriveApp.getFolderById(clientFolderId);
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const out = getOrCreateChild(client, 'Signed ' + stamp);
  files.forEach(f => {
    const blob = Utilities.newBlob(Utilities.base64Decode(f.b64), 'application/pdf', f.name);
    out.createFile(blob);
  });
  return { ok: true, folderUrl: out.getUrl(), count: files.length };
}

function getOrCreateChild(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
