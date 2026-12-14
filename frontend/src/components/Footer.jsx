import { Link } from 'react-router-dom';
import { Phone, MapPin, ShieldCheck, MessageCircle } from 'lucide-react';
import { BRAND_PHONE } from '../utils/format';

export default function Footer() {
  return (
    <footer className="bg-emerald-950 text-parchment-100 border-t border-gold-500/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full p-0.5 border-2 border-gold-500/70 overflow-hidden bg-emerald-900">
              <img
                src="/ponpickle-logo.jpg"
                alt="PONPICKLE"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold gold-gradient-text tracking-wider">
                PONPICKLE
              </h3>
              <p className="text-[11px] uppercase tracking-[0.22em] text-parchment-300">
                Premium Indian Pickles
              </p>
            </div>
          </div>
          <p className="text-sm text-parchment-200/80 leading-relaxed">
            Heirloom South Indian coastal and traditional pickles slow-cured with cold-pressed
            gingelly oil, sun-dried spices, and zero artificial preservatives.
          </p>
        </div>

        {/* Navigation */}
        <div>
          <h4 className="font-display text-lg font-semibold text-gold-300 mb-4">Explore</h4>
          <ul className="space-y-2.5 text-sm text-parchment-200/85">
            <li>
              <Link to="/" className="hover:text-gold-300 transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link to="/shop" className="hover:text-gold-300 transition-colors">
                Shop Pickles
              </Link>
            </li>
            <li>
              <Link to="/track-order" className="hover:text-gold-300 transition-colors">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-gold-300 transition-colors">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link to="/#about-us" className="hover:text-gold-300 transition-colors">
                Our Heritage Story
              </Link>
            </li>
          </ul>
        </div>

        {/* Signature Pickles */}
        <div>
          <h4 className="font-display text-lg font-semibold text-gold-300 mb-4">
            Signature Categories
          </h4>
          <ul className="space-y-2.5 text-sm text-parchment-200/85">
            <li>
              <Link to="/shop?category=fish-pickle" className="hover:text-gold-300 transition-colors">
                Fish Pickle
              </Link>
            </li>
            <li>
              <Link to="/shop?category=prawn-pickle" className="hover:text-gold-300 transition-colors">
                Prawn Pickle
              </Link>
            </li>
            <li>
              <Link to="/shop?category=chicken-pickle" className="hover:text-gold-300 transition-colors">
                Chicken Pickle
              </Link>
            </li>
            <li>
              <Link to="/shop?category=garlic-pickle" className="hover:text-gold-300 transition-colors">
                Garlic Pickle
              </Link>
            </li>
            <li>
              <Link to="/shop?category=mango-pickle" className="hover:text-gold-300 transition-colors">
                Mango Pickle
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div className="space-y-3">
          <h4 className="font-display text-lg font-semibold text-gold-300 mb-4">
            Customer Care & Orders
          </h4>
          <a
            href={`tel:${BRAND_PHONE}`}
            className="flex items-center gap-2.5 text-sm text-parchment-100 hover:text-gold-300"
          >
            <Phone className="w-4 h-4 text-gold-400 shrink-0" />
            <span>+91 {BRAND_PHONE}</span>
          </a>
          <a
            href={`https://wa.me/91${BRAND_PHONE}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 text-sm text-parchment-100 hover:text-gold-300"
          >
            <MessageCircle className="w-4 h-4 text-gold-400 shrink-0" />
            <span>WhatsApp Support ({BRAND_PHONE})</span>
          </a>
          <div className="flex items-start gap-2.5 text-sm text-parchment-200/80">
            <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
            <span>Artisanal Spice Kitchen, Tamil Nadu, India • Pan-India Delivery</span>
          </div>
          <div className="pt-2">
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 text-xs text-parchment-300/70 hover:text-gold-300 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Owner Portal
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-gold-500/15 py-5 px-4 text-center text-xs text-parchment-300/70">
        © {new Date().getFullYear()} PONPICKLE. Crafted with Tradition. All rights reserved.
      </div>
    </footer>
  );
}
