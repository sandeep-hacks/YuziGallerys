const TVA_API = '/api/tva-orders';
const TVA_RECEIPT_KEY = 'yuziTvaReceipt';
const TVA_SAMPLE_POSTERS = [...new Set(categoryImages.Marvels)].slice(0, 8);

function readTvaReceipt() {
    try { return JSON.parse(sessionStorage.getItem(TVA_RECEIPT_KEY) || 'null'); }
    catch { return null; }
}

async function tvaRequest(query = '', options = {}) {
    const response = await fetch(TVA_API + query, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The order service is unavailable. Please try again.');
    return data;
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

function TvaTree() {
    const canvas = React.useRef(null);
    React.useEffect(() => {
        const context = canvas.current.getContext('2d');
        context.clearRect(0, 0, 300, 430);
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.shadowColor = '#d47b3d';
        context.shadowBlur = 4;

        function branch(x, y, length, angle, depth) {
            const nx = x + Math.sin(angle) * length;
            const ny = y - Math.cos(angle) * length;
            context.strokeStyle = depth % 2 ? '#c27443' : '#f1ab6b';
            context.lineWidth = 0.65 + depth * 0.34;
            context.beginPath();
            context.moveTo(x, y);
            context.lineTo(nx, ny);
            context.stroke();
            if (depth === 0) {
                context.fillStyle = '#e49a56';
                context.beginPath();
                context.arc(nx, ny, 2.5, 0, Math.PI * 2);
                context.fill();
                return;
            }
            branch(nx, ny, length * 0.76, angle - 0.39, depth - 1);
            branch(nx, ny, length * 0.69, angle + 0.51, depth - 1);
        }

        branch(150, 342, 91, 0, 5);
        branch(150, 316, 72, -0.83, 4);
        branch(150, 306, 78, 0.72, 4);
        branch(150, 315, 46, Math.PI - 0.58, 3);
        branch(150, 315, 48, Math.PI + 0.61, 3);
    }, []);
    return <canvas ref={canvas} width="300" height="430" aria-hidden="true" />;
}

function TvaCard() {
    const [rotation, setRotation] = React.useState(-16);
    const [moving, setMoving] = React.useState(false);
    const drag = React.useRef(null);
    const back = Math.cos(rotation * Math.PI / 180) < 0;

    return (
        <div className="tva-viewer">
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
                    <div className="tva-face tva-front">
                        <div className="tva-card-cap">
                            <span>TIME VARIANCE AUTHORITY</span>
                            <small>PERSONNEL IDENTIFICATION</small>
                        </div>
                        <div className="tva-card-monogram">TVA</div>
                        <div className="tva-card-window">
                            <div className="tva-silhouette"><span>SAMPLE PHOTO</span></div>
                        </div>
                        <span className="tva-card-name">COLLECTOR EDITION</span>
                        <div className="tva-card-bottom"><span>VARIANT</span><i></i><span>YUZI</span></div>
                    </div>
                    <div className="tva-face tva-back">
                        <span>TIME VARIANCE AUTHORITY</span>
                        <TvaTree />
                        <span>TIMELINE DIVISION</span>
                    </div>
                </div>
            </div>
            <div className="tva-view-controls">
                <span className="tva-drag-hint" aria-hidden="true">↔ Drag to rotate</span>
                <button type="button" onClick={() => setRotation(rotation + 180)}>↻ Show {back ? 'front' : 'back'}</button>
            </div>
        </div>
    );
}

function TvaNav() {
    return (
        <header className="tva-nav">
            <a href="#cards" className="tva-brand"><span aria-hidden="true">Y</span> YUZI GALLERY</a>
            <nav aria-label="Shop sections">
                <a href="#cards" aria-current="page">TVA Cards</a>
                <a href="#posters">Posters <span aria-hidden="true">↗</span></a>
            </nav>
        </header>
    );
}

function TvaCardShop() {
    const [photo, setPhoto] = React.useState('');
    const [photoName, setPhotoName] = React.useState('');
    const [receipt, setReceipt] = React.useState(readTvaReceipt);
    const [phase, setPhase] = React.useState(() => receipt ? 'payment' : 'customize');
    const [photoBusy, setPhotoBusy] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    const photoRequest = React.useRef(0);
    const orderId = React.useRef('');
    const panel = React.useRef(null);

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
                body: JSON.stringify({ ...details, id: orderId.current, photo: photo.split(',')[1] })
            });
            setReceipt(result);
            try { sessionStorage.setItem(TVA_RECEIPT_KEY, JSON.stringify(result)); } catch {}
            setPhoto('');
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
                        <h1 id="tva-title">Your timeline.<br /><em>Your TVA card.</em></h1>
                        <p className="tva-description">Get a TVA-inspired ID card printed with your portrait and a surprise pack of eight Marvel posters.</p>
                        <div className="tva-price"><strong>₹170</strong><span>Custom PVC card + 8 random Marvel posters<br />India delivery included</span></div>
                        <button type="button" className="tva-primary" onClick={() => {
                            moveTo(phase);
                        }}>{phase === 'payment' ? 'View payment details' : 'Customize my card'} <span aria-hidden="true">↓</span></button>
                    </div>
                    <TvaCard />
                </section>

                <section className="tva-order" ref={panel} tabIndex="-1" aria-labelledby="tva-form-heading">
                    <div className="tva-order-intro">
                        <p className="tva-kicker">TVA card + 8 Marvel posters</p>
                        <h2 id="tva-form-heading">{phase === 'customize' ? 'Upload your photo' : phase === 'shipping' ? 'Shipping details' : 'Pay with UPI'}</h2>
                        <p>{phase === 'customize' ? 'Use a clear, vertical passport-style photo. Face the camera in even lighting, with your whole head and shoulders visible against a plain background.'
                            : phase === 'shipping' ? 'We’ll use these details to deliver your card and eight posters.'
                            : 'Your order is saved. We’ll confirm it after checking your payment on WhatsApp.'}</p>
                    </div>
                    {phase === 'customize' && (
                        <form onSubmit={event => {
                            event.preventDefault();
                            if (!photo) { setError('Add a passport-style portrait.'); return; }
                            setError('');
                            moveTo('shipping');
                        }}>
                            <label className="tva-field">Portrait photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} />
                                <small>{photoBusy ? 'Preparing photo…' : photo ? 'Photo ready: ' + photoName : 'JPG, PNG or WebP, up to 10 MB. Upload a portrait only.'}</small>
                                <small>We use your photo to print the card. The 3D preview shows a sample.</small>
                            </label>
                            <div className="tva-posters">
                                <strong>Eight random Marvel posters</strong>
                                <small>Examples from the gallery. Each order receives eight different designs selected automatically.</small>
                                <div className="tva-poster-options" aria-hidden="true">
                                    {TVA_SAMPLE_POSTERS.map(image => <img key={image} src={image} alt="" loading="lazy" />)}
                                </div>
                            </div>
                            {error && <p className="tva-error" role="alert">{error}</p>}
                            <button className="tva-primary" disabled={photoBusy}>Continue to shipping <span aria-hidden="true">→</span></button>
                        </form>
                    )}
                    {phase === 'shipping' && (
                        <form onSubmit={saveOrder}>
                            <label className="tva-field">Recipient name<input name="customer_name" autoComplete="shipping name" required maxLength="80" /></label>
                            <div className="tva-field-row">
                                <label className="tva-field">Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength="10" required /></label>
                                <label className="tva-field">Pincode<input name="pincode" inputMode="numeric" autoComplete="shipping postal-code" pattern="[1-9][0-9]{5}" maxLength="6" required /></label>
                            </div>
                            <label className="tva-field">Full address<textarea name="address" autoComplete="shipping street-address" placeholder="Building, street, city and state" minLength="8" maxLength="360" required rows="3"></textarea></label>
                            <p className="tva-subtotal">Total including delivery <strong>₹170</strong></p>
                            {error && <p className="tva-error" role="alert">{error}</p>}
                            <div className="tva-actions">
                                <button type="button" className="tva-secondary" disabled={busy} onClick={() => { setError(''); moveTo('customize'); }}>Back</button>
                                <button className="tva-primary" disabled={busy}>{busy ? 'Saving your order…' : 'Save order & view UPI'}</button>
                            </div>
                        </form>
                    )}
                    {receipt && phase === 'payment' && (
                        <div className="tva-payment">
                            <p className="tva-status">Awaiting payment confirmation</p>
                            <p className="tva-order-id">Order <strong>{receipt.id}</strong></p>
                            <img className="tva-qr" src={receipt.qr} width="184" height="184" alt="Yuzi Gallery UPI payment QR code" />
                            <p>Pay <strong>₹{receipt.amount}</strong> and take a screenshot of your payment. Open WhatsApp, attach the screenshot, and send it with the prefilled order reference.</p>
                            <div className="tva-actions">
                                {receipt.upi && <a className="tva-secondary" href={receipt.upi}>Open UPI app</a>}
                                <a className="tva-primary" href={receipt.whatsapp} target="_blank" rel="noopener noreferrer">Send screenshot on WhatsApp <span aria-hidden="true">↗</span></a>
                            </div>
                            <button type="button" className="tva-secondary" onClick={() => {
                                try { sessionStorage.removeItem(TVA_RECEIPT_KEY); } catch {}
                                orderId.current = '';
                                setReceipt(null);
                                setPhotoName('');
                                moveTo('customize');
                            }}>Customize another card</button>
                        </div>
                    )}
                </section>
                <a className="tva-posters-link" href="#posters"><span>Posters</span><span>Explore the full gallery <span aria-hidden="true">↗</span></span></a>
            </main>
            <footer className="tva-footer"><span>Yuzi Gallery</span><span>Fan-made collectible. Unaffiliated with Marvel or Disney.</span></footer>
        </div>
    );
}
