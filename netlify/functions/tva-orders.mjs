import marvelPosters from '../generated/marvel-posters.json' with { type: 'json' };
import cardCatalog from '../../js/card-catalog.js';

const PRICES = { upi: 170, cod: 240 };
const CARD_COLORS = ['original', 'red', 'blue'];
const EXTRA_CARD_PRICE = 100;
const EXTRA_PACK_PRICE = 30;
const MAX_EXTRAS = 98;
const NO_EXTRAS = { loki: 0, custom: 0, pack1: 0, pack2: 0 };
const WHATSAPP = '917488468139';
const QR_URL = '/qr.jpg';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(data, status = 200) {
    return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function paymentDetails(id, amount, paymentMethod, items, color, colors, variants) {
    const receipt = { id, amount, paymentMethod, color };
    if (colors) receipt.colors = colors;
    if (variants) receipt.variants = variants;
    if (variants || (items && items.loki + items.custom + items.pack1 + items.pack2 > 2)) receipt.items = items;
    if (paymentMethod === 'cod') return receipt;
    const message = 'Hi Yuzi Gallery, I have paid ₹' + amount + ' for order ' + id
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
        .map(({ id, createdAt, amount, state, paymentMethod, edition }) => ({ id, createdAt, amount, state, paymentMethod, edition }));
    return json({ orders });
}

function posterPack(index) {
    const start = index * 4;
    return marvelPosters.slice(start, start + 4);
}

function validQuantity(quantity, maximum) {
    return Number.isInteger(quantity) && quantity >= 0 && quantity <= maximum;
}

function savedItems(items) {
    const keys = ['loki', 'custom', 'pack1', 'pack2'];
    if (!items || !keys.every(key => validQuantity(items[key], MAX_EXTRAS + 1))) return null;
    return Object.fromEntries(keys.map(key => [key, items[key]]));
}

function editionColors(colors) {
    const { loki, custom } = colors ?? {};
    return CARD_COLORS.includes(loki) && CARD_COLORS.includes(custom) ? { loki, custom } : null;
}

function cardVariants(value) {
    if (!Array.isArray(value) || !value.length || value.length > 6 ||
        !value.every(item => item && ['loki', 'custom'].includes(item.edition) && CARD_COLORS.includes(item.color) &&
            validQuantity(item.quantity, MAX_EXTRAS + 1) && item.quantity > 0)) return null;
    if (new Set(value.map(item => item.edition + '/' + item.color)).size !== value.length) return null;
    return value.map(({ edition, color, quantity }) => ({ edition, color, quantity }));
}

function matchesSavedTotal(amount, paymentMethod, items) {
    if (!items) return amount === PRICES[paymentMethod];
    const cards = items.loki + items.custom;
    const packs = items.pack1 + items.pack2;
    const combo = PRICES[paymentMethod] + (cards - 1) * EXTRA_CARD_PRICE + (packs - 1) * EXTRA_PACK_PRICE;
    const previousTotal = cards * 130 + packs * 40 + (PRICES[paymentMethod] - PRICES.upi);
    return (cards > 0 && packs > 0 && amount === combo) || (cards > 0 && amount === previousTotal);
}

function orderFrom(body, cart) {
    const { id, edition, color = 'original', photo, posterPack: selectedPosterPack, paymentMethod = 'upi', extras = NO_EXTRAS } = body;
    const read = (key) => typeof body[key] === 'string' ? body[key].trim() : '';
    const name = read('customer_name');
    const phone = read('phone');
    const address = read('address');
    const pincode = read('pincode');

    if (typeof id !== 'string' || !UUID.test(id) || !name || name.length > 80) return null;
    if (!/^[6-9][0-9]{9}$/.test(phone) || !/^[1-9][0-9]{5}$/.test(pincode) || address.length < 8 || address.length > 360) return null;
    if (paymentMethod !== 'upi' && paymentMethod !== 'cod') return null;
    const order = { id, name, phone, address, pincode, paymentMethod };
    if (cart) {
        const amount = cardCatalog.subtotal(cart) + (paymentMethod === 'cod' ? cardCatalog.codFee : 0);
        const requiresPortrait = cart.some(line => cardCatalog.products[line.id].edition === 'custom');
        return withPortrait({ ...order, offer: 'card-cart', cart, amount }, Number(requiresPortrait), photo);
    }
    if (![0, 1].includes(selectedPosterPack) || !extras) return null;
    const { loki, custom = 0, pack1, pack2 } = extras;
    if (![pack1, pack2].every(quantity => validQuantity(quantity, MAX_EXTRAS))) return null;
    const packs = { pack1: Number(selectedPosterPack === 0) + pack1, pack2: Number(selectedPosterPack === 1) + pack2 };

    if (body.variants !== undefined) {
        const variants = cardVariants(body.variants);
        if (!variants) return null;
        const items = variants.reduce((totals, item) => {
            totals[item.edition] += item.quantity;
            return totals;
        }, { loki: 0, custom: 0, ...packs });
        if (!savedItems(items)) return null;
        const amount = PRICES[paymentMethod] + (items.loki + items.custom - 1) * EXTRA_CARD_PRICE + (pack1 + pack2) * EXTRA_PACK_PRICE;
        // Previous order scripts reject this color value before writing a row.
        return withPortrait({ ...order, color: 'variants', variants, items, amount, offer: 'combo-addons' }, items.custom, photo);
    }

    if (!['loki', 'custom'].includes(edition) || !CARD_COLORS.includes(color)) return null;
    const colors = body.colors === undefined ? { loki: color, custom: color } : editionColors(body.colors);
    if (!colors) return null;
    if (![loki, custom].every(quantity => validQuantity(quantity, MAX_EXTRAS))) return null;
    const extraAmount = (loki + custom) * EXTRA_CARD_PRICE + (pack1 + pack2) * EXTRA_PACK_PRICE;
    const customCards = Number(edition === 'custom') + custom;
    order.color = colors[edition];
    order.amount = PRICES[paymentMethod] + extraAmount;
    if (extraAmount > 0) {
        // Use the existing Google order service's quantity-based combo payload for add-ons.
        order.offer = 'combo-addons';
        order.items = {
            loki: Number(edition === 'loki') + loki,
            custom: customCards,
            ...packs
        };
        if (order.items.loki > 0 && customCards > 0 && colors.loki !== colors.custom) {
            // Older order scripts reject this value before saving an incomplete color selection.
            order.color = 'mixed';
            order.colors = colors;
        }
    } else {
        order.edition = edition;
        order.posterPack = selectedPosterPack;
        order.posters = posterPack(selectedPosterPack);
    }
    return withPortrait(order, customCards, photo);
}

function withPortrait(order, customCards, photo) {
    if (customCards === 0) return order;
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
        let cart;
        if (body?.cart !== undefined) {
            cart = cardCatalog.normalize(body.cart);
            if (!cart) return json({ error: 'Check the items and quantities in your cart.' }, 400);
            if (cardCatalog.subtotal(cart) < cardCatalog.minimum) {
                return json({ error: `Add at least ₹${cardCatalog.minimum} of items before checkout.` }, 400);
            }
        }
        const order = body && typeof body === 'object' && !Array.isArray(body) ? orderFrom(body, cart) : null;
        if (!order) return json({ error: 'Check your portrait and shipping details.' }, 400);

        const result = await send({ order });
        const paymentMethod = result.paymentMethod || 'upi';
        if (!result.ok || result.id !== order.id) throw new Error('No order acknowledgement');
        if (result.confirmed) return json({ error: 'This order has already been confirmed.' }, 409);
        if (result.cancelled) return json({ error: 'This order was cancelled. Place a new order to continue.' }, 409);
        if (order.cart) {
            const savedCart = cardCatalog.normalize(result.cart);
            if (!savedCart || order.amount !== result.amount || order.paymentMethod !== paymentMethod ||
                JSON.stringify(savedCart) !== JSON.stringify(order.cart)) throw new Error('No cart acknowledgement');
            return json({ ...paymentDetails(order.id, result.amount, paymentMethod), cart: savedCart }, 201);
        }
        const items = savedItems(result.items);
        const color = result.color ?? 'original';
        if (!Object.hasOwn(PRICES, paymentMethod) || !matchesSavedTotal(result.amount, paymentMethod, items)) {
            throw new Error('No order acknowledgement');
        }
        const colors = color === 'mixed' ? editionColors(result.colors) : null;
        const variants = color === 'variants' ? cardVariants(result.variants) : null;
        const validMixedColor = colors && colors.loki !== colors.custom && items?.loki > 0 && items.custom > 0;
        const validVariantColors = variants && items && ['loki', 'custom'].every(edition => items[edition] === variants.reduce(
            (total, item) => total + (item.edition === edition ? item.quantity : 0), 0));
        const validColor = CARD_COLORS.includes(color) || validMixedColor || validVariantColors;
        const matchesVariants = !order.variants || (validVariantColors && variants.length === order.variants.length &&
            items.pack1 === order.items.pack1 && items.pack2 === order.items.pack2 &&
            order.variants.every(item => variants.some(saved => saved.edition === item.edition &&
                saved.color === item.color && saved.quantity === item.quantity)));
        if (!validColor || (!result.color && order.color !== 'original') ||
            !matchesVariants || (order.colors && (colors?.loki !== order.colors.loki || colors?.custom !== order.colors.custom))) {
            throw new Error('No card color acknowledgement');
        }
        return json(paymentDetails(order.id, result.amount, paymentMethod, items, color, colors, variants), 201);
    } catch {
        return json({ error: statusLookup ? 'Order status is temporarily unavailable.' : 'We couldn’t verify the saved order. Please retry before paying.' }, 502);
    }
}

export const config = { path: '/api/tva-orders' };
