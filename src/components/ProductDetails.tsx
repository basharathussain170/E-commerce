import { X, ShoppingCart, ArrowLeft } from 'lucide-react';
import { Product } from '../lib/supabase';

interface ProductDetailsProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
}

export default function ProductDetails({ product, onClose, onAddToCart }: ProductDetailsProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <button
            onClick={onClose}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Back</span>
          </button>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <img
                src={product.image_url}
                alt={product.name}
                className="w-full rounded-lg shadow-lg"
              />
            </div>

            <div>
              <span className="text-sm font-semibold text-emerald-600 uppercase tracking-wide">
                {product.category}
              </span>
              <h2 className="mt-2 text-3xl font-bold text-gray-900">
                {product.name}
              </h2>
              <p className="mt-4 text-gray-600 leading-relaxed">
                {product.description}
              </p>

              <div className="mt-6 flex items-baseline space-x-2">
                <span className="text-4xl font-bold text-gray-900">
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="mt-6">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Availability:</span>
                  {product.stock > 0 ? (
                    <span className="text-sm font-semibold text-emerald-600">
                      In Stock ({product.stock} available)
                    </span>
                  ) : (
                    <span className="text-sm font-semibold text-red-600">
                      Out of Stock
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => {
                    onAddToCart(product);
                    onClose();
                  }}
                  disabled={product.stock === 0}
                  className="w-full flex items-center justify-center space-x-2 bg-emerald-600 text-white py-3 px-6 rounded-lg hover:bg-emerald-700 transition-colors text-lg font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="h-5 w-5" />
                  <span>{product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}</span>
                </button>
              </div>

              <div className="mt-8 border-t pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Product Features</h3>
                <ul className="space-y-2 text-gray-600">
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
                    <span>High-quality materials</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
                    <span>Fast delivery across India</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
                    <span>Easy returns and exchanges</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
                    <span>Secure payment with Razorpay</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
