const CUSTOM_POSTER_LINK = 'https://wa.me/7488468139?text=I%20want%20to%20create%20a%20custom%20poster';

function PosterShopNavigation({ view }) {
    const { cartCount } = useCart();
    const page = view === 'my-orders' ? 'orders'
        : ['cart', 'checkout', 'order-confirmation'].includes(view) ? 'cart' : 'posters';

    return <ShopNavigation page={page} area="posters" cartCount={cartCount}>
        <nav className="poster-category-rail" aria-label="Poster categories">
            {animeCategories.map(category => {
                const href = '#category-' + category.toLowerCase().replace(/\s+/g, '-');
                const selected = view === 'category-view' && window.location.hash === href;
                return <a key={category} href={href} aria-current={selected ? 'page' : undefined}>{category}</a>;
            })}
        </nav>
    </ShopNavigation>;
}

function PosterShopIntro() {
    React.useEffect(() => {
        function scrollToSection() {
            const section = window.location.hash.slice(1);
            const id = section === 'shop' ? 'shop-by-category' : section;
            if (id === 'shop-by-category' || id === 'poster-combos') {
                document.getElementById(id)?.scrollIntoView({ block: 'start' });
            }
        }
        const initial = requestAnimationFrame(scrollToSection);
        window.addEventListener('hashchange', scrollToSection);
        return () => {
            cancelAnimationFrame(initial);
            window.removeEventListener('hashchange', scrollToSection);
        };
    }, []);

    return <section className="poster-store-intro" aria-labelledby="poster-store-title">
        <div className="poster-store-hero">
            <div className="poster-store-copy">
                <h1 id="poster-store-title">Wall posters</h1>
                <p>Find prints for your space, from anime and Marvel to gaming, sports, and more.</p>
                <a className="poster-store-button" href="#shop-by-category">Browse collections <span aria-hidden="true">→</span></a>
            </div>
            <PosterArtwork />
        </div>
        <div className="poster-store-options">
            <a href="#poster-combos">
                <i className="fas fa-layer-group" aria-hidden="true" />
                <div><strong>Poster bundles</strong><p>Shop sets and combo offers.</p></div>
                <span aria-hidden="true">→</span>
            </a>
            <a href={CUSTOM_POSTER_LINK} target="_blank" rel="noopener noreferrer">
                <i className="fas fa-image" aria-hidden="true" />
                <div><strong>Custom prints</strong><p>Turn your own image into a poster.</p></div>
                <span aria-hidden="true">↗</span>
            </a>
        </div>
    </section>;
}
