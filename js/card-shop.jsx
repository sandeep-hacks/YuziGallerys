const CARD_SHOP_PAGES = ['cards', 'tva-cards', 'oscorp-cards', 'card-cart', 'card-checkout', 'card-receipt'];
const CARD_CART_KEY = 'yuziCardCart';
const OSCORP_VERSION = {
    id: 'oscorp',
    label: 'Peter Parker',
    artwork: '/assets/oscorp-card-front-source.jpg',
    backArtwork: '/assets/oscorp-card-back.png'
};

function readCardCart() {
    try {
        return CARD_CATALOG.normalize(JSON.parse(sessionStorage.getItem(CARD_CART_KEY) || '[]')) || [];
    } catch {
        return [];
    }
}

function PosterArtwork({ lazy = false }) {
    const artwork = [categoryImages['Anime Movies'][0], '/assets/tva-poster-07.jpg', categoryImages.Sports[0]];
    return <div className="poster-artwork" aria-hidden="true">
        {artwork.map(src => (
            <img key={src} src={src} alt="" loading={lazy ? 'lazy' : undefined} />
        ))}
    </div>;
}

function CardCollections() {
    return <section className="card-collections" aria-labelledby="card-collections-title">
        <header className="card-page-heading">
            <h1 id="card-collections-title">Collector cards</h1>
            <p>Pick a collection to start. Orders start at ₹{CARD_CATALOG.minimum}.</p>
        </header>
        <div className="card-collections-grid">
            <a className="card-collection" href="#tva-cards">
                <div className="card-collection-visual card-collection-tva">
                    <img src="/assets/loki-card-artwork.png" alt="" width="1536" height="1024" />
                </div>
                <div className="card-collection-info">
                    <div><h2>TVA Cards</h2><p>Loki Edition and Custom Photo</p></div>
                    <span className="card-collection-open">Shop TVA <span aria-hidden="true">→</span></span>
                </div>
            </a>
            <a className="card-collection" href="#oscorp-cards">
                <div className="card-collection-visual card-collection-oscorp">
                    <span className="oscorp-artwork" style={{ backgroundImage: `url("${OSCORP_VERSION.artwork}")` }} aria-hidden="true" />
                </div>
                <div className="card-collection-info">
                    <div><h2>Oscorp Cards</h2><p>Spider-Man-inspired ID cards</p></div>
                    <span className="card-collection-open">Shop Oscorp <span aria-hidden="true">→</span></span>
                </div>
            </a>
        </div>
        <section className="card-poster-feature" aria-labelledby="card-poster-feature-title">
            <div>
                <h2 id="card-poster-feature-title">Explore the poster shop</h2>
                <p>Discover anime, Marvel, gaming and sports prints, poster bundles, and custom designs.</p>
                <a className="tva-secondary" href="/posters/">Browse posters <span aria-hidden="true">→</span></a>
            </div>
            <PosterArtwork lazy />
        </section>
    </section>;
}

function CardProductQuantity({ id, cart, onQuantity }) {
    const quantity = cart.find(line => line.id === id)?.quantity || 0;
    return <TvaQuantity label={CARD_CATALOG.products[id].label} quantity={quantity} canRemove={quantity > 0}
        atLimit={quantity >= CARD_CATALOG.maxQuantity} compact onChange={step => onQuantity(id, step)} />;
}

function CardPosterPacks({ cart, onQuantity }) {
    return <section className="card-pack-section" aria-labelledby="card-packs-title">
        <header className="card-pack-heading">
            <div><h2 id="card-packs-title">Marvel poster packs</h2><p>Four prints per set</p></div>
            <a href="/posters/">More posters <span aria-hidden="true">→</span></a>
        </header>
        <div className="tva-poster-packs">
            {TVA_POSTER_PACKS.map((pack, index) => {
                const number = index + 1;
                return <article key={number} className="tva-poster-pack">
                    <div className="tva-poster-options">
                        {pack.map((image, posterIndex) => <img key={image} src={image}
                            alt={'Marvel Pack ' + number + ', poster ' + (posterIndex + 1)} loading="lazy" />)}
                    </div>
                    <div className="card-price-row">
                        <div><h3>Pack {number}</h3><strong>₹{CARD_CATALOG.packPrice}</strong></div>
                        <CardProductQuantity id={'marvel-pack-' + number} cart={cart} onQuantity={onQuantity} />
                    </div>
                </article>;
            })}
        </div>
    </section>;
}

function CardCollectionProducts({ page, cart, variants, viewColor, setViewColor, pickerColors, changePickerColor, changeCardQuantity, onQuantity }) {
    const isTva = page === 'tva-cards';
    return <>
        <div className="card-back"><a href="#cards">← All collections</a></div>
        <section className={'tva-hero card-products-hero' + (isTva ? '' : ' card-oscorp-hero')} aria-labelledby="tva-title">
            <div className="tva-copy">
                <h1 id="tva-title">{isTva ? 'TVA Cards' : 'Oscorp Cards'}</h1>
                <p className="tva-description">{isTva
                    ? 'Choose a ready-made Loki card or use your own portrait. Available in Original, Red and Blue.'
                    : 'A Spider-Man-inspired Oscorp Industries staff ID card.'}</p>
                <p className="card-product-price"><strong>₹{CARD_CATALOG.cardPrice}</strong> per card</p>
                {isTva
                    ? <a className="tva-secondary" href="#card-cart">View cart</a>
                    : <div className="card-oscorp-actions">
                        <CardProductQuantity id="oscorp-id" cart={cart} onQuantity={onQuantity} />
                        <a className="tva-secondary" href="#card-cart">View cart</a>
                    </div>}
            </div>
            {isTva
                ? <TvaCard version={tvaCardVersion(viewColor)} onVersionChange={setViewColor} variants={variants}
                    canEdit onQuantityChange={changeCardQuantity} />
                : <figure className="card-oscorp-stage">
                    <CardShowcase version={OSCORP_VERSION} title="Oscorp ID card" />
                    <figcaption>Peter Parker Edition</figcaption>
                </figure>}
        </section>
        <section className="card-product-options">
            {isTva && <div className="tva-card-configurator">
                <h2>Choose your cards</h2>
                {Object.keys(TVA_EDITION_NAMES).map(edition => (
                    <TvaEditionPicker key={edition} edition={edition} color={pickerColors[edition]} variants={variants}
                        onColorChange={changePickerColor} onQuantityChange={changeCardQuantity} />
                ))}
            </div>}
            <CardPosterPacks cart={cart} onQuantity={onQuantity} />
            <div className="card-product-cart">
                <p>Cart subtotal <strong>₹{CARD_CATALOG.subtotal(cart)}</strong></p>
                <a href="#card-cart" className="tva-primary">View cart <span aria-hidden="true">→</span></a>
            </div>
        </section>
    </>;
}

function CardCartLines({ cart, onQuantity }) {
    return <ul className="card-cart-lines">
        {cart.map(({ id, quantity }) => {
            const product = CARD_CATALOG.products[id];
            return <li className="card-cart-line" key={id}>
                <div><strong>{product.label}</strong><small>{onQuantity ? '₹' + product.price + ' each' : 'Qty ' + quantity}</small></div>
                {onQuantity && <CardProductQuantity id={id} cart={cart} onQuantity={onQuantity} />}
                <span className="card-line-price">₹{product.price * quantity}</span>
            </li>;
        })}
    </ul>;
}

function CardPortraitDialog({ productId, currentPortrait, onConfirm, onCancel }) {
    const dialog = React.useRef(null);
    const requestId = React.useRef(0);
    const [draft, setDraft] = React.useState(null);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState('');
    const adding = Boolean(productId);

    React.useEffect(() => {
        const element = dialog.current;
        element.showModal();
        return () => {
            requestId.current++;
            element.close();
        };
    }, []);

    async function loadPortrait(event) {
        const file = event.target.files[0];
        if (!file) return;
        const request = ++requestId.current;
        setDraft(null);
        setError('');
        setLoading(true);
        try {
            const image = await tvaPortrait(file);
            if (request === requestId.current) setDraft({ name: file.name, content: image.split(',')[1] });
        } catch (err) {
            if (request === requestId.current) setError(err.message || 'Choose another portrait.');
        } finally {
            if (request === requestId.current) setLoading(false);
        }
    }

    return <dialog className="card-portrait-dialog" ref={dialog} aria-labelledby="card-portrait-title"
        onCancel={event => { event.preventDefault(); onCancel(); }}>
        <form onSubmit={event => {
            event.preventDefault();
            if (draft && !loading) onConfirm(draft);
        }}>
            <header>
                <h2 id="card-portrait-title">{currentPortrait ? 'Change your portrait' : 'Upload your portrait'}</h2>
                {adding && <p>{CARD_CATALOG.products[productId].label}</p>}
            </header>
            <label className="tva-field">Portrait photo
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={loadPortrait} />
                <small>Use a vertical, passport-style photo with your face centered against a plain background.</small>
                <small aria-live="polite">{loading ? 'Preparing photo…' : draft ? 'Photo ready' : 'JPG, PNG or WebP, up to 10 MB.'}</small>
            </label>
            {error && <p className="tva-error" role="alert">{error}</p>}
            <div className="tva-actions">
                <button type="button" className="tva-secondary" onClick={onCancel}>Cancel</button>
                <button className="tva-primary" disabled={loading || !draft}>{adding ? 'Add to cart' : 'Save portrait'}</button>
            </div>
        </form>
    </dialog>;
}

function CardCart({ cart, onQuantity, subtotal, needsPortrait, onRequestPortrait }) {
    const remaining = CARD_CATALOG.minimum - subtotal;
    return <section className="card-flow" aria-labelledby="card-cart-title">
        <header className="card-page-heading">
            <h1 id="card-cart-title">Your cart</h1>
            <p>Minimum order ₹{CARD_CATALOG.minimum} before payment fees.</p>
        </header>
        {cart.length > 0 ? <CardCartLines cart={cart} onQuantity={onQuantity} /> : <p className="card-empty">Your cart is empty.</p>}
        <div className="card-summary">
            <p className="tva-subtotal" aria-live="polite">Subtotal <strong>₹{subtotal}</strong></p>
            {remaining > 0 && <p className="card-cart-minimum">Add ₹{remaining} more to check out.</p>}
            {needsPortrait && <div className="card-portrait-status">
                <p>Upload your portrait to continue with your Custom Photo card.</p>
                <button type="button" className="tva-secondary" onClick={onRequestPortrait}>Upload portrait</button>
            </div>}
            <div className="tva-actions">
                <a href="#cards" className="tva-secondary">Continue shopping</a>
                {remaining <= 0 && !needsPortrait
                    ? <a href="#card-checkout" className="tva-primary">Checkout <span aria-hidden="true">→</span></a>
                    : <button type="button" className="tva-primary" disabled>Checkout</button>}
            </div>
        </div>
    </section>;
}

function CardCheckout({ cart, subtotal, portrait, onRequestPortrait, paymentMethod, setPaymentMethod, busy, error, onSave }) {
    const cod = paymentMethod === 'cod';
    return <section className="card-flow" aria-labelledby="card-checkout-title">
        <header className="card-page-heading"><h1 id="card-checkout-title">Checkout</h1></header>
        <div className="card-checkout-layout">
            <form className="card-shipping" onSubmit={onSave}>
                <h2>Delivery details</h2>
                {portrait && <div className="card-portrait-status">
                    <p>Photo ready: <strong>{portrait.name}</strong></p>
                    <button type="button" className="tva-secondary" onClick={onRequestPortrait} disabled={busy}>Change photo</button>
                </div>}
                <label className="tva-field">Recipient name<input name="customer_name" autoComplete="shipping name" required maxLength="80" /></label>
                <div className="tva-field-row">
                    <label className="tva-field">Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength="10" required /></label>
                    <label className="tva-field">Pincode<input name="pincode" inputMode="numeric" autoComplete="shipping postal-code" pattern="[1-9][0-9]{5}" maxLength="6" required /></label>
                </div>
                <label className="tva-field">Full address<textarea name="address" autoComplete="shipping street-address"
                    placeholder="Building, street, city and state" minLength="8" maxLength="360" required rows="3" /></label>
                <fieldset className="tva-field tva-editions">
                    <legend>Payment method</legend>
                    <div>
                        <label><input type="radio" name="payment" checked={!cod} onChange={() => setPaymentMethod('upi')} />
                            <span>UPI<small>Send payment proof on WhatsApp</small></span></label>
                        <label><input type="radio" name="payment" checked={cod} onChange={() => setPaymentMethod('cod')} />
                            <span>Cash on delivery<small>+₹{CARD_CATALOG.codFee}</small></span></label>
                    </div>
                </fieldset>
                {error && <p className="tva-error" role="alert">{error}</p>}
                <div className="tva-actions">
                    {busy ? <button type="button" className="tva-secondary" disabled>Back to cart</button> : <a className="tva-secondary" href="#card-cart">Back to cart</a>}
                    <button className="tva-primary" disabled={busy}>
                        {busy ? 'Saving order…' : cod ? 'Place COD order' : 'Save order & view UPI'}
                    </button>
                </div>
            </form>
            <aside className="card-checkout-summary" aria-labelledby="card-summary-title">
                <h2 id="card-summary-title">Order summary</h2>
                <CardCartLines cart={cart} />
                <p className="card-summary-row">Subtotal <strong>₹{subtotal}</strong></p>
                {cod && <p className="card-summary-row">Cash on delivery <strong>₹{CARD_CATALOG.codFee}</strong></p>}
                <p className="tva-subtotal" aria-live="polite">Total including delivery <strong>₹{subtotal + (cod ? CARD_CATALOG.codFee : 0)}</strong></p>
            </aside>
        </div>
    </section>;
}

function CardReceipt({ receipt, state, celebrate, onReset }) {
    const cod = receipt.paymentMethod === 'cod';
    const closed = state === 'confirmed' || state === 'cancelled';
    const legacyColor = receipt.color ? { loki: receipt.color, custom: receipt.color } : {};
    return <section className="card-flow" aria-labelledby="card-receipt-title">
        <header className="card-page-heading">
            {celebrate && <TvaOrderCelebration />}
            <h1 id="card-receipt-title">Order details</h1>
        </header>
        <div className="tva-payment">
            <p className="tva-status">{state === 'confirmed' ? 'Payment confirmed' : state === 'cancelled' ? 'Cancelled'
                : cod ? 'Cash on delivery' : 'Awaiting WhatsApp confirmation'}</p>
            <p className="tva-order-id">Order <strong>{receipt.id}</strong></p>
            {receipt.cart && <CardCartLines cart={receipt.cart} />}
            {receipt.items && <p>{tvaOrderItems(receipt.items, receipt.variants, receipt.colors ?? legacyColor)}</p>}
            {!receipt.cart && !receipt.items && receipt.color && <p>Card color <strong>{tvaCardVersion(receipt.color).label}</strong></p>}
            {!closed && (cod ? <p>Pay <strong>₹{receipt.amount}</strong> on delivery.</p> : <>
                <img className="payment-qr tva-qr" src={receipt.qr} width="256" height="256" alt="Yuzi Gallery UPI payment QR code" />
                <p>Pay <strong>₹{receipt.amount}</strong>, then send the payment screenshot on WhatsApp.</p>
                <div className="tva-actions">
                    {receipt.upi && <a className="tva-secondary" href={receipt.upi}>Open UPI app</a>}
                    <a className="tva-primary" href={receipt.whatsapp} target="_blank" rel="noopener noreferrer">Send screenshot on WhatsApp</a>
                </div>
            </>)}
            <div className="tva-actions">
                <a href="#tva-orders" className="tva-secondary">View order history</a>
                <button type="button" className="tva-secondary" onClick={onReset}>Continue shopping</button>
            </div>
        </div>
    </section>;
}

function TvaCardShop({ page }) {
    const [cart, setCart] = React.useState(readCardCart);
    const [receipt, setReceipt] = React.useState(readTvaReceipt);
    const [viewColor, setViewColor] = React.useState('original');
    const [pickerColors, setPickerColors] = React.useState({ loki: 'original', custom: 'original' });
    const [paymentMethod, setPaymentMethod] = React.useState('upi');
    const [portrait, setPortrait] = React.useState(null);
    const [portraitAction, setPortraitAction] = React.useState(null);
    const [busy, setBusy] = React.useState(false);
    const [celebrate, setCelebrate] = React.useState(false);
    const [receiptStatus, setReceiptStatus] = React.useState(null);
    const [error, setError] = React.useState('');
    const orderId = React.useRef('');
    const subtotal = CARD_CATALOG.subtotal(cart);
    const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
    const variants = cart.flatMap(({ id, quantity }) => {
        const { edition, color } = CARD_CATALOG.products[id];
        return edition ? [{ edition, color, quantity }] : [];
    });
    const requiresPortrait = variants.some(variant => variant.edition === 'custom');
    const needsPortrait = requiresPortrait && !portrait;

    React.useEffect(() => {
        window.scrollTo(0, 0);
        setPortraitAction(null);
    }, [page]);

    React.useEffect(() => {
        try { sessionStorage.setItem(CARD_CART_KEY, JSON.stringify(cart)); } catch {}
    }, [cart]);

    React.useEffect(() => {
        if (!requiresPortrait) setPortrait(null);
    }, [requiresPortrait]);

    React.useEffect(() => {
        if (!receipt || page !== 'card-receipt') return;
        const request = new AbortController();
        fetchTvaStatuses([receipt.id], request.signal).then(result => {
            if (!request.signal.aborted) setReceiptStatus(result.orders[0]?.state ?? null);
        }).catch(() => {});
        return () => request.abort();
    }, [page, receipt]);

    function updateQuantity(id, step) {
        setCart(previous => {
            const line = previous.find(entry => entry.id === id);
            const quantity = Math.max(0, Math.min(CARD_CATALOG.maxQuantity, (line?.quantity || 0) + step));
            const others = previous.filter(entry => entry.id !== id);
            return quantity ? [...others, { id, quantity }].sort((a, b) => a.id.localeCompare(b.id)) : others;
        });
        setError('');
    }

    function changeQuantity(id, step) {
        if (step > 0 && CARD_CATALOG.products[id].edition === 'custom' && !portrait) {
            setPortraitAction({ productId: id });
            return;
        }
        updateQuantity(id, step);
    }

    function changePickerColor(edition, color) {
        setPickerColors(previous => ({ ...previous, [edition]: color }));
    }

    function changeCardQuantity(edition, color, step) {
        changeQuantity('tva-' + edition + '-' + color, step);
        if (step > 0) changePickerColor(edition, color);
    }

    function confirmPortrait(photo) {
        setPortrait(photo);
        if (portraitAction.productId) updateQuantity(portraitAction.productId, 1);
        setPortraitAction(null);
        setError('');
    }

    async function saveOrder(event) {
        event.preventDefault();
        if (busy || subtotal < CARD_CATALOG.minimum) return;
        if (needsPortrait) {
            setError('Add a passport-style portrait for your Custom Photo card.');
            return;
        }
        const details = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError('');
        try {
            orderId.current ||= crypto.randomUUID();
            const saved = await tvaRequest('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...details, id: orderId.current, cart, paymentMethod,
                    photo: requiresPortrait ? portrait.content : undefined })
            });
            orderId.current = '';
            setReceipt(saved);
            setReceiptStatus(null);
            setCelebrate(true);
            setCart([]);
            setPortrait(null);
            setPaymentMethod('upi');
            rememberTvaOrder(saved.id);
            try { sessionStorage.setItem(TVA_RECEIPT_KEY, JSON.stringify(saved)); } catch {}
            window.location.hash = 'card-receipt';
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    let content;
    if (page === 'tva-cards' || page === 'oscorp-cards') {
        content = <CardCollectionProducts page={page} cart={cart} variants={variants} viewColor={viewColor}
            setViewColor={setViewColor} pickerColors={pickerColors} changePickerColor={changePickerColor}
            changeCardQuantity={changeCardQuantity} onQuantity={changeQuantity} />;
    } else if (page === 'card-checkout' && subtotal >= CARD_CATALOG.minimum && !needsPortrait) {
        content = <CardCheckout cart={cart} subtotal={subtotal} portrait={requiresPortrait ? portrait : null}
            onRequestPortrait={() => setPortraitAction({ productId: null })} paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod}
            busy={busy} error={error} onSave={saveOrder} />;
    } else if (page === 'card-receipt' && receipt) {
        content = <CardReceipt receipt={receipt} state={receiptStatus} celebrate={celebrate} onReset={() => {
            setCelebrate(false);
            window.location.hash = 'cards';
        }} />;
    } else if (page === 'card-cart' || page === 'card-checkout') {
        content = <CardCart cart={cart} onQuantity={changeQuantity} subtotal={subtotal} needsPortrait={needsPortrait}
            onRequestPortrait={() => setPortraitAction({ productId: null })} />;
    } else {
        content = <CardCollections />;
    }

    return <div className="tva-page card-shop">
        <ShopNavigation page={page} cartCount={cartCount} />
        <main className="tva-main">{content}</main>
        {portraitAction && <CardPortraitDialog productId={portraitAction.productId} currentPortrait={portrait}
            onConfirm={confirmPortrait} onCancel={() => setPortraitAction(null)} />}
        <footer className="tva-footer"><span>Yuzi Gallery</span><span>Fan-made collectibles. Unaffiliated with Marvel or Disney.</span></footer>
    </div>;
}
