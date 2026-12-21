const PRICE = 170;
const WHATSAPP = '917488468139';
const QR_URL = 'https://ik.imagekit.io/gbhkmaml0k/Anime%20Movies/qr.png?updatedAt=1759079056580';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ORDER_COLUMNS = 'id,created_at,card_name,customer_name,phone,address,pincode,poster,amount_rupees,confirmed_at';

function json(data, status = 200) {
    return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function paymentDetails(id, amount) {
    const message = 'Hi Yuzi Gallery, I have paid ₹' + amount + ' for TVA order ' + id
        + '. I am attaching my payment screenshot for confirmation.';
    const upiId = process.env.TVA_UPI_ID;
    return {
        id, amount,
        qr: process.env.TVA_QR_URL || QR_URL,
        whatsapp: 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(message),
        upi: upiId ? 'upi://pay?' + new URLSearchParams({ pa: upiId, pn: 'Yuzi Gallery', am: String(amount), cu: 'INR' }) : null
    };
}

function orderFrom(body) {
    const { id, poster, photo } = body;
    const read = (key) => typeof body[key] === 'string' ? body[key].trim() : '';
    const card_name = read('card_name');
    const customer_name = read('customer_name');
    const phone = read('phone');
    const address = read('address');
    const pincode = read('pincode');

    if (typeof id !== 'string' || !UUID.test(id) || !['01', '02', '03'].includes(poster)) return null;
    if (!card_name || card_name.length > 28 || !customer_name || customer_name.length > 80) return null;
    if (!/^[6-9][0-9]{9}$/.test(phone) || !/^[1-9][0-9]{5}$/.test(pincode) || address.length < 8 || address.length > 360) return null;
    if (typeof photo !== 'string' || photo.length > 400000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(photo)) return null;
    const bytes = Buffer.from(photo, 'base64');
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) return null;
    return { id, card_name, customer_name, phone, address, pincode, poster, photo, amount_rupees: PRICE };
}

export default async function handler(request) {
    const url = new URL(request.url);
    const action = url.searchParams.get('action') || 'create';
    const methods = { create: 'POST', login: 'POST', list: 'GET', photo: 'GET', confirm: 'PATCH' };
    if (!Object.hasOwn(methods, action)) return json({ error: 'Unknown action.' }, 404);
    if (request.method !== methods[action]) return json({ error: 'Method not allowed.' }, 405);

    const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
    const secret = process.env.SUPABASE_SECRET_KEY;
    const authKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    const ownerId = process.env.TVA_ADMIN_USER_ID;
    if (!base || !secret || !authKey || !ownerId) {
        return json({ error: 'Online ordering is not available yet.' }, 503);
    }
    const adminDb = (query, options = {}) => fetch(base + '/rest/v1/tva_orders' + query, {
        ...options, headers: { apikey: secret, 'Content-Type': 'application/json', ...options.headers }
    });
    const auth = (path, options = {}) => fetch(base + '/auth/v1/' + path, {
        ...options, headers: { apikey: authKey, 'Content-Type': 'application/json', ...options.headers }
    });

    try {
        if (action === 'create' || action === 'login') {
            const bodyText = await request.text();
            if (bodyText.length > 405000) return json({ error: 'The upload is too large.' }, 413);
            let body;
            try { body = JSON.parse(bodyText); } catch { return json({ error: 'Invalid request.' }, 400); }
            if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request.' }, 400);

            if (action === 'login') {
                const { email, password } = body;
                if (typeof email !== 'string' || typeof password !== 'string' || email.length > 320 || password.length > 512) {
                    return json({ error: 'Enter your seller email and password.' }, 400);
                }
                const result = await auth('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
                const session = await result.json();
                if (!result.ok || session.user?.id !== ownerId) return json({ error: 'Seller sign-in failed.' }, 401);
                return json({ token: session.access_token });
            }

            const order = orderFrom(body);
            if (!order) return json({ error: 'Check your card details, portrait and India shipping address.' }, 400);
            const saved = await adminDb('?on_conflict=id&select=id,amount_rupees', {
                method: 'POST',
                headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
                body: JSON.stringify(order)
            });
            if (!saved.ok) throw new Error('insert');

            const [created] = await saved.json();
            if (created) return json(paymentDetails(created.id, created.amount_rupees), 201);
            const existing = await adminDb('?id=eq.' + order.id + '&select=amount_rupees,confirmed_at');
            if (!existing.ok) throw new Error('lookup');
            const [previous] = await existing.json();
            if (!previous) throw new Error('missing order');
            if (previous.confirmed_at) return json({ error: 'This order has already been confirmed.' }, 409);
            return json(paymentDetails(order.id, previous.amount_rupees));
        }

        const token = request.headers.get('Authorization');
        if (!token?.startsWith('Bearer ')) return json({ error: 'Sign in as the seller.' }, 401);
        const user = await auth('user', { headers: { Authorization: token } });
        if (!user.ok || (await user.json()).id !== ownerId) return json({ error: 'Your seller session has expired.' }, 401);

        if (action === 'list') {
            const page = Math.max(0, Math.min(100000, Number.parseInt(url.searchParams.get('page'), 10) || 0));
            const rows = await adminDb('?select=' + ORDER_COLUMNS + '&order=created_at.desc,id.desc&limit=26&offset=' + page * 25);
            if (!rows.ok) throw new Error('list');
            const orders = await rows.json();
            return json({ orders: orders.slice(0, 25), more: orders.length > 25 });
        }

        const id = url.searchParams.get('id') || '';
        if (!UUID.test(id)) return json({ error: 'Invalid order reference.' }, 400);
        if (action === 'photo') {
            const response = await adminDb('?id=eq.' + id + '&select=photo');
            if (!response.ok) throw new Error('photo');
            const [order] = await response.json();
            if (!order) return json({ error: 'Order not found.' }, 404);
            return new Response(Buffer.from(order.photo, 'base64'), {
                headers: { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }
            });
        }

        const response = await adminDb('?id=eq.' + id + '&confirmed_at=is.null&select=confirmed_at', {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({ confirmed_at: new Date().toISOString() })
        });
        if (!response.ok) throw new Error('confirm');
        const [confirmed] = await response.json();
        if (confirmed) return json(confirmed);
        const previous = await adminDb('?id=eq.' + id + '&select=confirmed_at');
        if (!previous.ok) throw new Error('confirmation lookup');
        const [order] = await previous.json();
        return order ? json(order) : json({ error: 'Order not found.' }, 404);
    } catch {
        return json({ error: 'The order service is temporarily unavailable. Please try again.' }, 502);
    }
}

export const config = { path: '/api/tva-orders' };
