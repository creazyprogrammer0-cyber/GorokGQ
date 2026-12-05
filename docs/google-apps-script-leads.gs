/**
 * GorokZQ Lead Management — Google Apps Script Web App Receiver
 *
 * Setup:
 * 1. Create a private Google Spreadsheet (keep Share access Restricted).
 * 2. Open Extensions -> Apps Script, paste this file into Code.gs, and save.
 * 3. In Project Settings -> Script Properties, add:
 *    - WEBHOOK_SHARED_SECRET : A strong random 32+ char secret (must match Cloudflare Worker secret GOOGLE_SHEETS_SHARED_SECRET)
 *    - SPREADSHEET_ID        : (Optional if script was created via Extensions -> Apps Script inside the sheet) Your Spreadsheet ID
 *    - SHEET_TAB_NAME        : (Optional, defaults to "Leads")
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App (/exec) URL into Cloudflare Worker secret GOOGLE_SHEETS_WEBHOOK_URL.
 */

var LEAD_HEADERS = [
  'Submission ID',
  'Lead ID',
  'Submission Date',
  'Name',
  'Email',
  'Company',
  'Initiative Focus',
  'Primary Goal',
  'Budget',
  'Timeline',
  'ROI Context',
  'Subject',
  'Message',
  'Source',
  'Status',
  'Resend Email ID',
  'Integrity Signature',
];

function constantTimeEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length || a.length === 0) return false;
  var mismatch = 0;
  for (var i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) on untrusted strings.
 */
function safeCellText(value) {
  var str = value === null || value === undefined ? '' : String(value);
  str = str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getTargetSheet(props) {
  var spreadsheetId = (props.getProperty('SPREADSHEET_ID') || '').trim();
  var tabName = (props.getProperty('SHEET_TAB_NAME') || 'Leads').trim();

  var ss = spreadsheetId
    ? SpreadsheetApp.openById(spreadsheetId)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error('Target spreadsheet could not be opened.');
  }

  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(LEAD_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, LEAD_HEADERS.length).setFontWeight('bold');
  }

  return sheet;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Missing request payload.' });
    }

    var data = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var expectedSecret = (props.getProperty('WEBHOOK_SHARED_SECRET') || '').trim();

    if (!expectedSecret) {
      return jsonResponse({
        ok: false,
        error: 'WEBHOOK_SHARED_SECRET is not configured in Script Properties.',
      });
    }

    if (!constantTimeEquals(data.secret || '', expectedSecret)) {
      return jsonResponse({ ok: false, error: 'Unauthorized.' });
    }

    var submissionId = String(data.submissionId || '').trim();
    var leadId = String(data.leadId || '').trim();
    if (!submissionId || !leadId) {
      return jsonResponse({
        ok: false,
        error: 'Missing unique submissionId or leadId.',
      });
    }

    lock.waitLock(10000);
    var sheet = getTargetSheet(props);

    // Deduplicate by Submission ID (Column A) or Lead ID (Column B)
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var idColumnsRange = sheet.getRange(2, 1, lastRow - 1, 2);
      var existingSubMatch = idColumnsRange
        .createTextFinder(submissionId)
        .matchEntireCell(true)
        .findNext();
      var existingLeadMatch = idColumnsRange
        .createTextFinder(leadId)
        .matchEntireCell(true)
        .findNext();

      if (existingSubMatch || existingLeadMatch) {
        return jsonResponse({
          ok: true,
          duplicate: true,
          submissionId: submissionId,
          leadId: leadId,
        });
      }
    }

    sheet.appendRow([
      safeCellText(submissionId),
      safeCellText(leadId),
      safeCellText(data.submittedAt || new Date().toISOString()),
      safeCellText(data.name),
      safeCellText(data.email),
      safeCellText(data.company),
      safeCellText(data.focus),
      safeCellText(data.goal),
      safeCellText(data.budget),
      safeCellText(data.timeline),
      safeCellText(data.roiContext),
      safeCellText(data.subject),
      safeCellText(data.message),
      safeCellText(data.source || 'GorokZQ Website Contact Form'),
      safeCellText(data.status || 'New'),
      safeCellText(data.emailId || ''),
      safeCellText(data.integritySignature || ''),
    ]);

    return jsonResponse({
      ok: true,
      duplicate: false,
      submissionId: submissionId,
      leadId: leadId,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : 'Internal Apps Script error.',
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (releaseErr) {
      // ignore if lock was not acquired
    }
  }
}
