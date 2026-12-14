import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Leaf,
  MessageCircle,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';
import { BRAND_PHONE, resolveImageUrl } from '../utils/format';

const REVIEWS = [
  {
    name: 'Karthik Subramanian',
    city: 'Chennai',
    rating: 5,
    pickle: 'Kanyakumari Special Fish Pickle',
    quote:
      'Tastes exactly like my grandmother used to cure at home. The gingelly oil aroma and tender boneless fish pieces are unmatched.',
  },
  {
    name: 'Meenakshi Nair',
    city: 'Kochi',
    rating: 5,
    pickle: 'Royal Malabar Prawn Pickle',
    quote:
      'Generous whole prawns, rich masala, and leak-proof glass jar packaging. My family finished the 500g jar in four days!',
  },
  {
    name: 'Aravind Reddy',
    city: 'Hyderabad',
    rating: 5,
    pickle: 'Heritage Andhra Chicken Pickle',
    quote:
      'Perfect balance of roasted garlic and Guntur spice. Even with hot steamed rice and ghee, nothing beats PONPICKLE.',
  },
];

const WHY_CHOOSE_US = [
  {
    icon: Leaf,
    title: 'Cold-Pressed Oils Only',
    desc: 'We cure exclusively in pure wood-pressed sesame and groundnut oils — zero refined palm or seed oils.',
  },
  {
    icon: Flame,
    title: 'Small-Batch Heirloom Recipes',
    desc: 'Every batch is slow-cooked in seasoned vessels with freshly stone-ground spices for authentic depth.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero Artificial Preservatives',
    desc: 'Naturally preserved through sun-curing, roasted fenugreek, rock salt, and pure cold-pressed oil.',
  },
  {
    icon: PackageCheck,
    title: 'Leak-Proof Pan-India Delivery',
    desc: 'Double-sealed food-grade jars packed securely to reach every Indian pincode fresh and aromatic.',
  },
];

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.get('/categories'),
      api.get('/products?featured=true&limit=6'),
      api.get('/products?bestSeller=true&limit=6'),
    ])
      .then(([catRes, featRes, bestRes]) => {
        if (!mounted) return;
        setCategories(catRes.data.categories || []);
        setFeatured(featRes.data.products || []);
        setBestSellers(bestRes.data.products || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative emerald-pattern text-parchment-50 overflow-hidden border-b border-gold-500/30">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/90 via-emerald-900/75 to-emerald-950/95 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-800/80 border border-gold-500/40 text-gold-300 text-xs font-semibold uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              Handcrafted Traditional Indian Pickles
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight">
              Royal Heritage Flavours in{' '}
              <span className="gold-gradient-text italic">Every Spoonful</span>
            </h1>

            <p className="text-base sm:text-lg text-parchment-200/90 leading-relaxed max-w-xl">
              From fiery coastal Fish and Prawn pickles to Grandma’s sun-cured Avakaya Mango and
              whole-clove Garlic oorugai — slow-crafted in small batches using heirloom family
              recipes.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full gold-gradient-bg text-emerald-950 font-bold text-sm sm:text-base shadow-gold hover:brightness-105 transition-all"
              >
                Shop Now
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track-order"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-gold-500/50 text-gold-200 hover:bg-emerald-800/80 font-semibold text-sm sm:text-base transition-colors"
              >
                Track Your Order
              </Link>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-gold-500/20 max-w-md">
              <div>
                <p className="font-display text-2xl font-bold text-gold-300">100%</p>
                <p className="text-xs text-parchment-200/75">Cold-Pressed Oil</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-gold-300">0%</p>
                <p className="text-xs text-parchment-200/75">Preservatives</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-gold-300">4.9★</p>
                <p className="text-xs text-parchment-200/75">Loved Nationwide</p>
              </div>
            </div>
          </div>

          {/* Right Photography & Official Logo Seal */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-[2rem] overflow-hidden border-2 border-gold-500/40 shadow-2xl aspect-[4/3]">
              <img
                src="/images/seed/hero-spread.jpg"
                alt="PONPICKLE Artisanal Pickles Collection"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 bg-emerald-950/85 backdrop-blur-md border border-gold-500/35 rounded-2xl p-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src="/ponpickle-logo.jpg"
                    alt="PONPICKLE Seal"
                    className="w-12 h-12 rounded-full border border-gold-400 object-cover shrink-0"
                  />
                  <div>
                    <p className="font-display text-lg font-bold text-gold-300 leading-tight">
                      PONPICKLE Original Seal
                    </p>
                    <p className="text-xs text-parchment-200/80">
                      Freshly packed • 100g, 250g, 500g & 1kg jars
                    </p>
                  </div>
                </div>
                <Link
                  to="/shop"
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-gold-500 text-emerald-950 text-xs font-bold hover:bg-gold-400 transition-colors"
                >
                  Explore
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCT CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
              Curated Categories
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950 mt-1">
              Explore Our Signature Varieties
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-gold-700"
          >
            View All Pickles <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/shop?category=${cat.slug}`}
              className="group relative rounded-2xl overflow-hidden bg-emerald-950 border border-parchment-200 shadow-sm hover:shadow-luxury hover:border-gold-500/60 transition-all"
            >
              <div className="aspect-square overflow-hidden">
                <img
                  src={resolveImageUrl(cat.image)}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 opacity-90"
                  loading="lazy"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-emerald-950/35 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-3.5">
                <h3 className="font-display text-lg font-bold text-parchment-50 group-hover:text-gold-300 transition-colors leading-tight">
                  {cat.name}
                </h3>
                <p className="text-[11px] text-gold-300/90 mt-0.5">
                  {cat.productCount || 0} {cat.productCount === 1 ? 'variety' : 'varieties'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="bg-parchment-100/70 border-y border-parchment-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
                Chef’s Selection
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950 mt-1">
                Featured Artisanal Pickles
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-gold-700"
            >
              Browse Full Menu <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-3xl bg-parchment-200/60 animate-pulse border border-parchment-200"
                />
              ))}
            </div>
          ) : featured.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-emerald-800/70">Explore our shop for all available pickles.</p>
          )}
        </div>
      </section>

      {/* BEST-SELLING PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-spice-600">
              Customer Favourites
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950 mt-1">
              Best-Selling Pickles
            </h2>
          </div>
          <Link
            to="/shop?sort=bestseller"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-gold-700"
          >
            Shop Best Sellers <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>

      {/* ABOUT PONPICKLE */}
      <section
        id="about-us"
        className="emerald-pattern text-parchment-50 py-16 sm:py-24 border-y border-gold-500/30"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-72 h-72 sm:w-88 sm:h-88 rounded-full p-2 border-2 border-gold-500/70 shadow-2xl bg-emerald-900">
              <img
                src="/ponpickle-logo.jpg"
                alt="PONPICKLE Heritage Brand Crest"
                className="w-full h-full object-cover rounded-full"
              />
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-full gold-gradient-bg text-emerald-950 text-xs font-bold uppercase tracking-widest shadow-gold whitespace-nowrap">
                Authentic Since Tradition
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
              <Award className="w-4 h-4" />
              About PONPICKLE
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
              Honouring India’s Timeless{' '}
              <span className="gold-gradient-text italic">Pickle Craft</span>
            </h2>
            <p className="text-parchment-200/90 leading-relaxed text-base sm:text-lg">
              PONPICKLE was born from a deep reverence for traditional Indian kitchens where jars
              of sun-cured mangoes, coastal seer fish, succulent prawns, and roasted country garlic
              were prepared with patience and love.
            </p>
            <p className="text-parchment-200/80 leading-relaxed">
              Every jar is crafted in small, hygienic batches using farm-fresh produce, freshly
              caught seafood, sun-dried Guntur chillies, and pure cold-pressed gingelly oil —
              preserving the soul of homemade oorugai without shortcuts or synthetic additives.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              {[
                'Hand-cleaned fresh coastal fish & prawns',
                'Stone-ground heirloom spice blends',
                'Available in 100g, 250g, 500g & 1kg',
                'Cash on Delivery & Razorpay Online Pay',
              ].map((point) => (
                <div key={point} className="flex items-center gap-2.5 text-sm text-parchment-100">
                  <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
            The PONPICKLE Promise
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950 mt-1">
            Why Families Trust Our Jars
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WHY_CHOOSE_US.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm hover:border-gold-500/50 hover:shadow-luxury transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-900 text-gold-400 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-emerald-950">{item.title}</h3>
                <p className="text-sm text-emerald-800/75 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CUSTOMER REVIEWS */}
      <section className="bg-parchment-100/75 border-y border-parchment-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">
              Verified Taste Notes
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950 mt-1">
              Loved Across Indian Homes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {REVIEWS.map((r) => (
              <div
                key={r.name}
                className="bg-white rounded-3xl p-6 border border-parchment-200 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-gold-500 mb-3">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-gold-500" />
                    ))}
                  </div>
                  <p className="text-sm text-emerald-900/90 leading-relaxed italic">
                    “{r.quote}”
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-parchment-200">
                  <p className="font-bold text-sm text-emerald-950">{r.name}</p>
                  <p className="text-xs text-emerald-700/80">
                    {r.city} • Ordered {r.pickle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact-us" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="rounded-[2rem] bg-emerald-900 text-parchment-50 p-8 sm:p-12 border border-gold-500/35 shadow-luxury grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-3">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
              Direct Order & Bulk Inquiries
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">
              Need Help Choosing a Pickle or Placing a Bulk Order?
            </h2>
            <p className="text-parchment-200/85 text-sm sm:text-base max-w-xl">
              Reach our kitchen team directly for wedding gifting, festival hampers, or custom spice
              guidance. We’re happy to help every day from 9 AM to 9 PM.
            </p>
          </div>

          <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col gap-3">
            <a
              href={`tel:${BRAND_PHONE}`}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl gold-gradient-bg text-emerald-950 font-bold text-sm sm:text-base shadow-gold hover:brightness-105 transition-all"
            >
              <Phone className="w-4 h-4" />
              Call +91 {BRAND_PHONE}
            </a>
            <a
              href={`https://wa.me/91${BRAND_PHONE}?text=Hello%20PONPICKLE!%20I%20would%20like%20to%20enquire%20about%20your%20pickles.`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-emerald-800 border border-gold-500/40 text-gold-300 font-semibold text-sm sm:text-base hover:bg-emerald-700 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
