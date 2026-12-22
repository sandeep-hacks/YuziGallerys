const TVA_API = '/api/tva-orders';
const TVA_RECEIPT_KEY = 'yuziTvaReceipt';
const TVA_HISTORY_KEY = 'yuziTvaOrderRefs';
const TVA_BASE_PRICE = 170;
const TVA_COD_FEE = 70;
const TVA_EXTRA_CARD_PRICE = 100;
const TVA_EXTRA_PACK_PRICE = 30;
const TVA_MAX_EXTRAS = 98;
const TVA_NO_EXTRAS = { pack1: 0, pack2: 0 };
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

function TvaCard({ version, onVersionChange, variants, canEdit, onQuantityChange }) {
    const [rotation, setRotation] = React.useState(-16);
    const [moving, setMoving] = React.useState(false);
    const drag = React.useRef(null);
    const back = Math.cos(rotation * Math.PI / 180) < 0;
    React.useEffect(() => setRotation(-16), [version.id]);

    return (
        <div className="tva-gallery">
            <div className="tva-viewer" data-version={version.id}
                style={{ '--tva-card-artwork': `url("${version.artwork}")` }}>
                <div className="tva-orbit" aria-hidden="true"></div>
                <div className="tva-scene" aria-label="Interactive 3D TVA card preview"
                    onPointerDown={event => {
                        if (event.button !== 0) return;
                        event.currentTarget.setPointerCapture(event.pointerId);
                        drag.current = { x: event.clientX, rotation };
                        setMoving(true);
                    }}
                    onPointerMove={event => {
                        if (drag.current) setRotation(drag.current.rotation + (event.clientX - drag.current.x) * 0.8);
                    }}
                    onLostPointerCapture={() => { drag.current = null; setMoving(false); }}>
                    <div className={'tva-model' + (moving ? ' is-moving' : '')} style={{ transform: 'rotateX(6deg) rotateY(' + rotation + 'deg) rotateZ(5deg)' }}>
                        <div className="tva-face tva-front" role="img" aria-label={`${version.label} TVA card front with Loki portrait`} aria-hidden={back} />
                        <div className="tva-face tva-back" role="img" aria-label={`${version.label} TVA card back with a circuit tree`} aria-hidden={!back} />
                    </div>
                </div>
                <div className="tva-view-controls">
                    <span className="tva-drag-hint" aria-hidden="true">↔ Drag to rotate</span>
                    <button type="button" onClick={() => setRotation(rotation + 180)}>↻ Show {back ? 'front' : 'back'}</button>
                </div>
            </div>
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

function TvaNav({ page = 'cards' }) {
    return (
        <header className="tva-nav">
            <a href="/" className="tva-brand"><span aria-hidden="true">Y</span> YUZI GALLERY</a>
            <nav aria-label="Shop sections">
                <a href="/" aria-current={page === 'cards' ? 'page' : undefined}>TVA Cards</a>
                <a href="/posters/">Posters <span aria-hidden="true">↗</span></a>
                <a href="/#tva-orders" aria-current={page === 'orders' ? 'page' : undefined}>Orders</a>
                <ShopThemeSwitch />
            </nav>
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
        <TvaNav page="orders" />
        <main className="tva-main tva-history" aria-labelledby="tva-history-title">
            <header className="tva-history-head">
                <div>
                    <h1 id="tva-history-title">TVA order history</h1>
                    <p>Orders placed in this browser appear here.</p>
                </div>
                {ids.length > 0 && <button className="tva-secondary" type="button" onClick={refresh} disabled={busy}>Refresh status</button>}
            </header>
            {error && <p className="tva-error" role="alert">{error}</p>}
            {ids.length === 0 && <div className="tva-history-order"><p>You haven’t placed a TVA order in this browser yet.</p><a href="#cards" className="tva-primary">Shop TVA Cards</a></div>}
            {ids.length > 0 && <ul className="tva-history-list" aria-busy={busy}>
                {ids.map(id => {
                    const order = summary.get(id);
                    const label = order?.state === 'confirmed' ? 'Payment confirmed' : order?.state === 'cancelled' ? 'Cancelled'
                        : order?.state === 'pending' ? order.paymentMethod === 'cod' ? 'Payment due on delivery' : 'Awaiting WhatsApp confirmation'
                        : busy ? 'Checking status…' : 'Status unavailable';
                    return <li key={id} className="tva-history-order">
                        <div>
                            <h2>{order?.edition === 'loki' ? 'Loki Edition' : order?.edition === 'custom' ? 'Custom Photo' : 'TVA card order'}</h2>
                            <p className="tva-order-id">{id}</p>
                        </div>
                        <div className="tva-history-meta">
                            {order?.createdAt && <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</time>}
                            {order && <strong>₹{order.amount} · {order.paymentMethod === 'cod' ? 'COD' : 'UPI'}</strong>}
                            <span className="tva-history-status" data-state={order?.state ?? 'unknown'}>{label}</span>
                            {order?.state === 'pending' && order.paymentMethod === 'upi' && currentReceipt?.id === id && <a href="#cards" className="tva-secondary">View UPI receipt</a>}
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

function TvaAddOn({ label, price, included, extras, onChange }) {
    return <div className="tva-add-on">
        <small>₹{price} per extra</small>
        <TvaQuantity label={`extra ${label}`} quantity={included + extras} canRemove={extras > 0}
            atLimit={extras >= TVA_MAX_EXTRAS} onChange={onChange} />
    </div>;
}

function tvaCardVersion(color) {
    return TVA_CARD_VERSIONS.find(option => option.id === color) || TVA_CARD_VERSIONS[0];
}

function tvaEditionQuantity(variants, edition) {
    return variants.reduce((sum, item) => sum + (item.edition === edition ? item.quantity : 0), 0);
}

function TvaCardQuantity({ edition, color, variants, onChange, compact }) {
    const quantity = variants.find(item => item.edition === edition && item.color === color)?.quantity ?? 0;
    return <TvaQuantity label={`${TVA_EDITION_NAMES[edition]} ${tvaCardVersion(color).label}`}
        quantity={quantity} canRemove={quantity > 0} atLimit={tvaEditionQuantity(variants, edition) > TVA_MAX_EXTRAS}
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

function TvaCardShop() {
    const [receipt, setReceipt] = React.useState(readTvaReceipt);
    const [variants, setVariants] = React.useState([]);
    const [viewColor, setViewColor] = React.useState('original');
    const [pickerColors, setPickerColors] = React.useState({ loki: 'original', custom: 'original' });
    const [posterPack, setPosterPack] = React.useState(0);
    const [extras, setExtras] = React.useState(TVA_NO_EXTRAS);
    const [paymentMethod, setPaymentMethod] = React.useState('upi');
    const [photo, setPhoto] = React.useState('');
    const [photoName, setPhotoName] = React.useState('');
    const [phase, setPhase] = React.useState(() => receipt ? 'payment' : 'customize');
    const [celebrate, setCelebrate] = React.useState(false);
    const [receiptStatus, setReceiptStatus] = React.useState(null);
    const [photoBusy, setPhotoBusy] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    const photoRequest = React.useRef(0);
    const orderId = React.useRef('');
    const panel = React.useRef(null);
    const codReceipt = receipt?.paymentMethod === 'cod';
    const closedReceipt = receiptStatus === 'confirmed' || receiptStatus === 'cancelled';
    const selectedVersion = tvaCardVersion(viewColor);
    const items = {
        loki: tvaEditionQuantity(variants, 'loki'),
        custom: tvaEditionQuantity(variants, 'custom'),
        pack1: Number(posterPack === 0) + extras.pack1,
        pack2: Number(posterPack === 1) + extras.pack2
    };
    const cardCount = items.loki + items.custom;
    const upiTotal = TVA_BASE_PRICE + Math.max(0, cardCount - 1) * TVA_EXTRA_CARD_PRICE
        + (extras.pack1 + extras.pack2) * TVA_EXTRA_PACK_PRICE;

    function changeExtras(key, step) {
        setExtras(previous => ({ ...previous, [key]: Math.min(TVA_MAX_EXTRAS, Math.max(0, previous[key] + step)) }));
        setError('');
    }

    function changePickerColor(edition, color) {
        setPickerColors(previous => ({ ...previous, [edition]: color }));
    }

    function changeCardQuantity(edition, color, step) {
        setVariants(previous => {
            if (step > 0 && tvaEditionQuantity(previous, edition) > TVA_MAX_EXTRAS) return previous;
            const current = previous.find(item => item.edition === edition && item.color === color);
            if (!current) return step > 0 ? [...previous, { edition, color, quantity: 1 }] : previous;
            return previous.map(item => item === current ? { ...item, quantity: item.quantity + step } : item)
                .filter(item => item.quantity > 0);
        });
        if (step > 0) changePickerColor(edition, color);
        setError('');
    }

    React.useEffect(() => {
        if (!receipt || celebrate) return;
        const controller = new AbortController();
        fetchTvaStatuses([receipt.id], controller.signal).then(result => {
            if (!controller.signal.aborted) setReceiptStatus(result.orders[0]?.state ?? null);
        }).catch(() => {});
        return () => controller.abort();
    }, [receipt, celebrate]);

    function moveTo(next) {
        setPhase(next);
        requestAnimationFrame(() => {
            panel.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
            panel.current?.focus({ preventScroll: true });
        });
    }

    async function choosePhoto(event) {
        const file = event.target.files[0];
        if (!file) return;
        const request = ++photoRequest.current;
        event.target.value = '';
        setError('');
        setPhotoBusy(true);
        try {
            const portrait = await tvaPortrait(file);
            if (request === photoRequest.current) {
                setPhoto(portrait);
                setPhotoName(file.name);
            }
        } catch (err) {
            if (request === photoRequest.current) setError(err.message || 'Choose another portrait.');
        } finally {
            if (request === photoRequest.current) setPhotoBusy(false);
        }
    }

    async function saveOrder(event) {
        event.preventDefault();
        if (busy) return;
        const details = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError('');
        try {
            orderId.current ||= crypto.randomUUID();
            const result = await tvaRequest('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...details, id: orderId.current, variants, posterPack, extras, paymentMethod,
                    photo: items.custom > 0 ? photo.split(',')[1] : undefined })
            });
            setReceipt(result);
            rememberTvaOrder(result.id);
            try { sessionStorage.setItem(TVA_RECEIPT_KEY, JSON.stringify(result)); } catch {}
            setPhoto('');
            setCelebrate(true);
            moveTo('payment');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="tva-page">
            <TvaNav />
            <main className="tva-main">
                <section className="tva-hero" aria-labelledby="tva-title">
                    <div className="tva-copy">
                        <p className="tva-kicker">Yuzi Gallery / Collector Series</p>
                        <h1 id="tva-title">Your timeline<br /><em>your TVA card.</em></h1>
                        <p className="tva-description">Choose the ready-made Loki Edition or a Loki-inspired PVC card printed with your portrait. Both include your choice of one four-poster Marvel pack.</p>
                        <div className="tva-price"><strong>₹170</strong><span>PVC card + 4 Marvel posters<br />India delivery included</span></div>
                        <button type="button" className="tva-primary" onClick={() => {
                            moveTo(phase);
                        }}>{phase === 'payment' ? 'View order details' : 'Choose my card'} <span aria-hidden="true">↓</span></button>
                    </div>
                    <TvaCard version={selectedVersion} onVersionChange={setViewColor} variants={variants}
                        canEdit={phase === 'customize'} onQuantityChange={changeCardQuantity} />
                </section>

                <section className="tva-order" ref={panel} tabIndex="-1" aria-labelledby="tva-form-heading">
                    <div className="tva-order-intro">
                        <p className="tva-kicker">TVA card + 4 Marvel posters</p>
                        {phase === 'payment' && celebrate && <TvaOrderCelebration />}
                        <h2 id="tva-form-heading">{phase === 'customize' ? 'Choose your card' : phase === 'shipping' ? 'Shipping and payment' : 'Order placed!'}</h2>
                        <p>{phase === 'customize' ? 'Your ₹170 bundle includes one card and one four-poster pack.'
                            : phase === 'shipping' ? 'Enter the delivery address and choose how to pay.'
                            : closedReceipt ? 'You can see this order in your order history.'
                            : codReceipt ? 'Thanks for your order. Pay when it arrives.' : 'Thanks for your order. We’ll confirm your payment after checking your screenshot on WhatsApp.'}</p>
                    </div>
                    {phase === 'customize' && (
                        <form onSubmit={event => {
                            event.preventDefault();
                            if (cardCount === 0) { setError('Add at least one card to your bundle.'); return; }
                            if (items.custom > 0 && !photo) { setError('Add a passport-style portrait for your Custom Photo card.'); return; }
                            setError('');
                            moveTo('shipping');
                        }}>
                            <div className="tva-card-configurator">
                                <p className="tva-card-pricing">One card included <span aria-hidden="true">·</span> ₹{TVA_EXTRA_CARD_PRICE} per extra card</p>
                                {Object.keys(TVA_EDITION_NAMES).map(edition => (
                                    <TvaEditionPicker key={edition} edition={edition} color={pickerColors[edition]} variants={variants}
                                        onColorChange={changePickerColor} onQuantityChange={changeCardQuantity} />
                                ))}
                            </div>
                            {items.custom > 0 && <label className="tva-field">Portrait photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} />
                                <small>{photoBusy ? 'Preparing photo…' : photo ? 'Photo ready: ' + photoName : 'JPG, PNG or WebP, up to 10 MB.'}</small>
                                <small>Use a vertical, passport-style photo. Face the camera in even light with your head and shoulders centered against a plain background.</small>
                                <small>Your photo is used for printing. The 3D viewer always shows the Loki Edition.</small>
                                {items.custom > 1 && <small>All Custom Photo cards in this order use the same portrait.</small>}
                            </label>}
                            <fieldset className="tva-field tva-posters">
                                <legend>Choose your included four-poster Marvel pack</legend>
                                <div className="tva-poster-packs">
                                    {TVA_POSTER_PACKS.map((pack, index) => <div key={index} className="tva-poster-pack">
                                        <label>
                                            <input type="radio" name="poster-pack" checked={posterPack === index} onChange={() => setPosterPack(index)} />
                                            <span>Pack {index + 1}</span>
                                            <div className="tva-poster-options">
                                                {pack.map(image => <img key={image} src={image} alt={`Pack ${index + 1} poster`} loading="lazy" />)}
                                            </div>
                                        </label>
                                        <TvaAddOn label={`Pack ${index + 1}`} price={TVA_EXTRA_PACK_PRICE} included={Number(posterPack === index)}
                                            extras={extras[`pack${index + 1}`]} onChange={step => changeExtras(`pack${index + 1}`, step)} />
                                    </div>)}
                                </div>
                            </fieldset>
                            <p className="tva-subtotal" aria-live="polite">Subtotal including delivery <strong>₹{upiTotal}</strong></p>
                            {error && <p className="tva-error" role="alert">{error}</p>}
                            <button className="tva-primary" disabled={items.custom > 0 && photoBusy}>Continue to shipping <span aria-hidden="true">→</span></button>
                        </form>
                    )}
                    {phase === 'shipping' && (
                        <form onSubmit={saveOrder}>
                            <p>{tvaOrderItems(items, variants)}</p>
                            <label className="tva-field">Recipient name<input name="customer_name" autoComplete="shipping name" required maxLength="80" /></label>
                            <div className="tva-field-row">
                                <label className="tva-field">Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength="10" required /></label>
                                <label className="tva-field">Pincode<input name="pincode" inputMode="numeric" autoComplete="shipping postal-code" pattern="[1-9][0-9]{5}" maxLength="6" required /></label>
                            </div>
                            <label className="tva-field">Full address<textarea name="address" autoComplete="shipping street-address" placeholder="Building, street, city and state" minLength="8" maxLength="360" required rows="3"></textarea></label>
                            <fieldset className="tva-field tva-editions">
                                <legend>Payment method</legend>
                                <div>
                                    <label><input type="radio" name="payment" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} /><span>UPI<small>₹{upiTotal} · Send a screenshot on WhatsApp</small></span></label>
                                    <label><input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} /><span>Cash on delivery<small>Pay on arrival · ₹70 COD fee</small></span></label>
                                </div>
                            </fieldset>
                            <p className="tva-subtotal">Total including delivery{paymentMethod === 'cod' ? ' and COD fee' : ''} <strong>₹{upiTotal + (paymentMethod === 'cod' ? TVA_COD_FEE : 0)}</strong></p>
                            {error && <p className="tva-error" role="alert">{error}</p>}
                            <div className="tva-actions">
                                <button type="button" className="tva-secondary" disabled={busy} onClick={() => { setError(''); moveTo('customize'); }}>Back</button>
                                <button className="tva-primary" disabled={busy}>{busy ? 'Saving your order…' : paymentMethod === 'cod' ? 'Place COD order' : 'Save order & view UPI'}</button>
                            </div>
                        </form>
                    )}
                    {receipt && phase === 'payment' && (
                        <div className="tva-payment">
                            <p className="tva-status">{receiptStatus === 'confirmed' ? 'Payment confirmed' : receiptStatus === 'cancelled' ? 'Cancelled' : codReceipt ? 'Cash on delivery' : 'Awaiting payment confirmation'}</p>
                            <p className="tva-order-id">Order <strong>{receipt.id}</strong></p>
                            {receipt.items
                                ? <p>{tvaOrderItems(receipt.items, receipt.variants, receipt.colors ?? { loki: receipt.color, custom: receipt.color })}</p>
                                : receipt.color && <p>Card color: <strong>{tvaCardVersion(receipt.color).label}</strong></p>}
                            {!closedReceipt && (codReceipt ? <p>Pay <strong>₹{receipt.amount}</strong> on delivery. Your total includes the ₹{TVA_COD_FEE} COD fee.</p> : <>
                                <img className="payment-qr tva-qr" src={receipt.qr} width="256" height="256" alt="Yuzi Gallery UPI payment QR code" />
                                <p>Pay <strong>₹{receipt.amount}</strong> and take a screenshot of your payment. Open WhatsApp, attach the screenshot, and send it with the prefilled order reference.</p>
                                <div className="tva-actions">
                                    {receipt.upi && <a className="tva-secondary" href={receipt.upi}>Open UPI app</a>}
                                    <a className="tva-primary" href={receipt.whatsapp} target="_blank" rel="noopener noreferrer">Send screenshot on WhatsApp <span aria-hidden="true">↗</span></a>
                                </div>
                            </>)}
                            <div className="tva-actions">
                                <a href="#tva-orders" className="tva-secondary">View order history</a>
                                <button type="button" className="tva-secondary" onClick={() => {
                                try { sessionStorage.removeItem(TVA_RECEIPT_KEY); } catch {}
                                orderId.current = '';
                                setReceipt(null);
                                setPhotoName('');
                                setVariants([]);
                                setViewColor('original');
                                setPickerColors({ loki: 'original', custom: 'original' });
                                setPosterPack(0);
                                setExtras(TVA_NO_EXTRAS);
                                setPaymentMethod('upi');
                                setCelebrate(false);
                                setReceiptStatus(null);
                                moveTo('customize');
                                }}>Order another card</button>
                            </div>
                        </div>
                    )}
                </section>
                <a className="tva-posters-link" href="/posters/"><span>Posters</span><span>Explore the full gallery <span aria-hidden="true">↗</span></span></a>
            </main>
            <footer className="tva-footer"><span>Yuzi Gallery</span><span>Fan-made collectible. Unaffiliated with Marvel or Disney.</span></footer>
        </div>
    );
}
