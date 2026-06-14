import React, { useState, useEffect, useRef } from 'react';
import { 
  Clock, 
  MapPin, 
  Phone, 
  ShoppingBag, 
  Star, 
  Flame, 
  Check, 
  ChevronRight, 
  X, 
  Plus, 
  Minus, 
  Trash2, 
  Sparkles, 
  Utensils, 
  ExternalLink, 
  ShieldCheck, 
  CheckCircle,
  TrendingUp,
  Info
} from 'lucide-react';
import { MENU_CATEGORIES, MENU_ITEMS, MenuItem } from './data';

// Custom Type for Cart Item
interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  options: {
    riceType: 'white' | 'fried' | 'none';
    extraCrispy: boolean;
    sauceSide: boolean;
    specialInstructions: string;
  };
}

export default function App() {
  // Navigation & Category States
  const [activeCategory, setActiveCategory] = useState('SPECIALS');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  
  // Custom Customization Option States for active popup
  const [popupRice, setPopupRice] = useState<'white' | 'fried' | 'none'>('fried');
  const [popupCrispy, setPopupCrispy] = useState(false);
  const [popupSauceSide, setPopupSauceSide] = useState(false);
  const [popupInstruction, setPopupInstruction] = useState('');

  // Sizzle / Kitchen Action Toasts
  const [activeToast, setActiveToast] = useState<{message: string, show: boolean}>({message: '', show: false});
  const [sizzles, setSizzles] = useState<{ id: number, x: number, y: number }[]>([]);

  // Tea Cup Interaction State
  const [teaWaterLevel, setTeaWaterLevel] = useState(0); // 0 = empty, 100 = full
  const [teaSteeped, setTeaSteeped] = useState(false);
  const [teaBrewing, setTeaBrewing] = useState(false);

  // Active Receipt / Checkout State
  const [checkoutStep, setCheckoutStep] = useState<'none' | 'processing' | 'receipt'>('none');
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [checkoutMode, setCheckoutMode] = useState<'pickup' | 'drive_thru'>('pickup');
  const [checkoutReceiptNumber, setCheckoutReceiptNumber] = useState('');

  // 3D Card mouse tracking angles state map
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [cardRotation, setCardRotation] = useState({ x: 0, y: 0 });

  // Store hours matching live data
  const STORE_HOURS = {
    Monday: { open: '10:30', close: '22:30' },
    Tuesday: { open: '10:30', close: '22:30' },
    Wednesday: { open: '10:30', close: '22:30' },
    Thursday: { open: '10:30', close: '22:30' },
    Friday: { open: '10:30', close: '23:30' },
    Saturday: { open: '10:30', close: '23:30' },
    Sunday: { open: '11:00', close: '22:30' },
  };

  // Live Open/Closed state calculation
  const [isOpenState, setIsOpenState] = useState({ isOpen: true, text: 'Open Now' });

  useEffect(() => {
    const checkOpenStatus = () => {
      // Floridian Local Time check logic
      const now = new Date();
      // Adjust timezone to Eastern Time (Port Richey, Florida is in ET, UTC-4 or UTC-5 depending on DST)
      // Since current local time is provided as GMT-7, let's calculate standard Eastern Time conversion.
      const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
      const estOffset = -5; // Base EST offset
      const estTime = new Date(utc + (3600000 * estOffset));
      
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = dayNames[estTime.getDay()] as keyof typeof STORE_HOURS;
      const todayHours = STORE_HOURS[dayName];

      const [openHour, openMin] = todayHours.open.split(':').map(Number);
      const [closeHour, closeMin] = todayHours.close.split(':').map(Number);

      const currentHour = estTime.getHours();
      const currentMin = estTime.getMinutes();

      const currentTimeVal = currentHour * 60 + currentMin;
      const openTimeVal = openHour * 60 + openMin;
      const closeTimeVal = closeHour * 60 + closeMin;

      if (currentTimeVal >= openTimeVal && currentTimeVal < closeTimeVal) {
        setIsOpenState({
          isOpen: true,
          text: `Open Today until ${formatTime(todayHours.close)} (EST)`
        });
      } else {
        setIsOpenState({
          isOpen: false,
          text: `Closed · Opens at ${formatTime(todayHours.open)} (EST)`
        });
      }
    };

    checkOpenStatus();
    const interval = setInterval(checkOpenStatus, 60000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (time24: string) => {
    const [h, m] = time24.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${displayH}:${m === 0 ? '00' : m} ${ampm}`;
  };

  // Show customized wok notifications
  const triggerToast = (message: string) => {
    setActiveToast({ message, show: true });
    setTimeout(() => {
      setActiveToast(prev => ({ ...prev, show: false }));
    }, 4500);
  };

  // 3D Card Hover Math
  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>, cardId: string) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // x position inside the element
    const y = e.clientY - rect.top;  // y position inside the element
    
    // Calculate rotation angles
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateY = ((x - centerX) / centerX) * 8; // Max 8 degrees
    const rotateX = -((y - centerY) / centerY) * 8; // Max 8 degrees

    setHoveredCardId(cardId);
    setCardRotation({ x: rotateX, y: rotateY });
  };

  const handleCardMouseLeave = () => {
    setHoveredCardId(null);
    setCardRotation({ x: 0, y: 0 });
  };

  // Add Item to Cart
  const addToCart = (menuItem: MenuItem, customOptions?: any) => {
    const options = customOptions || {
      riceType: popupRice,
      extraCrispy: popupCrispy,
      sauceSide: popupSauceSide,
      specialInstructions: popupInstruction
    };

    // Check if duplicate item with exact choices already exists
    const existingIndex = cart.findIndex(item => 
      item.menuItem.id === menuItem.id && 
      item.options.riceType === options.riceType &&
      item.options.extraCrispy === options.extraCrispy &&
      item.options.sauceSide === options.sauceSide &&
      item.options.specialInstructions === options.specialInstructions
    );

    if (existingIndex > -1) {
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity += 1;
      setCart(updatedCart);
    } else {
      setCart([...cart, { menuItem, quantity: 1, options }]);
    }

    // Trigger sizzling visual effects
    const randomId = Math.random();
    setSizzles(prev => [...prev, { id: randomId, x: window.innerWidth / 2, y: window.innerHeight / 2 }]);
    setTimeout(() => {
      setSizzles(prev => prev.filter(s => s.id !== randomId));
    }, 1500);

    triggerToast(`🔥 Added ${menuItem.name} to your Wok order!`);
    setSelectedMenuItem(null); // Close optional modal
    
    // Reset options
    setPopupRice('fried');
    setPopupCrispy(false);
    setPopupSauceSide(false);
    setPopupInstruction('');
  };

  // Update item quantity in Cart
  const updateQuantity = (index: number, delta: number) => {
    const updated = [...cart];
    updated[index].quantity += delta;
    if (updated[index].quantity <= 0) {
      updated.splice(index, 1);
      triggerToast('🗑️ Removed item from your Wok.');
    } else {
      triggerToast('✨ Updated order quantity.');
    }
    setCart(updated);
  };

  // Cart math
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.menuItem.price * item.quantity), 0);
  const floridaSalesTaxVal = cartSubtotal * 0.07; // 7% local Pasco county sales tax
  const cartGrandTotal = cartSubtotal + floridaSalesTaxVal;

  // Tea Ceremony interaction
  const triggerTeaBrew = () => {
    if (teaBrewing) return;
    setTeaBrewing(true);
    setTeaWaterLevel(0);
    setTeaSteeped(false);
    
    // Animate stage 1: water filling
    let level = 0;
    const interval = setInterval(() => {
      level += 4;
      setTeaWaterLevel(level);
      if (level >= 100) {
        clearInterval(interval);
        setTeaSteeped(true);
        setTeaBrewing(false);
        triggerToast('🍵 Elegant Dragonwell Green Tea steeped! Gaze at the rising steam.');
      }
    }, 50);
  };

  // Process checkout mockup
  const handleProceedCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutName || !checkoutPhone) {
      alert('Please fill out your name and telephone number to finalize.');
      return;
    }
    setCheckoutStep('processing');
    
    setTimeout(() => {
      const stampNumber = 'GT-' + Math.floor(Math.random() * 9000 + 1000);
      setCheckoutReceiptNumber(stampNumber);
      setCheckoutStep('receipt');
      triggerToast('🎉 Your Order is Fired Up in the Wok!');
    }, 2000);
  };

  // Reset order after success
  const handleClearOrder = () => {
    setCart([]);
    setCheckoutStep('none');
    setIsCartOpen(false);
    setCheckoutName('');
    setCheckoutPhone('');
  };

  // Scroll smoothly to anchor
  const scrollSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="restaurant-theme-root" className="min-h-screen bg-ink-black text-warm-cream font-sans selection:bg-imperial-gold selection:text-ink-black overflow-x-hidden relative">
      
      {/* Dynamic Sizzle Particle System (Wok actions) */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
        {sizzles.map(s => (
          <div 
            key={s.id} 
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center"
          >
            <div className="bg-imperial-gold/90 text-ink-black font-semibold px-4 py-2 rounded-full border border-warm-cream shadow-2xl animate-bounce flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-crimson-red animate-spin" />
              <span>Wok Sizzling! +$</span>
            </div>
            {/* Tiny sparks */}
            <div className="absolute w-2 h-2 bg-crimson-red rounded-full animate-ping opacity-75" style={{ transform: 'translate(40px, -20px)' }}></div>
            <div className="absolute w-1.5 h-1.5 bg-imperial-gold rounded-full animate-ping opacity-75" style={{ transform: 'translate(-50px, 30px)' }}></div>
          </div>
        ))}
      </div>

      {/* Floating interactive toast */}
      <div className={`fixed bottom-6 right-6 z-50 transition-all duration-500 transform ${activeToast.show ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0 pointer-events-none'}`}>
        <div className="bg-rich-charcoal text-warm-cream px-5 py-4 rounded-xl border border-imperial-gold shadow-2xl max-w-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-imperial-gold/15 flex items-center justify-center text-imperial-gold border border-imperial-gold/50 animate-pulse text-lg">
            🥟
          </div>
          <div>
            <p className="text-xs text-antique-ivory font-mono uppercase tracking-wider">Chef's Wok Alert</p>
            <p className="text-sm font-semibold">{activeToast.message}</p>
          </div>
          <button onClick={() => setActiveToast(prev => ({ ...prev, show: false }))} className="text-antique-ivory hover:text-warm-cream">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Background Texture Accents from Artistic Flair */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-[#1A1612] to-transparent opacity-40 pointer-events-none"></div>
      <div className="absolute -top-24 -left-24 w-96 h-96 border-[1px] border-imperial-gold opacity-10 rounded-full pointer-events-none"></div>

      {/* --- SWAYING CHINESE LANTERNS (Corner aesthetic elements) --- */}
      <div className="absolute top-0 left-8 md:left-24 z-30 pointer-events-none flex flex-col items-center">
        {/* Rope */}
        <div className="w-0.5 h-20 bg-antique-ivory/50"></div>
        {/* Lantern body */}
        <div className="lantern-sway flex flex-col items-center">
          <div className="w-6 h-2 bg-imperial-gold rounded-sm shadow-md"></div>
          <div className="w-14 h-18 bg-crimson-red rounded-2xl relative shadow-lg flex items-center justify-center border-x-2 border-imperial-gold">
            {/* Grid Lines */}
            <div className="absolute inset-y-0 left-1/3 w-0.5 bg-imperial-gold/40"></div>
            <div className="absolute inset-y-0 right-1/3 w-0.5 bg-imperial-gold/40"></div>
            {/* Gold Character symbol */}
            <span className="font-serif-cn text-imperial-gold text-lg font-bold select-none opacity-90">祿</span>
          </div>
          <div className="w-8 h-2 bg-imperial-gold rounded-sm"></div>
          {/* Tassels */}
          <div className="w-1 h-12 bg-crimson-red mt-1 rounded-sm relative">
            <div className="absolute -bottom-1 left-12 w-2 h-2 bg-imperial-gold rounded-full"></div>
          </div>
        </div>
      </div>

      <div className="absolute top-0 right-8 md:right-24 z-30 pointer-events-none hidden sm:flex flex-col items-center">
        {/* Rope */}
        <div className="w-0.5 h-12 bg-antique-ivory/50"></div>
        {/* Lantern body */}
        <div className="lantern-sway flex flex-col items-center">
          <div className="w-5 h-2 bg-imperial-gold rounded-sm shadow-md"></div>
          <div className="w-12 h-16 bg-crimson-red rounded-xl relative shadow-lg flex items-center justify-center border-x-2 border-imperial-gold">
            <div className="absolute inset-y-0 left-1/3 w-0.5 bg-imperial-gold/40"></div>
            <div className="absolute inset-y-0 right-1/3 w-0.5 bg-imperial-gold/40"></div>
            <span className="font-serif-cn text-imperial-gold text-md font-bold select-none opacity-90">壽</span>
          </div>
          <div className="w-6 h-2 bg-imperial-gold rounded-sm"></div>
          {/* Tassels */}
          <div className="w-1 h-12 bg-crimson-red mt-1 rounded-sm"></div>
        </div>
      </div>

      {/* --- PREMIUM NAVIGATION BAR --- */}
      <header className="sticky top-0 z-40 bg-ink-black/95 backdrop-blur-md border-b border-imperial-gold/20 shadow-xl transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Brand Logo & Calligraphic accent */}
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => scrollSection('hero-viewport')}>
            <div className="w-10 h-10 bg-jade-green flex items-center justify-center rounded-sm rotate-45">
              <span className="text-imperial-gold font-serif-display text-xl -rotate-44 font-bold select-none">緑</span>
            </div>
            <div className="leading-none">
              <h1 className="text-xl sm:text-2xl font-serif-display tracking-widest text-imperial-gold uppercase font-bold">Green Tea</h1>
              <p className="text-[9px] uppercase tracking-[0.25em] text-antique-ivory leading-none mt-1">Port Richey • Florida</p>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="hidden xl:flex items-center gap-10 text-[11px] uppercase tracking-[0.2em] font-medium">
            <button onClick={() => scrollSection('story-strip')} className="text-antique-ivory hover:text-imperial-gold transition cursor-pointer">
              The Experience
            </button>
            <button onClick={() => scrollSection('interactive-menu')} className="text-antique-ivory hover:text-imperial-gold transition cursor-pointer">
              Menu Portfolio
            </button>
            <button onClick={() => scrollSection('honey-spotlight')} className="text-antique-ivory hover:text-imperial-gold transition cursor-pointer">
              Featured Spotlights
            </button>
            <button onClick={() => scrollSection('location-hours')} className="text-antique-ivory hover:text-imperial-gold transition cursor-pointer">
              Contact & Hours
            </button>
          </nav>

          {/* Quick Contact & Cart Core Trigger */}
          <div className="flex items-center gap-4">
            {/* Live indicator (Open / Closed) */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-rich-charcoal rounded-full border border-antique-ivory/10">
              <span className={`w-2 h-2 rounded-full ${isOpenState.isOpen ? 'bg-jade-green animate-ping' : 'bg-crimson-red'}`}></span>
              <span className="text-[11px] font-mono font-medium tracking-wider text-antique-ivory">
                {isOpenState.isOpen ? 'ONLINE SERVICE' : 'PRE-ORDER ACTIVE'}
              </span>
            </div>

            {/* Shopping Bag Trigger - Styled matches theme custom button feel */}
            <button 
              id="shopping-bag-badge-container"
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 px-4 bg-imperial-gold text-ink-black font-semibold text-xs tracking-widest rounded-sm hover:bg-warm-cream hover:text-ink-black transition-all duration-300 shadow flex items-center justify-center gap-2 cursor-pointer group"
              title="Open your Order Wok"
            >
              <ShoppingBag className="w-4 h-4 group-hover:scale-110 transition" />
              <span className="hidden sm:inline font-mono text-[10px] uppercase font-bold tracking-widest">ORDER WOK</span>
              {cart.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-crimson-red text-warm-cream font-mono text-[10px] font-bold flex items-center justify-center animate-pulse border border-ink-black shadow-lg">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* --- SECTION 1: HERO VIEWPORT (3D Particles & Cinematic Spread) --- */}
      <section id="hero-viewport" className="relative min-h-[92vh] flex items-center justify-center bg-radial from-rich-charcoal via-ink-black to-ink-black px-4 overflow-hidden border-b border-imperial-gold/10 pt-10">
        
        {/* Decorative Grid Line Accents */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#C9A84C08_1px,transparent_1px),linear-gradient(to_bottom,#C9A84C08_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
        
        {/* Subtle Watermark character on background */}
        <div className="absolute left-6 md:left-24 bottom-10 opacity-[0.03] select-none pointer-events-none hidden lg:block">
          <p className="font-serif-cn text-[20vw] leading-none text-imperial-gold">尊</p>
        </div>

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-20">
          
          {/* Hero Copy (7 Grid columns) */}
          <div className="lg:col-span-7 flex flex-col justify-center text-left space-y-6">
            
            {/* Upper Badge */}
            <div className="inline-flex items-center gap-3 self-start px-3 py-1.5 bg-rich-charcoal/85 backdrop-blur-md rounded-full border border-imperial-gold/30 hover:border-imperial-gold/60 transition">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-jade-green opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-jade-green"></span>
              </span>
              <p className="text-xs uppercase font-mono tracking-widest text-[#F5EDD8]/95 flex items-center gap-1">
                <span>PORT RICHEY, FLORIDA</span>
                <span className="text-antique-ivory/50">|</span>
                <span className="text-imperial-gold">EST. 1995</span>
              </p>
            </div>

            {/* Giant Title Typography holding deep cultural spirit with Artistic Flair */}
            <div className="relative pt-6">
              <span className="absolute -top-6 left-0 text-[100px] sm:text-[130px] font-serif-display opacity-[0.04] text-[#2D6A4F] select-none leading-none -translate-x-4 pointer-events-none">Dynasty</span>
              <h2 className="text-6xl sm:text-[90px] font-serif-display leading-[0.85] italic tracking-tight relative z-10 text-warm-cream font-bold">
                Green Tea<br/>
                <span className="text-imperial-gold not-italic">Chinese</span>
              </h2>
            </div>

            {/* Sub-tagline */}
            <p className="mt-8 text-lg sm:text-xl text-antique-ivory max-w-xl font-serif-display italic leading-relaxed">
              "Authentic flavors. Generous portions. Port Richey's most celebrated Chinese cuisine since opening."
            </p>

            {/* Rating Since gold line layout from design */}
            <div className="mt-6 flex flex-wrap items-center gap-8 border-y border-imperial-gold/15 py-4 max-w-md">
              <div className="h-[1px] w-16 bg-imperial-gold"></div>
              <div className="flex gap-6">
                <div>
                  <span className="block text-[10px] uppercase tracking-widest text-antique-ivory">Rating</span>
                  <span className="text-imperial-gold text-sm font-mono tracking-wider">★★★★★</span>
                </div>
                <div className="w-[1px] h-8 bg-white/10"></div>
                <div>
                  <span className="block text-[10px] uppercase tracking-widest text-antique-ivory">Established</span>
                  <span className="text-sm font-mono text-warm-cream font-bold">1995</span>
                </div>
              </div>
            </div>

            {/* Operating Hours summary */}
            <div className="grid grid-cols-2 gap-4 max-w-md p-4 bg-rich-charcoal/50 backdrop-blur rounded-xl border border-imperial-gold/10 text-xs font-mono">
              <div>
                <p className="text-antique-ivory">📅 MON - SAT</p>
                <p className="text-imperial-gold mt-1 font-semibold text-sm">10:30 AM - 10:30 PM</p>
                <span className="text-[10px] text-antique-ivory/50">Fri & Sat: open until 11:30 PM</span>
              </div>
              <div className="border-l border-imperial-gold/10 pl-4">
                <p className="text-antique-ivory">📅 SUNDAY</p>
                <p className="text-imperial-gold mt-1 font-semibold text-sm">11:00 AM - 10:30 PM</p>
                <span className="text-[10px] text-antique-ivory/50">Perfect for family lunch specials</span>
              </div>
            </div>

            {/* Call to Actions */}
            <div className="pt-2 flex flex-wrap gap-4 items-center">
              <button 
                onClick={() => scrollSection('interactive-menu')}
                className="px-8 py-4 bg-imperial-gold hover:bg-warm-cream text-ink-black font-semibold text-xs tracking-widest rounded-sm shadow-xl transition-all duration-300 transform hover:-translate-y-0.5 border border-imperial-gold flex items-center gap-2 cursor-pointer uppercase"
              >
                <ShoppingBag className="w-5 h-5 text-ink-black" />
                <span>ORDER ONLINE</span>
              </button>
              <button 
                onClick={() => scrollSection('location-hours')}
                className="px-8 py-4 bg-transparent hover:bg-rich-charcoal text-warm-cream hover:text-imperial-gold font-semibold text-xs tracking-widest rounded-sm border border-antique-ivory/30 hover:border-imperial-gold transition-all duration-300 flex items-center gap-2 cursor-pointer uppercase"
              >
                <MapPin className="w-5 h-5" />
                <span>FIND DRIVE-THRU</span>
              </button>
            </div>

            {/* Phone Click-to-call link decoration */}
            <div className="pt-2 flex items-center gap-3 text-sm font-mono text-antique-ivory">
              <Phone className="w-4 h-4 text-imperial-gold" />
              <span>TAKEOUT HOTLINE:</span>
              <a href="tel:7278611885" className="text-imperial-gold hover:underline font-bold text-base">
                (727) 861-1885
              </a>
            </div>

          </div>

          {/* Massive interactive bowl presentation layer (5 Grid columns) with Artistic Flair */}
          <div className="lg:col-span-5 relative flex justify-center items-center">
            
            {/* Abstract "3D" Dish Frame */}
            <div className="absolute w-80 h-[480px] sm:w-[410px] sm:h-[500px] border border-imperial-gold opacity-20 -rotate-6 hidden sm:block pointer-events-none"></div>
            
            {/* Beautiful steam emitter overlay simulation using animated CSS blocks */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-48 h-48 pointer-events-none z-20">
              {/* Steams */}
              <div className="steam-particle absolute bottom-4 left-1/4 w-8 h-20 bg-gradient-to-t from-transparent via-warm-cream/10 to-transparent blur-md rounded-full" style={{ animationDelay: '0.2s' }}></div>
              <div className="steam-particle absolute bottom-4 left-1/2 w-10 h-24 bg-gradient-to-t from-transparent via-imperial-gold/5 to-transparent blur-md rounded-full" style={{ animationDelay: '1.2s' }}></div>
              <div className="steam-particle absolute bottom-4 right-1/4 w-6 h-28 bg-gradient-to-t from-transparent via-warm-cream/10 to-transparent blur-md rounded-full" style={{ animationDelay: '2.5s' }}></div>
            </div>

            {/* Rotating glowing halo backplane */}
            <div className="absolute w-[80vw] h-[80vw] max-w-[420px] max-h-[420px] rounded-full bg-radial from-imperial-gold/15 to-transparent blur-3xl pointer-events-none -z-10 animate-pulse"></div>

            {/* Food illustration frame with design outlet styling */}
            <div className="relative w-72 h-[410px] sm:w-80 sm:h-[450px] bg-rich-charcoal overflow-hidden shadow-2xl outline outline-1 outline-imperial-gold/30 transform transition-all duration-300 scale-102 hover:scale-105">
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-70 z-10"></div>
              <img 
                src="https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&q=80&w=600" 
                alt="Award Winning General Tso's Chicken from Green Tea Chinese" 
                className="w-full h-full object-cover brightness-[0.80] contrast-[1.05]"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-8 left-8 z-20 text-left">
                <span className="text-[10px] uppercase tracking-[0.4em] text-imperial-gold block mb-2">Featured Plate</span>
                <h3 className="text-3xl font-serif-display text-warm-cream font-bold leading-tight">General Tso's</h3>
                <div className="flex gap-2 mt-2">
                   <span className="text-[10px] px-2 py-1 bg-jade-green text-white uppercase font-mono tracking-wider font-semibold">Chef's Pick</span>
                   <span className="text-[10px] px-2 py-1 bg-white/10 text-white uppercase font-mono tracking-wider font-semibold">Spicy Glaze</span>
                </div>
              </div>
            </div>

            {/* Vertical Tag */}
            <div className="absolute -right-12 top-1/2 -translate-y-1/2 flex flex-col items-center gap-6 hidden xl:flex pointer-events-none">
              <div className="w-[1px] h-32 bg-gradient-to-b from-transparent via-imperial-gold to-transparent"></div>
              <span className="[writing-mode:vertical-lr] text-[10px] uppercase tracking-[0.8em] opacity-40">ESTABLISHED • PORT RICHEY • FLORIDA</span>
              <div className="w-[1px] h-32 bg-gradient-to-b from-transparent via-imperial-gold to-transparent"></div>
            </div>

            {/* Circular badge overlays */}
            <div className="absolute -top-4 -right-2 bg-crimson-red text-warm-cream px-4 py-3 rounded-full border border-imperial-gold shadow-xl rotate-[12deg] z-20 animate-bob flex flex-col items-center justify-center font-bold">
              <span className="font-mono text-[9px] tracking-widest">PASCO COOKS</span>
              <p className="font-bold text-xs uppercase font-serif-display text-imperial-gold">#1 RATED</p>
            </div>

            <div className="absolute bottom-4 -left-4 bg-rich-charcoal text-warm-cream px-3 py-2 rounded-lg border border-imperial-gold/30 shadow-xl z-20 flex items-center gap-2">
              <Star className="w-4 h-4 fill-imperial-gold text-imperial-gold animate-spin" style={{ animationDuration: '8s' }} />
              <div>
                <p className="text-[10px] font-mono text-antique-ivory leading-none">HONEY CHICKEN</p>
                <p className="text-xs font-semibold text-warm-cream mt-0.5 font-sans">Top Ordered</p>
              </div>
            </div>

          </div>

        </div>

        {/* Waves transition */}
        <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-ink-black to-transparent pointer-events-none z-10"></div>
      </section>

      {/* --- SECTION 2: ABOUT / STORY STRIP with Steeping Ceremony Ceremony --- */}
      <section id="story-strip" className="py-24 relative bg-rich-charcoal overflow-hidden border-b border-imperial-gold/10">
        <div className="absolute inset-0 bg-[radial-gradient(#C9A84C04_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            
            {/* Left Story text: 7 Grid Columns */}
            <div className="lg:col-span-7 space-y-8 select-text">
              <div className="space-y-3">
                <span className="text-imperial-gold font-mono text-xs uppercase tracking-widest block">SINCE 1995 · PORT RICHEY</span>
                <h2 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-warm-cream">
                  Authentic Flavors, <br />
                  <span className="text-imperial-gold font-serif-display italic">Generous Portions, Pasco's Pride.</span>
                </h2>
                <div className="w-16 h-1 bg-imperial-gold rounded"></div>
              </div>

              <div className="space-y-4 text-antique-ivory text-sm sm:text-base leading-relaxed">
                <p>
                  For over three decades, <strong className="text-warm-cream">Green Tea Chinese Restaurant</strong> has served families across Port Richey, Hudson, and New Port Richey. Our culinary heritage is built on a simple promise: everything fresh, cooked to order, in massive, satisfying portions that taste just as phenomenal the next day.
                </p>
                <p>
                  While chain restaurants take shortcuts, our chefs hand-fry every batch of crispy chicken on intense Chinese high-flame woks to seal in flavor. From our thick-cooked sweet honey glaze to our fragrant curry-spiced Singapore Noodles, we respect authentic family recipes.
                </p>
                <p className="italic text-imperial-gold">
                  "We don't believe in empty plates. When you order from Green Tea, you take home a feast crafted for the people of Florida."
                </p>
              </div>

              {/* Crimson Brand Seal */}
              <div className="flex items-center gap-4 mt-6">
                <div className="w-12 h-12 rounded-lg bg-crimson-red border border-crimson-red flex items-center justify-center text-warm-cream font-serif-cn text-xl font-extrabold select-none rotate-3">
                  綠茶
                </div>
                <div>
                  <p className="text-xs uppercase font-mono tracking-widest text-warm-cream leading-none">GREEN TEA COQ</p>
                  <p className="text-[11.5px] text-antique-ivory mt-1">Official Recipe Seal · Guaranteed Fresh Wok</p>
                </div>
              </div>
            </div>

            {/* Right Story widget: THE STEEPING CEREMONY (5 Grid Columns) */}
            <div className="lg:col-span-5 bg-ink-black/80 rounded-2xl border-2 border-imperial-gold/30 p-8 shadow-2xl relative">
              <div className="absolute top-4 right-4 text-jade-green font-mono text-xs tracking-wider border border-jade-green/40 px-2 py-0.5 rounded uppercase">
                Interactive Zen
              </div>
              
              <h3 className="font-serif-display text-xl text-warm-cream font-bold">The Tea Steeping Ceremony</h3>
              <p className="text-xs text-antique-ivory mt-1 mb-6">
                Pour fresh boiling water to steep dragonwell tea leaves and witness zen rise.
              </p>

              {/* Render cup box */}
              <div className="aspect-square max-w-[240px] mx-auto bg-rich-charcoal/80 rounded-full border border-imperial-gold/10 relative flex flex-col items-center justify-end p-6 overflow-hidden">
                
                {/* Background steam particles (visible when brewed) */}
                {teaSteeped && (
                  <div className="absolute inset-x-0 bottom-24 top-0 pointer-events-none z-20 flex justify-center gap-6">
                    <div className="steam-particle w-1.5 h-12 bg-jade-green/10 rounded-full" style={{ animationDelay: '0s' }}></div>
                    <div className="steam-particle w-2 h-16 bg-imperial-gold/15 rounded-full" style={{ animationDelay: '0.8s' }}></div>
                    <div className="steam-particle w-1.5 h-10 bg-jade-green/10 rounded-full" style={{ animationDelay: '1.6s' }}></div>
                  </div>
                )}

                {/* The Teacup graphic model */}
                <div className="relative w-28 h-20 bg-emerald-900/30 rounded-b-3xl border-b-4 border-emerald-700/80 mt-12 z-10 flex flex-col justify-end overflow-hidden">
                  <div className="absolute top-0 inset-x-0 h-0.5 bg-emerald-600"></div>

                  {/* Liquid Fill Level */}
                  <div 
                    className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-jade-green/60 via-amber-600/50 to-amber-400/40 transition-all duration-300" 
                    style={{ height: `${teaWaterLevel}%` }}
                  >
                    {/* Floating tea leaves inside */}
                    {teaWaterLevel > 40 && (
                      <div className="absolute bottom-4 left-6 w-3 h-1 bg-emerald-950 rounded-full rotate-45 animate-pulse"></div>
                    )}
                    {teaWaterLevel > 70 && (
                      <div className="absolute top-4 right-6 w-4 h-1 bg-emerald-950 rounded-full -rotate-12 animate-pulse"></div>
                    )}
                  </div>
                </div>

                {/* Cup Handle */}
                <div className="absolute bottom-[28px] right-[48px] w-6 h-10 border-r-4 border-y-4 border-emerald-700/80 rounded-r-xl z-0"></div>

                {/* Cup Base saucer */}
                <div className="w-36 h-2 bg-emerald-850/80 rounded mt-1.5"></div>
              </div>

              {/* Steep Ceremony Controls */}
              <div className="mt-8 flex flex-col gap-3">
                <button
                  onClick={triggerTeaBrew}
                  disabled={teaBrewing}
                  className={`w-full py-3 rounded-lg text-xs font-mono tracking-widest font-bold border transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
                    teaBrewing 
                      ? 'bg-rich-charcoal text-[#A89070]/50 border-[#A89070]/10 cursor-not-allowed' 
                      : 'bg-[#2D6A4F] hover:bg-[#1E4D36] text-white border-transparent'
                  }`}
                >
                  <Utensils className="w-4 h-4 animate-bounce" />
                  <span>{teaBrewing ? 'POURING HOT DIGITAL WATER...' : 'BREW FRESH DRAGONWELL TEA'}</span>
                </button>

                <div className="text-center">
                  <span className="text-[10px] font-mono text-antique-ivory">
                    {teaSteeped 
                      ? '✓ Golden green leaf essence infused. Ready for spiritual renewal!' 
                      : 'ℹ Water temperature calibrated to 185° Fahrenheit'}
                  </span>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* --- SECTION 3: THE INTERACTIVE WOK MENU (Categories & 3D Interactive Cards) --- */}
      <section id="interactive-menu" className="py-24 relative select-text">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Section top info */}
          <div className="text-center max-w-2xl mx-auto space-y-4 mb-16">
            <span className="font-mono text-xs text-imperial-gold tracking-widest uppercase">DISCOVER THE DYNASTY OF FLAVOR</span>
            <h2 className="font-serif-display text-4xl sm:text-5xl font-bold tracking-tight text-warm-cream">
              The Interactive Wok Menu
            </h2>
            <p className="text-antique-ivory text-sm sm:text-base leading-relaxed">
              Every dish is individually tossed on roaring steel flame woks. Select a category below to explore individual 3D menu listings and add customized selections to your virtual wok order!
            </p>
            <div className="w-24 h-0.5 bg-imperial-gold mx-auto rounded"></div>
          </div>

          {/* Categories Tab Bar */}
          <div className="border-b border-imperial-gold/15 mb-10 overflow-x-auto pb-4 custom-scrollbar flex items-center gap-2 justify-start md:justify-center">
            {MENU_CATEGORIES.map(category => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  onClick={() => setActiveCategory(category.id)}
                  className={`px-4 py-2.5 rounded-lg border text-xs font-mono tracking-wider transition-all duration-300 shrink-0 uppercase flex items-center gap-2 cursor-pointer ${
                    isActive 
                      ? 'bg-imperial-gold text-ink-black border-imperial-gold font-bold shadow-lg shadow-imperial-gold/15'
                      : 'bg-rich-charcoal text-antique-ivory border-antique-ivory/15 hover:text-warm-cream hover:border-imperial-gold/50'
                  }`}
                >
                  <span>{category.icon}</span>
                  <span>{category.label}</span>
                </button>
              );
            })}
          </div>

          {/* Banner specifically for Lunch specials to emphasize timing and value */}
          {activeCategory === 'LUNCH' && (
            <div className="bg-gradient-to-r from-rich-charcoal to-crimson-red/20 rounded-xl border border-crimson-red p-6 mb-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4 text-left">
                <span className="w-12 h-12 rounded-full bg-crimson-red/25 border border-crimson-red flex items-center justify-center text-xl text-crimson-red animate-pulse">
                  🥡
                </span>
                <div>
                  <h4 className="font-serif-display text-lg font-bold">LUNCH SPECIALS — ONLY $6.29 EACH</h4>
                  <p className="text-xs text-antique-ivory mt-0.5">
                    Available daily between <strong className="text-imperial-gold">11:00 AM — 3:00 PM</strong>. Served with Pork Fried Rice or fresh White Rice!
                  </p>
                </div>
              </div>
              <div className="px-4 py-2 bg-crimson-red font-mono text-xs tracking-wider rounded font-semibold text-warm-cream">
                FAST DELIVERY & DRIVE-THRU PICKUP
              </div>
            </div>
          )}

          {/* Menu Items Interactive Grid holding individual Tilt cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {MENU_ITEMS.filter(item => item.category === activeCategory).map(item => {
              const isHovered = hoveredCardId === item.id;
              
              return (
                <div
                  key={item.id}
                  onMouseMove={(e) => handleCardMouseMove(e, item.id)}
                  onMouseLeave={handleCardMouseLeave}
                  style={isHovered ? {
                    transform: `perspective(1000px) rotateX(${cardRotation.x}deg) rotateY(${cardRotation.y}deg)`,
                    transition: 'transform 0.1s ease-out',
                  } : {
                    transition: 'transform 0.4s ease-out'
                  }}
                  className="bg-rich-charcoal rounded-xl border-2 border-imperial-gold/10 hover:border-imperial-gold/60 p-5 shadow-lg group relative overflow-hidden flex flex-col h-full transform transition"
                >
                  
                  {/* Spice indicator or Code Badge */}
                  <div className="absolute top-4 left-4 z-20 flex gap-1.5 flex-wrap">
                    {item.isSpicy && (
                      <span className="px-2.5 py-1 bg-crimson-red text-white font-mono text-[9px] font-bold tracking-widest rounded uppercase flex items-center gap-1 shadow-md">
                        <Flame className="w-3 h-3 fill-white" />
                        <span>SPICY</span>
                      </span>
                    )}
                    {item.isChefPick && (
                      <span className="px-2.5 py-1 bg-[#2D6A4F] text-white font-mono text-[9px] font-bold tracking-widest rounded uppercase flex items-center gap-1 shadow-md">
                        <Star className="w-3 h-3 fill-white" />
                        <span>CHEF'S PICK</span>
                      </span>
                    )}
                    {item.code && (
                      <span className="px-2.5 py-1 bg-rich-charcoal border border-imperial-gold text-imperial-gold font-mono text-[9px] font-bold rounded shadow-md">
                        {item.code}
                      </span>
                    )}
                  </div>

                  {/* Thumbnail Dish Photo with shadow Bloom overlay */}
                  <div className="w-full h-44 rounded-lg overflow-hidden relative mb-4 bg-ink-black shadow">
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="w-full h-full object-cover group-hover:scale-108 transition-all duration-700 ease-out brightness-[0.80] contrast-[1.05]"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-black/80 via-transparent to-transparent"></div>
                  </div>

                  {/* Item Content block */}
                  <div className="flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif-display text-lg sm:text-xl font-bold text-warm-cream leading-snug group-hover:text-imperial-gold transition-colors duration-200">
                          {item.name}
                        </h3>
                        <span className="font-mono text-sm uppercase tracking-widest text-[#E5C36B] font-bold shrink-0">
                          ${item.price.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-antique-ivory leading-relaxed mt-2 line-clamp-3">
                        {item.description}
                      </p>
                    </div>

                    {/* Interactive Action button */}
                    <div className="pt-2 flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedMenuItem(item);
                          setPopupRice(item.category === 'LUNCH' ? 'fried' : 'none');
                        }}
                        className="w-full py-2.5 bg-imperial-gold/10 hover:bg-imperial-gold text-imperial-gold hover:text-ink-black border border-imperial-gold/30 hover:border-imperial-gold text-xs font-mono font-medium tracking-wide rounded-lg transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>CUSTOMIZE & ORDER</span>
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* --- SECTION 4: SIGNATURE DISH FEATURE: HONEY CHICKEN (Hero Card) --- */}
      <section id="honey-spotlight" className="py-24 relative bg-radial from-rich-charcoal via-ink-black to-ink-black border-y border-imperial-gold/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="bg-rich-charcoal rounded-3xl border-2 border-imperial-gold p-8 sm:p-12 shadow-2xl relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Background texture watermark */}
            <div className="absolute -bottom-10 right-4 font-serif-cn text-[18vw] leading-none text-imperial-gold opacity-[0.02] pointer-events-none select-none">
              福
            </div>

            {/* Left Column: Food design image (5 Columns) */}
            <div className="lg:col-span-5 relative flex justify-center">
              
              {/* Steams */}
              <div className="absolute top-0 inset-x-0 bottom-20 pointer-events-none z-20 flex justify-center gap-4">
                <div className="steam-particle w-1.5 h-16 bg-gradient-to-t from-transparent via-[#C9A84C]/10 to-transparent blur-md rounded-full" style={{ animationDelay: '0.5s' }}></div>
                <div className="steam-particle w-2 h-20 bg-gradient-to-t from-transparent via-warm-cream/10 to-transparent blur-md rounded-full" style={{ animationDelay: '1.5s' }}></div>
              </div>

              {/* Gold glowing backplane */}
              <div className="absolute w-72 h-72 rounded-full bg-imperial-gold/10 blur-3xl pointer-events-none animate-pulse"></div>

              <div className="relative rounded-2xl border-4 border-imperial-gold/60 shadow-2xl overflow-hidden max-w-[340px] aspect-[4/5] transform hover:scale-[1.03] duration-500">
                <img 
                  src="https://images.unsplash.com/photo-1623961990059-28355ee8d2a7?auto=format&fit=crop&q=80&w=600" 
                  alt="Famous Sweet Honey Chicken Recipe" 
                  className="w-full h-full object-cover brightness-[0.85] contrast-[1.10]"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-black via-ink-black/20 to-transparent p-5 text-left z-15">
                  <span className="font-mono text-[9px] tracking-widest text-[#E5C36B] uppercase">DINE-IN · TAKEOUT</span>
                  <p className="font-serif-display font-bold text-sm text-warm-cream">Crispy Glaze perfection</p>
                </div>
              </div>

              {/* Floating review circle */}
              <div className="absolute bottom-6 -right-2 bg-jade-green text-warm-cream px-3 py-2.5 rounded-lg border border-imperial-gold/30 shadow-xl rotate-[5deg] z-20 hidden sm:block text-xs font-mono">
                <p className="font-bold text-[10px] text-imperial-gold uppercase">CRITIC RECOMMENDATION</p>
                <div className="flex gap-0.5 text-imperial-gold my-1 justify-center">
                  <Star className="w-3 h-3 fill-imperial-gold text-imperial-gold" />
                  <Star className="w-3 h-3 fill-imperial-gold text-imperial-gold" />
                  <Star className="w-3 h-3 fill-imperial-gold text-imperial-gold" />
                  <Star className="w-3 h-3 fill-imperial-gold text-imperial-gold" />
                  <Star className="w-3 h-3 fill-imperial-gold text-imperial-gold" />
                </div>
                <p className="font-semibold text-center mt-0.5">"Hudson's Best Sweet Glory"</p>
              </div>

            </div>

            {/* Right Column: Descriptions & Direct Add option (7 Columns) */}
            <div className="lg:col-span-7 text-left space-y-6">
              
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-imperial-gold text-ink-black font-mono text-[10px] font-bold tracking-widest rounded-md uppercase">
                    OUR SIGNATURE HERO DISH
                  </span>
                  <span className="font-mono text-xs text-antique-ivory">★ ITEM #1</span>
                </div>
                <h3 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-warm-cream">
                  The Green Tea Honey Chicken
                </h3>
                <div className="flex items-center gap-1.5 text-imperial-gold">
                  <Star className="w-4 h-4 fill-imperial-gold" />
                  <Star className="w-4 h-4 fill-imperial-gold" />
                  <Star className="w-4 h-4 fill-imperial-gold" />
                  <Star className="w-4 h-4 fill-imperial-gold" />
                  <Star className="w-4 h-4 fill-imperial-gold" />
                  <span className="text-xs font-mono text-antique-ivory ml-2">(★★★★★ 2,400+ Local Reviews)</span>
                </div>
              </div>

              <div className="space-y-4 text-sm sm:text-base text-antique-ivory leading-relaxed">
                <p>
                  It's the recipe that defined our legacy. We use <strong className="text-warm-cream">100% select cage-free chicken breast tenderloins</strong>, double-battered in a light tempura coating to guarantee an extraordinary golden crisp that holds up perfectly under takeout steam.
                </p>
                <p>
                  Every individual piece is wok-tossed in our simmering, thick, and highly classified <strong className="text-warm-cream">sweet Florida golden honey reduction</strong>. Beautifully sweet, rich, and completely addictive.
                </p>
              </div>

              {/* Live pricing segment with indicators */}
              <div className="p-4 bg-ink-black rounded-xl border border-imperial-gold/20 max-w-md grid grid-cols-2 gap-4 items-center">
                <div>
                  <p className="text-xs font-mono text-antique-ivory">ORDER SPECIAL LARGE</p>
                  <p className="text-2xl font-mono text-imperial-gold font-bold mt-0.5">$13.99</p>
                  <span className="text-[10px] text-antique-ivory/50">Wok toss included</span>
                </div>
                <div>
                  <p className="text-xs font-mono text-antique-ivory">OR LUNCH PORTION (11-3PM)</p>
                  <p className="text-sm font-mono text-warm-cream font-bold mt-1">$6.29</p>
                  <span className="text-[10px] text-antique-ivory/50">Codes: L12 special</span>
                </div>
              </div>

              {/* Direct Wok Sizzle button */}
              <div className="pt-2">
                <button
                  onClick={() => {
                    const honeyChickenItem = MENU_ITEMS.find(item => item.id === 'spec-1')!;
                    addToCart(honeyChickenItem, {
                      riceType: 'fried',
                      extraCrispy: true,
                      sauceSide: false,
                      specialInstructions: 'Chef Pick Signature Plate!'
                    });
                  }}
                  className="px-8 py-4 bg-[#2D6A4F] hover:bg-[#1E4D36] text-white font-bold text-sm tracking-uppercase rounded-xl shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 flex items-center gap-2 cursor-pointer"
                >
                  <Utensils className="w-5 h-5 text-white" />
                  <span>ADD SIGNATURE HONEY CHICKEN TO WOK</span>
                </button>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* --- SECTION 5: HOW TO ORDER STEP-FLOW (Three steps) --- */}
      <section id="how-to-order-steps" className="py-24 relative bg-rich-charcoal whitespace-normal select-text">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Section heading */}
          <div className="text-center max-w-2xl mx-auto space-y-4 mb-20">
            <span className="font-mono text-xs text-imperial-gold tracking-widest uppercase">EASY LOCAL SERVICE</span>
            <h2 className="font-serif-display text-4xl font-bold tracking-tight text-warm-cream">
              How To Order Fresh Chinese Food
            </h2>
            <p className="text-antique-ivory text-sm">
              We offer several lightning-fast fulfillment channels styled for convenience. Follow our effortless three-step flow to savor the dynasty.
            </p>
            <div className="w-16 h-0.5 bg-imperial-gold mx-auto"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            
            {/* Step 1 */}
            <div className="bg-ink-black/60 rounded-xl border border-imperial-gold/10 hover:border-imperial-gold/40 p-8 shadow-xl relative group flex flex-col items-center text-center space-y-4 transition duration-350">
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-imperial-gold text-ink-black font-mono font-bold flex items-center justify-center text-sm shadow-md">
                1
              </span>
              <div className="w-16 h-16 rounded-full bg-imperial-gold/10 flex items-center justify-center border border-imperial-gold/30 text-2xl text-imperial-gold animate-bob">
                📱
              </div>
              <h3 className="font-serif-display text-lg font-bold text-warm-cream">Call or Order Online</h3>
              <p className="text-xs text-antique-ivory leading-relaxed">
                Build your perfect combination wok directly on our online system, or call our Florida hotline at <strong className="text-imperial-gold">(727) 861-1885</strong> to speak to our friendly front desk!
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-ink-black/60 rounded-xl border border-imperial-gold/10 hover:border-imperial-gold/40 p-8 shadow-xl relative group flex flex-col items-center text-center space-y-4 transition duration-350">
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-imperial-gold text-ink-black font-mono font-bold flex items-center justify-center text-sm shadow-md">
                2
              </span>
              <div className="w-16 h-16 rounded-full bg-imperial-gold/10 flex items-center justify-center border border-imperial-gold/30 text-2xl text-imperial-gold animate-bob" style={{ animationDelay: '1.2s' }}>
                🚗
              </div>
              <h3 className="font-serif-display text-lg font-bold text-warm-cream">Drive-Thru or Pickup</h3>
              <p className="text-xs text-antique-ivory leading-relaxed">
                Visit our physical store in Port Richey. Drive through our convenient express lane or run inside to collect your hot order. Most orders are hot-sealed and ready in <strong className="text-imperial-gold">15-20 minutes</strong>!
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-ink-black/60 rounded-xl border border-imperial-gold/10 hover:border-imperial-gold/40 p-8 shadow-xl relative group flex flex-col items-center text-center space-y-4 transition duration-350">
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-imperial-gold text-ink-black font-mono font-bold flex items-center justify-center text-sm shadow-md">
                3
              </span>
              <div className="w-16 h-16 rounded-full bg-imperial-gold/10 flex items-center justify-center border border-imperial-gold/30 text-2xl text-imperial-gold animate-bob" style={{ animationDelay: '2.4s' }}>
                🍱
              </div>
              <h3 className="font-serif-display text-lg font-bold text-warm-cream">Enjoy Fresh Hot Wok!</h3>
              <p className="text-xs text-antique-ivory leading-relaxed">
                Unseal your secure thermal boxes to release authentic aromas. Gather the family and indulge in Florida's most seasoned and generous portions!
              </p>
            </div>

          </div>

          {/* Quick numbers widget */}
          <div className="mt-12 text-center">
            <span className="px-4 py-2 bg-ink-black border border-imperial-gold/20 text-[11px] font-mono tracking-wider rounded-lg text-antique-ivory">
              ⚡ PASCO DRIVERS COURIER: Grubhub, UberEats, and DoorDash supported!
            </span>
          </div>

        </div>
      </section>

      {/* --- SECTION 6: LOCATION & SATELITE MAP (Split layout) --- */}
      <section id="location-hours" className="py-24 relative select-text border-y border-imperial-gold/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            {/* Left Column: Google Maps Embed (Dark theme container) */}
            <div className="space-y-6">
              <div className="space-y-2 text-left">
                <span className="font-mono text-xs text-imperial-gold tracking-widest uppercase">CONVENIENT HIGHWAY ACCESS</span>
                <h3 className="font-serif-display text-2xl sm:text-4xl font-bold text-warm-cream">
                  Visit us in Port Richey, FL
                </h3>
                <p className="text-xs text-antique-ivory">
                  Situated right on highway US-19 North, neighboring Hudson and Pasco County lines. Perfect for picking up lunch specials or drive-thru dinner!
                </p>
              </div>

              {/* Dynamic Interactive map container simulating custom charcoal satellite layout */}
              <div className="relative w-full aspect-video rounded-2xl border-2 border-imperial-gold/40 shadow-2xl bg-rich-charcoal overflow-hidden group">
                {/* Embed genuine Google Maps locator for extreme precision */}
                <iframe
                  title="Green Tea Chinese Location Map"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m13!1d3513.7845347262295!2d-82.72373738472535!3d28.291244882555776!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x88c297cce0efc9bb%3A0x8613fc0c5f21258b!2s11832%20U.S.%2019%2C%20Port%20Richey%2C%20FL%2034668!5e0!3m2!1sen!2sus!4v1689000000000!5m2!1sen!2sus"
                  width="100%"
                  height="100%"
                  style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg) contrast(1.1) brightness(0.95)' }}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="grayscale hover:grayscale-0 transition-all duration-750 ease-in-out"
                ></iframe>

                {/* Dark Floating navigation card details */}
                <div className="absolute bottom-4 left-4 right-4 bg-ink-black/95 backdrop-blur-md rounded-xl border border-imperial-gold p-4 shadow-2xl z-10 text-left">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex gap-2 items-start">
                      <span className="p-1 rounded bg-[#2D6A4F] text-white text-xs">🚗</span>
                      <div>
                        <p className="text-xs font-mono font-bold uppercase tracking-wider text-imperial-gold leading-none">EXPRESS PICKUP ENTRY</p>
                        <p className="text-xs text-warm-cream mt-1 font-serif-display font-semibold">11832 US-19 N, Port Richey, FL 34668</p>
                      </div>
                    </div>
                    <a 
                      href="https://maps.google.com/?q=11832+US-19+Port+Richey+FL+34668"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 bg-imperial-gold hover:bg-[#E5C36B] text-ink-black transition rounded-md flex items-center justify-center shrink-0"
                      title="Open in Google Maps"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Click-to-Action Drive Link */}
              <div className="flex gap-3 justify-start">
                <a 
                  href="tel:7278611885" 
                  className="px-5 py-2.5 bg-rich-charcoal hover:bg-neutral-800 text-xs font-mono border border-imperial-gold/20 hover:border-imperial-gold text-imperial-gold rounded-lg transition flex items-center gap-2"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call to order: (727) 861-1885</span>
                </a>
              </div>
            </div>

            {/* Right Column: Detailed Authentic Hours grid */}
            <div className="bg-rich-charcoal rounded-2xl border border-imperial-gold/20 p-8 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-imperial-gold" />
                  <h4 className="font-serif-display text-xl font-bold tracking-tight">Store Operational Hours</h4>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-ink-black border border-imperial-gold/20 rounded-full text-xs font-mono">
                  <span className={`w-2 h-2 rounded-full ${isOpenState.isOpen ? 'bg-jade-green animate-pulse' : 'bg-crimson-red'}`}></span>
                  <span className={isOpenState.isOpen ? 'text-jade-green' : 'text-crimson-red'}>
                    {isOpenState.isOpen ? 'OPEN NOW' : 'CLOSED PRE-ORDERS'}
                  </span>
                </div>
              </div>

              {/* Weekly hours table with live row highlighting */}
              <div className="space-y-3.5 font-mono text-sm border-t border-imperial-gold/15 pt-4">
                
                {/* Monday */}
                <div className="flex justify-between items-center py-1">
                  <span className="text-antique-ivory">MON — THU</span>
                  <span className="text-warm-cream font-bold">10:30 AM — 10:30 PM</span>
                </div>
                <hr className="border-imperial-gold/5" />

                {/* Friday */}
                <div className="flex justify-between items-center py-1 bg-imperial-gold/5 px-2 rounded border-l-2 border-imperial-gold">
                  <div className="flex items-center gap-1.5">
                    <span className="text-imperial-gold font-bold">FRIDAY</span>
                    <span className="text-[9px] uppercase bg-crimson-red text-white px-1 py-0.5 rounded">LATE WOKS</span>
                  </div>
                  <span className="text-imperial-gold font-bold">10:30 AM — 11:30 PM</span>
                </div>
                <hr className="border-imperial-gold/5" />

                {/* Saturday */}
                <div className="flex justify-between items-center py-1 bg-imperial-gold/5 px-2 rounded border-l-2 border-imperial-gold">
                  <span className="text-imperial-gold font-bold">SATURDAY</span>
                  <span className="text-imperial-gold font-bold">10:30 AM — 11:30 PM</span>
                </div>
                <hr className="border-imperial-gold/5" />

                {/* Sunday */}
                <div className="flex justify-between items-center py-1">
                  <div className="flex items-center gap-1">
                    <span className="text-antique-ivory">SUNDAY</span>
                    <span className="text-[9px] uppercase bg-[#2D6A4F] text-white px-1 py-0.5 rounded">FAMILY MEAL</span>
                  </div>
                  <span className="text-warm-cream font-bold">11:00 AM — 10:30 PM</span>
                </div>

              </div>

              {/* Crucial info banner */}
              <div className="p-4 bg-ink-black rounded-xl border border-imperial-gold/10 flex gap-3 text-xs leading-relaxed text-antique-ivory text-left mt-6">
                <Info className="w-4 h-4 text-imperial-gold shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-warm-cream uppercase text-[10px] tracking-wider leading-none mb-1">Dine-in, Takeout, Drive-Thru</p>
                  <span>Our drive-thru lane remains open till standard close times. Perfect for rainy Florida nights when you don't wish to leave the dry comfort of your cabin!</span>
                </div>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* --- SECTION 7: REVIEWS MARQUEE LOOP (Horizontal infinite scroll) --- */}
      <section className="py-14 bg-ink-black overflow-hidden relative border-b border-imperial-gold/15 select-text">
        <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-ink-black to-transparent z-10 pointer-events-none"></div>
        <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-ink-black to-transparent z-10 pointer-events-none"></div>

        <div className="animate-marquee py-2 flex gap-8 items-center shrink-0">
          {[
            { quote: "★ Best Chinese in Hudson & Port Richey — hands down! Generous sizing.", author: "Brenda G. (Yelp)" },
            { quote: "★ Honey Chicken is unlike anything else in Florida. Outrageously delicious, super crispy sauce on side Option too!", author: "David T. (Google)" },
            { quote: "★ We take out twice a week. Huge portions, incredible value, friendly staff.", author: "Sarah M. (Facebook)" },
            { quote: "★ Crab Rangoons are flipping amazing. Pure sweet cream cheese heaven.", author: "Kyle A. (Grubhub)" },
            { quote: "★ Sells authentic Singapore noodles with rich yellow curry. Simply amazing wok master.", author: "Chen W. (Local Gastronome)" },
            { quote: "★ A local Florida treasure. Fast Drive Thru and exceptional prices.", author: "Melissa K. (Google)" },
            // Duplicate for smooth seamless loop
            { quote: "★ Best Chinese in Hudson & Port Richey — hands down! Generous sizing.", author: "Brenda G. (Yelp)" },
            { quote: "★ Honey Chicken is unlike anything else in Florida. Outrageously delicious, super crispy sauce on side Option too!", author: "David T. (Google)" },
            { quote: "★ We take out twice a week. Huge portions, incredible value, friendly staff.", author: "Sarah M. (Facebook)" },
            { quote: "★ Crab Rangoons are flipping amazing. Pure sweet cream cheese heaven.", author: "Kyle A. (Grubhub)" },
            { quote: "★ Sells authentic Singapore noodles with rich yellow curry. Simply amazing wok master.", author: "Chen W. (Local Gastronome)" },
            { quote: "★ A local Florida treasure. Fast Drive Thru and exceptional prices.", author: "Melissa K. (Google)" },
          ].map((item, idx) => (
            <div 
              key={idx} 
              className="px-6 py-4 rounded-xl bg-rich-charcoal border border-imperial-gold/15 max-w-sm flex items-center gap-4 shrink-0 transition hover:border-imperial-gold/50 cursor-default"
            >
              <div className="text-xl shrink-0">🥢</div>
              <div className="text-left">
                <p className="text-xs text-warm-cream font-serif-display font-medium leading-relaxed italic">"{item.quote}"</p>
                <div className="flex items-center gap-1 mt-1 text-[9px] font-mono uppercase tracking-wider text-antique-ivory">
                  <span>{item.author}</span>
                  <span className="text-imperial-gold text-base">●</span>
                  <span className="text-[#2D6A4F]">VERIFIED COOK</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- SECTION 8: PREMIUM FOOTER --- */}
      <footer className="bg-[#13110E] py-16 relative overflow-hidden select-text border-t border-white/5">
        
        {/* Decorative Crimson Seal in background */}
        <div className="absolute bottom-12 right-20 opacity-20 pointer-events-none select-none">
           <div className="w-20 h-20 border border-crimson-red flex items-center justify-center p-2">
              <div className="w-full h-full border border-crimson-red/50 flex items-center justify-center font-serif text-crimson-red text-xs font-bold leading-none text-center">
                 GREEN<br/>TEA
              </div>
           </div>
        </div>

        {/* Subtle geometric lattice row at bottom */}
        <div className="absolute top-0 inset-x-0 h-1 bg-[repeating-linear-gradient(45deg,#C9A84C_0,#C9A84C_2px,transparent_0,transparent_10px)] opacity-20"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-12 text-left relative z-10">
          
          {/* Logo block */}
          <div className="md:col-span-1 space-y-4">
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-antique-ivory mb-2">Our Brand</h4>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-jade-green flex items-center justify-center rounded-sm rotate-45">
                <span className="text-imperial-gold font-serif-display text-sm -rotate-44 font-bold select-none">緑</span>
              </div>
              <span className="font-serif-display text-xl font-bold tracking-tight text-warm-cream">Green Tea</span>
            </div>
            <p className="text-xs text-antique-ivory leading-relaxed">
              Serving Port Richey and HUDSON communities with master-level wok cuisine. Authentic family-operated cooking.
            </p>
            <div className="flex gap-3 text-xs font-mono">
              <span className="text-imperial-gold cursor-pointer hover:text-white" title="Yelp profile">Yelp</span>
              <span className="text-antique-ivory">·</span>
              <span className="text-imperial-gold cursor-pointer hover:text-white" title="Facebook page">FaceBook</span>
              <span className="text-antique-ivory">·</span>
              <span className="text-imperial-gold cursor-pointer hover:text-white" title="Instagram stream">Instagram</span>
            </div>
          </div>

          {/* Quick links catalog */}
          <div className="md:col-span-1 space-y-4 font-mono text-xs">
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-antique-ivory mb-2">Order portfolio</h4>
            <ul className="space-y-2">
              <li><button onClick={() => scrollSection('interactive-menu')} className="text-antique-ivory hover:text-warm-cream text-left cursor-pointer">Explore Specialties</button></li>
              <li><button onClick={() => { setActiveCategory('APPETIZERS'); scrollSection('interactive-menu'); }} className="text-antique-ivory hover:text-warm-cream text-left cursor-pointer">Appetizers & Starters</button></li>
              <li><button onClick={() => { setActiveCategory('LUNCH'); scrollSection('interactive-menu'); }} className="text-antique-ivory hover:text-warm-cream text-left cursor-pointer font-bold text-imperial-gold">6.29 Lunch Deals</button></li>
              <li><button onClick={() => { setActiveCategory('RICE_NOODLES'); scrollSection('interactive-menu'); }} className="text-antique-ivory hover:text-warm-cream text-left cursor-pointer">Wok Fried Rice & Mei Fun</button></li>
            </ul>
          </div>

          {/* Location & Telephone quick reminder with Glowing Indicator */}
          <div className="md:col-span-1 space-y-4">
            <div>
              <h4 className="text-[10px] uppercase tracking-[0.2em] text-antique-ivory mb-2">Contact Us</h4>
              <p className="text-lg font-serif-display italic text-imperial-gold font-bold leading-none">(727) 861-1885</p>
              <p className="text-xs text-antique-ivory mt-1">11832 US-19 N, Port Richey, FL</p>
            </div>
            
            <div className="pt-2">
              <h4 className="text-[10px] uppercase tracking-[0.2em] text-antique-ivory mb-2">Today's Hours</h4>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-jade-green shadow-[0_0_8px_#2D6A4F] animate-pulse"></div>
                <p className="text-sm font-mono font-bold">10:30 AM — 10:30 PM</p>
              </div>
              <p className="text-[10px] text-antique-ivory uppercase mt-1">Open Daily for Takeout & Dining</p>
            </div>
          </div>

          {/* Lunch specials & Back-to-top circular design button */}
          <div className="md:col-span-1 flex flex-col justify-between items-start md:items-end space-y-4">
            <div className="text-left md:text-right">
              <p className="text-[10px] uppercase tracking-widest text-antique-ivory mb-2">Lunch Special</p>
              <p className="text-3xl font-serif-display italic font-bold text-imperial-gold leading-none">$6.29</p>
              <span className="text-[10px] text-antique-ivory/50 block mt-1.5 font-mono">11:00 AM — 3:00 PM Daily</span>
            </div>
            
            {/* Circular luxury scroll identifier from design */}
            <div 
              onClick={() => scrollSection('hero-viewport')}
              className="w-16 h-16 rounded-full border border-imperial-gold flex items-center justify-center cursor-pointer hover:bg-imperial-gold transition-all group shrink-0"
              title="Scroll back to top"
            >
              <svg className="w-6 h-6 text-imperial-gold group-hover:text-ink-black transform rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
              </svg>
            </div>
          </div>

        </div>

        {/* Outer subtle gold lattice signature */}
        <div className="max-w-7xl mx-auto px-4 mt-12 pt-8 border-t border-imperial-gold/10 text-center text-[10px] font-mono text-antique-ivory/40 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>LATITUDE: 28.2912° N | LONGITUDE: 82.7237° W | ALTITUDE: 12 FT</span>
          <span>WEBSITE REDESIGN & ORDER FLUIDITY ENGINE BY TEAM</span>
        </div>
      </footer>


      {/* --- FLOATING SHOPPING CART DRAWER (Interactive Wok) --- */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden" aria-labelledby="slide-over-title" role="dialog" aria-modal="true">
          <div className="absolute inset-0 overflow-hidden">
            {/* Overlay backdrop */}
            <div onClick={() => setIsCartOpen(false)} className="absolute inset-0 bg-ink-black/85 backdrop-blur-sm transition-opacity" aria-hidden="true"></div>

            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <div className="pointer-events-auto w-screen max-w-md">
                
                {/* Drawer Body holding white receipt-like styles */}
                <div className="flex h-full flex-col bg-rich-charcoal border-l border-imperial-gold text-warm-cream shadow-2xl relative select-text">
                  
                  {/* Drawer Header */}
                  <div className="px-4 py-5 bg-ink-black border-b border-imperial-gold/20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="p-1 px-2.5 bg-imperial-gold text-ink-black font-mono text-sm font-bold rounded">WOK</span>
                      <h2 className="text-lg font-serif-display font-bold" id="slide-over-title">Your Order List</h2>
                    </div>
                    <button 
                      onClick={() => setIsCartOpen(false)}
                      className="p-1 text-antique-ivory hover:text-warm-cream rounded-full bg-rich-charcoal hover:bg-rich-charcoal/50 border border-antique-ivory/20"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Drawer Main scroll area */}
                  <div className="flex-1 overflow-y-auto px-4 py-6 custom-scrollbar space-y-4">
                    {cart.length === 0 ? (
                      <div className="text-center py-20 space-y-4">
                        <div className="w-16 h-16 rounded-full bg-imperial-gold/5 border border-imperial-gold/20 flex items-center justify-center text-4xl mx-auto text-imperial-gold animate-bounce">
                          🥟
                        </div>
                        <p className="font-serif-display text-lg font-bold text-warm-cream">Your wok is cold.</p>
                        <p className="text-xs text-antique-ivory max-w-xs mx-auto">
                          Choose items from our interactive cards below to hear the digital kitchen sizzle!
                        </p>
                        <button 
                          onClick={() => setIsCartOpen(false)}
                          className="px-6 py-2 bg-imperial-gold text-ink-black font-mono text-xs font-semibold rounded-lg hover:bg-white transition cursor-pointer"
                        >
                          EXPLORE MENU
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs font-mono text-antique-ivory border-b border-imperial-gold/10 pb-2">
                          <span>ITEM DECORATION</span>
                          <span>TOTAL VALUE</span>
                        </div>

                        {cart.map((item, idx) => (
                          <div 
                            key={idx} 
                            className="bg-ink-black/60 p-4 rounded-xl border border-imperial-gold/10 relative space-y-3"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <h4 className="font-serif-display font-bold text-warm-cream text-sm leading-tight">
                                  {item.menuItem.name}
                                </h4>
                                <span className="font-mono text-xs text-imperial-gold block mt-0.5">
                                  ${item.menuItem.price.toFixed(2)} each
                                </span>
                              </div>
                              <span className="font-mono text-sm text-warm-cream font-bold">
                                ${(item.menuItem.price * item.quantity).toFixed(2)}
                              </span>
                            </div>

                            {/* Item customized Choice lists */}
                            <div className="bg-rich-charcoal/50 p-2 rounded border border-antique-ivory/5 text-[11px] font-mono text-antique-ivory space-y-1">
                              <p>🌾 Side: <strong className="text-white uppercase">{item.options.riceType === 'fried' ? 'Pork Fried Rice' : item.options.riceType === 'white' ? 'White Rice' : 'None'}</strong></p>
                              {item.options.extraCrispy && <p>⚡ Prep: <strong className="text-white uppercase">EXTRA CRISPY BREADING</strong></p>}
                              {item.options.sauceSide && <p>🍯 Glaze: <strong className="text-white uppercase">SAUCE ON SIDE</strong></p>}
                              {item.options.specialInstructions && (
                                <p className="italic text-imperial-gold block pt-0.5">💬 "{item.options.specialInstructions}"</p>
                              )}
                            </div>

                            {/* Quantity buttons */}
                            <div className="flex items-center justify-between pt-1">
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={() => updateQuantity(idx, -1)}
                                  className="w-7 h-7 bg-rich-charcoal border border-antique-ivory/25 text-antique-ivory hover:text-warm-cream hover:border-imperial-gold rounded flex items-center justify-center transition"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-8 text-center text-xs font-mono font-bold text-warm-cream">
                                  {item.quantity}
                                </span>
                                <button 
                                  onClick={() => updateQuantity(idx, 1)}
                                  className="w-7 h-7 bg-rich-charcoal border border-antique-ivory/25 text-antique-ivory hover:text-warm-cream hover:border-imperial-gold rounded flex items-center justify-center transition"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <button 
                                onClick={() => updateQuantity(idx, -item.quantity)}
                                className="p-1 px-2.5 bg-crimson-red/10 text-crimson-red hover:bg-crimson-red hover:text-white rounded text-xs font-mono transition flex items-center gap-1"
                                title="Delete item"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>REMOVE</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>

                  {/* Drawer Footer calculations */}
                  {cart.length > 0 && (
                    <div className="bg-ink-black p-4 border-t-2 border-imperial-gold/30 space-y-4">
                      
                      {/* Ticket calculations block */}
                      <div className="space-y-2 font-mono text-xs border-b border-imperial-gold/10 pb-4">
                        <div className="flex justify-between text-antique-ivory">
                          <span>Wok Subtotal:</span>
                          <span className="text-warm-cream">${cartSubtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-antique-ivory">
                          <span>Pasco FL Sales Tax (7.0%):</span>
                          <span className="text-warm-cream">${floridaSalesTaxVal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm text-imperial-gold font-bold">
                          <span>Grand Total Due:</span>
                          <span>${cartGrandTotal.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Checkout Mode choices */}
                      {checkoutStep === 'none' && (
                        <form onSubmit={handleProceedCheckout} className="space-y-4 text-left">
                          <div>
                            <span className="text-[10px] font-mono text-imperial-gold uppercase tracking-wider block mb-1">FULFILLMENT METHOD</span>
                            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                              <label className={`p-2.5 rounded border text-center cursor-pointer block transition ${
                                checkoutMode === 'pickup' 
                                  ? 'bg-[#2D6A4F] text-white border-transparent font-bold' 
                                  : 'bg-rich-charcoal text-antique-ivory border-antique-ivory/10'
                              }`}>
                                <input 
                                  type="radio" 
                                  name="mode" 
                                  value="pickup" 
                                  checked={checkoutMode === 'pickup'} 
                                  onChange={() => setCheckoutMode('pickup')} 
                                  className="sr-only" 
                                />
                                <span>🛍️ PICKUP INSIDE</span>
                              </label>

                              <label className={`p-2.5 rounded border text-center cursor-pointer block transition ${
                                checkoutMode === 'drive_thru' 
                                  ? 'bg-[#2D6A4F] text-white border-transparent font-bold' 
                                  : 'bg-rich-charcoal text-antique-ivory border-antique-ivory/10'
                              }`}>
                                <input 
                                  type="radio" 
                                  name="mode" 
                                  value="drive_thru" 
                                  checked={checkoutMode === 'drive_thru'} 
                                  onChange={() => setCheckoutMode('drive_thru')} 
                                  className="sr-only" 
                                />
                                <span>🚗 DRIVE-THRU</span>
                              </label>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <span className="text-[10px] font-mono text-imperial-gold uppercase tracking-wider block mb-1 font-bold">RECIPIENT CONTACT DETS</span>
                            
                            <input 
                              type="text" 
                              required 
                              placeholder="Your full name" 
                              value={checkoutName}
                              onChange={(e) => setCheckoutName(e.target.value)}
                              className="w-full bg-rich-charcoal border border-antique-ivory/25 rounded-md px-3 py-2 text-xs font-sans text-warm-cream focus:outline-none focus:ring-1 focus:ring-imperial-gold focus:border-imperial-gold"
                            />
                            
                            <input 
                              type="tel" 
                              required 
                              placeholder="Telephone number (e.g. 727-555-0199)" 
                              value={checkoutPhone}
                              onChange={(e) => setCheckoutPhone(e.target.value)}
                              className="w-full bg-rich-charcoal border border-antique-ivory/25 rounded-md px-3 py-2 text-xs font-sans text-warm-cream focus:outline-none focus:ring-1 focus:ring-imperial-gold focus:border-imperial-gold"
                            />
                          </div>

                          <button 
                            type="submit"
                            className="w-full py-4 bg-imperial-gold hover:bg-imperial-gold-hover text-ink-black font-mono font-bold text-xs uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
                          >
                            <span>FIRE UP THE KITCHEN WOK</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </form>
                      )}

                      {/* Processing Simulator */}
                      {checkoutStep === 'processing' && (
                        <div className="text-center py-8 space-y-4">
                          <div className="w-12 h-12 border-4 border-imperial-gold border-t-transparent rounded-full animate-spin mx-auto"></div>
                          <p className="font-mono text-xs text-imperial-gold animate-pulse uppercase">TRANSMITTING SECURE ORDER TO THE KITCHEN...</p>
                          <p className="text-[10px] text-antique-ivory">Generating authentic Port Richey tear-slip receipt...</p>
                        </div>
                      )}

                      {/* Receipt Printout Ticket */}
                      {checkoutStep === 'receipt' && (
                        <div className="bg-white text-ink-black p-5 rounded-lg font-mono text-xs text-left relative overflow-hidden shadow-2xl border-2 border-dashed border-neutral-400">
                          
                          {/* Top vintage-like stamps */}
                          <div className="text-center border-b border-dashed border-neutral-300 pb-4 space-y-1 relative">
                            <h4 className="font-bold text-center text-base tracking-wider uppercase font-serif-display">GREEN TEA RESTAURANT</h4>
                            <p className="text-[10px]">11832 US-19 N, PORT RICHEY, FL</p>
                            <p className="text-[9px]">TEL: (727) 861-1885</p>
                            <span className="absolute top-0 right-0 border border-crimson-red text-crimson-red text-[8px] px-1 rounded uppercase font-bold transform rotate-12">
                              PAID SECURE
                            </span>
                          </div>

                          {/* Details */}
                          <div className="space-y-2 py-4 border-b border-dashed border-neutral-300 text-[11px]">
                            <p><strong>RECIPIENT:</strong> {checkoutName.toUpperCase()}</p>
                            <p><strong>TELEPHONE:</strong> {checkoutPhone}</p>
                            <p><strong>FULFILLMENT:</strong> {checkoutMode === 'pickup' ? 'WALK-IN PICKUP' : 'DRIVE-THRU SLIP'}</p>
                            <p><strong>TICKET ID:</strong> <span className="text-red-600 font-extrabold">{checkoutReceiptNumber}</span></p>
                            <p><strong>READY TIME:</strong> Approx 15 mins (Estimated {new Date(Date.now() + 15 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})</p>
                          </div>

                          {/* List */}
                          <div className="py-4 border-b border-dashed border-neutral-300 space-y-1.5 text-[10px]">
                            {cart.map((item, idx) => (
                              <div key={idx} className="flex justify-between items-start">
                                <span>{item.quantity}x {item.menuItem.name} {item.options.riceType === 'fried' ? '(PFR)' : '(WR)'}</span>
                                <span className="font-semibold">${(item.menuItem.price * item.quantity).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>

                          {/* Calculations */}
                          <div className="py-4 text-[11px] space-y-1 text-right">
                            <p>SUBTOTAL: ${cartSubtotal.toFixed(2)}</p>
                            <p>7% SALES TAX: ${floridaSalesTaxVal.toFixed(2)}</p>
                            <p className="font-bold text-xs">GRAND TOTAL: ${cartGrandTotal.toFixed(2)}</p>
                          </div>

                          {/* Tear off bar code mock */}
                          <div className="pt-4 border-t border-dashed border-neutral-300 text-center space-y-2">
                            <span className="font-serif-cn text-xl text-neutral-400 select-none tracking-widest font-extralight block">
                              ||||||| | || |||| | |||| || || |
                            </span>
                            <p className="text-[9px] uppercase text-neutral-500 font-semibold italic">Present this digital barcode at drive-thru window!</p>
                            
                            <button 
                              onClick={handleClearOrder}
                              className="w-full mt-2 py-2 bg-neutral-900 text-white font-mono text-[10px] font-bold rounded uppercase tracking-wider hover:bg-neutral-800 transition cursor-pointer"
                            >
                              CLEAR BASKET & START NEW
                            </button>
                          </div>

                        </div>
                      )}

                    </div>
                  )}

                </div>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* --- INLINE OPTIONAL CUSTOMIZATION MODAL FOR WOK PLACING --- */}
      {selectedMenuItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="flex min-h-screen items-center justify-center p-4 text-center sm:p-0">
            {/* Backdrop */}
            <div onClick={() => setSelectedMenuItem(null)} className="fixed inset-0 bg-ink-black/85 backdrop-blur-sm transition-opacity"></div>

            {/* Modal Box */}
            <div className="relative transform overflow-hidden rounded-2xl bg-rich-charcoal text-warm-cream border border-imperial-gold px-4 pb-4 pt-5 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6 select-text">
              
              <button 
                onClick={() => setSelectedMenuItem(null)} 
                className="absolute right-4 top-4 p-1 text-antique-ivory hover:text-warm-cream bg-ink-black rounded-full border border-antique-ivory/15"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-5 text-left">
                
                {/* Modal Title and price snippet */}
                <div>
                  <span className="font-mono text-[10px] text-imperial-gold tracking-uppercase block uppercase">
                    WOK CUSTOMIZATION STUDIO
                  </span>
                  <div className="flex items-center justify-between gap-4 mt-1.5 border-b border-imperial-gold/10 pb-3">
                    <h3 className="font-serif-display text-xl sm:text-2xl font-bold">
                      {selectedMenuItem.name}
                    </h3>
                    <span className="font-mono text-base text-imperial-gold font-bold">
                      ${selectedMenuItem.price.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Sub dish Thumbnail */}
                <div className="w-full h-40 rounded-lg overflow-hidden relative shadow">
                  <img src={selectedMenuItem.image} alt={selectedMenuItem.name} className="w-full h-full object-cover brightness-[0.80]" referrerPolicy="no-referrer" />
                  <div className="absolute inset-x-0 bottom-0 bg-ink-black/80 px-3 py-1.5 text-xs text-antique-ivory">
                    {selectedMenuItem.description}
                  </div>
                </div>

                {/* Question 1: Rice options */}
                <div className="space-y-2">
                  <p className="text-xs font-mono font-semibold text-imperial-gold uppercase tracking-wider">🌾 CHOOSE SIDE RICE PORTION (FREE)</p>
                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    <button 
                      onClick={() => setPopupRice('fried')}
                      className={`p-2.5 rounded border transition ${
                        popupRice === 'fried' 
                          ? 'bg-[#2D6A4F] text-white border-transparent font-bold' 
                          : 'bg-ink-black text-antique-ivory border-antique-ivory/10 hover:border-imperial-gold/35'
                      }`}
                    >
                      PORK FRIED RICE
                    </button>
                    <button 
                      onClick={() => setPopupRice('white')}
                      className={`p-2.5 rounded border transition ${
                        popupRice === 'white' 
                          ? 'bg-[#2D6A4F] text-white border-transparent font-bold' 
                          : 'bg-ink-black text-antique-ivory border-antique-ivory/10 hover:border-imperial-gold/35'
                      }`}
                    >
                      WHITE RICE
                    </button>
                    <button 
                      onClick={() => setPopupRice('none')}
                      className={`p-2.5 rounded border transition ${
                        popupRice === 'none' 
                          ? 'bg-[#2D6A4F] text-white border-transparent font-bold' 
                          : 'bg-ink-black text-antique-ivory border-antique-ivory/10 hover:border-imperial-gold/35'
                      }`}
                    >
                      MINUS RICE
                    </button>
                  </div>
                </div>

                {/* Question 2: Prep level checkboxes */}
                <div className="space-y-3">
                  <p className="text-xs font-mono font-semibold text-imperial-gold uppercase tracking-wider">⚡ COOKING TEMPERATURES & PREPARATION</p>
                  
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 bg-ink-black/60 rounded-lg border border-antique-ivory/10 cursor-pointer hover:border-imperial-gold/30">
                      <input 
                        type="checkbox" 
                        checked={popupCrispy}
                        onChange={(e) => setPopupCrispy(e.target.checked)}
                        className="w-4 h-4 rounded text-jade-green focus:ring-jade-green bg-rich-charcoal accent-imperial-gold"
                      />
                      <div className="text-left text-xs text-antique-ivory font-mono">
                        <p className="font-bold text-warm-cream uppercase text-[10px]">EXTRA CRISPY BREADING</p>
                        <span>Highly recommended for Crispy chicken styles! Holds texture under takeout cover.</span>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 p-3 bg-ink-black/60 rounded-lg border border-antique-ivory/10 cursor-pointer hover:border-imperial-gold/30">
                      <input 
                        type="checkbox" 
                        checked={popupSauceSide}
                        onChange={(e) => setPopupSauceSide(e.target.checked)}
                        className="w-4 h-4 rounded text-jade-green focus:ring-jade-green bg-rich-charcoal accent-imperial-gold"
                      />
                      <div className="text-left text-xs text-antique-ivory font-mono">
                        <p className="font-bold text-warm-cream uppercase text-[10px]">GLAZE ON THE SIDE</p>
                        <span>Glazes served in separate thermal cups. Mix at home to experience unmatched crunch!</span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Instruction comment field */}
                <div className="space-y-1">
                  <p className="text-xs font-mono font-semibold text-[#A89070] uppercase">💬 SPECIAL CHEF INSTUCTONS (OPTIONAL)</p>
                  <input 
                    type="text" 
                    placeholder="e.g. Extra spicy, no onions, extra scallion straws..." 
                    value={popupInstruction}
                    onChange={(e) => setPopupInstruction(e.target.value)}
                    className="w-full bg-ink-black border border-antique-ivory/25 rounded-md px-3 py-2 text-xs font-sans text-warm-cream focus:outline-none focus:ring-1 focus:ring-imperial-gold"
                  />
                </div>

                {/* Final placement controls */}
                <div className="pt-4 flex gap-3">
                  <button
                    onClick={() => setSelectedMenuItem(null)}
                    className="w-1/3 py-3 bg-transparent hover:bg-neutral-800 text-xs font-mono font-semibold border border-antique-ivory/30 rounded-lg text-warm-cream transition cursor-pointer"
                  >
                    GO BACK
                  </button>
                  <button
                    onClick={() => addToCart(selectedMenuItem)}
                    className="w-2/3 py-3 bg-imperial-gold hover:bg-imperial-gold-hover text-ink-black font-mono font-bold text-xs uppercase tracking-wider rounded-lg transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>ADD CUSTOMIZED WOK DISH</span>
                  </button>
                </div>

              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
