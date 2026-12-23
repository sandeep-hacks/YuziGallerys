const TVA_TAB = 'TVA Orders';
const TVA_ORDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Preserve the earlier TVA checkout pricing for legacy requests.
const TVA_OFFER = {
  version: 'combo-addons', comboPrice: 170, extraCardPrice: 100, extraPackPrice: 30, codFee: 70, maxQuantity: 99
};
const TVA_HEADERS = ['Order ID', 'Received', 'Name', 'Phone', 'Address', 'Pincode', 'Total (INR)',
  'Payment status', 'Portrait in Drive', 'Marvel poster URLs', 'Email sent at', 'Card version', 'Payment method'];
const TVA_ITEM_HEADERS = {
  loki: 'Loki Edition quantity',
  custom: 'Custom Photo quantity',
  pack1: 'Marvel Pack 1 quantity',
  pack2: 'Marvel Pack 2 quantity'
};
const TVA_CARD_COLORS = { original: 'Original', red: 'Red Version', blue: 'Blue Version' };
const TVA_CARD_EDITIONS = { loki: 'Loki Edition', custom: 'Custom Photo' };
const TVA_CART_MINIMUM = 170;
const TVA_CART_PRODUCTS = {
  ...Object.fromEntries(Object.entries(TVA_CARD_EDITIONS).flatMap(([edition, name]) =>
    Object.entries(TVA_CARD_COLORS).map(([color, version]) => [
      'tva-' + edition + '-' + color, { label: 'TVA ' + name + ' (' + version + ')', price: 130, quantityKey: edition }
    ]))),
  'oscorp-id': { label: 'Oscorp ID Card', price: 130 },
  'marvel-pack-1': { label: 'Marvel Pack 1', price: 40, quantityKey: 'pack1' },
  'marvel-pack-2': { label: 'Marvel Pack 2', price: 40, quantityKey: 'pack2' }
};
const TVA_ORDER_DETAIL_HEADERS = { ...TVA_ITEM_HEADERS, color: 'Card color', cart: 'Cart items' };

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
    const color = order.color === undefined ? 'original' : order.color;
    if (method !== 'upi' && method !== 'cod') return output({ ok: false });
    if (!TVA_ORDER_ID.test(order.id)) return output({ ok: false });
    const isCartOrder = order.offer === 'card-cart';
    if (!isCartOrder && order.offer !== undefined && order.offer !== TVA_OFFER.version) return output({ ok: false });
    const cart = isCartOrder ? normalizeTvaCart(order.cart) : null;
    if (isCartOrder && !cart) return output({ ok: false });
    const legacy = ['loki', 'custom'].includes(order.edition) && [0, 1].includes(order.posterPack) ? {
      loki: Number(order.edition === 'loki'), custom: Number(order.edition === 'custom'),
      pack1: Number(order.posterPack === 0), pack2: Number(order.posterPack === 1)
    } : null;
    let items, colorLabel, expectedAmount;
    if (cart) {
      items = { loki: 0, custom: 0, pack1: 0, pack2: 0 };
      for (const line of cart) {
        const key = TVA_CART_PRODUCTS[line.id].quantityKey;
        if (key) items[key] += line.quantity;
      }
      const subtotal = cart.reduce((sum, line) => sum + TVA_CART_PRODUCTS[line.id].price * line.quantity, 0);
      if (subtotal < TVA_CART_MINIMUM) return output({ ok: false });
      expectedAmount = subtotal + (method === 'cod' ? TVA_OFFER.codFee : 0);
      colorLabel = tvaCartLabels(cart.filter(line => line.id.startsWith('tva-'))).join(' / ');
    } else {
      items = order.items === undefined ? legacy : order.items;
      colorLabel = tvaColorLabel(color, order.colors, items, order.variants);
      if (!validTvaItems(items) || !colorLabel ||
          (order.offer === TVA_OFFER.version && items.pack1 + items.pack2 < 1)) return output({ ok: false });
      expectedAmount = tvaTotal(items, method, order.offer);
    }
    if (order.amount !== expectedAmount ||
        (items.custom > 0 && (typeof order.photo !== 'string' || !order.photo || order.photo.length > 400000))) return output({ ok: false });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = tvaOrderSheet(settings);
      const layout = tvaItemLayout(sheet, true);
      const current = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1)
        .createTextFinder(order.id).matchEntireCell(true).findNext() : null;
      let row;
      if (current) {
        row = current.getRow();
      } else {
        let photoLink = '';
        if (items.custom > 0) {
          const filename = String(order.name).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() + ' - ' + order.id + '.jpg';
          const folder = DriveApp.getFolderById(settings.getProperty('TVA_PHOTO_FOLDER_ID'));
          const files = folder.getFilesByName(filename);
          const portrait = files.hasNext() ? files.next() :
            folder.createFile(Utilities.newBlob(Utilities.base64Decode(order.photo), 'image/jpeg', filename));
          photoLink = portrait.getUrl();
        }
        const cardVersion = cart ? 'Card shop cart' : items.loki && items.custom ? 'Loki Edition + Custom Photo' : items.loki ? 'Loki Edition' : 'Custom Photo';
        const cells = [order.id, new Date(), tvaText(order.name), tvaText(order.phone), tvaText(order.address),
          tvaText(order.pincode), order.amount, method === 'cod' ? 'Pending COD collection' : 'Pending WhatsApp confirmation', photoLink,
          '', '', cardVersion, method === 'cod' ? 'COD' : 'UPI'];
        const values = Array.from({ length: layout.width }, (_, index) => cells[index] ?? '');
        Object.keys(TVA_ITEM_HEADERS).forEach(key => { values[layout.indices[key]] = items[key]; });
        values[layout.indices.color] = colorLabel;
        if (cart) values[layout.indices.cart] = tvaCartLabels(cart).join('\n');
        sheet.appendRow(values);
        row = sheet.getLastRow();
        SpreadsheetApp.flush();
      }
      const saved = sheet.getRange(row, 1, 1, layout.width).getValues()[0];
      try { sendTvaNotification(settings, sheet, row, saved, layout); } catch { /* The scheduled retry reads unsent rows. */ }
      const savedCart = readTvaCart(saved, layout);
      return output({ ok: true, id: saved[0], amount: saved[6], paymentMethod: saved[12] === 'COD' ? 'cod' : 'upi',
        items: readTvaItems(saved, layout), ...readTvaColors(saved, layout),
        ...(savedCart ? { cart: savedCart } : {}),
        confirmed: saved[7] === 'Confirmed', cancelled: saved[7] === 'Cancelled' });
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

function validTvaItems(items) {
  return items && Object.keys(TVA_ITEM_HEADERS).every(key =>
    Number.isInteger(items[key]) && items[key] >= 0 && items[key] <= TVA_OFFER.maxQuantity
  ) && items.loki + items.custom > 0;
}

function normalizeTvaCart(cart) {
  const allowed = Object.keys(TVA_CART_PRODUCTS);
  if (!Array.isArray(cart) || !cart.length || cart.length > allowed.length) return null;
  const seen = new Set();
  for (const line of cart) {
    if (!line || !allowed.includes(line.id) || !Number.isInteger(line.quantity) ||
        line.quantity < 1 || line.quantity > TVA_OFFER.maxQuantity || seen.has(line.id)) return null;
    seen.add(line.id);
  }
  return cart.map(({ id, quantity }) => ({ id, quantity }));
}

function tvaCartLabels(cart) {
  return cart.map(line => line.quantity + ' × ' + TVA_CART_PRODUCTS[line.id].label);
}

function readTvaCart(row, layout) {
  const cell = row[layout.indices.cart];
  if (typeof cell !== 'string' || !cell) return null;
  return normalizeTvaCart(cell.split('\n').map(line => {
    const match = /^([1-9][0-9]?) × (.+)$/.exec(line);
    if (!match) return null;
    return {
      id: Object.keys(TVA_CART_PRODUCTS).find(key => TVA_CART_PRODUCTS[key].label === match[2]),
      quantity: Number(match[1])
    };
  }));
}

function tvaTotal(items, method, offerVersion) {
  const cards = items.loki + items.custom;
  const packs = items.pack1 + items.pack2;
  const fee = method === 'cod' ? TVA_OFFER.codFee : 0;
  // Accept the previous internal payload while the storefront deployment is updating.
  if (offerVersion === undefined) return cards * 130 + packs * 40 + fee;
  return TVA_OFFER.comboPrice + (cards - 1) * TVA_OFFER.extraCardPrice + (packs - 1) * TVA_OFFER.extraPackPrice + fee;
}

function tvaItemLayout(sheet, create = false) {
  const width = Math.max(sheet.getLastColumn(), TVA_HEADERS.length);
  const headers = sheet.getRange(1, 1, 1, width).getValues()[0];
  const missing = Object.values(TVA_ORDER_DETAIL_HEADERS).filter(header => !headers.includes(header));
  if (create && missing.length) {
    const extra = width + missing.length - sheet.getMaxColumns();
    if (extra > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), extra);
    sheet.getRange(1, width + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
    sheet.setColumnWidths(width + 1, missing.length, 160);
    headers.push(...missing);
  }
  const indices = Object.fromEntries(Object.entries(TVA_ORDER_DETAIL_HEADERS).map(([key, header]) => [key, headers.indexOf(header)]));
  return { width: headers.length, indices };
}

function readTvaItems(row, layout) {
  const items = Object.fromEntries(Object.keys(TVA_ITEM_HEADERS).map(key => [key, row[layout.indices[key]]]));
  return validTvaItems(items) ? items : null;
}

function validTvaVariants(variants, items) {
  if (!items || !Array.isArray(variants) || !variants.length || variants.length > 6) return false;
  const editions = Object.keys(TVA_CARD_EDITIONS);
  const colors = Object.keys(TVA_CARD_COLORS);
  const counts = { loki: 0, custom: 0 };
  const seen = new Set();
  for (const item of variants) {
    if (!item || !editions.includes(item.edition) || !colors.includes(item.color) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > TVA_OFFER.maxQuantity) return false;
    const key = item.edition + '/' + item.color;
    if (seen.has(key)) return false;
    seen.add(key);
    counts[item.edition] += item.quantity;
  }
  return editions.every(edition => counts[edition] === items[edition]);
}

function tvaColorLabel(color, colors, items, variants) {
  const keys = Object.keys(TVA_CARD_COLORS);
  if (keys.includes(color)) return TVA_CARD_COLORS[color];
  if (color === 'variants') {
    if (!validTvaVariants(variants, items)) return '';
    return variants.map(({ edition, color, quantity }) =>
      quantity + ' × ' + TVA_CARD_EDITIONS[edition] + ' (' + TVA_CARD_COLORS[color] + ')').join(' / ');
  }
  if (color !== 'mixed' || !items?.loki || !items.custom || !colors || colors.loki === colors.custom ||
      !keys.includes(colors.loki) || !keys.includes(colors.custom)) return '';
  return 'Loki Edition: ' + TVA_CARD_COLORS[colors.loki] + ' / Custom Photo: ' + TVA_CARD_COLORS[colors.custom];
}

function readTvaColors(row, layout) {
  const keys = Object.keys(TVA_CARD_COLORS);
  const segments = String(row[layout.indices.color] ?? '').split(' / ');
  const [first, second] = segments;
  if (/^\d+ × /.test(first)) {
    const variants = segments.map(segment => {
      const match = /^([1-9][0-9]?) × (Loki Edition|Custom Photo) \((Original|Red Version|Blue Version)\)$/.exec(segment);
      if (!match) return null;
      const [, quantity, edition, color] = match;
      return {
        edition: Object.keys(TVA_CARD_EDITIONS).find(key => TVA_CARD_EDITIONS[key] === edition),
        color: keys.find(key => TVA_CARD_COLORS[key] === color),
        quantity: Number(quantity)
      };
    });
    if (validTvaVariants(variants, readTvaItems(row, layout))) return { color: 'variants', variants };
  }
  const loki = keys.find(key => 'Loki Edition: ' + TVA_CARD_COLORS[key] === first);
  const custom = keys.find(key => 'Custom Photo: ' + TVA_CARD_COLORS[key] === second);
  if (loki && custom && loki !== custom) return { color: 'mixed', colors: { loki, custom } };
  return { color: keys.find(key => TVA_CARD_COLORS[key] === first) || 'original' };
}

function tvaOrderStatuses(sheet, ids) {
  const count = sheet.getLastRow() - 1;
  if (count < 1) return [];
  const layout = tvaItemLayout(sheet);
  const matches = sheet.getRange(2, 1, count).createTextFinder([...ids].join('|'))
    .useRegularExpression(true).matchEntireCell(true).findAll();
  return matches.map(cell => {
    const row = cell.getRow();
    const saved = sheet.getRange(row, 1, 1, layout.width).getValues()[0];
    const [id, received] = saved;
    const [amount, status] = saved.slice(6, 8);
    const [edition, paymentMethod] = saved.slice(11, 13);
    const state = status === 'Confirmed' ? 'confirmed' : status === 'Cancelled' ? 'cancelled' : 'pending';
    return { id, createdAt: received instanceof Date ? received.toISOString() : null,
      amount, state, paymentMethod: paymentMethod === 'COD' ? 'cod' : 'upi',
      edition: edition === 'Loki Edition' ? 'loki' : edition === 'Custom Photo' ? 'custom' : null,
      items: readTvaItems(saved, layout) };
  });
}

function tvaText(value) {
  return "'" + String(value); // Preserve leading zeroes and prevent input from becoming a Sheets formula.
}

function sendTvaNotification(settings, sheet, row, order, layout) {
  const recipient = settings.getProperty('TVA_NOTIFICATION_EMAIL');
  if (!recipient || order[10] || MailApp.getRemainingDailyQuota() < 1) return;
  if (order[7] === 'Cancelled') return;
  const items = readTvaItems(order, layout);
  const cart = readTvaCart(order, layout);
  const { color, colors, variants } = readTvaColors(order, layout);
  const itemLines = items ? [
    ['Loki Edition', items.loki],
    ['Custom Photo', items.custom],
    ['Marvel Pack 1 (4 posters per pack)', items.pack1],
    ['Marvel Pack 2 (4 posters per pack)', items.pack2]
  ].filter(([, quantity]) => quantity > 0).map(([label, quantity]) => quantity + ' × ' + label)
    : ['Card version: ' + (order[11] || 'Custom Photo')];
  MailApp.sendEmail(recipient, 'Yuzi Gallery ' + (cart ? 'card shop' : 'TVA') + ' order ' + order[0], [
    'Status: ' + order[7],
    'Order ID: ' + order[0],
    'Name: ' + order[2],
    'Phone: ' + order[3],
    'Shipping address: ' + order[4],
    'Pincode: ' + order[5],
    'Total: ₹' + order[6],
    'Payment method: ' + (order[12] || 'UPI'),
    ...(cart ? tvaCartLabels(cart) : ['Card color: ' + tvaColorLabel(color, colors, items, variants), ...itemLines]),
    'Portrait: ' + (order[8] || (cart ? 'No custom portrait' : 'Default Loki portrait')),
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
    const layout = tvaItemLayout(sheet);
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, layout.width).getValues();
    let sent = 0;
    for (let i = 0; i < rows.length && sent < 10; i++) {
      if (!rows[i][0] || rows[i][10] || rows[i][7] === 'Cancelled') continue;
      sendTvaNotification(settings, sheet, i + 2, rows[i], layout);
      sent++;
    }
  } finally {
    lock.releaseLock();
  }
}
