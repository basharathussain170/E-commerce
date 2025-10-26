import { useEffect, useState } from 'react';
import { supabase, Product, CartItem } from './lib/supabase';
import Navbar from './components/Navbar';
import ProductList from './components/ProductList';
import ProductDetails from './components/ProductDetails';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import Auth from './components/Auth';

declare global {
  interface Window {
    Razorpay: any;
  }
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    fetchProducts();
    if (user) {
      fetchCartItems();
    } else {
      setCartItems([]);
    }
  }, [user]);

  const fetchProducts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching products:', error);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  };

  const fetchCartItems = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('cart_items')
      .select('*, products(*)')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching cart:', error);
    } else {
      setCartItems(data || []);
    }
  };

  const addToCart = async (product: Product) => {
    if (!user) {
      setShowAuth(true);
      return;
    }

    const existingItem = cartItems.find((item) => item.product_id === product.id);

    if (existingItem) {
      await updateQuantity(existingItem.id, existingItem.quantity + 1);
    } else {
      const { error } = await supabase.from('cart_items').insert({
        user_id: user.id,
        product_id: product.id,
        quantity: 1,
      });

      if (error) {
        console.error('Error adding to cart:', error);
        alert('Failed to add item to cart');
      } else {
        await fetchCartItems();
        alert('Item added to cart!');
      }
    }
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', itemId);

    if (error) {
      console.error('Error updating quantity:', error);
    } else {
      await fetchCartItems();
    }
  };

  const removeFromCart = async (itemId: string) => {
    const { error } = await supabase.from('cart_items').delete().eq('id', itemId);

    if (error) {
      console.error('Error removing from cart:', error);
    } else {
      await fetchCartItems();
    }
  };

  const handleCheckout = () => {
    if (!user) {
      setShowAuth(true);
      return;
    }
    setShowCart(false);
    setShowCheckout(true);
  };

  const handlePayment = async (shippingAddress: any) => {
    const total = cartItems.reduce(
      (sum, item) => sum + item.products.price * item.quantity,
      0
    );

    const options = {
      key: 'rzp_test_your_key_here',
      amount: total * 100,
      currency: 'INR',
      name: 'ShopIndia',
      description: 'Order Payment',
      handler: async function (response: any) {
        try {
          const orderData = cartItems.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
            price: item.products.price,
          }));

          const receipt = `order_${Date.now()}`;

          const { data: orderResponse } = await supabase.functions.invoke(
            'create-razorpay-order',
            {
              body: {
                amount: total * 100,
                currency: 'INR',
                receipt: receipt,
                shippingAddress: shippingAddress,
              },
            }
          );

          if (orderResponse?.orderId) {
            await supabase.functions.invoke('verify-payment', {
              body: {
                orderId: orderResponse.orderId,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: receipt,
                cartItems: orderData,
              },
            });

            setShowCheckout(false);
            await fetchCartItems();
            alert('Payment successful! Your order has been placed.');
          }
        } catch (error) {
          console.error('Payment verification error:', error);
          alert('Payment verification failed. Please contact support.');
        }
      },
      prefill: {
        name: shippingAddress.fullName,
        email: shippingAddress.email,
        contact: shippingAddress.phone,
      },
      theme: {
        color: '#059669',
      },
    };

    if (window.Razorpay) {
      const rzp = new window.Razorpay(options);
      rzp.open();
    } else {
      alert(
        'Razorpay SDK not loaded. Please add Razorpay script to index.html'
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar
        cartCount={cartItems.length}
        onCartClick={() => setShowCart(true)}
        user={user}
        onAuthClick={() => setShowAuth(true)}
      />

      <ProductList
        products={products}
        onProductClick={setSelectedProduct}
        onAddToCart={addToCart}
        loading={loading}
      />

      {selectedProduct && (
        <ProductDetails
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={addToCart}
        />
      )}

      {showCart && (
        <Cart
          cartItems={cartItems}
          onClose={() => setShowCart(false)}
          onUpdateQuantity={updateQuantity}
          onRemoveItem={removeFromCart}
          onCheckout={handleCheckout}
        />
      )}

      {showCheckout && (
        <Checkout
          cartItems={cartItems}
          onClose={() => setShowCheckout(false)}
          onPayment={handlePayment}
          user={user}
        />
      )}

      {showAuth && <Auth onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default App;
