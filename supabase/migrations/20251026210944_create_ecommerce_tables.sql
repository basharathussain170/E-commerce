/*
  # E-commerce Platform Schema

  1. New Tables
    - `products`
      - `id` (uuid, primary key)
      - `name` (text) - Product name
      - `description` (text) - Product description
      - `price` (decimal) - Product price in INR
      - `image_url` (text) - Product image URL
      - `category` (text) - Product category
      - `stock` (integer) - Available stock quantity
      - `created_at` (timestamptz) - Creation timestamp
    
    - `cart_items`
      - `id` (uuid, primary key)
      - `user_id` (uuid) - Reference to auth.users
      - `product_id` (uuid) - Reference to products
      - `quantity` (integer) - Quantity in cart
      - `created_at` (timestamptz) - Creation timestamp
    
    - `orders`
      - `id` (uuid, primary key)
      - `user_id` (uuid) - Reference to auth.users
      - `total_amount` (decimal) - Total order amount in INR
      - `status` (text) - Order status (pending, paid, failed, completed)
      - `razorpay_order_id` (text) - Razorpay order ID
      - `razorpay_payment_id` (text) - Razorpay payment ID
      - `shipping_address` (jsonb) - Shipping address details
      - `created_at` (timestamptz) - Creation timestamp
    
    - `order_items`
      - `id` (uuid, primary key)
      - `order_id` (uuid) - Reference to orders
      - `product_id` (uuid) - Reference to products
      - `quantity` (integer) - Quantity ordered
      - `price` (decimal) - Price at time of order
      - `created_at` (timestamptz) - Creation timestamp

  2. Security
    - Enable RLS on all tables
    - Products table: Public read access, no write access for users
    - Cart items: Users can only access their own cart items
    - Orders: Users can only access their own orders
    - Order items: Users can only access items from their own orders

  3. Important Notes
    - Products will be pre-populated with sample data
    - Cart items are tied to authenticated users
    - Orders track payment status and Razorpay transaction details
    - Shipping address stored as JSONB for flexibility
*/

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  price decimal(10,2) NOT NULL,
  image_url text NOT NULL,
  category text NOT NULL,
  stock integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create cart_items table
CREATE TABLE IF NOT EXISTS cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, product_id)
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  total_amount decimal(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  razorpay_order_id text,
  razorpay_payment_id text,
  shipping_address jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  quantity integer NOT NULL,
  price decimal(10,2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Products policies (public read, no user writes)
CREATE POLICY "Anyone can view products"
  ON products FOR SELECT
  USING (true);

-- Cart items policies
CREATE POLICY "Users can view own cart items"
  ON cart_items FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cart items"
  ON cart_items FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart items"
  ON cart_items FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items"
  ON cart_items FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Orders policies
CREATE POLICY "Users can view own orders"
  ON orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own orders"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Order items policies
CREATE POLICY "Users can view own order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own order items"
  ON order_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Insert sample products
INSERT INTO products (name, description, price, image_url, category, stock) VALUES
  ('Wireless Earbuds', 'Premium wireless earbuds with noise cancellation and 24-hour battery life', 2999.00, 'https://images.pexels.com/photos/8000577/pexels-photo-8000577.jpeg?auto=compress&cs=tinysrgb&w=800', 'Electronics', 50),
  ('Smart Watch', 'Fitness tracker with heart rate monitor, GPS, and waterproof design', 4999.00, 'https://images.pexels.com/photos/393047/pexels-photo-393047.jpeg?auto=compress&cs=tinysrgb&w=800', 'Electronics', 30),
  ('Leather Wallet', 'Genuine leather bifold wallet with RFID protection', 899.00, 'https://images.pexels.com/photos/1428171/pexels-photo-1428171.jpeg?auto=compress&cs=tinysrgb&w=800', 'Accessories', 100),
  ('Running Shoes', 'Lightweight running shoes with breathable mesh and cushioned sole', 3499.00, 'https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?auto=compress&cs=tinysrgb&w=800', 'Fashion', 75),
  ('Backpack', 'Water-resistant laptop backpack with USB charging port', 1799.00, 'https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?auto=compress&cs=tinysrgb&w=800', 'Accessories', 60),
  ('Bluetooth Speaker', 'Portable wireless speaker with 360-degree sound and 12-hour battery', 2499.00, 'https://images.pexels.com/photos/1279367/pexels-photo-1279367.jpeg?auto=compress&cs=tinysrgb&w=800', 'Electronics', 40),
  ('Sunglasses', 'UV protection polarized sunglasses with metal frame', 1299.00, 'https://images.pexels.com/photos/701877/pexels-photo-701877.jpeg?auto=compress&cs=tinysrgb&w=800', 'Accessories', 90),
  ('Yoga Mat', 'Non-slip exercise yoga mat with carrying strap', 799.00, 'https://images.pexels.com/photos/3822621/pexels-photo-3822621.jpeg?auto=compress&cs=tinysrgb&w=800', 'Fitness', 120),
  ('Coffee Maker', 'Automatic drip coffee maker with programmable timer', 3999.00, 'https://images.pexels.com/photos/324028/pexels-photo-324028.jpeg?auto=compress&cs=tinysrgb&w=800', 'Home', 25),
  ('Phone Case', 'Shockproof protective phone case with card holder', 599.00, 'https://images.pexels.com/photos/4526414/pexels-photo-4526414.jpeg?auto=compress&cs=tinysrgb&w=800', 'Accessories', 200),
  ('Desk Lamp', 'LED desk lamp with adjustable brightness and USB charging port', 1499.00, 'https://images.pexels.com/photos/1112598/pexels-photo-1112598.jpeg?auto=compress&cs=tinysrgb&w=800', 'Home', 45),
  ('Water Bottle', 'Stainless steel insulated water bottle keeps drinks cold for 24 hours', 699.00, 'https://images.pexels.com/photos/1000084/pexels-photo-1000084.jpeg?auto=compress&cs=tinysrgb&w=800', 'Fitness', 150)
ON CONFLICT DO NOTHING;