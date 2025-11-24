import React, { useState, useEffect } from 'react';
import { productsAPI, salesAPI } from '../services/api';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart,
  Receipt,
  User
} from 'lucide-react';

const Billing = () => {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll({ limit: 100 });
      setProducts(response.data.products);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.productId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addToCart = (product) => {
    if (product.quantity === 0) {
      alert('Product is out of stock');
      return;
    }

    const existingItem = cart.find(item => item.productId === product.productId);
    
    if (existingItem) {
      if (existingItem.quantity < product.quantity) {
        const newQuantity = existingItem.quantity + 1;
        setCart(cart.map(item =>
          item.productId === product.productId
            ? { ...item, quantity: newQuantity, total: newQuantity * item.price }
            : item
        ));
      } else {
        alert(`Only ${product.quantity} items available in stock`);
      }
    } else {
      setCart([...cart, {
        productId: product.productId,
        name: product.name,
        price: product.sellingPrice,
        quantity: 1,
        total: product.sellingPrice
      }]);
    }
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const product = products.find(p => p.productId === productId);
    if (product && newQuantity <= product.quantity) {
      setCart(cart.map(item =>
        item.productId === productId
          ? { ...item, quantity: newQuantity, total: newQuantity * item.price }
          : item
      ));
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + item.total, 0);
  };

  const getFinalAmount = () => {
    const total = getTotalAmount();
    const final = total - (discount || 0);
    return Math.max(0, final);
  };

  const handleCheckout = async () => {
    // Validation
    if (cart.length === 0) {
      alert('Please add items to cart');
      return;
    }

    // Validate discount
    const totalAmount = getTotalAmount();
    const discountAmount = parseFloat(discount) || 0;
    
    if (discountAmount < 0) {
      alert('Discount cannot be negative');
      return;
    }

    if (discountAmount > totalAmount) {
      alert(`Discount cannot exceed total amount (₹${totalAmount.toFixed(2)})`);
      return;
    }

    // Validate cart items
    for (const item of cart) {
      const product = products.find(p => p.productId === item.productId);
      if (!product) {
        alert(`Product ${item.name} not found. Please refresh and try again.`);
        return;
      }
      if (product.quantity < item.quantity) {
        alert(`Insufficient stock for ${item.name}. Available: ${product.quantity}, Requested: ${item.quantity}`);
        return;
      }
      if (!item.price || item.price <= 0) {
        alert(`Invalid price for ${item.name}`);
        return;
      }
      if (!item.quantity || item.quantity <= 0) {
        alert(`Invalid quantity for ${item.name}`);
        return;
      }
    }

    try {
      setLoading(true);
      
      // Prepare sale data with proper formatting
      const saleData = {
        items: cart.map(item => ({
          productId: item.productId,
          name: item.name,
          price: parseFloat(item.price),
          quantity: parseInt(item.quantity)
        })),
        customerName: customerName.trim() || 'Walk-in Customer',
        discount: discountAmount,
        paymentMethod: 'cash'
      };

      console.log('Sending sale data:', saleData);

      const response = await salesAPI.create(saleData);
      
      if (response.data && response.data.sale) {
        const sale = response.data.sale;
        
        // Reset form
        setCart([]);
        setCustomerName('');
        setDiscount(0);
        
        // Show success message with bill number
        alert(`Sale completed successfully!\nBill Number: ${sale.billNumber}\nTotal: ₹${sale.finalAmount.toFixed(2)}`);
        
        // Refresh products to update stock
        await fetchProducts();
        
        // Optionally open PDF invoice
        // window.open(`/api/sales/${sale._id}/pdf`, '_blank');
      } else {
        throw new Error('Invalid response from server');
      }
      
    } catch (error) {
      console.error('Error creating sale:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error response status:', error.response?.status);
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message || 
                          'Error creating sale. Please try again.';
      
      console.error('Error message:', errorMessage);
      alert(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
        <p className="mt-1 text-sm text-gray-500">
          Create bills for customer purchases
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products Section */}
        <div className="lg:col-span-2">
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Products</h3>
            
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
              {filteredProducts.map((product) => (
                <div key={product._id} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium text-gray-900">{product.name}</h4>
                      <p className="text-sm text-gray-500">{product.productId}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">₹{product.sellingPrice}</p>
                      <p className="text-sm text-gray-500">Stock: {product.quantity}</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.quantity === 0}
                    className="w-full btn-primary flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add to Cart
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Cart Section */}
        <div className="lg:col-span-1">
          <div className="card sticky top-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <ShoppingCart className="h-5 w-5 mr-2" />
              Cart ({cart.length})
            </h3>

            {/* Customer Info */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
                className="input-field"
              />
            </div>

            {/* Cart Items */}
            <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-center text-gray-500 text-sm py-4">Cart is empty</p>
              ) : (
                cart.map((item) => {
                  const product = products.find(p => p.productId === item.productId);
                  const itemTotal = item.quantity * item.price;
                  
                  return (
                    <div key={item.productId} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 text-sm">{item.name}</p>
                        <p className="text-xs text-gray-500">₹{item.price.toFixed(2)} × {item.quantity} = ₹{itemTotal.toFixed(2)}</p>
                        {product && product.quantity < item.quantity && (
                          <p className="text-xs text-red-600">Stock: {product.quantity}</p>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="p-1 rounded-full hover:bg-gray-200"
                          title="Decrease quantity"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        
                        <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                        
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="p-1 rounded-full hover:bg-gray-200"
                          disabled={product && item.quantity >= product.quantity}
                          title="Increase quantity"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          className="p-1 rounded-full hover:bg-red-100 text-red-600"
                          title="Remove from cart"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Totals */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal:</span>
                <span className="font-medium">₹{getTotalAmount().toFixed(2)}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-500">Discount:</label>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    const total = getTotalAmount();
                    setDiscount(Math.min(value, total));
                  }}
                  className="flex-1 input-field text-sm"
                  min="0"
                  step="0.01"
                  max={getTotalAmount()}
                />
              </div>
              
              {discount > 0 && (
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Discount Amount:</span>
                  <span className="font-medium text-red-600">-₹{discount.toFixed(2)}</span>
                </div>
              )}
              
              <div className="border-t pt-2">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span>₹{getFinalAmount().toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Checkout Button */}
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || loading}
              className="w-full btn-primary flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Receipt className="h-4 w-4 mr-2" />
                  Complete Sale
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Billing;
