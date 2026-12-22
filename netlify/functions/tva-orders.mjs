import marvelPosters from '../generated/marvel-posters.json' with { type: 'json' };

const PRICES = { upi: 170, cod: 240 };
const WHATSAPP = '917488468139';
const QR_URL = '/qr.jpg';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(data, status = 200) {
    return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function paymentDetails(id, amount, paymentMethod) {
    if (paymentMethod === 'cod') return { id, amount, paymentMethod };
    const message = 'Hi Yuzi Gallery, I have paid ₹' + amount + ' for TVA order ' + id
        + '. I am attaching my payment screenshot for confirmation.';
    const upiId = process.env.TVA_UPI_ID;
    return {
        id, amount, paymentMethod,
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
        .map(({ id, createdAt, amount, state, paymentMethod, edition }) => ({ id, createdAt, amount, state, paymentMethod, edition }));
    return json({ orders });
}

function posterPack(index) {
    const start = index * 4;
    return marvelPosters.slice(start, start + 4);
}

function orderFrom(body) {
    const { id, edition, photo, posterPack: selectedPosterPack, paymentMethod = 'upi' } = body;
    const read = (key) => typeof body[key] === 'string' ? body[key].trim() : '';
    const name = read('customer_name');
    const phone = read('phone');
    const address = read('address');
    const pincode = read('pincode');

    if (typeof id !== 'string' || !UUID.test(id) || !name || name.length > 80) return null;
    if (!/^[6-9][0-9]{9}$/.test(phone) || !/^[1-9][0-9]{5}$/.test(pincode) || address.length < 8 || address.length > 360) return null;
    if (paymentMethod !== 'upi' && paymentMethod !== 'cod') return null;
    if (!Number.isInteger(selectedPosterPack) || selectedPosterPack < 0 || selectedPosterPack > 1) return null;
    const order = { id, name, phone, address, pincode, edition, paymentMethod, posterPack: selectedPosterPack, posters: posterPack(selectedPosterPack), amount: PRICES[paymentMethod] };
    if (edition === 'loki') return order;
    if (edition !== 'custom') return null;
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
        const order = body && typeof body === 'object' && !Array.isArray(body) ? orderFrom(body) : null;
        if (!order) return json({ error: 'Check your portrait and shipping details.' }, 400);

        const result = await send({ order });
        const paymentMethod = result.paymentMethod || 'upi';
        if (!result.ok || result.id !== order.id || !Object.hasOwn(PRICES, paymentMethod) || result.amount !== PRICES[paymentMethod]) {
            throw new Error('No order acknowledgement');
        }
        if (result.confirmed) return json({ error: 'This order has already been confirmed.' }, 409);
        return json(paymentDetails(order.id, result.amount, paymentMethod), 201);
    } catch {
        return json({ error: statusLookup ? 'Order status is temporarily unavailable.' : 'We couldn’t verify the saved order. Please retry before paying.' }, 502);
    }
}

export const config = { path: '/api/tva-orders' };
