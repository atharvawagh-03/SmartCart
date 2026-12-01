import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { 
  ShoppingBag, 
  Package, 
  ShoppingCart, 
  Shield, 
  ClipboardList, 
  Smartphone, 
  Shirt, 
  Zap, 
  Heart, 
  Monitor, 
  Headphones, 
  Watch, 
  Footprints, 
  Handbag, 
  Tv, 
  Baby, 
  Droplet, 
  Gamepad2, 
  Puzzle, 
  Dices, 
  Bike, 
  Dumbbell, 
  Tent,
  ArrowRight,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Clock,
  Send
} from 'lucide-react';
import RecommendedProducts from '../components/RecommendedProducts';
import UserMenu from '../components/UserMenu';
import Hero3DVisual from '../components/Hero3DVisual';
import ThemeToggle from '../components/ThemeToggle';

const Home = () => {
  const { user } = useAuth();
  const { cartCount } = useCart();

  const [contactForm, setContactForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: 'Order & Delivery Support',
    message: '',
  });
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const categories = [
    { name: 'Electronics', icon: Zap },
    { name: 'Smartphones', icon: Smartphone },
    { name: 'Laptops', icon: Monitor },
    { name: 'Audio', icon: Headphones },
    { name: 'Wearables', icon: Watch },
    { name: 'Clothing', icon: Shirt },
    { name: 'Footwear', icon: Footprints },
    { name: 'Accessories', icon: Handbag },
    { name: 'Computers', icon: Monitor },
    { name: 'Televisions', icon: Tv },
    { name: 'Appliances', icon: Zap },
    { name: 'Personal Care', icon: Baby },
    { name: 'Bags', icon: Handbag },
    { name: 'Skincare', icon: Droplet },
    { name: "Women's Clothing", icon: Shirt },
    { name: "Women's Footwear", icon: Footprints },
    { name: "Women's Accessories", icon: Handbag },
    { name: 'Beauty & Makeup', icon: Heart },
    { name: 'Toys', icon: Gamepad2 },
    { name: 'Board Games', icon: Dices },
    { name: 'Puzzles', icon: Puzzle },
    { name: 'Video Games', icon: Gamepad2 },
    { name: 'Sports Equipment', icon: Dumbbell },
    { name: 'Cycling', icon: Bike },
    { name: 'Fitness', icon: Dumbbell },
    { name: 'Camping', icon: Tent },
    { name: 'Kids Clothing', icon: Shirt },
  ];

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setContactForm((prev) => ({ ...prev, [name]: value }));
    if (contactError) setContactError('');
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      setContactError('Please fill in your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    setContactError('');
    setContactSubmitted(true);
  };

  return (
    <div className="min-h-screen pb-20">
      {/* ── Navigation Header ── */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center font-bold text-sm tracking-tight shadow-xs">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">
              SmartCart
            </span>
          </div>
          
          <nav className="flex items-center gap-5">
            {user?.role === 'admin' && (
              <Link 
                to="/admin"
                className="hidden md:flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}
            <Link 
              to="/products"
              className="hidden md:flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white transition-colors"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Catalog</span>
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hidden md:flex items-center text-xs font-medium text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="hidden md:flex items-center text-xs font-medium text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              Contact
            </button>
            {user && (
              <Link 
                to="/orders"
                className="hidden md:flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white transition-colors"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Orders</span>
              </Link>
            )}
            <Link 
              to="/cart"
              className="relative p-2 text-white/70 hover:text-white transition-colors"
              aria-label="Shopping Cart"
            >
              <ShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-blue-600 text-white text-[10px] font-medium w-4 h-4 rounded-full flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
            {user ? (
              <UserMenu />
            ) : (
              <div className="flex items-center gap-2">
                <Link 
                  to="/login"
                  className="text-xs font-medium text-white/80 hover:text-white transition-colors px-2.5 py-1"
                >
                  Sign In
                </Link>
                <Link 
                  to="/register"
                  className="btn-primary !w-auto text-xs px-3.5 py-1.5"
                >
                  Get Started
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-12">
        {/* ── 3D Interactive Hero Section ── */}
        <section className="glass-panel rounded-3xl p-6 sm:p-10 lg:p-12 relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                <span className="font-mono text-[11px] tracking-wide uppercase">Engineered Retail Platform</span>
              </div>
              
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.12]">
                  Curated electronics, essentials, and everyday design.
                </h1>
                <p className="text-sm sm:text-base text-white/60 max-w-lg leading-relaxed">
                  Experience a precision marketplace with verified suppliers, live inventory tracking, and zero friction checkout.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/products"
                  className="btn-primary !w-auto inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium"
                >
                  <span>Explore Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('curated-picks')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-sm font-medium text-white transition-colors cursor-pointer"
                >
                  <span>Curated Picks</span>
                </button>
              </div>

              {/* High-craft stats strip */}
              <div className="pt-6 border-t border-border grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white font-mono">40+</p>
                  <p className="text-[11px] text-white/50 uppercase tracking-wider mt-0.5">Categories</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white font-mono">&lt; 24h</p>
                  <p className="text-[11px] text-white/50 uppercase tracking-wider mt-0.5">Dispatch</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white font-mono">100%</p>
                  <p className="text-[11px] text-white/50 uppercase tracking-wider mt-0.5">Verified Stock</p>
                </div>
              </div>
            </div>

            {/* Right 3D Visual Column */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div className="w-full relative">
                {/* 3D Canvas Scene */}
                <Hero3DVisual />
              </div>
            </div>

          </div>
        </section>

        {/* ── Category Scroller ── */}
        <section aria-label="Product Categories" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">
              Browse by Department
            </h2>
            <Link to="/products" className="text-xs font-medium text-blue-500 hover:text-blue-400 transition-colors">
              All categories &rarr;
            </Link>
          </div>
          
          <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.name}
                  to="/products"
                  state={{ category: category.name }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-surface-hover hover:border-zinc-500 dark:hover:border-zinc-700 transition-colors shrink-0 text-xs text-white/80 hover:text-white"
                >
                  <Icon className="w-3.5 h-3.5 text-white/60" />
                  <span>{category.name}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ── Value Pillars ── */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel p-5 rounded-xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-white">Direct Authentic Sourcing</h3>
            <p className="text-xs text-white/50 leading-relaxed">
              Every item in our inventory passes strict supplier validation and serial inspection.
            </p>
          </div>

          <div className="glass-panel p-5 rounded-xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-white">Live Logistics Sync</h3>
            <p className="text-xs text-white/50 leading-relaxed">
              Track your package from fulfillment center to your doorstep with real-time updates.
            </p>
          </div>

          <div className="glass-panel p-5 rounded-xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-white">Personal Concierge</h3>
            <p className="text-xs text-white/50 leading-relaxed">
              Compare specs, ask for budget setups, and receive intelligent advice on demand.
            </p>
          </div>
        </section>

        {/* ── Customer Account Overview or Guest CTA ── */}
        <section className="glass-panel rounded-2xl p-6 sm:p-8">
          {user ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Account Active</p>
                <h2 className="text-xl font-semibold text-white mt-1">
                  Signed in as {user?.name || 'Customer'}
                </h2>
                <p className="text-xs text-white/60 mt-0.5">
                  {user?.email} · {user?.role === 'admin' ? 'Administrator' : 'Standard Member'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to="/orders"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-medium text-white transition-colors"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-white/60" />
                  <span>My Orders</span>
                </Link>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-medium text-white transition-colors"
                >
                  <span>Edit Profile</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Member Access</p>
                <h2 className="text-xl font-semibold text-white mt-1">
                  Sign in to track orders and save preferences
                </h2>
                <p className="text-xs text-white/60 mt-0.5">
                  Save items to your wishlist, manage delivery addresses, and receive real-time dispatch alerts.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-medium text-white transition-colors"
                >
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="btn-primary !w-auto text-xs px-4 py-2 inline-flex items-center gap-1.5"
                >
                  <span>Create Account</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* ── Curated Recommendations Rail ── */}
        <div id="curated-picks">
          <RecommendedProducts />
        </div>

        {/* ── About Us Section ── */}
        <section id="about" className="glass-panel rounded-2xl p-6 sm:p-10 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-blue-500 uppercase tracking-wider font-mono">
                About SmartCart
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Built for transparent pricing and effortless discovery.
              </h2>
              <p className="text-sm text-white/60 leading-relaxed">
                SmartCart brings together electronics, apparel, home essentials, toys, and sports gear in a single verified storefront. Every product listing reflects real-time inventory levels and honest Indian retail pricing, backed by live shipment tracking and an interactive shopping concierge.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-medium text-white transition-colors"
                >
                  <span>Browse Full Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-blue-500 hover:text-blue-400 transition-colors cursor-pointer"
                >
                  <span>Get in touch &rarr;</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl border border-border bg-background/60 space-y-1">
                <p className="text-xl font-bold text-white font-mono">30+</p>
                <p className="text-xs font-medium text-white/80">Departments</p>
                <p className="text-[11px] text-white/50">Tech, fashion, toys &amp; more</p>
              </div>
              <div className="p-4 rounded-xl border border-border bg-background/60 space-y-1">
                <p className="text-xl font-bold text-white font-mono">Live</p>
                <p className="text-xs font-medium text-white/80">Stock Sync</p>
                <p className="text-[11px] text-white/50">Instant inventory updates</p>
              </div>
              <div className="p-4 rounded-xl border border-border bg-background/60 space-y-1">
                <p className="text-xl font-bold text-white font-mono">INR</p>
                <p className="text-xs font-medium text-white/80">Fair Pricing</p>
                <p className="text-[11px] text-white/50">Transparent retail values</p>
              </div>
              <div className="p-4 rounded-xl border border-border bg-background/60 space-y-1">
                <p className="text-xl font-bold text-white font-mono">24/7</p>
                <p className="text-xs font-medium text-white/80">Concierge</p>
                <p className="text-[11px] text-white/50">Instant product guidance</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Contact Us Section ── */}
        <section id="contact" className="glass-panel rounded-2xl p-6 sm:p-10 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-blue-500 uppercase tracking-wider font-mono">
                  Contact Us
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  Questions or feedback? Let&apos;s talk.
                </h2>
                <p className="text-sm text-white/60 leading-relaxed">
                  Reach out for order assistance, product availability, or partnership inquiries. Our support team responds within one business day.
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <a
                  href="mailto:atharvawagh9690@gmail.com"
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background/60 hover:border-zinc-500 dark:hover:border-zinc-700 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-white/50">Email Support</p>
                    <p className="text-xs font-medium text-white truncate">atharvawagh9690@gmail.com</p>
                  </div>
                </a>

                <a
                  href="tel:+918669668483"
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background/60 hover:border-zinc-500 dark:hover:border-zinc-700 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-white/50">Customer Care</p>
                    <p className="text-xs font-medium text-white tabular-nums">+91 8669668483</p>
                  </div>
                </a>

                <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background/60">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-white/50">Headquarters</p>
                    <p className="text-xs font-medium text-white">Nashik, Maharashtra, India</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background/60">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-white/50">Support Hours</p>
                    <p className="text-xs font-medium text-white">Mon – Sat, 9:00 AM – 8:00 PM IST</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              {contactSubmitted ? (
                <div className="p-8 rounded-xl border border-border bg-background/60 text-center space-y-3">
                  <div className="w-11 h-11 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-white">Message Received</h3>
                  <p className="text-xs text-white/60 max-w-sm mx-auto leading-relaxed">
                    Thank you, {contactForm.name}. We&apos;ve logged your inquiry under{' '}
                    <span className="font-medium text-white">{contactForm.subject}</span> and will reply to{' '}
                    <span className="font-medium text-white">{contactForm.email}</span> shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSubmitted(false);
                      setContactForm((prev) => ({ ...prev, message: '' }));
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-medium text-white transition-colors cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleContactSubmit}
                  className="p-5 sm:p-6 rounded-xl border border-border bg-background/60 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="contact-name" className="text-xs font-medium text-white/80 block">
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        value={contactForm.name}
                        onChange={handleContactChange}
                        placeholder="Your full name"
                        className="glass-input !pl-3.5"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="contact-email" className="text-xs font-medium text-white/80 block">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        value={contactForm.email}
                        onChange={handleContactChange}
                        placeholder="you@example.com"
                        className="glass-input !pl-3.5"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-subject" className="text-xs font-medium text-white/80 block">
                      Topic
                    </label>
                    <select
                      id="contact-subject"
                      name="subject"
                      value={contactForm.subject}
                      onChange={handleContactChange}
                      className="glass-input !pl-3.5"
                    >
                      <option value="Order & Delivery Support">Order &amp; Delivery Support</option>
                      <option value="Product Availability & Specs">Product Availability &amp; Specs</option>
                      <option value="Returns & Refunds">Returns &amp; Refunds</option>
                      <option value="Supplier Partnership">Supplier Partnership</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-message" className="text-xs font-medium text-white/80 block">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      value={contactForm.message}
                      onChange={handleContactChange}
                      placeholder="Tell us how we can help..."
                      className="glass-input !pl-3.5 resize-none"
                    />
                  </div>

                  {contactError && (
                    <p className="text-xs text-rose-500">{contactError}</p>
                  )}

                  <button
                    type="submit"
                    className="btn-primary !w-auto px-5 py-2.5 text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Message</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* ── Footer ── */}
        <footer className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-3.5 h-3.5 text-white/60" />
            <span>SmartCart &copy; {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/products" className="hover:text-white transition-colors">
              Catalog
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Home;
