const TVA_TAB = 'TVA Orders';
const TVA_ORDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TVA_HEADERS = ['Order ID', 'Received', 'Name', 'Phone', 'Address', 'Pincode', 'Total (INR)',
  'Payment status', 'Portrait in Drive', '8 Marvel poster URLs', 'Email sent at', 'Card version', 'Payment method'];

function setupTvaOrders() {
  const settings = PropertiesService.getScriptProperties();
  const changes = {};
  if (!settings.getProperty('TVA_ORDER_SHEET_ID')) {
    changes.TVA_ORDER_SHEET_ID = SpreadsheetApp.create('Yuzi Gallery - TVA Orders').getId();
  }
  if (!settings.getProperty('TVA_PHOTO_FOLDER_ID')) {
    changes.TVA_PHOTO_FOLDER_ID = DriveApp.createFolder('Yuzi Gallery - TVA Portraits').getId();
  }
  if (!settings.getProperty('TVA_ORDERS_TOKEN')) {
    changes.TVA_ORDERS_TOKEN = Utilities.getUuid() + Utilities.getUuid();
  }
  if (!settings.getProperty('TVA_NOTIFICATION_EMAIL')) {
    changes.TVA_NOTIFICATION_EMAIL = Session.getEffectiveUser().getEmail();
  }
  settings.setProperties(changes);
  const spreadsheet = SpreadsheetApp.openById(settings.getProperty('TVA_ORDER_SHEET_ID'));
  let sheet = spreadsheet.getSheetByName(TVA_TAB);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(TVA_TAB);
    sheet.appendRow(TVA_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange('A1:M1').setFontWeight('bold');
    sheet.setColumnWidths(2, 10, 145);
    sheet.setColumnWidth(5, 280);
    sheet.setColumnWidth(10, 330);
  }
  if (!sheet.getRange('L1').getValue()) sheet.getRange('L1').setValue('Card version').setFontWeight('bold');
  if (!sheet.getRange('M1').getValue()) sheet.getRange('M1').setValue('Payment method').setFontWeight('bold');
  sheet.getRange('H2:H').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['Pending WhatsApp confirmation', 'Pending COD collection', 'Confirmed', 'Cancelled'], true)
    .setAllowInvalid(false).build());
  if (!ScriptApp.getProjectTriggers().some(trigger => trigger.getHandlerFunction() === 'retryTvaNotifications')) {
    ScriptApp.newTrigger('retryTvaNotifications').timeBased().everyMinutes(15).create();
  }
}

function doPost(e) {
  const output = obj => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  const settings = PropertiesService.getScriptProperties();
  const expected = settings.getProperty('TVA_ORDERS_TOKEN');
  try {
    if (!expected || !e || !e.postData || e.postData.contents.length > 430000) return output({ ok: false });
    const data = JSON.parse(e.postData.contents);
    if (!data || data.token !== expected) return output({ ok: false });
    if (data.action === 'status') {
      const ids = data.ids;
      if (!Array.isArray(ids) || !ids.length || ids.length > 25 ||
          ids.some(id => typeof id !== 'string' || !TVA_ORDER_ID.test(id))) return output({ ok: false });
      return output({ ok: true, orders: tvaOrderStatuses(tvaOrderSheet(settings), new Set(ids)) });
    }
    if (!data.order) return output({ ok: false });
    const order = data.order;
    const method = order.paymentMethod === undefined ? 'upi' : order.paymentMethod;
    if (method !== 'upi' && method !== 'cod') return output({ ok: false });
    if (typeof order.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(order.id) || order.amount !== (method === 'cod' ? 190 : 170) ||
        !['loki', 'custom'].includes(order.edition) || (order.edition === 'custom' &&
        (typeof order.photo !== 'string' || !order.photo || order.photo.length > 400000)) || !Array.isArray(order.posters) ||
        order.posters.length !== 8 || new Set(order.posters).size !== 8) return output({ ok: false });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = tvaOrderSheet(settings);
      const current = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1)
        .createTextFinder(order.id).matchEntireCell(true).findNext() : null;
      let row;
      if (current) {
        row = current.getRow();
      } else {
        let photoLink = '';
        if (order.edition === 'custom') {
          const filename = String(order.name).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() + ' - ' + order.id + '.jpg';
          const folder = DriveApp.getFolderById(settings.getProperty('TVA_PHOTO_FOLDER_ID'));
          const files = folder.getFilesByName(filename);
          const portrait = files.hasNext() ? files.next() :
            folder.createFile(Utilities.newBlob(Utilities.base64Decode(order.photo), 'image/jpeg', filename));
          photoLink = portrait.getUrl();
        }
        sheet.appendRow([order.id, new Date(), tvaText(order.name), tvaText(order.phone), tvaText(order.address),
          tvaText(order.pincode), order.amount, method === 'cod' ? 'Pending COD collection' : 'Pending WhatsApp confirmation', photoLink,
          order.posters.join('\n'), '', order.edition === 'loki' ? 'Loki Edition' : 'Custom Photo', method === 'cod' ? 'COD' : 'UPI']);
        row = sheet.getLastRow();
        SpreadsheetApp.flush();
      }
      const saved = sheet.getRange(row, 1, 1, TVA_HEADERS.length).getValues()[0];
      try { sendTvaNotification(settings, sheet, row, saved); } catch { /* The scheduled retry reads unsent rows. */ }
      return output({ ok: true, id: saved[0], amount: saved[6], paymentMethod: saved[12] === 'COD' ? 'cod' : 'upi', confirmed: saved[7] === 'Confirmed' });
    } finally {
      lock.releaseLock();
    }
  } catch {
    return output({ ok: false });
  }
}

function tvaOrderSheet(settings) {
  return SpreadsheetApp.openById(settings.getProperty('TVA_ORDER_SHEET_ID')).getSheetByName(TVA_TAB);
}

function tvaOrderStatuses(sheet, ids) {
  const count = sheet.getLastRow() - 1;
  if (count < 1) return [];
  const matches = sheet.getRange(2, 1, count).createTextFinder([...ids].join('|'))
    .useRegularExpression(true).matchEntireCell(true).findAll();
  return matches.map(cell => {
    const row = cell.getRow();
    const [id, received] = sheet.getRange(row, 1, 1, 2).getValues()[0];
    const [amount, status] = sheet.getRange(row, 7, 1, 2).getValues()[0];
    const [edition, paymentMethod] = sheet.getRange(row, 12, 1, 2).getValues()[0];
    const state = status === 'Confirmed' ? 'confirmed' : status === 'Cancelled' ? 'cancelled' : 'pending';
    return { id, createdAt: received instanceof Date ? received.toISOString() : null,
      amount, state, paymentMethod: paymentMethod === 'COD' ? 'cod' : 'upi',
      edition: edition === 'Loki Edition' ? 'loki' : edition === 'Custom Photo' ? 'custom' : null };
  });
}

function tvaText(value) {
  return "'" + String(value); // Preserve leading zeroes and prevent input from becoming a Sheets formula.
}

function sendTvaNotification(settings, sheet, row, order) {
  const recipient = settings.getProperty('TVA_NOTIFICATION_EMAIL');
  if (!recipient || order[10] || MailApp.getRemainingDailyQuota() < 1) return;
  MailApp.sendEmail(recipient, 'Yuzi Gallery TVA order ' + order[0], [
    'Status: ' + order[7],
    'Order ID: ' + order[0],
    'Name: ' + order[2],
    'Phone: ' + order[3],
    'Shipping address: ' + order[4],
    'Pincode: ' + order[5],
    'Total: ₹' + order[6],
    'Payment method: ' + (order[12] || 'UPI'),
    'Card version: ' + (order[11] || 'Custom Photo'),
    'Portrait: ' + (order[8] || 'Default Loki portrait'),
    'Marvel posters:',
    order[9],
    order[12] === 'COD'
      ? 'Collect ₹' + order[6] + ' on delivery, then update the payment status in the order sheet.'
      : 'Review the WhatsApp screenshot and payment, then update the payment status in the order sheet.'
  ].join('\n'));
  sheet.getRange(row, 11).setValue(new Date());
  SpreadsheetApp.flush();
}

function retryTvaNotifications() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const settings = PropertiesService.getScriptProperties();
    const sheet = tvaOrderSheet(settings);
    if (sheet.getLastRow() < 2 || MailApp.getRemainingDailyQuota() < 1) return;
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, TVA_HEADERS.length).getValues();
    let sent = 0;
    for (let i = 0; i < rows.length && sent < 10; i++) {
      if (!rows[i][0] || rows[i][10]) continue;
      sendTvaNotification(settings, sheet, i + 2, rows[i]);
      sent++;
    }
  } finally {
    lock.releaseLock();
  }
}
