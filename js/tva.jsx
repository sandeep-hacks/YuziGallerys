const TVA_API = '/api/tva-orders';
const TVA_RECEIPT_KEY = 'yuziTvaReceipt';
const TVA_HISTORY_KEY = 'yuziTvaOrderRefs';
const TVA_EDITION_NAMES = { loki: 'Loki Edition', custom: 'Custom Photo' };
const TVA_POSTER_PACKS = [
    Array.from({ length: 4 }, (_, index) => `/assets/tva-poster-${String(index + 1).padStart(2, '0')}.jpg`),
    Array.from({ length: 4 }, (_, index) => `/assets/tva-poster-${String(index + 5).padStart(2, '0')}.jpg`)
];
const SHOP_THEME_KEY = 'yuziShopTheme';
const ShopThemeContext = React.createContext(null);

function readShopTheme() {
    try {
        const saved = localStorage.getItem(SHOP_THEME_KEY);
        return saved === 'light' || saved === 'dark' ? saved : null;
    } catch {
        return null;
    }
}

function ShopThemeProvider({ defaultTheme, children }) {
    const [preference, setPreference] = React.useState(readShopTheme);
    const theme = preference ?? defaultTheme;

    React.useLayoutEffect(() => {
        document.documentElement.dataset.shopTheme = theme;
    }, [theme]);

    React.useEffect(() => {
        const sync = event => {
            if (event.key === SHOP_THEME_KEY || event.key === null) setPreference(readShopTheme());
        };
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, []);

    function toggleTheme() {
        const next = theme === 'dark' ? 'light' : 'dark';
        setPreference(next);
        try { localStorage.setItem(SHOP_THEME_KEY, next); } catch { /* Keep the choice for this visit. */ }
    }

    return <ShopThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ShopThemeContext.Provider>;
}

function ShopThemeSwitch() {
    const { theme, toggleTheme } = React.useContext(ShopThemeContext);
    const dark = theme === 'dark';
    const target = dark ? 'Light' : 'Dark';
    return <button type="button" role="switch" aria-label="Dark mode" aria-checked={dark}
        title={'Switch to ' + target.toLowerCase() + ' mode'} className="shop-theme-switch" onClick={toggleTheme}>
        <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
        <span className="shop-theme-label" aria-hidden="true">{target}</span>
    </button>;
}

function readTvaReceipt() {
    try { return JSON.parse(sessionStorage.getItem(TVA_RECEIPT_KEY) || 'null'); }
    catch { return null; }
}

function readTvaHistory() {
    const recent = readTvaReceipt()?.id;
    try {
        const orders = JSON.parse(localStorage.getItem(TVA_HISTORY_KEY) || '[]');
        const ids = Array.isArray(orders) ? orders.filter(id => typeof id === 'string') : [];
        return [...new Set([recent, ...ids].filter(Boolean))].slice(0, 25);
    } catch {
        return recent ? [recent] : [];
    }
}

function rememberTvaOrder(id) {
    try {
        localStorage.setItem(TVA_HISTORY_KEY, JSON.stringify([...new Set([id, ...readTvaHistory()])].slice(0, 25)));
    } catch { /* The active receipt remains available in this session. */ }
}

async function tvaRequest(query = '', options = {}) {
    const response = await fetch(TVA_API + query, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The order service is unavailable. Please try again.');
    return data;
}

function fetchTvaStatuses(ids, signal) {
    return tvaRequest('?action=status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
        signal
    });
}

async function tvaPortrait(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
        throw new Error('Choose a JPG, PNG or WebP photo under 10 MB.');
    }
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 540;
    const width = Math.min(bitmap.width, bitmap.height * canvas.width / canvas.height);
    const height = Math.min(bitmap.height, bitmap.width * canvas.height / canvas.width);
    const context = canvas.getContext('2d');
    context.fillStyle = '#e7c5a6';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, (bitmap.width - width) / 2, (bitmap.height - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.85);
}

const TVA_CARD_VERSIONS = [
    { id: 'original', label: 'Original', artwork: '/assets/loki-card-artwork.png' },
    { id: 'red', label: 'Red Version', artwork: '/assets/tva-card-red.png' },
    { id: 'blue', label: 'Blue Version', artwork: '/assets/tva-card-blue.png' }
];

function CardShowcase({ version, title }) {
    const [rotation, setRotation] = React.useState(-16);
    const [moving, setMoving] = React.useState(false);
    const drag = React.useRef(null);
    const back = Math.cos(rotation * Math.PI / 180) < 0;
    React.useEffect(() => setRotation(-16), [version.id]);

    return <div className="tva-viewer" data-version={version.id}
        style={{
            '--tva-card-artwork': `url("${version.artwork}")`,
            '--tva-card-back-artwork': version.backArtwork ? `url("${version.backArtwork}")` : undefined
        }}>
        <div className="tva-orbit" aria-hidden="true"></div>
        <div className="tva-scene" aria-label={'Interactive 3D ' + title + ' preview'}
            onPointerDown={event => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { x: event.clientX, rotation };
                setMoving(true);
            }}
            onPointerMove={event => {
                if (!drag.current) return;
                setRotation(drag.current.rotation + (event.clientX - drag.current.x) * 0.8);
            }}
            onLostPointerCapture={() => { drag.current = null; setMoving(false); }}>
            <div className={'tva-model' + (moving ? ' is-moving' : '')} style={{ transform: 'rotateX(6deg) rotateY(' + rotation + 'deg) rotateZ(5deg)' }}>
                <div className="tva-face tva-front" role="img"
                    aria-label={version.label + ' ' + title + ' front'}
                    aria-hidden={back} />
                <div className="tva-face tva-back" role="img"
                    aria-label={version.label + ' ' + title + ' back'} aria-hidden={!back} />
            </div>
        </div>
        <div className="tva-view-controls">
            <span className="tva-drag-hint" aria-hidden="true">↔ Drag to rotate</span>
            <button type="button" onClick={() => setRotation(angle => angle + 180)}>↻ Show {back ? 'front' : 'back'}</button>
        </div>
    </div>;
}

function TvaCard({ version, onVersionChange, variants, canEdit, onQuantityChange }) {
    return (
        <div className="tva-gallery">
            <CardShowcase version={version} title="TVA card" />
            <div className="tva-versions" role="group" aria-label="Loki Edition colors">
                {TVA_CARD_VERSIONS.map(option => (
                    <div key={option.id} className="tva-version" data-selected={option.id === version.id}>
                        <button type="button" aria-pressed={option.id === version.id} onClick={() => onVersionChange(option.id)}>
                            <img src={option.artwork} alt="" width="1536" height="1024" />
                            <span>{option.label}</span>
                        </button>
                        {canEdit && <TvaCardQuantity edition="loki" color={option.id} variants={variants}
                            onChange={step => {
                                onQuantityChange('loki', option.id, step);
                                if (step > 0) onVersionChange(option.id);
                            }} />}
                    </div>
                ))}
            </div>
        </div>
    );
}

function ShopNavigation({ page = 'cards', area = 'cards', cartCount = 0, children }) {
    const posters = area === 'posters';
    const selected = ['cart', 'card-cart', 'card-checkout', 'card-receipt'].includes(page) ? 'cart'
        : page === 'orders' ? 'orders' : area;
    const links = [
        { id: 'cards', text: 'Cards', href: '/#cards', icon: 'fa-id-card' },
        { id: 'orders', text: 'Orders', href: posters ? '/posters/#my-orders' : '/#tva-orders', icon: 'fa-box-open' },
        { id: 'cart', text: 'Cart', href: posters ? '/posters/#cart' : '/#card-cart', icon: 'fa-shopping-bag' }
    ];
    return (
        <header className="shop-navigation" data-shop-area={area}>
            <div className="shop-navigation-bar">
                <a href={posters ? '/posters/' : '/'} className="shop-navigation-brand">
                    <span aria-hidden="true">Y</span> Yuzi Gallery
                </a>
                <nav className="shop-navigation-links" aria-label="Shop sections">
                    {links.map(link => {
                        const isCart = link.id === 'cart';
                        return <a key={link.id} href={link.href}
                            id={posters && isCart ? 'cart-link' : undefined}
                            aria-current={selected === link.id ? 'page' : undefined}>
                            <i className={'fas ' + link.icon} id={posters && isCart ? 'cart-icon' : undefined} aria-hidden="true" />
                            <span>{link.text}</span>
                            {isCart && cartCount > 0 && <span className="shop-navigation-count" aria-label={cartCount + ' items in cart'}>{cartCount}</span>}
                        </a>;
                    })}
                </nav>
                <div className="shop-navigation-tools">
                    <a className="shop-navigation-posters" href="/posters/" aria-current={selected === 'posters' ? 'page' : undefined}>
                        <i className="fas fa-image" aria-hidden="true" /> Posters
                    </a>
                    <ShopThemeSwitch />
                </div>
            </div>
            {children}
        </header>
    );
}

function TvaOrderCelebration() {
    return <div className="tva-celebration" aria-hidden="true">
        <span>✓</span>
        {Array.from({ length: 12 }, (_, index) => <i key={index} style={{ '--spark': index }} />)}
    </div>;
}

function TvaOrderHistory() {
    const [ids] = React.useState(readTvaHistory);
    const [orders, setOrders] = React.useState([]);
    const [busy, setBusy] = React.useState(ids.length > 0);
    const [error, setError] = React.useState('');
    const request = React.useRef(null);

    async function refresh() {
        request.current?.abort();
        const controller = new AbortController();
        request.current = controller;
        setBusy(true);
        setError('');
        try {
            const result = await fetchTvaStatuses(ids, controller.signal);
            if (!controller.signal.aborted) setOrders(result.orders);
        } catch (err) {
            if (!controller.signal.aborted) setError(err.message);
        } finally {
            if (!controller.signal.aborted) setBusy(false);
        }
    }

    React.useEffect(() => {
        window.scrollTo(0, 0);
        if (ids.length) refresh();
        return () => request.current?.abort();
    }, []);

    const summary = new Map(orders.map(order => [order.id, order]));
    const currentReceipt = readTvaReceipt();

    return <div className="tva-page">
        <ShopNavigation page="orders" cartCount={readCardCart().reduce((sum, line) => sum + line.quantity, 0)} />
        <main className="tva-main tva-history" aria-labelledby="tva-history-title">
            <header className="tva-history-head">
                <div>
                    <h1 id="tva-history-title">Card order history</h1>
                    <p>Orders placed in this browser appear here.</p>
                </div>
                {ids.length > 0 && <button className="tva-secondary" type="button" onClick={refresh} disabled={busy}>Refresh status</button>}
            </header>
            {error && <p className="tva-error" role="alert">{error}</p>}
            {ids.length === 0 && <div className="tva-history-order"><p>You haven’t placed a card shop order in this browser yet.</p><a href="#cards" className="tva-primary">Shop cards</a></div>}
            {ids.length > 0 && <ul className="tva-history-list" aria-busy={busy}>
                {ids.map(id => {
                    const order = summary.get(id);
                    const label = order?.state === 'confirmed' ? 'Payment confirmed' : order?.state === 'cancelled' ? 'Cancelled'
                        : order?.state === 'pending' ? order.paymentMethod === 'cod' ? 'Payment due on delivery' : 'Awaiting WhatsApp confirmation'
                        : busy ? 'Checking status…' : 'Status unavailable';
                    return <li key={id} className="tva-history-order">
                        <div>
                            <h2>{order?.edition === 'loki' ? 'Loki Edition' : order?.edition === 'custom' ? 'Custom Photo' : 'Card shop order'}</h2>
                            <p className="tva-order-id">{id}</p>
                        </div>
                        <div className="tva-history-meta">
                            {order?.createdAt && <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</time>}
                            {order && <strong>₹{order.amount} · {order.paymentMethod === 'cod' ? 'COD' : 'UPI'}</strong>}
                            <span className="tva-history-status" data-state={order?.state ?? 'unknown'}>{label}</span>
                            {order?.state === 'pending' && order.paymentMethod === 'upi' && currentReceipt?.id === id && <a href="#card-receipt" className="tva-secondary">View UPI receipt</a>}
                        </div>
                    </li>;
                })}
            </ul>}
        </main>
    </div>;
}

function TvaQuantity({ label, quantity, canRemove, atLimit, onChange, compact = false }) {
    return <div className={compact ? 'tva-add-on-buttons tva-picker-stepper' : 'tva-add-on-buttons'}
        data-empty={quantity === 0}>
        {canRemove && <button type="button" aria-label={`Remove ${label}`} onClick={() => onChange(-1)}>−</button>}
        {(!compact || quantity > 0) && <output aria-label={`${label} quantity`}>{quantity}</output>}
        <button type="button" aria-label={`Add ${label}`} disabled={atLimit} onClick={() => onChange(1)}>
            {compact && quantity === 0 ? '+ Add' : '+'}
        </button>
    </div>;
}

function tvaCardVersion(color) {
    return TVA_CARD_VERSIONS.find(option => option.id === color) || TVA_CARD_VERSIONS[0];
}

function TvaCardQuantity({ edition, color, variants, onChange, compact }) {
    const quantity = variants.find(item => item.edition === edition && item.color === color)?.quantity ?? 0;
    return <TvaQuantity label={`${TVA_EDITION_NAMES[edition]} ${tvaCardVersion(color).label}`}
        quantity={quantity} canRemove={quantity > 0} atLimit={quantity >= CARD_CATALOG.maxQuantity}
        onChange={onChange} compact={compact} />;
}

function TvaEditionPicker({ edition, color, variants, onColorChange, onQuantityChange }) {
    const title = TVA_EDITION_NAMES[edition];
    const version = tvaCardVersion(color);
    return <section className="tva-card-picker" aria-labelledby={`tva-picker-${edition}`}>
        <header className="tva-picker-header">
            <span className="tva-picker-art" data-side={edition === 'loki' ? 'front' : 'back'}
                style={{ backgroundImage: `url("${version.artwork}")` }} aria-hidden="true" />
            <div>
                <h3 id={`tva-picker-${edition}`}>{title}</h3>
                <p>{edition === 'loki' ? 'Ready-made with the Loki portrait' : 'Printed with your portrait'}</p>
            </div>
        </header>
        <div className="tva-picker-actions">
            <div className="tva-picker-colors" role="group" aria-label={`${title} color`}>
                {TVA_CARD_VERSIONS.map(option => {
                    const quantity = variants.find(item => item.edition === edition && item.color === option.id)?.quantity ?? 0;
                    return <label key={option.id} className="tva-color-option" data-card-color={option.id}>
                        <input className="tva-color-radio" type="radio" name={`tva-color-${edition}`} value={option.id}
                            aria-label={quantity > 0 ? `${option.label}, ${quantity} added` : option.label}
                            checked={color === option.id} onChange={() => onColorChange(edition, option.id)} />
                        <span className="tva-color-dot" aria-hidden="true" />
                        <span>{option.label.replace(' Version', '')}</span>
                        {quantity > 0 && <span className="tva-color-count" aria-hidden="true">{quantity}</span>}
                    </label>;
                })}
            </div>
            <TvaCardQuantity edition={edition} color={color} variants={variants} compact
                onChange={step => onQuantityChange(edition, color, step)} />
        </div>
    </section>;
}

function tvaOrderItems(items, variants, colors) {
    const cards = variants ?? Object.keys(TVA_EDITION_NAMES).map(edition => ({
        edition, color: colors?.[edition], quantity: items[edition]
    }));
    return [...cards.map(({ edition, color, quantity }) =>
        [quantity, `${TVA_EDITION_NAMES[edition]} (${tvaCardVersion(color).label})`]),
        [items.pack1, 'Pack 1'], [items.pack2, 'Pack 2']]
        .filter(([quantity]) => quantity > 0).map(([quantity, label]) => `${quantity} × ${label}`).join(' · ');
}
