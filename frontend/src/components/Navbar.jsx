import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X, Phone, PackageSearch } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { BRAND_PHONE } from '../utils/format';

export default function Navbar() {
  const { itemCount, setIsDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium tracking-wide transition-colors ${
      isActive ? 'text-gold-400' : 'text-parchment-100 hover:text-gold-300'
    }`;

  const scrollOrNavigate = (hashId) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById(hashId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-emerald-950/95 backdrop-blur-md border-b border-gold-500/25 shadow-md">
      {/* Subtle top announcement bar */}
      <div className="bg-emerald-900/90 border-b border-gold-500/15 text-xs text-parchment-100 py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <span className="truncate">
            Small-Batch Heritage Indian Pickles • Free Delivery on Orders Above ₹999
          </span>
          <a
            href={`tel:${BRAND_PHONE}`}
            className="inline-flex items-center gap-1.5 text-gold-300 hover:text-gold-200 font-medium shrink-0"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{BRAND_PHONE}</span>
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-3 group shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full p-0.5 border-2 border-gold-500/80 shadow-gold overflow-hidden bg-emerald-900 transition-transform duration-300 group-hover:scale-105">
            <img
              src="/ponpickle-logo.jpg"
              alt="PONPICKLE Official Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div>
            <span className="font-display text-2xl sm:text-[26px] font-bold tracking-wider gold-gradient-text block leading-none">
              PONPICKLE
            </span>
            <span className="text-[10px] uppercase tracking-[0.26em] text-parchment-200/80 block mt-1">
              Premium Indian Pickles
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>
          <Link
            to="/#about-us"
            onClick={() => scrollOrNavigate('about-us')}
            className="text-sm font-medium tracking-wide text-parchment-100 hover:text-gold-300 transition-colors"
          >
            About Us
          </Link>
          <Link
            to="/#contact-us"
            onClick={() => scrollOrNavigate('contact-us')}
            className="text-sm font-medium tracking-wide text-parchment-100 hover:text-gold-300 transition-colors"
          >
            Contact
          </Link>
          <NavLink to="/track-order" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <PackageSearch className="w-4 h-4 text-gold-400" />
              Track Order
            </span>
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Open shopping cart"
            className="relative inline-flex items-center gap-2 rounded-full bg-emerald-800/90 hover:bg-emerald-700 border border-gold-500/40 px-4 py-2 text-sm font-semibold text-parchment-50 transition-all shadow-sm"
          >
            <ShoppingBag className="w-4 h-4 text-gold-400" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full gold-gradient-bg text-emerald-950 text-xs font-bold">
                {itemCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-parchment-100 hover:bg-emerald-800"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-emerald-900 border-t border-gold-500/20 px-4 py-4 space-y-2 animate-fade-up">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-parchment-50 hover:bg-emerald-800 font-medium"
          >
            Home
          </NavLink>
          <NavLink
            to="/shop"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-parchment-50 hover:bg-emerald-800 font-medium"
          >
            Shop All Pickles
          </NavLink>
          <Link
            to="/#about-us"
            onClick={() => scrollOrNavigate('about-us')}
            className="block py-2.5 px-3 rounded-lg text-parchment-50 hover:bg-emerald-800 font-medium"
          >
            About Us
          </Link>
          <Link
            to="/#contact-us"
            onClick={() => scrollOrNavigate('contact-us')}
            className="block py-2.5 px-3 rounded-lg text-parchment-50 hover:bg-emerald-800 font-medium"
          >
            Contact
          </Link>
          <NavLink
            to="/track-order"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-gold-300 hover:bg-emerald-800 font-medium"
          >
            Track Order
          </NavLink>
          <NavLink
            to="/cart"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-parchment-50 hover:bg-emerald-800 font-medium"
          >
            View Cart ({itemCount})
          </NavLink>
        </div>
      )}
    </header>
  );
}
