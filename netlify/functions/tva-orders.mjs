import offer from '../generated/tva-offer.json' with { type: 'json' };

const ITEM_KEYS = ['loki', 'custom', 'pack1', 'pack2'];
const WHATSAPP = '917488468139';
const QR_URL = '/qr.jpg';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(data, status = 200) {
    return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function paymentDetails(id, amount, paymentMethod, items) {
    const receipt = { id, amount, paymentMethod, items };
    if (paymentMethod === 'cod') return receipt;
    const message = 'Hi Yuzi Gallery, I have paid ₹' + amount + ' for TVA order ' + id
        + '. I am attaching my payment screenshot for confirmation.';
    const upiId = process.env.TVA_UPI_ID;
    return {
        ...receipt,
        qr: process.env.TVA_QR_URL || QR_URL,
        whatsapp: 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(message),
        upi: upiId ? 'upi://pay?' + new URLSearchParams({ pa: upiId, pn: 'Yuzi Gallery', am: String(amount), cu: 'INR' }) : null
    };
}

async function readStatuses(send, ids) {
    if (!Array.isArray(ids) || !ids.length || ids.length > 25 || ids.some(id => typeof id !== 'string' || !UUID.test(id))) {
        return json({ error: 'Invalid order references.' }, 400);
    }
    const requested = new Set(ids);
    const result = await send({ action: 'status', ids: [...requested] });
    if (!result.ok || !Array.isArray(result.orders)) throw new Error('No order status response');
    const orders = result.orders.filter(order => requested.has(order.id) && ['pending', 'confirmed', 'cancelled'].includes(order.state))
        .map(({ id, createdAt, amount, state, paymentMethod, edition, items }) => ({
            id, createdAt, amount, state, paymentMethod, edition, items: readItems(items) || undefined
        }));
    return json({ orders });
}

function readItems(items) {
    if (!items || ITEM_KEYS.some(key => !Number.isInteger(items[key]) || items[key] < 0 || items[key] > offer.maxQuantity)) return null;
    if (items.loki + items.custom < 1) return null;
    return Object.fromEntries(ITEM_KEYS.map(key => [key, items[key]]));
}

function orderTotal(items, paymentMethod) {
    return offer.comboPrice + (items.loki + items.custom - 1) * offer.extraCardPrice
        + (items.pack1 + items.pack2 - 1) * offer.extraPackPrice
        + (paymentMethod === 'cod' ? offer.codFee : 0);
}

function savedTotalMatches(amount, items, paymentMethod) {
    const fee = paymentMethod === 'cod' ? offer.codFee : 0;
    if (!items) return amount === offer.comboPrice + fee;
    const cards = items.loki + items.custom;
    const packs = items.pack1 + items.pack2;
    // Saved receipts from before the combo offer retain their original price.
    return amount === cards * 130 + packs * 40 + fee || (packs > 0 && amount === orderTotal(items, paymentMethod));
}

function orderFrom(body) {
    const { id, photo, paymentMethod = 'upi' } = body;
    const read = (key) => typeof body[key] === 'string' ? body[key].trim() : '';
    const name = read('customer_name');
    const phone = read('phone');
    const address = read('address');
    const pincode = read('pincode');

    if (typeof id !== 'string' || !UUID.test(id) || !name || name.length > 80) return null;
    if (!/^[6-9][0-9]{9}$/.test(phone) || !/^[1-9][0-9]{5}$/.test(pincode) || address.length < 8 || address.length > 360) return null;
    if (paymentMethod !== 'upi' && paymentMethod !== 'cod') return null;
    const items = readItems(body.items);
    if (!items || items.pack1 + items.pack2 < 1) return null;
    const order = { id, name, phone, address, pincode, paymentMethod, items, offer: offer.version, amount: orderTotal(items, paymentMethod) };
    if (!items.custom) return order;
    if (typeof photo !== 'string' || photo.length > 400000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(photo)) return null;
    const bytes = Buffer.from(photo, 'base64');
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) return null;
    return { ...order, photo };
}

export default async function handler(request) {
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    const url = process.env.TVA_ORDERS_SCRIPT_URL;
    const token = process.env.TVA_ORDERS_TOKEN;
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url || '') || !token) {
        return json({ error: 'Online ordering is not available yet.' }, 503);
    }
    const statusLookup = new URL(request.url).searchParams.get('action') === 'status';
    const send = async payload => {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, ...payload }),
            signal: AbortSignal.timeout(22000)
        });
        if (!response.ok) throw new Error('Order service unavailable');
        return response.json();
    };

    try {
        const raw = await request.text();
        if (raw.length > 405000) return json({ error: 'The upload is too large.' }, 413);
        let body;
        try { body = JSON.parse(raw); } catch { return json({ error: 'Invalid request.' }, 400); }
        if (statusLookup) return await readStatuses(send, body?.ids);
        if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request.' }, 400);
        if (body.offer !== offer.version) return json({ error: 'The TVA offer has changed. Refresh the page to see the current prices before ordering.' }, 409);
        const order = orderFrom(body);
        if (!order) return json({ error: 'Check your card and poster quantities, portrait, and shipping details.' }, 400);

        const result = await send({ order });
        const paymentMethod = result.paymentMethod || 'upi';
        const items = readItems(result.items);
        if (!result.ok || result.id !== order.id || !['upi', 'cod'].includes(paymentMethod) ||
            !savedTotalMatches(result.amount, items, paymentMethod)) {
            throw new Error('No order acknowledgement');
        }
        if (result.confirmed) return json({ error: 'This order has already been confirmed.' }, 409);
        if (result.cancelled) return json({ error: 'This order was cancelled. Place a new order to continue.' }, 409);
        return json(paymentDetails(order.id, result.amount, paymentMethod, items || undefined), 201);
    } catch {
        return json({ error: statusLookup ? 'Order status is temporarily unavailable.' : 'We couldn’t verify the saved order. Please retry before paying.' }, 502);
    }
}

export const config = { path: '/api/tva-orders' };
