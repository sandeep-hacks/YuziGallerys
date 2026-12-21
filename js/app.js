const { useState, useEffect, useContext, createContext, useRef } = React;

// Create a Cart Context
const CartContext = createContext();

function CartProvider({ children }) {
    const [cart, setCart] = useState(storage.getCart());
    const [cartCount, setCartCount] = useState(0);

    useEffect(() => {
        storage.saveCart(cart);
        setCartCount(cart.reduce((total, item) => total + item.quantity, 0));
    }, [cart]);

    const addToCart = (item) => {
        const existingItemIndex = cart.findIndex(
            cartItem => cartItem.id === item.id && cartItem.size === item.size
        );

        let newCart;
        if (existingItemIndex >= 0) {
            newCart = [...cart];
            newCart[existingItemIndex].quantity += item.quantity;
        } else {
            newCart = [...cart, item];
        }
        setCart(newCart);

        // Dispatch a global event so UI can react (toast + cart glow)
        try {
            const totalCount = newCart.reduce((t, it) => t + (it.quantity || 0), 0);
            window.dispatchEvent(new CustomEvent('cart-updated', { detail: { item, count: totalCount } }));
        } catch (e) {
            console.warn('Could not dispatch cart-updated event', e);
        }
    };

    const updateCartItem = (index, updates) => {
        const updatedCart = [...cart];
        if (updates.quantity <= 0) {
            updatedCart.splice(index, 1);
        } else {
            updatedCart[index] = { ...updatedCart[index], ...updates };
        }
        setCart(updatedCart);
    };

    const removeFromCart = (index) => {
        const updatedCart = [...cart];
        updatedCart.splice(index, 1);
        setCart(updatedCart);
    };

    const clearCart = () => {
        setCart([]);
    };

    return (
        <CartContext.Provider value={{ cart, cartCount, addToCart, updateCartItem, removeFromCart, clearCart }}>
            {children}
        </CartContext.Provider>
    );
}

function useCart() {
    return useContext(CartContext);
}

function Navbar() {
    const { cartCount } = useCart();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const categories = [
        "Naruto",
        "One Piece",
        "Attack on Titan",
        "Demon Slayer",
        "Jujutsu Kaisen",
        "Dragon Ball",
        "Anime Movies",
        "All Anime",
        "My Hero Academia",
        "Blue Lock",
        "Sports",
        "Gamers",
        "DC",
        "Marvels",
        "Mythology",
        "Quotes"
    ];
    return (
        <nav className="bg-white/95 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    <div className="flex items-center flex-1 min-w-0">
                        {/* Modified container to allow flex shrinking and proper spacing */}

                        <a href="#home" className="flex-shrink-0 font-bold text-xl">
                            <span className="brand-shiny" aria-label="Yuzi Gallery">YuziGallery</span>
                        </a>
                        <img
                            src="https://ik.imagekit.io/gbhkmaml0k/logo.png?updatedAt=1758704539964"
                            alt="Yuzi Gallery Logo"
                            className="poster-brand-icon h-8 w-8 ml-2 flex-shrink-0"
                        />

                        {/* Desktop Navigation with Custom Scrollbar */}
                        <div className="hidden md:block md:ml-4 flex-1 mx-4 min-w-0">
                            <div
                                className="overflow-x-auto whitespace-nowrap custom-scrollbar pb-2"
                                style={{ display: 'flex', alignItems: 'center' }}
                            >
                                {categories.map(category => (
                                    <a
                                        key={category}
                                        href={`#category-${category.toLowerCase().replace(/\s+/g, '-')}`}
                                        className="nav-link"
                                        style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                                    >
                                        {category}
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>


                    <div className="poster-nav-tools flex items-center">
                        <a href="/" className="text-amber-800 font-bold text-xs sm:text-sm px-2 whitespace-nowrap">TVA Cards</a>
                        <ShopThemeSwitch />
                        <a id="cart-link" href="#cart" className="text-gray-700 hover:text-blue-600 p-2 relative">
                            <i id="cart-icon" className="fas fa-shopping-cart text-lg"></i>
                            {cartCount > 0 && (
                                <span className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">
                                    {cartCount}
                                </span>
                            )}
                        </a>
                        <a href="#my-orders" className="text-gray-700 hover:text-blue-600 p-2 ml-2">
                            <i className="fas fa-history text-lg"></i>
                        </a>
                        <button
                            className="md:hidden ml-4 p-2"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        >
                            <i className={`fas ${mobileMenuOpen ? 'fa-times' : 'fa-bars'} text-lg`}></i>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile menu */}
            {mobileMenuOpen && (
                <div className="md:hidden bg-white border-t">
                    <div className="px-2 pt-2 pb-3 space-y-1">
                        {categories.map(category => (
                            <a
                                key={category}
                                href={`#category-${category.toLowerCase().replace(/\s+/g, '-')}`}
                                className="text-gray-700 hover:text-blue-600 block px-3 py-2 text-base font-medium"
                                onClick={() => setMobileMenuOpen(false)}
                            >
                                {category}
                            </a>
                        ))}
                    </div>
                </div>
            )}
        </nav>

    );
}

function PosterCard({ poster, onSelect }) {
    // Always show A4/12x18/18x24 prices
    return (
        <div className="card bg-white rounded-lg shadow-md overflow-hidden transition-transform duration-200 hover:shadow-lg p-1 poster-card">
            <div className="relative overflow-hidden h-48 rounded-md">
                <img
                    src={poster.image}
                    alt={poster.title}
                    loading="lazy"
                    className="w-full h-full object-cover poster-image"
                    onClick={() => onSelect(poster)}
                />
                {/* Sale badge */}
                {poster.discount > 0 && (
                    <div className="sale-badge">{poster.discount}% OFF</div>
                )}
                <div className="poster-overlay">
                    <div className="bg-gradient-to-t from-black/60 via-transparent to-transparent w-full h-2/3 absolute bottom-0 left-0"></div>
                    <h3 className="text-white font-semibold text-sm mb-1 truncate">{poster.title}</h3>
                    <div className="flex items-center justify-between w-full">
                        <div className="text-white text-xs opacity-90">{poster.category}</div>
                        <button
                            className="btn-primary"
                            onClick={() => onSelect(poster)}
                        >
                            Add
                        </button>
                    </div>
                </div>
            </div>
            <div className="p-2">
                <h3 className="font-semibold text-sm mb-1 truncate">{poster.title}</h3>
                <p className="text-gray-600 text-xs mb-2">{poster.category}</p>
                <div className="price-list mb-2">
                    {sizeOptions.map(size => (
                        <div key={size.name} className="price-item"><span className="label">{size.name}</span><span className="amount"><span className="text-xs line-through">₹{size.price}</span> <span className="ml-1 font-semibold">₹{getDiscounted(size.price, poster)}</span></span></div>
                    ))}
                </div>
                <div className="flex justify-between items-center">
                    <button
                        className="btn-primary"
                        onClick={() => onSelect(poster)}
                    >
                        Add to Cart
                    </button>
                </div>
            </div>
        </div>
    );
}

function ComboCard({ combo, type, onSelect }) {
    const posters = combo.posters.map(id => posterData.find(p => p.id === id));

    return (
        <div className="bg-white rounded-lg shadow-lg overflow-hidden border-2 border-yellow-300 mx-auto w-full">
            <div className="p-3 bg-yellow-50 border-b border-yellow-200">
                <h3 className="font-bold text-lg text-center mb-1">Combo of {type} X12 Posters</h3>
                <div><h5 className="font-medium text-base text-center text-gray-700">You Can Customize The 2nd Image</h5></div>
            </div>
            <div className="p-3">
                <div className="grid grid-cols-2 gap-3 mb-4 max-w-xs mx-auto">
                    {posters.map((poster, index) => (
                        <img
                            key={index}
                            src={poster.image}
                            alt={poster.title}
                            className="w-full h-44 object-cover rounded"
                        />
                    ))}
                </div>
                <div className="flex flex-col items-center gap-3">
                    <div className="text-center">
                        <span className="text-blue-600 font-bold text-lg">₹{combo.price}</span>
                        <span className="text-gray-500 font-bold text-xs ml-2"><del>₹649</del></span>
                    </div>
                    <button
                        className="bg-blue-600 text-white px-5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors w-full max-w-[160px]"
                        onClick={() => onSelect(combo, type)}
                    >
                        Buy Now
                    </button>
                </div>
            </div>
        </div>
    );
}

function ProductDetail({ poster, onClose, isCombo, comboType }) {
    const { addToCart } = useCart();
    const [selectedSize, setSelectedSize] = useState(sizeOptions[0]);
    const [quantity, setQuantity] = useState(1);
    const [zoomed, setZoomed] = useState(false);

    let calculatedPrice = isCombo ? poster.price : getDiscounted(selectedSize.price, poster);

    const handleAddToCart = () => {
        if (isCombo) {
            addToCart({
                id: poster.id, // use the combo id as the cart item id
                posterId: poster.id,
                title: `Combo of ${comboType} Posters`,
                category: "Combo",
                price: poster.price, // full price for the combo
                image: poster.posters.map(id => posterData.find(p => p.id === id)?.image).filter(Boolean)[0] || posterData[0].image,
                size: "Combo",
                quantity: 2, // fixed quantity of 2
                comboId: poster.id,
                isCombo: true
            });
        } else {
            addToCart({
                id: `${poster.id}-${selectedSize.name}`,
                posterId: poster.id,
                title: poster.title,
                category: poster.category,
                price: calculatedPrice,
                image: poster.image,
                size: selectedSize.name,
                quantity: quantity
            });
        }
        onClose();
    };


    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[85vh] overflow-y-auto">
                <div className="p-3 border-b flex justify-between items-center">
                    <h2 className="text-lg font-bold">{isCombo ? `Combo of ${comboType} Posters` : poster.title}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <i className="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div className="p-4 md:p-6 md:flex">
                    <div className="md:w-1/2 mb-3 md:mb-0">

                        <img
                            src={isCombo ? posterData.find(p => p.id === poster.posters[0])?.image : poster.image}
                            alt={poster.title}
                            className={`w-full max-h-72 md:max-h-[500px] max-w-md mx-auto object-contain rounded-lg shadow-sm border border-gray-100 ${zoomed ? 'zoomed' : 'zoomable'}`}
                            onClick={() => setZoomed(!zoomed)}
                        /
                        >
                        {isCombo && (
                            <div className="grid grid-cols-2 gap-2 mt-2">
                                {poster.posters.map((id, index) => {
                                    if (index === 0) return null;
                                    const comboPoster = posterData.find(p => p.id === id);
                                    return (
                                        <img
                                            key={index}
                                            src={comboPoster.image}
                                            alt={comboPoster.title}
                                            className="w-full rounded"
                                        />
                                    );

                                })}
                            </div>
                        )}

                    </div>
                    <div className="md:w-1/2 md:pl-6">
                        {!isCombo && (
                            <>
                                <p className="text-gray-600 mb-4">{poster.description}</p>
                                <div className="mb-4">
                                    <h3 className="font-semibold mb-2">Size Options:</h3>
                                    <div className="grid grid-cols-2 gap-2">
                                        {sizeOptions.map(size => (
                                            <button
                                                key={size.name}
                                                className={`size-option ${selectedSize.name === size.name ? 'selected' : ''}`}
                                                onClick={() => {
                                                    setSelectedSize(size);
                                                    setQuantity(1);
                                                }}
                                            >
                                                <span>{size.name}</span>
                                                <span className="font-semibold"><span className="text-xs line-through">₹{size.price}</span> <span className="ml-1">₹{getDiscounted(size.price, poster)}</span></span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="mb-4">
                                    <h3 className="font-semibold mb-2">Quantity:</h3>
                                    <div className="flex items-center">
                                        <button
                                            className="bg-gray-200 w-8 h-8 rounded-l"
                                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                            disabled={quantity <= 1}
                                        >
                                            -
                                        </button>
                                        <span className="border-t border-b w-10 h-8 flex items-center justify-center">
                                            {quantity}
                                        </span>
                                        <button
                                            className="bg-gray-200 w-8 h-8 rounded-r"
                                            onClick={() => setQuantity(quantity + 1)}
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                        <div className="mb-4">
                            <h3 className="font-semibold mb-2">Price</h3>
                            <div className="flex items-baseline gap-3">
                                <div className="product-price-large">₹{calculatedPrice * quantity}</div>
                                {selectedSize && (
                                    <div className="text-sm text-gray-500">{selectedSize.name} · Qty {quantity}</div>
                                )}
                            </div>
                            {isCombo && (
                                <p className="text-sm text-gray-600 mt-2">You save ₹{poster.discount} compared to buying individually!</p>
                            )}
                        </div>
                        <div className="flex space-x-2">
                            <button
                                className="bg-blue-600 text-white py-2 px-4 rounded flex-1 hover:bg-blue-700 transition-colors"
                                onClick={handleAddToCart}
                            >
                                Add to Cart
                            </button>
                            <button
                                className="bg-green-600 text-white py-2 px-4 rounded flex-1 hover:bg-green-700 transition-colors"
                                onClick={() => {
                                    handleAddToCart();
                                    window.location.hash = '#cart';
                                }}
                            >
                                Buy Now
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Cart() {
    const { cart, updateCartItem, removeFromCart, clearCart, addToCart } = useCart();
    const [cartItems, setCartItems] = useState(cart);
    const [showOptionalProduct, setShowOptionalProduct] = useState(true);
    const [couponCode, setCouponCode] = useState('');
    const [discount, setDiscount] = useState(0);
    const [couponError, setCouponError] = useState('');

    useEffect(() => {
        setCartItems(cart);
    }, [cart]);

    // Optional product details
    const optionalProduct = {
        id: 'optional-Cellotape',
        title: 'Double Sided CelloTape',
        price: 15,
        image: 'https://ik.imagekit.io/gbhkmaml0k/31XK6GwG-wL._AC_UL320_.jpg?updatedAt=1760514198382', // Replace with your image
        size: '3 Metre',
        quantity: 1
    };

    // Check if optional product is already in cart
    const hasOptionalProduct = cartItems.some(item => item.id === optionalProduct.id);

    // Handle coupon code
    const handleCouponSubmit = (e) => {
        e.preventDefault();
        if (couponCode.toUpperCase() === 'YUZI20') {
            setDiscount(20);
            setCouponError('Coupon applied successfully!');
        } else {
            setDiscount(0);
            setCouponError('Invalid coupon code');
        }
    };

    // Calculate subtotal
    const a4Count = cartItems.filter(item => item.size === 'A4').reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let shipping = 50;
    if (a4Count >= 10 || subtotal >= 249) shipping = 0;
    const total = subtotal + shipping - discount;

    // Check if order qualifies for free bookmark
    const hasFreeBookmark = subtotal >= 999;

    const handleUpdateQuantity = (index, newQuantity) => {
        if (newQuantity < 1) return;
        updateCartItem(index, { quantity: newQuantity });
    };

    const handleAddOptionalProduct = () => {
        addToCart(optionalProduct);
        setShowOptionalProduct(false);
    };

    const handleSkipOptionalProduct = () => {
        setShowOptionalProduct(false);
    };

    const handleProceedToCheckout = () => {
        if (cartItems.length > 0) {
            window.location.hash = '#checkout';
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-6">Your Cart</h1>

            {cartItems.length === 0 ? (
                <div className="text-center py-12">
                    <i className="fas fa-shopping-cart text-4xl text-gray-300 mb-4"></i>
                    <p className="text-gray-600">Your cart is empty</p>
                    <a href="#home" className="text-blue-600 hover:underline mt-2 inline-block">Continue Shopping</a>
                </div>
            ) : (
                <>
                    {/* Optional Product Suggestion */}
                    {showOptionalProduct && !hasOptionalProduct && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                            <div className="flex flex-col md:flex-row items-center justify-between">
                                <div className="flex items-center mb-4 md:mb-0">
                                    <img
                                        src={optionalProduct.image}
                                        alt={optionalProduct.title}
                                        className="w-16 h-16 object-cover rounded mr-4"
                                    />
                                    <div>
                                        <h3 className="font-semibold">{optionalProduct.title}</h3>
                                        <p className="text-gray-600 text-sm">{optionalProduct.size}</p>
                                        <p className="text-green-600 font-bold">₹{optionalProduct.price}</p>
                                    </div>
                                </div>
                                <div className="flex space-x-2">

                                    <button
                                        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
                                        onClick={handleAddOptionalProduct}
                                    >
                                        Add to Cart
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="bg-white rounded-lg shadow-md overflow-hidden mb-6">
                        <div className="hidden md:grid grid-cols-12 gap-4 p-4 border-b bg-gray-50 font-semibold">
                            <div className="col-span-5">Product</div>
                            <div className="col-span-2">Price</div>
                            <div className="col-span-2">Quantity</div>
                            <div className="col-span-2">Total</div>
                            <div className="col-span-1">Action</div>
                        </div>
                        {cartItems.map((item, index) => (
                            <div key={`${item.id}-${index}`} className="p-4 border-b grid grid-cols-6 md:grid-cols-12 gap-4 items-center">
                                <div className="col-span-3 md:col-span-5 flex items-center">
                                    <img src={item.image} alt={item.title} className="w-16 h-16 object-cover rounded" />
                                    <div className="ml-3">
                                        <h3 className="font-semibold text-sm">{item.title}</h3>
                                        <p className="text-gray-600 text-xs">{item.category}</p>
                                        <p className="text-gray-600 text-xs">Size: {item.size}</p>
                                    </div>
                                </div>
                                <div className="col-span-3 md:col-span-2 text-right md:text-left">
                                    <span className="md:hidden text-xs text-gray-600 mr-1">Price: </span>
                                    ₹{item.price}
                                </div>
                                <div className="col-span-2 md:col-span-2">
                                    <div className="flex items-center">
                                        <button
                                            className="bg-gray-200 w-6 h-6 rounded-l"
                                            onClick={() => handleUpdateQuantity(index, item.quantity - 1)}
                                        >
                                            -
                                        </button>
                                        <span className="border-t border-b w-8 h-6 flex items-center justify-center text-sm">
                                            {item.quantity}
                                        </span>
                                        <button
                                            className="bg-gray-200 w-6 h-6 rounded-r"
                                            onClick={() => handleUpdateQuantity(index, item.quantity + 1)}
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                                <div className="col-span-2 md:col-span-2 text-right md:text-left">
                                    <span className="md:hidden text-xs text-gray-600 mr-1">Total: </span>
                                    ₹{item.price * item.quantity}
                                </div>
                                <div className="col-span-2 md:col-span-1 text-right">
                                    <button
                                        className="text-red-500 hover:text-red-700"
                                        onClick={() => removeFromCart(index)}
                                    >
                                        <i className="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-between mb-4">
                        <button
                            className="text-blue-600 hover:underline"
                            onClick={clearCart}
                        >
                            Clear Cart
                        </button>
                        <button
                            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition-colors"
                            onClick={handleProceedToCheckout}
                        >
                            Proceed to Checkout
                        </button>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6 max-w-md ml-auto">
                        <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
                        <div className="flex justify-between mb-2">
                            <span>Subtotal</span>
                            <span>₹{subtotal}</span>
                        </div>
                        {hasFreeBookmark && (
                            <div className="flex justify-between mb-2 text-green-600">
                                <span>Free Bookmark</span>
                                <span>FREE</span>
                            </div>
                        )}
                        <div className="flex justify-between mb-2">
                            <span>Shipping</span>
                            <span>
                                {shipping === 0 ? (
                                    <>
                                        <span className="line-through text-gray-400 mr-1">₹50</span>
                                        <span className="text-green-600 font-semibold">FREE DELIVERY</span>
                                    </>
                                ) : (
                                    `₹${shipping}`
                                )}
                            </span>
                        </div>

                        {/* Coupon Code Section */}
                        <div className="mb-4">
                            <form onSubmit={handleCouponSubmit} className="flex space-x-2">
                                <div className="flex-1 relative">
                                    <input
                                        type="text"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                        placeholder="Enter coupon code"
                                        className="w-full px-3 py-2 border rounded-md text-sm pr-8"
                                    />
                                    {couponCode && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCouponCode('');
                                                setDiscount(0);
                                                setCouponError('');
                                            }}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            aria-label="Clear coupon code"
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm"
                                >
                                    Apply
                                </button>
                            </form>
                            {couponError && (
                                <p className={`text-sm mt-1 ${couponError.includes('success') ? 'text-green-600' : 'text-red-600'}`}>
                                    {couponError}
                                </p>
                            )}
                        </div>
                        {discount > 0 && (
                            <div className="flex justify-between mb-2 text-green-600">
                                <span>Discount</span>
                                <span>-₹{discount}</span>
                            </div>
                        )}

                        <div className="border-t pt-2 mt-2 font-semibold text-lg flex justify-between">
                            <span>Total</span>
                            <span>₹{total}</span>
                        </div>
                        {hasFreeBookmark && (
                            <p className="text-sm text-green-600 mt-2">🎉 You qualify for a free bookmark!</p>
                        )}
                        <div className="text-xs text-gray-500 mb-2 text-right">
                            Order Above ₹249 for free delivery
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

function Checkout() {
    const { cart, clearCart } = useCart();
    const [orderDetails, setOrderDetails] = useState({
        name: '',
        phone: '',
        address: ''
    });
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [screenshot, setScreenshot] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('online');

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = subtotal >= 249 ? 0 : 50;
    // Apply ₹20 discount for online payments
    const onlineDiscount = paymentMethod === 'online' ? 20 : 0;
    const total = Math.max(0, subtotal + shipping - onlineDiscount);

    const handleInputChange = (e) => {
        setOrderDetails({
            ...orderDetails,
            [e.target.name]: e.target.value
        });
    };

    const handleScreenshotUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setScreenshot(event.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handlePlaceOrder = () => {
        if (!orderDetails.name || !orderDetails.phone || !orderDetails.address) {
            alert('Please fill in all required fields');
            return;
        }

        const orderId = 'ORD' + Date.now();

        // Add free bookmark if order qualifies
        let orderItems = [...cart];
        if (subtotal >= 999) {
            const freeBookmark = posterData.find(p => p.id === 8);
            orderItems.push({
                id: 'free-bookmark',
                posterId: 8,
                title: 'Free Bookmark',
                category: 'Naruto',
                price: 0,
                image: freeBookmark.image,
                size: 'Free',
                quantity: 1
            });
        }

        const order = {
            id: orderId,
            date: new Date().toISOString(),
            items: orderItems,
            subtotal: subtotal,
            shipping: shipping,
            discount: onlineDiscount,
            total: total,
            customer: orderDetails,
            paymentMethod: paymentMethod,
            status: paymentMethod === 'cod' ? 'pending' : 'confirmed'
        };

        // Save to localStorage
        storage.saveOrder(order);

        // Save to Google Sheets
        saveToGoogleSheets(order);

        clearCart();

        // If paid online, redirect to WhatsApp with message
        if (paymentMethod === 'online') {
            const waMsg = encodeURIComponent(`Hey, I have paid for Order #${orderId}. Please check it.`);
            window.open(`https://wa.me/917488468139?text=${waMsg}`, '_blank');
        }
        // Redirect to order confirmation
        window.location.hash = `#order-confirmation/${orderId}`;
    };

    const handleProceedToPayment = () => {
        if (!orderDetails.name || !orderDetails.phone || !orderDetails.address) {
            alert('Please fill in all required fields');
            return;
        }
        setShowPaymentModal(true);
    };

    return (
        <div className="max-w-4xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-6">Checkout</h1>

            <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                        <h2 className="text-lg font-semibold mb-4">Shipping Information</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={orderDetails.name}
                                    onChange={handleInputChange}
                                    className="w-full border border-gray-300 rounded px-3 py-2"
                                    required
                                    placeholder="Enter your full name"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={orderDetails.phone}
                                    onChange={handleInputChange}
                                    className="w-full border border-gray-300 rounded px-3 py-2"
                                    required
                                    placeholder="Enter your phone number"
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">


                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Address *</label>
                                <textarea
                                    name="address"
                                    value={orderDetails.address}
                                    onChange={handleInputChange}
                                    className="w-full border border-gray-300 rounded px-3 py-2"
                                    rows="3"
                                    required
                                    placeholder="Enter your Complete address (house number, Pincode, area, landmark, etc.)"
                                ></textarea>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="md:col-span-1">
                    <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
                        <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
                        {cart.map(item => (
                            <div key={item.id} className="flex justify-between mb-2 text-sm">
                                <span>{item.title} x{item.quantity}</span>
                                <span>₹{item.price * item.quantity}</span>
                            </div>
                        ))}
                        {subtotal >= 999 && (
                            <div className="flex justify-between mb-2 text-green-600">
                                <span>Free Bookmark</span>
                                <span>FREE</span>
                            </div>
                        )}
                        <div className="border-t pt-2 mt-2">
                            <div className="flex justify-between mb-2">
                                <span>Subtotal</span>
                                <span>₹{subtotal}</span>
                            </div>
                            <div className="flex justify-between mb-2">
                                <span>Shipping </span>

                                <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>

                            </div>
                            <div>Order Above ₹249 for free delivery</div>
                            {subtotal >= 249 && (
                                <div className="flex justify-between mb-2 text-green-600">
                                    <span>Free shipping applied!</span>
                                    <span></span>
                                </div>
                            )}
                            {paymentMethod === 'online' && (
                                <div className="flex justify-between mb-2 text-green-600">
                                    <span>Online Discount</span>
                                    <span>-₹20</span>
                                </div>
                            )}
                            <div className="border-t pt-2 mt-2 font-semibold text-lg flex justify-between">
                                <span>Total</span>
                                <span>₹{total}</span>
                            </div>
                        </div>

                        <button
                            className="w-full bg-blue-600 text-white py-3 rounded mt-4 hover:bg-blue-700 transition-colors"
                            onClick={handleProceedToPayment}
                        >
                            Proceed to Payment
                        </button>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            {showPaymentModal && (
                <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">Complete Your Payment</h2>

                        {/* Payment method selection */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method:</label>
                            <div className="flex space-x-4">
                                <button
                                    className={`px-4 py-2 rounded ${paymentMethod === 'online' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
                                    onClick={() => setPaymentMethod('online')}
                                >
                                    Online Payment
                                </button>
                                <button
                                    className={`px-4 py-2 rounded ${paymentMethod === 'cod' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
                                    onClick={() => setPaymentMethod('cod')}
                                >
                                    Cash on Delivery
                                </button>
                            </div>
                        </div>

                        <div className="text-center mb-6">
                            {paymentMethod === 'online' ? (
                                <>
                                    <p className="mb-4">Scan the QR code to pay ₹{total}</p>
                                    <div className="bg-gray-200 p-4 inline-block rounded-lg mb-4">
                                        <img src="https://ik.imagekit.io/gbhkmaml0k/Anime%20Movies/qr.png?updatedAt=1759079056580" alt="QR Code" className="w-48 h-48" />
                                    </div>
                                    <p className="text-sm text-gray-600 mb-4">After payment, take a screenshot and upload it below</p>

                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Upload Payment Screenshot</label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleScreenshotUpload}
                                            className="w-full"
                                        />
                                        {screenshot && (
                                            <div className="mt-2">
                                                <img src={screenshot} alt="Payment proof" className="w-32 h-32 object-contain border" />
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="mb-4 p-4 bg-yellow-50 rounded-lg">
                                    <p className="text-yellow-800">You've selected Cash on Delivery. Get ₹20 off on pay online. </p>
                                </div>
                            )}

                            <div className="flex space-x-2">
                                <button
                                    className="flex-1 bg-gray-300 text-gray-800 py-2 rounded hover:bg-gray-400 transition-colors"
                                    onClick={() => setShowPaymentModal(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700 transition-colors"
                                    onClick={handlePlaceOrder}
                                >
                                    {paymentMethod === 'online' ? 'I Have Paid' : 'Place COD Order'}
                                </button>
                            </div>
                        </div>

                        {paymentMethod === 'online' && (
                            <div className="text-center mt-4">
                                <a
                                    href={`https://wa.me/917488468139?text=Hi, I paid for Order #ORD${Date.now()}. Amount: ₹${total}. Please confirm.`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center text-blue-600 hover:underline"
                                >
                                    <i className="fab fa-whatsapp text-2xl mr-2"></i>
                                    Contact on WhatsApp for Verification
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function OrderConfirmation({ orderId }) {
    const orders = storage.getOrders();
    const order = orders.find(o => o.id === orderId);

    if (!order) {
        return (
            <div className="max-w-4xl mx-auto p-4 text-center">
                <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
                <p>The order you're looking for doesn't exist.</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto p-4">
            <div className="bg-white rounded-lg shadow-md p-6 text-center">
                <div className="text-green-500 text-5xl mb-4">
                    <i className="fas fa-check-circle"></i>
                </div>
                <h1 className="text-2xl font-bold mb-2">Order Placed Successfully!</h1>
                <p className="text-gray-600 mb-6">Thank you for your purchase. Your order has been confirmed.</p>

                <div className="bg-gray-50 rounded-lg p-4 max-w-md mx-auto mb-6">
                    <h2 className="font-semibold mb-4">Order Details</h2>
                    <div className="mb-3">
                        <p>Order ID: <span className="font-mono">{order.id}</span></p>
                        <p>Order Total: <span className="font-semibold">₹{order.total}</span></p>
                        <p>Payment Method: <span className="font-semibold">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}</span></p>
                        <p>Date: <span>{new Date(order.date).toLocaleDateString()}</span></p>
                    </div>

                    {/* Ordered Items with images */}
                    <div className="space-y-3">
                        {order.items.map((it, idx) => (
                            <div key={idx} className="flex items-center gap-3 border rounded p-2">
                                <img src={it.image || (posterData.find(p => p.id === it.posterId)?.image)} alt={it.title} className="w-16 h-16 object-cover rounded" />
                                <div className="flex-1">
                                    <div className="font-medium">{it.title}</div>
                                    <div className="text-xs text-gray-600">Size: {it.size || 'Standard'}</div>
                                    <div className="text-xs text-gray-600">Qty: {it.quantity}</div>
                                </div>
                                <div className="text-right">
                                    <div className="font-semibold">₹{it.price * it.quantity}</div>
                                    <div className="text-xs text-gray-500">(₹{it.price} ea)</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex justify-center space-x-4">
                    <a
                        href="#my-orders"
                        className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition-colors"
                    >
                        View My Orders
                    </a>
                    <a
                        href="#home"
                        className="bg-gray-200 text-gray-800 px-6 py-2 rounded hover:bg-gray-300 transition-colors"
                    >
                        Continue Shopping
                    </a>
                </div>
            </div>
        </div>
    );
}

function MyOrders() {
    const [orders, setOrders] = React.useState(storage.getOrders());

    // Cancel order handler
    const handleCancelOrder = (orderId) => {
        // Show a prompt with textarea for reason
        let reason = '';
        const modal = document.createElement('div');
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100vw';
        modal.style.height = '100vh';
        modal.style.background = 'rgba(0,0,0,0.4)';
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.zIndex = '9999';
        modal.innerHTML = `
                    <div style="background: white; padding: 2rem; border-radius: 0.5rem; max-width: 90vw; width: 350px; box-shadow: 0 2px 16px #0002;">
                        <h2 style="font-size: 1.2rem; font-weight: bold; margin-bottom: 1rem;">Cancel Order</h2>
                        <label style="font-size: 1rem;">Why are you cancelling this order?</label>
                        <textarea id="cancel-reason" style="width: 100%; min-height: 60px; margin: 0.5rem 0; border: 1px solid #ccc; border-radius: 0.25rem; padding: 0.5rem; resize: vertical;"></textarea>
                        <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
                            <button id="cancel-cancel" style="background: #e5e7eb; color: #374151; border: none; padding: 0.5rem 1rem; border-radius: 0.25rem;">Back</button>
                            <button id="cancel-confirm" style="background: #ef4444; color: white; border: none; padding: 0.5rem 1rem; border-radius: 0.25rem;">Cancel Order</button>
                        </div>
                    </div>
                `;
        document.body.appendChild(modal);
        document.getElementById('cancel-cancel').onclick = () => document.body.removeChild(modal);
        document.getElementById('cancel-confirm').onclick = () => {
            reason = document.getElementById('cancel-reason').value.trim();
            if (!reason) {
                document.getElementById('cancel-reason').style.borderColor = '#ef4444';
                document.getElementById('cancel-reason').focus();
                return;
            }
            document.body.removeChild(modal);
            const updatedOrders = orders.filter(order => order.id !== orderId);
            setOrders(updatedOrders);
            localStorage.setItem('posterOrders', JSON.stringify(updatedOrders));
            // Optionally, store or send the reason somewhere
            alert('Order cancelled. Reason: ' + reason);
        };
    };

    return (
        <div className="max-w-4xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-6">My Orders</h1>
            {orders.length === 0 ? (
                <div className="text-center py-12">
                    <i className="fas fa-history text-4xl text-gray-300 mb-4"></i>
                    <p className="text-gray-600">You haven't placed any orders yet</p>
                    <a href="#home" className="text-blue-600 hover:underline mt-2 inline-block">Browse Posters</a>
                </div>
            ) : (
                <div className="space-y-6">
                    {orders.slice().reverse().map(order => (
                        <div key={order.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                            {/* Items first (show at top) */}
                            <div className="p-4">
                                <h4 className="font-medium mb-3">Items</h4>
                                <div className="space-y-3">
                                    {order.items.map((item, index) => (
                                        <div key={index} className="flex items-center gap-3">
                                            <img src={item.image || (posterData.find(p => p.id === item.posterId)?.image)} alt={item.title} className="w-16 h-16 object-cover rounded" />
                                            <div className="flex-1">
                                                <div className="font-medium">{item.title}</div>
                                                <div className="text-xs text-gray-600">Size: {item.size || 'Standard'}</div>
                                                <div className="text-xs text-gray-600">Qty: {item.quantity}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-semibold">₹{item.price * item.quantity}</div>
                                                <div className="text-xs text-gray-500">(₹{item.price} ea)</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Summary header (moved after items) */}
                            <div className="p-4 border-t border-b flex justify-between items-center flex-wrap">
                                <div>
                                    <h3 className="font-semibold">Order #{order.id}</h3>
                                    <p className="text-gray-600 text-sm">{new Date(order.date).toLocaleDateString()}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-semibold">₹{order.total}</p>
                                    <p className="text-green-600 text-sm">Confirmed</p>
                                    <button
                                        className="ml-2 mt-2 bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs"
                                        onClick={() => handleCancelOrder(order.id)}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>

                            <div className="p-4 bg-gray-50 border-t">
                                <h4 className="font-medium mb-1">Shipping to:</h4>
                                <p className="text-sm">{order.customer.name}</p>
                                <p className="text-sm">{order.customer.phone}</p>
                                <p className="text-sm">{order.customer.address}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function CategoryView({ category }) {
    const { addToCart } = useCart();
    const [selectedPoster, setSelectedPoster] = useState(null);
    // Filter posters for this category
    // Filter posters for this category using global data
    const data = window.posterData || posterData;
    const categoryPosters = data.filter(poster => poster.category === category);

    console.log('CategoryView render:', { category, postersFound: categoryPosters.length });

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [category]);

    return (
        <div className="pt-20 pb-12 max-w-7xl mx-auto px-4 min-h-screen">
            <div className="flex items-center mb-8">
                <button
                    onClick={() => window.location.hash = '#shop'}
                    className="flex items-center text-gray-600 hover:text-blue-600 transition-colors mr-4"
                >
                    <i className="fas fa-arrow-left mr-2"></i> Back
                </button>
                <h1 className="text-3xl font-bold">{category}</h1>
            </div>

            {categoryPosters.length === 0 ? (
                <div className="text-center py-20 bg-gray-50 rounded-xl">
                    <p className="text-gray-500 text-lg">No posters found in this category.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {categoryPosters.map(poster => (
                        <div key={poster.id} className="transform hover:-translate-y-1 transition-transform duration-300">
                            <PosterCard
                                poster={poster}
                                onSelect={setSelectedPoster}
                            />
                        </div>
                    ))}
                </div>
            )}

            {selectedPoster && (
                <ProductDetail
                    poster={selectedPoster}
                    onClose={() => setSelectedPoster(null)}
                />
            )}
        </div>
    );
}

function Home() {
    const [selectedPoster, setSelectedPoster] = useState(null);
    const [selectedCombo, setSelectedCombo] = useState(null);
    const [comboType, setComboType] = useState(null);
    const [sliderIndex, setSliderIndex] = useState(0);

    const categories = [...new Set(posterData.map(poster => poster.category))];

    // Example slider images (replace with your own images if needed)
    const sliderImages = [
        'https://ik.imagekit.io/gbhkmaml0k/naruto/aot/Anime%20Movies.png?updatedAt=1759098600292',
        'https://ik.imagekit.io/gbhkmaml0k/naruto/aot/Anime%20Movies%20(1).png?updatedAt=1759100711643',
        'https://ik.imagekit.io/gbhkmaml0k/naruto/aot/bv.png?updatedAt=1759100704798',
    ];

    // Auto-slide every 4 seconds
    useEffect(() => {
        const timer = setTimeout(() => {
            setSliderIndex((sliderIndex + 1) % sliderImages.length);
        }, 4000);
        return () => clearTimeout(timer);
    }, [sliderIndex]);

    // Scroll Animation Observer
    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                }
            });
        }, { threshold: 0.1 });

        const animatedElements = document.querySelectorAll('.animate-on-scroll');
        animatedElements.forEach((el) => observer.observe(el));

        return () => {
            animatedElements.forEach((el) => observer.unobserve(el));
        };
    }, []);

    return (
        <div>
            {/* Hero Section with Image Slider (reduced height, with arrows) */}
            <section className="gradient-hero text-white pt-10 pb-6 md:pt-16 md:pb-10 animate-on-scroll fade-in-up">
                <div className="max-w-7xl mx-auto px-4 flex flex-col items-center">
                    <div className="w-full max-w-2xl relative mb-4">
                        {/* Left Arrow */}
                        <button
                            className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-blue-700 bg-opacity-70 hover:bg-opacity-90 text-white rounded-full w-8 h-8 flex items-center justify-center z-10 focus:outline-none"
                            style={{ boxShadow: '0 2px 8px #0002' }}
                            onClick={() => setSliderIndex((sliderIndex - 1 + sliderImages.length) % sliderImages.length)}
                            aria-label="Previous slide"
                        >
                            <i className="fas fa-chevron-left"></i>
                        </button>
                        <img
                            src={sliderImages[sliderIndex]}
                            alt={`Slide ${sliderIndex + 1}`}
                            className="rounded-lg shadow-lg w-full h-36 md:h-48 object-cover transition-all duration-500"
                        />
                        {/* Right Arrow */}
                        <button
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-blue-700 bg-opacity-70 hover:bg-opacity-90 text-white rounded-full w-8 h-8 flex items-center justify-center z-10 focus:outline-none"
                            style={{ boxShadow: '0 2px 8px #0002' }}
                            onClick={() => setSliderIndex((sliderIndex + 1) % sliderImages.length)}
                            aria-label="Next slide"
                        >
                            <i className="fas fa-chevron-right"></i>
                        </button>
                        {/* Pagination Dots */}
                        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-2">
                            {sliderImages.map((_, idx) => (
                                <button
                                    key={idx}
                                    className={`w-2.5 h-2.5 rounded-full border-2 border-white focus:outline-none transition-all duration-200 ${sliderIndex === idx ? 'bg-white' : 'bg-blue-400'}`}
                                    onClick={() => setSliderIndex(idx)}
                                    aria-label={`Go to slide ${idx + 1}`}
                                />
                            ))}
                        </div>
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold mb-3">Anime, Marvel &amp; Wall Posters</h1>
                    <p className="text-base mb-4">Shop wall posters in India. Browse anime, Marvel, gaming and sports prints, or order a custom poster.</p>
                    <div className="flex flex-col sm:flex-row justify-center space-y-2 sm:space-y-0 sm:space-x-3">
                        <button className="btn-primary text-sm" onClick={() => window.location.hash = '#shop'}>Shop Now</button>
                        <a
                            href="https://wa.me/7488468139?text=I%20want%20to%20create%20a%20custom%20poster"
                            className="btn-outline text-sm"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Create Custom Poster
                            <div style={{ fontSize: '11px', opacity: 0.9 }}> (No extra Charges)</div>
                        </a>
                    </div>
                </div>
            </section>

            {/* Promotional Banner */}
            <section className="bg-gradient-to-r from-yellow-50 to-orange-50 border-y border-yellow-200 py-6 animate-on-scroll fade-in-up">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="flex flex-col md:flex-row items-center justify-center md:justify-around gap-4">
                        <div className="flex items-center bg-white/60 px-4 py-2 rounded-xl shadow-sm backdrop-blur-sm">
                            <div className="bg-yellow-100 p-2 rounded-full mr-3 text-yellow-600">
                                <i className="fas fa-tag"></i>
                            </div>
                            <p className="text-yellow-900 font-semibold text-sm md:text-base">Get ₹20 OFF on Online Payments!</p>
                        </div>
                        <div className="hidden md:block w-px h-8 bg-yellow-200"></div>
                        <div className="flex items-center bg-white/60 px-4 py-2 rounded-xl shadow-sm backdrop-blur-sm">
                            <div className="bg-green-100 p-2 rounded-full mr-3 text-green-600">
                                <i className="fas fa-gift"></i>
                            </div>
                            <p className="text-green-900 font-semibold text-sm md:text-base">Orders above ₹999 get 5 Posters Free</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Categories - Grid Layout */}
            <section className="py-12 max-w-7xl mx-auto px-4">
                <a id="shop-by-category"></a>
                <h2 className="text-3xl font-bold mb-8 text-center animate-on-scroll fade-in-up">Shop By Category</h2>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                    {categories.map(category => {
                        // Get the first image of the category to use as thumbnail
                        const thumb = categoryImages[category] && categoryImages[category][0]
                            ? categoryImages[category][0]
                            : 'https://via.placeholder.com/300?text=' + category;

                        return (
                            <a
                                key={category}
                                href={`#category-${category.toLowerCase().replace(/\s+/g, '-')}`}
                                className="block group relative rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-[1.02] animate-on-scroll fade-in-up"
                            >
                                <div className="aspect-[3/4] overflow-hidden bg-gray-200">
                                    <img
                                        src={thumb}
                                        alt={category}
                                        loading="lazy"
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80 group-hover:opacity-90 transition-opacity"></div>
                                    <div className="absolute bottom-0 left-0 right-0 p-5 text-center">
                                        <h3 className="text-white text-xl font-bold tracking-wide drop-shadow-md">{category}</h3>
                                        <div className="h-1 w-12 bg-white/80 mx-auto mt-2 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
                                        <span className="text-white/90 text-sm mt-2 inline-block opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 delay-75">View Collection</span>
                                    </div>
                                </div>
                            </a>
                        );
                    })}
                </div>
            </section>
            {/* Customer Reviews Section */}
            {/* Customer Reviews Section */}
            <section className="py-12 bg-gradient-to-r from-indigo-50 to-purple-50 animate-on-scroll fade-in-up">
                <div className="max-w-7xl mx-auto px-4">
                    <h2 className="text-3xl font-bold text-center mb-4">What Our Customers Say</h2>
                    <p className="text-gray-600 text-center mb-8">Real reviews from real customers</p>

                    <div className="relative">
                        {/* Left Arrow Button */}
                        <button
                            onClick={() => scrollContainer('reviews-container', 'left')}
                            className="absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg border border-gray-200"
                            style={{ left: '-12px' }}
                        >
                            <i className="fas fa-chevron-left"></i>
                        </button>

                        {/* Right Arrow Button */}
                        <button
                            onClick={() => scrollContainer('reviews-container', 'right')}
                            className="absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg border border-gray-200"
                            style={{ right: '-12px' }}
                        >
                            <i className="fas fa-chevron-right"></i>
                        </button>

                        {/* Reviews Slider Container */}
                        <div id="reviews-container" className="flex overflow-x-auto gap-4 pb-8 custom-scrollbar"
                            style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth' }}>
                            {/* Review 1 */}
                            <div className="flex-shrink-0 w-48">
                                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                    <div className="relative" style={{ paddingBottom: '140%' }}> {/* reduced aspect ratio */}
                                        <iframe
                                            className="absolute inset-0 w-full h-full"
                                            src="https://www.youtube.com/embed/X9rgppF5G-Q?autoplay=1&mute=1&loop=1&playlist=X9rgppF5G-Q"
                                            title="Mini Poster Demo"
                                            frameBorder="0"
                                            allow="autoplay; encrypted-media; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </div>
                                    <div className="p-4">
                                        <div className="flex items-center mb-2">
                                            <div className="flex text-yellow-400">
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                            </div>
                                            <span className="ml-2 text-sm font-semibold">5.0</span>
                                        </div>
                                        <p className="text-sm text-gray-600">"The quality exceeded my expectations! Perfect for my room decor."</p>
                                        <p className="text-xs text-gray-500 mt-2">- Rahul Sharma</p>
                                    </div>
                                </div>
                            </div>

                            {/* Review 2 */}
                            <div className="flex-shrink-0 w-48">
                                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                    <div className="relative" style={{ paddingBottom: '140%' }}> {/* reduced aspect ratio */}
                                        <iframe
                                            className="absolute inset-0 w-full h-full"
                                            src="https://www.youtube.com/embed/MAfQGRbIgIM?autoplay=1&mute=1&loop=1&playlist=MAfQGRbIgIM"
                                            title="Mini Poster Demo"
                                            frameBorder="0"
                                            allow="autoplay; encrypted-media; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </div>
                                    <div className="p-4">
                                        <div className="flex items-center mb-2">
                                            <div className="flex text-yellow-400">
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                            </div>
                                            <span className="ml-2 text-sm font-semibold">5.0</span>
                                        </div>
                                        <p className="text-sm text-gray-600">"Fast delivery and amazing print quality. Will order again!"</p>
                                        <p className="text-xs text-gray-500 mt-2">- Priya Patel</p>
                                    </div>
                                </div>
                            </div>

                            {/* Review 3 */}
                            <div className="flex-shrink-0 w-48">
                                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                    <div className="relative" style={{ paddingBottom: '140%' }}> {/* reduced aspect ratio */}
                                        <iframe
                                            className="absolute inset-0 w-full h-full"
                                            src="https://www.yo&loop=1&playlist=X9rgppF5G-Q"
                                            title="Mini Poster Demo"
                                            frameBorder="0"
                                            allow="autoplay; encrypted-media; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </div>
                                    <div className="p-4">
                                        <div className="flex items-center mb-2">
                                            <div className="flex text-yellow-400">
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star-half-alt"></i>
                                            </div>
                                            <span className="ml-2 text-sm font-semibold">4.5</span>
                                        </div>
                                        <p className="text-sm text-gray-600">"Love my custom poster! Exactly what I wanted for my gaming room."</p>
                                        <p className="text-xs text-gray-500 mt-2">- Ankit Verma</p>
                                    </div>
                                </div>
                            </div>

                            {/* Review 4 */}
                            <div className="flex-shrink-0 w-48">
                                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                    <div className="relative" style={{ paddingBottom: '140%' }}> {/* reduced aspect ratio */}
                                        <iframe
                                            className="absolute inset-0 w-full h-full"
                                            src="https://www.youtu1&playlist=X9rgppF5G-Q"
                                            title="Mini Poster Demo"
                                            frameBorder="0"
                                            allow="autoplay; encrypted-media; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </div>
                                    <div className="p-4">
                                        <div className="flex items-center mb-2">
                                            <div className="flex text-yellow-400">
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                            </div>
                                            <span className="ml-2 text-sm font-semibold">5.0</span>
                                        </div>
                                        <p className="text-sm text-gray-600">"The colors are so vibrant! Better than I expected. Highly recommend!"</p>
                                        <p className="text-xs text-gray-500 mt-2">- Sneha Gupta</p>
                                    </div>
                                </div>
                            </div>

                            {/* Review 5 */}
                            <div className="flex-shrink-0 w-48">
                                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                    <div className="relative" style={{ paddingBottom: '140%' }}> {/* reduced aspect ratio */}
                                        <iframe
                                            className="absolute inset-0 w-full h-full"
                                            src="https://www.yourgppF5G-Q"
                                            title="Mini Poster Demo"
                                            frameBorder="0"
                                            allow="autoplay; encrypted-media; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </div>
                                    <div className="p-4">
                                        <div className="flex items-center mb-2">
                                            <div className="flex text-yellow-400">
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                                <i className="fas fa-star"></i>
                                            </div>
                                            <span className="ml-2 text-sm font-semibold">5.0</span>
                                        </div>
                                        <p className="text-sm text-gray-600">"Perfect gift for my friend who loves anime. She was so happy!"</p>
                                        <p className="text-xs text-gray-500 mt-2">- Rohit Kumar</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Custom Scrollbar Indicator */}
                        <div className="mt-4 px-4">
                            <div className="bg-gray-200 rounded-full h-2 w-full">
                                <div className="bg-purple-600 rounded-full h-2 w-1/5" id="scrollbar-progress"></div>
                            </div>
                            <div className="flex justify-between text-xs text-gray-500 mt-2">
                                <span>Swipe to see more reviews</span>
                                <span id="scroll-position">1/5</span>
                            </div>
                        </div>
                    </div>

                    {/* Photo Reviews Section */}
                    <div className="mt-12">
                        <h3 className="text-xl font-bold text-center mb-6">Photo Reviews</h3>
                        <div className="relative">
                            {/* Left Arrow Button */}
                            <button
                                onClick={() => scrollContainer('photo-reviews-container', 'left')}
                                className="absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg border border-gray-200"
                                style={{ left: '-12px' }}
                            >
                                <i className="fas fa-chevron-left"></i>
                            </button>

                            {/* Right Arrow Button */}
                            <button
                                onClick={() => scrollContainer('photo-reviews-container', 'right')}
                                className="absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg border border-gray-200"
                                style={{ right: '-12px' }}
                            >
                                <i className="fas fa-chevron-right"></i>
                            </button>

                            <div id="photo-reviews-container" className="flex overflow-x-auto gap-4 pb-8 custom-scrollbar"
                                style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth' }}>
                                {/* Photo Review 1 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/Screenshot%202025-11-02%20at%201.14.53%E2%80%AFPM.png?updatedAt=1762069753808"
                                                alt="Customer Review 1"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">5.0</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"The printing quality is amazing! Loved the colors."</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Vikram Singh</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Photo Review 2 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/Screenshot%202025-11-02%20at%201.17.15%E2%80%AFPM.png?updatedAt=1762069751262"
                                                alt="Customer Review 2"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">5.0</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Perfect size for my room decor. Very satisfied!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Anjali Khanna</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Photo Review 3 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatsApprty%20Image%202025-11-05%20at%2020.34.39.jpeg?updatedAt=1762355776647"
                                                alt="Customer Review 3"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">5.0</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Amazing quality and quick delivery. Great service!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Ravi Kumar</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Photo Review 4 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatsApp%20Image%202025yy-11-05%20at%2020.34.38.jpeg?updatedAt=1762355775993"
                                                alt="Customer Review 4"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star-half-alt"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">4.5</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Beautiful frame and excellent packaging!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Neha Sharma</p>
                                        </div>
                                    </div>
                                </div>
                                {/* Photo Review 5 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatsApp%20Image%202025-tytryrt11-05%20at%2020.34.40.jpeg?updatedAt=1762355770162"
                                                alt="Customer Review 4"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star-half-alt"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">4.5</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Beautiful frame and excellent packaging!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Neha Sharma</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Photo Review 6 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatsApp%20Image%202tytyrty025-11-05%20at%2020.34.39.jpeg?updatedAt=1762355769844"
                                                alt="Customer Review 4"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star-half-alt"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">4.5</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Beautiful frame and excellent packaging!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Neha Sharma</p>
                                        </div>
                                    </div>
                                </div>
                                {/* Photo Review 7 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatsApp%20Imagerytry%202025-11-05%20at%2020.34.45.jpeg?updatedAt=1762355769857"
                                                alt="Customer Review 4"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star-half-alt"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">4.5</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Beautiful frame and excellent packaging!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Neha Sharma</p>
                                        </div>
                                    </div>
                                </div>
                                {/* Photo Review 8 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatsApp%20Itrytrmage%202025-11-05%20at%2020.34.46.jpeg?updatedAt=1762355769606"
                                                alt="Customer Review 4"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star-half-alt"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">4.5</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Beautiful frame and excellent packaging!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Neha Sharma</p>
                                        </div>
                                    </div>
                                </div>
                                {/* Photo Review 9 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatrtytrysApp%20Image%202025-11-05%20at%2020.34.41.jpeg?updatedAt=1762355769752"
                                                alt="Customer Review 4"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star-half-alt"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">4.5</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Beautiful frame and excellent packaging!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Neha Sharma</p>
                                        </div>
                                    </div>
                                </div>
                                {/* Photo Review 10 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/rt.jpeg?updatedAt=1762355769375"
                                                alt="Customer Review 4"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star-half-alt"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">4.5</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Beautiful frame and excellent packaging!"</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Neha Sharma</p>
                                        </div>
                                    </div>
                                </div>


                                {/* Photo Review 11 */}
                                <div className="flex-shrink-0 w-56">
                                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-purple-200">
                                        <div className="relative" style={{ paddingBottom: '100%' }}>
                                            <img
                                                src="https://ik.imagekit.io/gbhkmaml0k/customer%20review/WhatsApp%20Image%202025-11-05%20at%2020.34.38.jpeg?updatedAt=1762355775930"
                                                alt="Customer Review 5"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <div className="flex items-center mb-2">
                                                <div className="flex text-yellow-400">
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                    <i className="fas fa-star"></i>
                                                </div>
                                                <span className="ml-2 text-xs font-semibold">5.0</span>
                                            </div>
                                            <p className="text-xs text-gray-600">"Exactly what I wanted! Will order again soon."</p>
                                            <p className="text-[11px] text-gray-500 mt-2">- Arjun Reddy</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Photo Reviews Scrollbar Indicator */}
                            <div className="mt-4 px-4">
                                <div className="bg-gray-200 rounded-full h-2 w-full">
                                    <div className="bg-purple-600 rounded-full h-2 w-1/5" id="photo-scrollbar-progress"></div>
                                </div>
                                <div className="flex justify-between text-xs text-gray-500 mt-2">
                                    <span>Swipe to see more photo reviews</span>
                                    <span id="photo-scroll-position">1/5</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Stats Section */}
                    <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                        <div>
                            <div className="text-3xl font-bold text-purple-600">500+</div>
                            <div className="text-sm text-gray-600">Happy Customers</div>
                        </div>
                        <div>
                            <div className="text-3xl font-bold text-purple-600">4.8/5</div>
                            <div className="text-sm text-gray-600">Average Rating</div>
                        </div>
                        <div>
                            <div className="text-3xl font-bold text-purple-600">1000+</div>
                            <div className="text-sm text-gray-600">Posters Delivered</div>
                        </div>
                        <div>
                            <div className="text-3xl font-bold text-purple-600">98%</div>
                            <div className="text-sm text-gray-600">Satisfaction Rate</div>
                        </div>
                    </div>
                </div>

                {/* Add this script for scrollbar functionality */}
                <script dangerouslySetInnerHTML={{
                    __html: `
            document.addEventListener('DOMContentLoaded', function() {
                // Function to setup review container scrolling
                const setupReviewContainer = (containerId, progressId, positionId) => {
                    const container = document.getElementById(containerId);
                    const progress = document.getElementById(progressId);
                    const position = document.getElementById(positionId);

                    if (!container || !progress || !position) return;

                    const getGap = (el) => {
                        try {
                            const g = getComputedStyle(el).gap || getComputedStyle(el).columnGap || '24px';
                            return parseInt(g, 10) || 24;
                        } catch (e) { return 24; }
                    };

                    const updateProgress = () => {
                        const scrollWidth = container.scrollWidth - container.clientWidth;
                        const scrollLeft = container.scrollLeft;
                        const progressPercentage = scrollWidth > 0 ? (scrollLeft / scrollWidth) * 100 : 0;
                        progress.style.width = Math.min(100, Math.max(0, progressPercentage)) + '%';

                        const first = container.querySelector('.flex-shrink-0');
                        const gap = getGap(container);
                        const itemWidth = first ? (first.offsetWidth + gap) : container.clientWidth;
                        const currentPosition = itemWidth ? Math.round(scrollLeft / itemWidth) + 1 : 1;
                        const totalItems = container.children.length || 1;
                        position.textContent = Math.min(totalItems, Math.max(1, currentPosition)) + '/' + totalItems;
                    };

                    // Initial update
                    updateProgress();

                    container.addEventListener('scroll', updateProgress, { passive: true });

                    // Add drag-to-scroll (mouse + touch)
                    let isDown = false;
                    let startX = 0;
                    let scrollStart = 0;

                    return { container, isDown, startX, scrollStart, updateProgress };
                };

                // Setup video reviews container
                const videoReviews = setupReviewContainer(
                    'reviews-container',
                    'scrollbar-progress',
                    'scroll-position'
                );

                // Setup photo reviews container
                const photoReviews = setupReviewContainer(
                    'photo-reviews-container',
                    'photo-scrollbar-progress',
                    'photo-scroll-position'
                );

                // Common event handlers for both containers
                [videoReviews, photoReviews].forEach(reviews => {
                    if (!reviews || !reviews.container) return;

                    const pointerDown = (e) => {
                        reviews.isDown = true;
                        reviews.startX = (e.touches && e.touches[0] ? e.touches[0].pageX : e.pageX) || 0;
                        reviews.scrollStart = reviews.container.scrollLeft;
                        reviews.container.classList.add('dragging');
                    };

                    const pointerMove = (e) => {
                        if (!reviews.isDown) return;
                        const x = (e.touches && e.touches[0] ? e.touches[0].pageX : e.pageX) || 0;
                        const walk = reviews.startX - x;
                        reviews.container.scrollLeft = reviews.scrollStart + walk;
                    };

                    const pointerUp = () => {
                        reviews.isDown = false;
                        reviews.container.classList.remove('dragging');
                    };

                    // Mouse events
                    reviews.container.addEventListener('mousedown', pointerDown);
                    reviews.container.addEventListener('mousemove', pointerMove);
                    reviews.container.addEventListener('mouseleave', pointerUp);
                    reviews.container.addEventListener('mouseup', pointerUp);

                    // Touch events
                    reviews.container.addEventListener('touchstart', pointerDown, { passive: true });
                    reviews.container.addEventListener('touchmove', pointerMove, { passive: false });
                    reviews.container.addEventListener('touchend', pointerUp);
                });
            });
        `
                }} />
            </section>

            {/* Combos Section */}
            <section className="py-8 max-w-5xl mx-auto px-4">
                <h2 className="text-2xl font-bold mb-6 text-center animate-on-scroll fade-in-up">Special Offers</h2>

                <div className="mb-8 max-w-md mx-auto">
                    <h3 className="text-xl font-semibold mb-4 text-center">Combo of 2 Posters</h3>
                    <div className="grid grid-cols-1 gap-6">
                        {comboData.twoPosters.map(combo => (
                            <ComboCard
                                key={combo.id}
                                combo={combo}
                                type={2}
                                onSelect={(combo, type) => {
                                    setSelectedCombo(combo);
                                    setComboType(type);
                                }}
                            />
                        ))}
                    </div>
                </div>



            </section>

            {/* Product Sizes & Reality Section */}
            <section className="py-12 bg-gradient-to-r from-green-50 to-blue-50 animate-on-scroll fade-in-up">
                <div className="max-w-7xl mx-auto px-4">
                    <h2 className="text-3xl font-bold text-center mb-4">Product Sizes & Reality</h2>
                    <p className="text-gray-600 text-center mb-8">See exactly how our different poster sizes look in real life</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Mini Posters */}
                        <div className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-purple-400 transition-transform hover:scale-105">
                            <div className="p-4 bg-purple-50 border-b border-purple-200">
                                <h3 className="text-xl font-bold text-center text-gray-800">Mini Posters</h3>
                                <p className="text-sm text-center text-gray-600">5 × 7.5 cm</p>
                            </div>

                            <div className="p-4">
                                <div className="mb-4 responsive-iframe-wrapper rounded-lg overflow-hidden">
                                    {/* Replaced <video> with an <iframe> for embeds; wrapper keeps aspect ratio responsive */}
                                    <iframe
                                        className="absolute inset-0 w-full h-full"
                                        src="https://www.youtube.com/embed/X4MQP8Stm34?rel=0&modestbranding=1&mute=1"
                                        title="Mini Poster Demo"
                                        frameBorder="0"
                                        allow="autoplay; encrypted-media; picture-in-picture"
                                        allowFullScreen
                                    ></iframe>
                                </div>

                                <div className="text-center mb-4">
                                    <div className="bg-purple-100 rounded-lg p-3 mb-3">
                                        <i className="fas fa-bookmark text-purple-600 text-2xl mb-2"></i>
                                        <p className="font-semibold text-gray-800">Mini Size</p>
                                        <p className="text-sm text-gray-600">Compact & cute</p>
                                    </div>
                                </div>

                                <div className="flex justify-center items-center mb-4">
                                    <span className="text-purple-600 font-bold text-xl">₹9</span>
                                </div>

                                <div className="bg-gray-50 rounded-lg p-3">
                                    <h4 className="font-semibold mb-2 text-sm">Perfect For:</h4>
                                    <ul className="text-xs text-gray-600 space-y-1">
                                        <li>✓ Laptop stickers</li>
                                        <li>✓ Notebook covers</li>
                                        <li>✓ Small collections</li>
                                        <li>✓ One Free with orders</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* A4 Size */}
                        <div className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-blue-400 transition-transform hover:scale-105">
                            <div className="p-4 bg-blue-50 border-b border-blue-200">
                                <h3 className="text-xl font-bold text-center text-gray-800">A4 Size</h3>
                                <p className="text-sm text-center text-gray-600">21.0 × 29.7 cm</p>
                            </div>

                            <div className="p-4">
                                <div className="mb-4 responsive-iframe-wrapper rounded-lg overflow-hidden">
                                    {/* Replaced <video> with an <iframe> for embeds; wrapper keeps aspect ratio responsive */}
                                    <iframe
                                        className="absolute inset-0 w-full h-full"
                                        src="https://www.youtube.com/embed/4w2OsQdJxGA?mute=1&rel=0&autoplay=0"
                                        title="Mini Poster Demo"
                                        frameBorder="0"
                                        allow="autoplay; encrypted-media; picture-in-picture"
                                        allowFullScreen
                                    ></iframe>
                                </div>

                                <div className="text-center mb-4">
                                    <div className="bg-blue-100 rounded-lg p-2 mb-2">
                                        <i className="fas fa-file-image text-blue-600 text-xl mb-1"></i>
                                        <p className="font-semibold text-gray-800 text-sm">Standard Size</p>
                                        <p className="text-xs text-gray-600">Perfect for desks</p>
                                    </div>
                                </div>

                                <div className="flex justify-center items-center mb-4">
                                    <div>
                                        <span className="text-blue-600 font-bold text-xl">₹25</span>
                                        <span className="text-gray-500 line-through text-sm ml-2">₹59</span>
                                    </div>
                                </div>

                                <div className="bg-gray-50 rounded-lg p-2">
                                    <h4 className="font-semibold mb-1 text-xs">Perfect For:</h4>
                                    <ul className="text-xs text-gray-600 space-y-0.5">
                                        <li>✓ Study table decoration</li>
                                        <li>✓ Office desk</li>
                                        <li>✓ Small spaces</li>
                                        <li>✓ Budget-friendly</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* 12×18 Size */}
                        <div className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-green-400 transition-transform hover:scale-105">
                            <div className="p-2 bg-green-50 border-b border-green-200">
                                <h3 className="text-lg font-bold text-center text-gray-800">12×18 Size</h3>
                                <p className="text-xs text-center text-gray-600">30.5 × 45.7 cm</p>
                            </div>

                            <div className="p-4">
                                <div className="mb-4 responsive-iframe-wrapper rounded-lg overflow-hidden">
                                    {/* Replaced <video> with an <iframe> for embeds; wrapper keeps aspect ratio responsive */}
                                    <iframe
                                        className="absolute inset-0 w-full h-full"
                                        src="https://www.youtube.com/embed/Kzbn8c_f5fU?mute=1&rel=0&autoplay=0"
                                        title="Mini Poster Demo"
                                        frameBorder="0"
                                        allow="autoplay; encrypted-media; picture-in-picture"
                                        allowFullScreen
                                    ></iframe>
                                </div>

                                <div className="text-center mb-4">
                                    <div className="bg-green-100 rounded-lg p-2 mb-2">
                                        <i className="fas fa-expand text-green-600 text-xl mb-1"></i>
                                        <p className="font-semibold text-gray-800 text-sm">Medium Size</p>
                                        <p className="text-xs text-gray-600">Ideal for walls</p>
                                    </div>
                                </div>

                                <div className="flex justify-center items-center mb-4">
                                    <div>
                                        <span className="text-green-600 font-bold text-xl">₹59</span>
                                        <span className="text-gray-500 line-through text-sm ml-2">₹109</span>
                                    </div>
                                </div>

                                <div className="bg-gray-50 rounded-lg p-3">
                                    <h4 className="font-semibold mb-2 text-sm">Perfect For:</h4>
                                    <ul className="text-xs text-gray-600 space-y-1">
                                        <li>✓ Bedroom walls</li>
                                        <li>✓ Living room decor</li>
                                        <li>✓ Feature walls</li>
                                        <li>✓ Statement pieces</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* A4 with Frame */}
                        <div className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-yellow-400 transition-transform hover:scale-105">
                            <div className="p-2 bg-yellow-50 border-b border-yellow-200">
                                <h3 className="text-lg font-bold text-center text-gray-800">A4 with Frame</h3>
                                <p className="text-xs text-center text-gray-600">Ready to hang</p>
                            </div>

                            <div className="p-4">
                                <div className="mb-4 responsive-iframe-wrapper rounded-lg overflow-hidden">
                                    {/* Replaced <video> with an <iframe> for embeds; wrapper keeps aspect ratio responsive */}
                                    <iframe
                                        className="absolute inset-0 w-full h-full"
                                        src="https://www.youtube.com/embed/R-xLfb73FnI?autoplay=1&mute=1&playsinline=1&loop=1&controls=0&playlist=R-xLfb73FnI"
                                        title="Mini Poster Demo"
                                        frameBorder="0"
                                        allow="autoplay; encrypted-media; picture-in-picture"
                                        allowFullScreen
                                    ></iframe>
                                </div>

                                <div className="text-center mb-4">
                                    <div className="bg-yellow-100 rounded-lg p-2 mb-2">
                                        <i className="fas fa-border-all text-yellow-600 text-xl mb-1"></i>
                                        <p className="font-semibold text-gray-800 text-sm">Framed Display</p>
                                        <p className="text-xs text-gray-600">Premium look</p>
                                    </div>
                                </div>

                                <div className="flex justify-center items-center mb-4">
                                    <div>
                                        <span className="text-yellow-600 font-bold text-xl">₹249</span>
                                        <span className="text-gray-500 line-through text-sm ml-2">₹499</span>
                                    </div>
                                </div>

                                <div className="bg-gray-50 rounded-lg p-3">
                                    <h4 className="font-semibold mb-2 text-sm">Perfect For:</h4>
                                    <ul className="text-xs text-gray-600 space-y-1">
                                        <li>✓ Office decor</li>
                                        <li>✓ Gift purposes</li>
                                        <li>✓ Professional look</li>
                                        <li>✓ Ready to display</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>






            <style>{`
.custom-scrollbar {
    scrollbar-width: thin;
    scrollbar-color: #cbd5e0 #f1f5f9;
}

.custom-scrollbar::-webkit-scrollbar {
    height: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
    background: #f1f5f9;
    border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
    background: #cbd5e0;
    border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
}

.custom-scrollbar.dragging, #reviews-container.dragging {
    cursor: grabbing;
    cursor: -webkit-grabbing;
}

/* Responsive iframe wrapper: default 16:9 aspect ratio, fills container */
.responsive-iframe-wrapper {
    position: relative;
    width: 100%;
}
.responsive-iframe-wrapper::before {
    content: "";
    display: block;
    padding-top: 56.25%; /* 16:9 */
}
.responsive-iframe-wrapper iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
}
`}

            </style>
            {/* Product Detail Modal */}
            {selectedPoster && (
                <ProductDetail
                    poster={selectedPoster}
                    onClose={() => setSelectedPoster(null)}
                />
            )}

            {/* Combo Detail Modal */}
            {selectedCombo && (
                <ProductDetail
                    poster={selectedCombo}
                    onClose={() => {
                        setSelectedCombo(null);
                        setComboType(null);
                    }}
                    isCombo={true}
                    comboType={comboType}
                />
            )}
        </div>
    );
}

function App() {
    const defaultView = /^\/posters(?:\/|$)/.test(window.location.pathname) ? 'home' : 'cards';
    const [currentView, setCurrentView] = useState(defaultView);
    const [routeParam, setRouteParam] = useState(null);
    const [activeCategory, setActiveCategory] = useState(null);

    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash.substring(1);

            if (hash === '') {
                setCurrentView(defaultView);
            } else if (hash === 'cards') {
                setCurrentView('cards');
            } else if (hash === 'tva-orders') {
                setCurrentView('tva-orders');
            } else if (hash === 'posters' || hash === 'home' || hash === 'shop') {
                setCurrentView('home');
                setRouteParam(null);
                setActiveCategory(null);
            } else if (hash === 'cart') {
                setCurrentView('cart');
            } else if (hash === 'checkout') {
                setCurrentView('checkout');
            } else if (hash === 'my-orders') {
                setCurrentView('my-orders');
            } else if (hash.startsWith('order-confirmation/')) {
                setCurrentView('order-confirmation');
                setRouteParam(hash.split('/')[1]);
            } else if (hash.startsWith('category-')) {
                // Extract category name from hash
                // e.g. category-blue-lock -> Blue Lock
                // We need to match it against our categories list
                const categorySlug = hash.replace('category-', '');

                // Use global categories explicitly
                const cats = window.animeCategories || animeCategories;

                // Find matching category
                const foundCategory = cats.find(cat =>
                    cat.toLowerCase().replace(/\s+/g, '-') === categorySlug
                );

                if (foundCategory) {
                    setCurrentView('category-view');
                    setActiveCategory(foundCategory);
                } else {
                    // Fallback: try to find by case-insensitive name directly if slug logic failed
                    // e.g. "blue-lock" -> "blue lock" matches "Blue Lock"
                    const backupFound = cats.find(cat => cat.toLowerCase() === categorySlug.replace(/-/g, ' '));
                    if (backupFound) {
                        setCurrentView('category-view');
                        setActiveCategory(backupFound);
                    } else {
                        console.warn('Category not found:', categorySlug);
                        setCurrentView('home');
                    }
                }
            } else {
                setCurrentView('home');
            }
        };

        window.addEventListener('hashchange', handleHashChange);
        handleHashChange(); // Initial call

        return () => window.removeEventListener('hashchange', handleHashChange);
    }, [defaultView]);

    const renderView = () => {
        switch (currentView) {
            case 'home':
                return <Home />;
            case 'category-view':
                return <CategoryView category={activeCategory} />;
            case 'cart':
                return <Cart />;
            case 'checkout':
                return <Checkout />;
            case 'order-confirmation':
                return <OrderConfirmation orderId={routeParam} />;
            case 'my-orders':
                return <MyOrders />;
            default:
                return <Home />;
        }
    };

    return (
        <ShopThemeProvider defaultTheme="light">
        <CartProvider>
            <div className="min-h-screen flex flex-col">
                {currentView === 'cards' ? <TvaCardShop /> : currentView === 'tva-orders' ? <TvaOrderHistory /> : <>
                <Navbar />
                <main className="flex-grow">
                    {renderView()}
                </main>
                <footer className="gradient-footer text-white py-8">
                    <div className="max-w-7xl mx-auto px-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="p-6 rounded-lg">
                                <h3 className="text-lg font-semibold mb-4 text-white">About US</h3>
                                <p className="text-white text-opacity-90">Yuzi Gallery is a curated online art platform connecting you with extraordinary art from around the world. We represent a diverse roster of talented contemporary artists, making it easy to discover and own original artwork that inspires.

                                    Our core belief is simple: Great art is for everyone. We are dedicated to supporting artists' careers and helping you find pieces that perfectly capture your vision and style. Explore, discover, and find your inspiration with Yuzi Gallery.

                                </p>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
                                <ul className="space-y-2 text-gray-400">
                                    <li><a href="/posters/" className="hover:text-white">Posters</a></li>
                                    <li><a href="/" className="hover:text-white">TVA Cards</a></li>
                                    <li><span className="hover:text-white cursor-pointer">Anime</span></li>
                                    <li><a href="#category-marvel" className="hover:text-white">Hentai (noty ho rha h)</a></li>
                                    <li><a href="#cart" className="hover:text-white">Cart</a></li>
                                </ul>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
                                <p className="text-gray-400 mb-2">yuzigallery@zohomail.in</p>

                            </div>
                        </div>
                        <div className="border-t border-gray-700 mt-8 pt-6 text-center text-gray-400">
                            <div className="flex justify-center items-center gap-6 mb-4 social-icons">
                                <a href="https://wa.me/917488468139" target="_blank" rel="noopener noreferrer" className="hover:text-green-400" title="WhatsApp">
                                    <i className="fab fa-whatsapp text-2xl"></i>
                                </a>
                                <a href="#" className="hover:text-pink-400" title="Instagram (coming soon)">
                                    <a href="https://www.instagram.com/yuzigallery?igsh=eWVzNHE0dzNrZDhm" target="_blank" rel="noopener noreferrer" className="hover:text-pink-400" title="Instagram">
                                        <i className="fab fa-instagram text-2xl"></i>
                                    </a>
                                </a>
                            </div>
                            <p>© 2025 YuziGallery. All rights reserved.</p>
                        </div>
                    </div>
                </footer>
                </>}
            </div>
        </CartProvider>
        </ShopThemeProvider>
    );
}

// Event listener removed as it conflicted with React routing logic for categories.
// Legacy routing code removed

ReactDOM.render(<App />, document.getElementById('root'));

// Hide preloader when page/app is ready
function hidePreloader() {
    const p = document.getElementById('page-preloader');
    if (!p) return;
    p.classList.add('hidden');
    setTimeout(() => { try { p.style.display = 'none'; p.setAttribute('aria-hidden', 'true'); } catch (e) { } }, 350);
}

// Prefer window.load, but also hide shortly after React mounts
window.addEventListener('load', hidePreloader);
// As a fallback, attempt to hide a little after rendering
setTimeout(hidePreloader, 800);

// Poster carousel center detection: highlight the card closest to center
(function () {
    function updateCenterForCarousel(carousel) {
        const children = Array.from(carousel.children).filter(n => n.nodeType === 1);
        if (!children.length) return;
        const rect = carousel.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        let closest = null, min = Infinity;
        children.forEach(child => {
            const cRect = child.getBoundingClientRect();
            const cCenter = cRect.left + cRect.width / 2;
            const d = Math.abs(cCenter - centerX);
            if (d < min) { min = d; closest = child; }
        });
        children.forEach(child => {
            if (child === closest) child.classList.add('center-card'); else child.classList.remove('center-card');
        });
    }

    function initPosterCarousels() {
        const carousels = document.querySelectorAll('.poster-carousel');
        carousels.forEach(carousel => {
            let t;
            const debounced = () => { clearTimeout(t); t = setTimeout(() => updateCenterForCarousel(carousel), 90); };
            carousel.addEventListener('scroll', debounced, { passive: true });
            window.addEventListener('resize', debounced);
            // initial run and also after images load
            const imgs = carousel.querySelectorAll('img');
            imgs.forEach(img => { if (!img.complete) img.addEventListener('load', debounced); });
            debounced();
        });
    }

    // Wait a bit to allow React to render carousels, then init
    setTimeout(initPosterCarousels, 300);
})();

// Cart feedback: glow cart icon and show toast when cart-updated event is fired
(function () {
    let toastTimer;
    const toast = document.getElementById('cart-toast');
    const cartIcon = document.getElementById('cart-icon');

    function showCartToast(detail) {
        if (!toast) return;
        toast.querySelector('.title').textContent = detail.item && detail.item.title ? `${detail.item.title} added` : 'Added to cart';
        toast.querySelector('.count').textContent = `${detail.count} item${detail.count > 1 ? 's' : ''} in cart`;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 2400);
    }

    window.addEventListener('cart-updated', function (e) {
        try { showCartToast(e.detail || {}); } catch (err) { console.warn(err); }
    });
})();


