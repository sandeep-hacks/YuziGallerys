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
