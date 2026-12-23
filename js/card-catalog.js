const CARD_CATALOG = (() => {
    const minimum = 170;
    const codFee = 70;
    const cardPrice = 130;
    const packPrice = 40;
    const maxQuantity = 99;
    const colors = { original: 'Original', red: 'Red Version', blue: 'Blue Version' };
    const editions = { loki: 'Loki Edition', custom: 'Custom Photo' };
    const products = {
        ...Object.fromEntries(Object.entries(editions).flatMap(([edition, name]) =>
            Object.entries(colors).map(([color, version]) => [
                `tva-${edition}-${color}`, { label: `TVA ${name} (${version})`, price: cardPrice, edition, color }
            ]))),
        'oscorp-id': { label: 'Oscorp ID Card', price: cardPrice },
        'marvel-pack-1': { label: 'Marvel Pack 1', price: packPrice },
        'marvel-pack-2': { label: 'Marvel Pack 2', price: packPrice }
    };

    function normalize(cart) {
        if (!Array.isArray(cart) || cart.length > Object.keys(products).length) return null;
        const ids = new Set();
        for (const line of cart) {
            if (!line || typeof line.id !== 'string' || !Object.hasOwn(products, line.id) || !Number.isInteger(line.quantity) ||
                line.quantity < 1 || line.quantity > maxQuantity || ids.has(line.id)) return null;
            ids.add(line.id);
        }
        return cart.map(({ id, quantity }) => ({ id, quantity })).sort((a, b) => a.id.localeCompare(b.id));
    }

    function subtotal(cart) {
        return cart.reduce((sum, line) => sum + products[line.id].price * line.quantity, 0);
    }

    return { minimum, codFee, cardPrice, packPrice, maxQuantity, products, normalize, subtotal };
})();

if (typeof module !== 'undefined') module.exports = CARD_CATALOG;
