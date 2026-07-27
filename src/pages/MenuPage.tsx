import React, { useState, useEffect, useRef, useMemo } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import * as Icons from "lucide-react";
import { restaurantStore } from "../data/store";
import { MenuItem, CartItem, Order, Customer, Feedback, Variant, Addon } from "../types";
import { CBlockLogo } from "../components/CBlockLogo";

const QUICK_PREFS = [
  "Extra Straw",
  "Less Sugar",
  "No Ice",
  "Extra Ice",
  "Separate Packing",
  "Oat Milk Preferred",
  "Decaf Beans",
  "Extra Hot"
];

const SERVICE_REQUESTS = [
  { type: "Call Waiter", icon: "BellRing", label: "Call Waiter" },
  { type: "Need Water", icon: "GlassWater", label: "Need Water" },
  { type: "Need Tissue", icon: "Smile", label: "Need Tissue" },
  { type: "Need Sugar / Syrup", icon: "Sparkles", label: "Need Sugar / Syrup" },
  { type: "Need Bill", icon: "Receipt", label: "Need Bill" },
  { type: "Need Table Cleaning", icon: "Sparkles", label: "Clean Table" }
];

function MenuItemImage({ item }: { item: MenuItem }) {
  const [imgError, setImgError] = useState(false);

  if (!item.image || imgError) {
    return (
      <div className="w-full h-full bg-[#1D3D59] flex items-center justify-center p-2 text-center">
        <CBlockLogo size={36} />
      </div>
    );
  }

  return (
    <img
      src={item.image}
      alt={item.name}
      onError={() => setImgError(true)}
      className="w-full h-full object-cover"
    />
  );
}

function MenuItemCard({
  item,
  isDarkMode,
  onOpen,
  onQuickAdd
}: {
  key?: React.Key;
  item: MenuItem;
  isDarkMode: boolean;
  onOpen: () => void;
  onQuickAdd: (e: React.MouseEvent) => void;
}) {
  return (
    <motion.div
      layout
      whileHover={{ y: -2 }}
      onClick={onOpen}
      className={`p-4 rounded-2xl border transition-all cursor-pointer flex gap-4 ${
        !item.isAvailable ? "opacity-60" : ""
      } ${
        isDarkMode
          ? "bg-stone-900 border-stone-800 hover:border-[#B83A24]/60"
          : "bg-white border-stone-200/90 hover:border-[#B83A24]/60 shadow-sm"
      }`}
    >
      <div className="relative w-28 h-28 rounded-xl overflow-hidden shrink-0 bg-stone-100">
        <MenuItemImage item={item} />
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-stone-950/70 flex items-center justify-center p-1 text-center">
            <span className="text-[9px] uppercase font-bold text-red-400 bg-red-950/80 px-1.5 py-0.5 rounded">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-start gap-1">
            <h4 className="font-serif font-bold text-base leading-snug">{item.name}</h4>
            <div className="text-right shrink-0">
              {item.offerPrice ? (
                <div>
                  <span className="font-bold text-[#B83A24] font-mono text-sm">₹{item.offerPrice}</span>
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 line-through block font-mono">₹{item.price}</span>
                </div>
              ) : (
                <span className="font-bold text-[#1D3D59] dark:text-stone-200 font-mono text-sm">₹{item.price}</span>
              )}
            </div>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2 mt-1 leading-snug">{item.description || "No description added."}</p>
          {item.ingredients && Array.isArray(item.ingredients) && item.ingredients.length > 0 && (
            <p className="text-[10px] text-stone-600 dark:text-stone-400 line-clamp-1 mt-1 italic">Ingredients: {item.ingredients.join(", ")}</p>
          )}
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {item.isBestSeller && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-[#B83A24]/10 text-[#B83A24]">
                Best Seller
              </span>
            )}
            {item.isChefSpecial && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                Chef Special
              </span>
            )}
            {item.isPopular && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400">
                New Arrival
              </span>
            )}
            {item.variants && item.variants.length > 0 && (
              <span className="text-[9px] font-semibold text-stone-600 dark:text-stone-400">
                {item.variants.length} Variants
              </span>
            )}
          </div>

          <button
            disabled={!item.isAvailable}
            onClick={onQuickAdd}
            className="px-3.5 py-1.5 rounded-xl bg-[#1D3D59] hover:bg-[#152e44] text-white font-bold text-xs disabled:opacity-50 cursor-pointer transition-all shadow-xs"
          >
            + Add
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function MenuPage() {
  const { tableNumber = "1" } = useParams<{ tableNumber: string }>();
  
  // Reactive Store Sync from Firestore
  const [menuItems, setMenuItems] = useState<MenuItem[]>(restaurantStore.getMenuItems());
  const [categories, setCategories] = useState(restaurantStore.getCategories());
  const [orders, setOrders] = useState<Order[]>(restaurantStore.getOrders());

  useEffect(() => {
    const unsubscribe = restaurantStore.subscribe(() => {
      setMenuItems(restaurantStore.getMenuItems());
      setCategories(restaurantStore.getCategories());
      setOrders(restaurantStore.getOrders());
    });
    return unsubscribe;
  }, []);

  // UI state variables
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [serviceMessage, setServiceMessage] = useState<string | null>(null);

  // Variant & Addon customization state
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [modalQuantity, setModalQuantity] = useState(1);

  // Cart & Checkout states
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  
  // Checkout form states
  const [customerName, setCustomerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [membersCount, setMembersCount] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [selectedQuickPrefs, setSelectedQuickPrefs] = useState<string[]>([]);
  const [returningCustomer, setReturningCustomer] = useState<Customer | null>(null);
  const [formErrors, setFormErrors] = useState<{ phone?: string; name?: string }>({});

  // Customer Session & Check-In state
  const [isVerifiedCustomer, setIsVerifiedCustomer] = useState(false);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const [orderToastMsg, setOrderToastMsg] = useState<string | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // Restore Customer Session
  useEffect(() => {
    try {
      const savedSession = localStorage.getItem(`cblock_customer_session_${tableNumber}`);
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed && parsed.name && parsed.phone) {
          setCustomerName(parsed.name || "");
          setPhoneNumber(parsed.phone || "");
          setMembersCount(parsed.membersCount || 1);
          setIsVerifiedCustomer(true);
          setIsCheckInModalOpen(false);
          const cust = restaurantStore.getCustomerByPhone(parsed.phone);
          if (cust) {
            setReturningCustomer(cust);
          }
        } else {
          setIsVerifiedCustomer(false);
          setIsCheckInModalOpen(true);
        }
      } else {
        setIsVerifiedCustomer(false);
        setIsCheckInModalOpen(true);
      }
    } catch (e) {
      console.error("Session load error:", e);
      setIsVerifiedCustomer(false);
      setIsCheckInModalOpen(true);
    }
  }, [tableNumber]);

  // Customer Check-In Handler (No OTP, instant access)
  const handleCustomerCheckIn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCheckInError(null);

    if (!customerName.trim() || customerName.trim().length < 2) {
      setCheckInError("Please enter your full name.");
      return;
    }

    const cleanPhone = phoneNumber.replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length !== 10) {
      setCheckInError("Please enter a valid 10-digit mobile number.");
      return;
    }

    const sessionObj = {
      name: customerName.trim(),
      phone: cleanPhone,
      tableNumber,
      membersCount,
      sessionStartTime: new Date().toISOString()
    };

    localStorage.setItem(`cblock_customer_session_${tableNumber}`, JSON.stringify(sessionObj));

    const existingCust = restaurantStore.getCustomerByPhone(cleanPhone);
    if (existingCust) {
      setReturningCustomer(existingCust);
    }

    restaurantStore.saveCustomerSession({
      phone: cleanPhone,
      name: customerName.trim(),
      isPhoneVerified: true,
      verifiedNumber: true,
      sessionStartTime: sessionObj.sessionStartTime
    });

    setIsVerifiedCustomer(true);
    setIsCheckInModalOpen(false);

    setOrderToastMsg(`Welcome Table 0${tableNumber}, ${customerName.trim()}!`);
    setTimeout(() => setOrderToastMsg(null), 4000);
  };

  // Active order and feedback state
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [ratings, setRatings] = useState({ food: 5, service: 5, cleanliness: 5, overall: 5 });
  const [feedbackComments, setFeedbackComments] = useState("");

  // Modal management helper to prevent stacking
  const closeAllMenuModals = () => {
    setSelectedItem(null);
    setIsCartOpen(false);
    setIsCheckoutOpen(false);
    setIsServiceModalOpen(false);
    setShowFeedbackModal(false);
    setIsCheckInModalOpen(false);
  };

  const openCartModal = () => {
    closeAllMenuModals();
    setIsCartOpen(true);
  };

  const openCheckoutModal = () => {
    closeAllMenuModals();
    setIsCheckoutOpen(true);
  };

  const openServiceModal = () => {
    closeAllMenuModals();
    setIsServiceModalOpen(true);
  };

  const openFeedbackModal = () => {
    closeAllMenuModals();
    setShowFeedbackModal(true);
  };

  const openItemModal = (item: MenuItem) => {
    closeAllMenuModals();
    setSelectedItem(item);
    setModalQuantity(1);
    const defaultVar = item.variants?.find(v => v.isDefault) || item.variants?.[0] || null;
    setSelectedVariant(defaultVar);
    setSelectedAddons([]);
  };

  const categoryRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem("menu-theme");
    if (savedTheme === "dark") setIsDarkMode(true);
  }, []);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem("menu-theme", newMode ? "dark" : "light");
  };

  // Find active order for this table
  useEffect(() => {
    const currentTableOrders = orders.filter(
      (o) => o.tableNumber === tableNumber && o.status !== "completed" && o.status !== "cancelled"
    );
    if (currentTableOrders.length > 0) {
      setActiveOrder(currentTableOrders[0]);
    } else {
      const completedTableOrder = orders.find(
        (o) => o.tableNumber === tableNumber && o.status === "completed"
      );
      if (completedTableOrder && !feedbackSubmitted) {
        setActiveOrder(completedTableOrder);
      } else {
        setActiveOrder(null);
      }
    }
  }, [orders, tableNumber, feedbackSubmitted]);

  // Handle phone number change for Returning Customer Recognition
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPhoneNumber(val);
    if (val.trim().length >= 7) {
      const cust = restaurantStore.getCustomerByPhone(val.trim());
      if (cust) {
        setReturningCustomer(cust);
        if (!customerName) setCustomerName(cust.name);
      } else {
        setReturningCustomer(null);
      }
    } else {
      setReturningCustomer(null);
    }
  };

  const renderCategoryIcon = (iconName: string) => {
    const IconComponent = (Icons as any)[iconName];
    return IconComponent ? <IconComponent className="w-4 h-4 shrink-0" /> : <Icons.Coffee className="w-4 h-4 shrink-0" />;
  };

  const handleCategoryClick = (catId: string) => {
    setActiveCategory(catId);
    if (catId === "all") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const section = categoryRefs.current[catId];
    if (section) {
      const offset = 140;
      const elementPosition = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: elementPosition - offset, behavior: "smooth" });
    }
  };

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [searchQuery, menuItems]);

  const groupedItems = useMemo(() => {
    const groups: { [key: string]: MenuItem[] } = {};
    categories.forEach((cat) => {
      groups[cat.id] = filteredItems.filter((item) => item.category === cat.id);
    });
    return groups;
  }, [filteredItems, categories]);

  // Open item customization modal
  const handleOpenItemModal = (item: MenuItem) => {
    openItemModal(item);
  };

  // Calculate unit price for currently selected item + variants + addons
  const calculateUnitPrice = (item: MenuItem, variant: Variant | null, addons: Addon[]) => {
    const base = item.offerPrice ?? item.price;
    const variantPrice = variant ? variant.price : 0;
    const addonsPrice = addons.reduce((sum, a) => sum + a.price, 0);
    return base + variantPrice + addonsPrice;
  };

  // Add customized item from modal to cart
  const handleAddToCartFromModal = () => {
    if (!isVerifiedCustomer) {
      setIsCheckInModalOpen(true);
      return;
    }
    if (!selectedItem || !selectedItem.isAvailable) return;

    const unitPrice = calculateUnitPrice(selectedItem, selectedVariant, selectedAddons);

    setCart((prevCart) => {
      const existingIdx = prevCart.findIndex(
        (ci) =>
          ci.menuItem.id === selectedItem.id &&
          ci.selectedVariant?.id === selectedVariant?.id &&
          JSON.stringify(ci.selectedAddons?.map(a => a.id).sort()) === JSON.stringify(selectedAddons.map(a => a.id).sort())
      );

      if (existingIdx >= 0) {
        const updated = [...prevCart];
        updated[existingIdx].quantity += modalQuantity;
        return updated;
      }

      return [
        ...prevCart,
        {
          menuItem: selectedItem,
          quantity: modalQuantity,
          selectedVariant: selectedVariant || undefined,
          selectedAddons: selectedAddons,
          itemUnitPrice: unitPrice
        }
      ];
    });

    setSelectedItem(null);
  };

  // Quick add button on item card
  const handleQuickAdd = (item: MenuItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isVerifiedCustomer) {
      setIsCheckInModalOpen(true);
      return;
    }
    if (!item.isAvailable) return;

    if ((item.variants && item.variants.length > 0) || (item.addons && item.addons.length > 0)) {
      handleOpenItemModal(item);
      return;
    }

    const unitPrice = item.offerPrice ?? item.price;
    setCart((prevCart) => {
      const existing = prevCart.find((ci) => ci.menuItem.id === item.id && !ci.selectedVariant);
      if (existing) {
        return prevCart.map((ci) =>
          ci.menuItem.id === item.id && !ci.selectedVariant
            ? { ...ci, quantity: ci.quantity + 1 }
            : ci
        );
      }
      return [
        ...prevCart,
        {
          menuItem: item,
          quantity: 1,
          itemUnitPrice: unitPrice
        }
      ];
    });
  };

  const updateCartQuantity = (index: number, delta: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((ci, idx) => {
          if (idx === index) {
            const newQty = ci.quantity + delta;
            return { ...ci, quantity: newQty };
          }
          return ci;
        })
        .filter((ci) => ci.quantity > 0);
    });
  };

  const cartTotal = cart.reduce((sum, ci) => {
    const price = ci.itemUnitPrice ?? (ci.menuItem.offerPrice ?? ci.menuItem.price);
    return sum + price * ci.quantity;
  }, 0);

  const cartCount = cart.reduce((sum, ci) => sum + ci.quantity, 0);

  // Submit Order
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmittingOrder) return;

    if (!isVerifiedCustomer) {
      setIsCheckInModalOpen(true);
      return;
    }

    if (cart.length === 0) {
      return;
    }

    const errors: { phone?: string; name?: string } = {};
    
    if (!customerName.trim()) {
      errors.name = "Customer name is required.";
    }

    if (!phoneNumber.trim()) {
      errors.phone = "Phone number is required.";
    } else if (phoneNumber.trim().length < 7) {
      errors.phone = "Please enter a valid phone number.";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmittingOrder(true);

    const orderItems = cart.map((ci) => {
      const price = ci.itemUnitPrice ?? (ci.menuItem.offerPrice ?? ci.menuItem.price);
      return {
        menuItemId: ci.menuItem.id,
        name: ci.menuItem.name,
        price: price,
        quantity: ci.quantity,
        isVeg: ci.menuItem.isVeg,
        selectedVariantName: ci.selectedVariant?.name || undefined,
        selectedAddonsNames: ci.selectedAddons?.map(a => a.name) || []
      };
    });

    const newOrder: Order = {
      id: `ord-${Math.floor(1000 + Math.random() * 9000)}`,
      tableNumber,
      phoneNumber: phoneNumber.trim(),
      customerName: customerName.trim(),
      membersCount,
      specialInstructions: specialInstructions.trim(),
      quickPrefs: selectedQuickPrefs,
      items: orderItems,
      total: cartTotal,
      status: "pending",
      timestamp: new Date().toISOString()
    };

    try {
      await restaurantStore.addOrder(newOrder);
      setActiveOrder(newOrder);
      setCart([]);
      setIsCheckoutOpen(false);
      setIsCartOpen(false);

      // Trigger order confirmation toast
      setOrderToastMsg(`Order #${newOrder.id} successfully sent to the CBLOCK Kitchen! Estimated time: 10 mins.`);
      setTimeout(() => setOrderToastMsg(null), 5000);
    } catch (err) {
      console.error("Order error:", err);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleSendServiceRequest = async (requestType: string) => {
    await restaurantStore.addWaiterRequest({
      tableNumber,
      customerName: customerName || `Table ${tableNumber} Customer`,
      requestType
    });
    setServiceMessage(`Your request for "${requestType}" has been sent!`);
    setTimeout(() => {
      setServiceMessage(null);
      setIsServiceModalOpen(false);
    }, 2000);
  };

  const handleSubmitFeedback = async () => {
    if (!activeOrder) return;
    const fb: Feedback = {
      id: `fb-${Date.now()}`,
      orderId: activeOrder.id,
      tableNumber,
      customerName: activeOrder.customerName || customerName || "Valued Diner",
      foodRating: ratings.food,
      serviceRating: ratings.service,
      cleanlinessRating: ratings.cleanliness,
      overallRating: ratings.overall,
      comments: feedbackComments,
      timestamp: new Date().toISOString()
    };
    await restaurantStore.addFeedback(fb);
    setFeedbackSubmitted(true);
    setShowFeedbackModal(false);
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center ${isDarkMode ? "bg-stone-950 text-white" : "bg-[#16120E] text-[#F3EEE4]"}`}>
        <div className="text-center space-y-4 p-6">
          <CBlockLogo size={64} className="mx-auto animate-pulse" />
          <p className="font-serif font-bold text-xl tracking-wide text-[#F3EEE4]">CBLOCK SPECIALTY COFFEE</p>
          <p className="text-xs text-stone-400">Loading artisanal beverage & dining menu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? "bg-stone-950 text-stone-100" : "bg-[#F3EEE4] text-[#16120E]"} font-sans pb-28`}>
      
      {/* Top Bar Header */}
      <header className={`sticky top-0 z-30 border-b ${isDarkMode ? "bg-stone-900/90 border-stone-800" : "bg-white/90 border-[#E5E1D8]"} backdrop-blur-md px-4 py-3 shadow-xs`}>
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CBlockLogo size={40} />
            <div>
              <span className="text-[10px] uppercase tracking-widest text-[#B83A24] font-bold block">
                Table 0{tableNumber} • Live QR Menu
              </span>
              <h1 className="font-serif font-bold text-lg leading-tight text-[#1D3D59]">CBLOCK</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openServiceModal()}
              className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold text-xs flex items-center gap-1.5 hover:bg-amber-500/20 cursor-pointer transition-all"
            >
              <Icons.ConciergeBell className="w-4 h-4 animate-bounce" />
              <span className="hidden sm:inline">Call Waiter</span>
            </button>

            <button
              onClick={toggleDarkMode}
              className="p-2.5 rounded-xl border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              {isDarkMode ? <Icons.Sun className="w-4 h-4 text-amber-400" /> : <Icons.Moon className="w-4 h-4 text-stone-600" />}
            </button>

            <button
              onClick={() => openCartModal()}
              className="relative p-2.5 rounded-xl bg-[#2A1B12] text-white dark:bg-[#C5A059] dark:text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Icons.ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Active Table Order Banner */}
      {activeOrder && (
        <div className="max-w-4xl mx-auto px-4 mt-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#2A1B12] via-stone-900 to-[#2A1B12] text-white border border-[#C5A059]/40 shadow-lg space-y-3">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Icons.Clock className="w-4 h-4 text-[#C5A059] animate-spin" />
                <span className="font-serif font-bold text-sm text-[#C5A059]">Active Table Order #{activeOrder.id}</span>
              </div>
              <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#C5A059] text-stone-950">
                {activeOrder.status}
              </span>
            </div>

            <div className="flex justify-between text-xs text-stone-300 border-t border-stone-800 pt-2">
              <span>Status: <strong className="text-white capitalize">{activeOrder.status}</strong></span>
              <span>Total: <strong className="text-[#B83A24]">₹{activeOrder.total.toFixed(0)}</strong></span>
            </div>

            {activeOrder.status === "completed" && !feedbackSubmitted && (
              <button
                onClick={() => openFeedbackModal()}
                className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Icons.Star className="w-3.5 h-3.5" />
                Rate Your Experience
              </button>
            )}
          </div>
        </div>
      )}

      {/* SUBTLE TOAST NOTIFICATION */}
      <AnimatePresence>
        {orderToastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 right-4 z-50 bg-[#1D3D59] text-white p-4 rounded-2xl shadow-2xl border border-amber-400/30 flex items-center gap-3 max-w-md"
          >
            <div className="p-2 bg-[#B83A24] rounded-xl text-white font-bold shrink-0">
              <Icons.CheckCircle2 className="w-5 h-5 text-amber-300" />
            </div>
            <div className="flex-1">
              <h4 className="font-serif font-bold text-xs text-amber-200">Order Confirmed</h4>
              <p className="text-xs text-stone-200 leading-snug">{orderToastMsg}</p>
            </div>
            <button onClick={() => setOrderToastMsg(null)} className="text-stone-400 hover:text-white p-1">
              <Icons.X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RETURNING CUSTOMER WELCOME CARD */}
      {returningCustomer && (
        <section className="max-w-4xl mx-auto px-4 mt-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#1D3D59] via-stone-900 to-[#1D3D59] text-white border border-[#C5A059]/40 shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#C5A059] text-stone-950 px-2 py-0.5 rounded">
                  Returning Diner
                </span>
                {returningCustomer.isVip && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-[#B83A24] text-white px-2 py-0.5 rounded">
                    👑 VIP Member
                  </span>
                )}
              </div>
              <h3 className="font-serif font-bold text-lg text-amber-200">
                Welcome Back, {returningCustomer.name}!
              </h3>
              <p className="text-xs text-stone-300">
                Last Visit: <strong className="text-white">{returningCustomer.lastVisit}</strong> • Favorite: <strong className="text-amber-300">{returningCustomer.favoriteFood || "Cold Coffee"}</strong>
              </p>
            </div>
            <div className="text-right font-mono text-xs bg-white/10 p-2.5 rounded-xl border border-white/10 shrink-0">
              <span className="text-stone-300 block text-[10px] uppercase">Total Visits</span>
              <span className="font-bold text-base text-amber-300">{returningCustomer.visitsCount} Visits</span>
            </div>
          </div>
        </section>
      )}

      {/* Hero Banner */}
      <section className="max-w-4xl mx-auto px-4 mt-6">
        <div className="relative rounded-3xl overflow-hidden h-44 border border-stone-200 dark:border-stone-800 shadow-md">
          <img
            src="https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80"
            alt="Royal Brew Lounge"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/40 to-transparent flex flex-col justify-end p-6 text-white">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#C5A059]">Artisanal Coffees & Crafted Beverages</span>
            <h2 className="font-serif font-bold text-2xl">Crafted Brews & Fresh Mocktails</h2>
            <p className="text-xs text-stone-200 mt-1">Select variants (Hot/Cold), add syrups & milk options with instant live updates.</p>
          </div>
        </div>
      </section>

      {/* Category Tabs & Search Bar */}
      <section className="max-w-4xl mx-auto px-4 mt-6 sticky top-16 z-20">
        <div className={`p-2.5 rounded-2xl border ${isDarkMode ? "bg-stone-900/90 border-stone-800" : "bg-white/90 border-stone-200"} backdrop-blur-md shadow-sm space-y-3`}>
          
          <div className="relative">
            <Icons.Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500 dark:text-stone-400" />
            <input
              type="text"
              placeholder="Search coffee, mocktails, cold brews, smoothies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full py-2 pl-10 pr-4 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white placeholder:text-stone-400" : "bg-stone-50 border-stone-200 text-stone-900 placeholder:text-stone-500"}`}
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => handleCategoryClick("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                activeCategory === "all"
                  ? "bg-[#2A1B12] text-white dark:bg-[#C5A059] dark:text-stone-950"
                  : "bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200"
              }`}
            >
              All Beverages ({filteredItems.length})
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeCategory === cat.id
                    ? "bg-[#2A1B12] text-white dark:bg-[#C5A059] dark:text-stone-950"
                    : "bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200"
                }`}
              >
                {renderCategoryIcon(cat.iconName)}
                {cat.name}
              </button>
            ))}
          </div>

        </div>
      </section>

      {/* Menu Categories and Items */}
      <main className="max-w-4xl mx-auto px-4 mt-6 space-y-10">
        {categories.map((cat) => {
          const items = groupedItems[cat.id] || [];
          if (items.length === 0) return null;

          // Extract unique subCategories if any
          const subCategoryMap: { [subCat: string]: MenuItem[] } = {};
          const unassignedItems: MenuItem[] = [];

          items.forEach((item) => {
            if (item.subCategory) {
              if (!subCategoryMap[item.subCategory]) {
                subCategoryMap[item.subCategory] = [];
              }
              subCategoryMap[item.subCategory].push(item);
            } else {
              unassignedItems.push(item);
            }
          });

          const subCategoryKeys = Object.keys(subCategoryMap);

          return (
            <div
              key={cat.id}
              ref={(el) => { categoryRefs.current[cat.id] = el; }}
              className="space-y-6"
            >
              {/* Category Header */}
              <div className="flex items-center gap-2 border-b-2 border-[#1D3D59] pb-2">
                <div className="p-2 rounded-xl bg-[#1D3D59]/10 text-[#1D3D59]">
                  {renderCategoryIcon(cat.iconName)}
                </div>
                <h3 className="font-serif font-black text-2xl tracking-tight text-[#1D3D59]">{cat.name}</h3>
                <span className="text-xs font-bold text-[#B83A24] font-mono">({items.length} items)</span>
              </div>

              {/* Render by Subcategories if present */}
              {subCategoryKeys.length > 0 ? (
                <div className="space-y-8">
                  {subCategoryKeys.map((subCat) => (
                    <div key={subCat} className="space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#B83A24]" />
                        <h4 className="font-serif font-bold text-sm text-[#B83A24] uppercase tracking-wider">{subCat}</h4>
                        <div className="h-px bg-stone-200 dark:bg-stone-800 flex-1" />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {subCategoryMap[subCat].map((item) => (
                          <MenuItemCard
                            key={item.id}
                            item={item}
                            isDarkMode={isDarkMode}
                            onOpen={() => handleOpenItemModal(item)}
                            onQuickAdd={(e) => handleQuickAdd(item, e)}
                          />
                        ))}
                      </div>
                    </div>
                  ))}

                  {unassignedItems.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {unassignedItems.map((item) => (
                        <MenuItemCard
                          key={item.id}
                          item={item}
                          isDarkMode={isDarkMode}
                          onOpen={() => handleOpenItemModal(item)}
                          onQuickAdd={(e) => handleQuickAdd(item, e)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {items.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      isDarkMode={isDarkMode}
                      onOpen={() => handleOpenItemModal(item)}
                      onQuickAdd={(e) => handleQuickAdd(item, e)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </main>

      {/* Item Customization Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25 }}
              className={`w-full max-w-lg rounded-t-3xl sm:rounded-3xl border max-h-[90vh] overflow-y-auto p-6 space-y-5 ${
                isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                    <MenuItemImage item={selectedItem} />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-lg">{selectedItem.name}</h3>
                    <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5 line-clamp-2">{selectedItem.description || "No description added."}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        ₹{calculateUnitPrice(selectedItem, selectedVariant, selectedAddons)}
                      </span>
                      {selectedItem.prepTime && (
                        <span className="text-[10px] text-stone-600 dark:text-stone-400 flex items-center gap-1">
                          <Icons.Clock className="w-3 h-3" /> {selectedItem.prepTime}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button onClick={() => setSelectedItem(null)} className="text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200">
                  <Icons.X className="w-6 h-6" />
                </button>
              </div>

              {/* Variants Section */}
              {selectedItem.variants && selectedItem.variants.length > 0 && (
                <div className="space-y-2 border-t border-stone-200 dark:border-stone-800 pt-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#C5A059] block">
                    Choose Option / Size
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedItem.variants.map((variant) => {
                      const isSelected = selectedVariant?.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`p-3 rounded-xl border text-left flex justify-between items-center transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#C5A059]/20 border-[#C5A059] text-[#C5A059] font-bold"
                              : "bg-stone-50 dark:bg-stone-950 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300"
                          }`}
                        >
                          <span className="text-xs">{variant.name}</span>
                          <span className="text-[10px] font-mono">
                            {variant.price > 0 ? `+₹${variant.price}` : "Standard"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Addons Section */}
              {selectedItem.addons && selectedItem.addons.length > 0 && (
                <div className="space-y-2 border-t border-stone-200 dark:border-stone-800 pt-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#C5A059] block">
                    Add Extra Flavors / Syrups / Milks
                  </span>
                  <div className="space-y-2">
                    {selectedItem.addons.map((addon) => {
                      const isChecked = selectedAddons.some(a => a.id === addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => {
                            if (isChecked) {
                              setSelectedAddons(selectedAddons.filter(a => a.id !== addon.id));
                            } else {
                              setSelectedAddons([...selectedAddons, addon]);
                            }
                          }}
                          className={`w-full p-3 rounded-xl border flex justify-between items-center transition-all cursor-pointer ${
                            isChecked
                              ? "bg-[#C5A059]/20 border-[#C5A059] text-[#C5A059] font-bold"
                              : "bg-stone-50 dark:bg-stone-950 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className={`w-4 h-4 rounded border flex items-center justify-center ${isChecked ? "bg-[#C5A059] text-stone-950 border-[#C5A059]" : "border-stone-300"}`}>
                              {isChecked && <Icons.Check className="w-3 h-3" />}
                            </span>
                            <span className="text-xs">{addon.name}</span>
                          </div>
                          <span className="text-xs font-mono">+₹{addon.price}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity Selector and Add Button */}
              <div className="border-t border-stone-200 dark:border-stone-800 pt-4 flex items-center gap-4">
                <div className="flex items-center border border-stone-200 dark:border-stone-800 rounded-xl bg-stone-100 dark:bg-stone-800 p-1">
                  <button
                    onClick={() => setModalQuantity(Math.max(1, modalQuantity - 1))}
                    className="w-8 h-8 font-bold text-stone-600 hover:text-stone-900 cursor-pointer flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-bold font-mono text-sm">{modalQuantity}</span>
                  <button
                    onClick={() => setModalQuantity(modalQuantity + 1)}
                    className="w-8 h-8 font-bold text-stone-600 hover:text-stone-900 cursor-pointer flex items-center justify-center"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={handleAddToCartFromModal}
                  className="flex-1 py-3 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs hover:bg-[#b08c48] cursor-pointer shadow-md flex items-center justify-between px-4"
                >
                  <span>Add to Order Cart</span>
                  <span className="font-mono">
                    ₹{calculateUnitPrice(selectedItem, selectedVariant, selectedAddons) * modalQuantity}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Cart Drawer Bar at Bottom */}
      {cartCount > 0 && !isCartOpen && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-2xl mx-auto">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="p-4 rounded-2xl bg-[#2A1B12] text-white border border-[#C5A059] shadow-2xl flex items-center justify-between"
          >
            <div>
              <span className="text-xs text-stone-300 block font-medium">{cartCount} items selected</span>
              <span className="font-serif font-bold text-lg text-[#C5A059]">₹{cartTotal}</span>
            </div>

            <button
              onClick={() => openCartModal()}
              className="px-5 py-2.5 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs hover:bg-[#b08c48] cursor-pointer flex items-center gap-2"
            >
              <span>View Cart</span>
              <Icons.ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      )}

      {/* Cart Drawer Modal */}
      <AnimatePresence>
        {isCartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex justify-end"
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25 }}
              className={`w-full max-w-md h-full p-6 border-l flex flex-col justify-between ${isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"}`}
            >
              <div>
                <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-4 mb-4">
                  <h3 className="font-serif font-bold text-xl flex items-center gap-2">
                    <Icons.ShoppingBag className="w-5 h-5 text-[#C5A059]" /> Table Order Cart
                  </h3>
                  <button onClick={() => setIsCartOpen(false)} className="text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 cursor-pointer">
                    <Icons.X className="w-6 h-6" />
                  </button>
                </div>

                {cart.length === 0 ? (
                  <div className="text-center py-12 text-stone-600 dark:text-stone-400 space-y-2">
                    <Icons.ShoppingBag className="w-12 h-12 mx-auto text-stone-400 dark:text-stone-600" />
                    <p className="font-bold">Your cart is empty</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                    {cart.map((item, idx) => {
                      const unitP = item.itemUnitPrice ?? (item.menuItem.offerPrice ?? item.menuItem.price);
                      return (
                        <div key={idx} className="flex justify-between items-start border-b border-stone-100 dark:border-stone-800/60 pb-3">
                          <div className="flex-1 pr-2">
                            <h4 className="font-serif font-bold text-sm">{item.menuItem.name}</h4>
                            {item.selectedVariant && (
                              <span className="text-[10px] text-[#C5A059] block font-semibold">
                                Option: {item.selectedVariant.name}
                              </span>
                            )}
                            {item.selectedAddons && item.selectedAddons.length > 0 && (
                              <span className="text-[10px] text-stone-600 dark:text-stone-400 block font-medium">
                                Addons: {item.selectedAddons.map(a => a.name).join(", ")}
                              </span>
                            )}
                            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 block mt-1 font-semibold">
                              ₹{unitP * item.quantity} (₹{unitP} ea)
                            </span>
                          </div>

                          <div className="flex items-center gap-2 bg-stone-100 dark:bg-stone-800 px-3 py-1 rounded-xl">
                            <button onClick={() => updateCartQuantity(idx, -1)} className="font-bold text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white cursor-pointer">-</button>
                            <span className="font-bold text-xs font-mono">{item.quantity}</span>
                            <button onClick={() => updateCartQuantity(idx, 1)} className="font-bold text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white cursor-pointer">+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {cart.length > 0 && (
                <div className="border-t border-stone-200 dark:border-stone-800 pt-4 space-y-3">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Subtotal:</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">₹{cartTotal}</span>
                  </div>

                  <button
                    onClick={() => openCheckoutModal()}
                    className="w-full py-3 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-sm hover:bg-[#b08c48] cursor-pointer flex items-center justify-center gap-2 shadow-md"
                  >
                    <span>Proceed to Confirm Order</span>
                    <Icons.ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checkout Form Modal */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl space-y-5 my-8 ${isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"}`}
            >
              <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#C5A059]">Table {tableNumber} Checkout</span>
                  <h3 className="font-serif font-bold text-xl">Diner Info & Preferences</h3>
                </div>
                <button onClick={() => setIsCheckoutOpen(false)} className="text-stone-400 hover:text-stone-600">
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>

              {/* Returning Customer Recognition */}
              {returningCustomer && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-xs">
                    <Icons.Award className="w-4 h-4 text-[#C5A059]" />
                    Welcome Back, {returningCustomer.name}! {returningCustomer.isVip && <span className="bg-[#C5A059] text-stone-950 text-[9px] px-1.5 py-0.2 rounded font-bold">VIP</span>}
                  </div>
                  <p className="text-[11px]">
                    Visits: <strong>{returningCustomer.visitsCount}</strong> • Favorite Drink: <strong>{returningCustomer.favoriteFood}</strong>
                  </p>
                </div>
              )}

              <form onSubmit={handlePlaceOrder} className="space-y-4">
                
                <div>
                  <label className="text-xs font-bold block mb-1">Phone Number <span className="text-red-500">*</span></label>
                  <input
                    type="tel"
                    placeholder="Enter phone number"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                  {formErrors.phone && <span className="text-[10px] text-red-500 mt-1 block">{formErrors.phone}</span>}
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Customer Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                  {formErrors.name && <span className="text-[10px] text-red-500 mt-1 block">{formErrors.name}</span>}
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Number of Diners</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={membersCount}
                    onChange={(e) => setMembersCount(Number(e.target.value))}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Quick Preferences</label>
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_PREFS.map((pref) => {
                      const isSelected = selectedQuickPrefs.includes(pref);
                      return (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setSelectedQuickPrefs(selectedQuickPrefs.filter(p => p !== pref));
                            } else {
                              setSelectedQuickPrefs([...selectedQuickPrefs, pref]);
                            }
                          }}
                          className={`p-2 rounded-xl text-[11px] font-semibold text-left border transition-all cursor-pointer flex items-center justify-between ${
                            isSelected 
                              ? "bg-[#C5A059]/20 border-[#C5A059] text-[#C5A059] font-bold" 
                              : "bg-stone-50 dark:bg-stone-950 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300"
                          }`}
                        >
                          <span>{pref}</span>
                          {isSelected && <Icons.Check className="w-3.5 h-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Special Barista Instructions</label>
                  <textarea
                    rows={2}
                    placeholder="Custom sweetness, extra hot, allergies..."
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white placeholder:text-stone-400" : "bg-stone-50 border-stone-200 text-stone-900 placeholder:text-stone-500"}`}
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-sm hover:bg-[#b08c48] cursor-pointer shadow-md"
                  >
                    Confirm & Send Order to Barista (₹{cartTotal})
                  </button>
                </div>

              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Service Request Bell Modal */}
      <AnimatePresence>
        {isServiceModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-5 ${isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"}`}
            >
              <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3">
                <div className="flex items-center gap-2">
                  <Icons.ConciergeBell className="w-5 h-5 text-[#C5A059]" />
                  <h3 className="font-serif font-bold text-lg">Call Table Service</h3>
                </div>
                <button onClick={() => setIsServiceModalOpen(false)} className="text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 cursor-pointer">
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>

              {serviceMessage ? (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center text-xs font-bold text-emerald-600">
                  {serviceMessage}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {SERVICE_REQUESTS.map((req) => {
                    const IconComp = (Icons as any)[req.icon] || Icons.BellRing;
                    return (
                      <button
                        key={req.type}
                        onClick={() => handleSendServiceRequest(req.type)}
                        className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-[#C5A059] bg-stone-50 dark:bg-stone-950 flex flex-col items-center gap-2 text-center text-xs font-semibold hover:bg-amber-500/10 transition-all cursor-pointer"
                      >
                        <IconComp className="w-6 h-6 text-[#C5A059]" />
                        <span>{req.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback Modal */}
      <AnimatePresence>
        {showFeedbackModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-5 ${isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"}`}
            >
              <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3">
                <h3 className="font-serif font-bold text-xl">Rate Your Dining Experience</h3>
                <button onClick={() => setShowFeedbackModal(false)} className="text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 cursor-pointer">
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {(["food", "service", "cleanliness", "overall"] as const).map((key) => (
                  <div key={key} className="flex justify-between items-center">
                    <span className="text-xs font-bold capitalize">{key} Rating</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setRatings({ ...ratings, [key]: star })}
                          className="text-amber-400 cursor-pointer"
                        >
                          <Icons.Star className={`w-5 h-5 ${star <= ratings[key] ? "fill-amber-400" : "text-stone-300"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div>
                  <label className="text-xs font-bold block mb-1">Comments</label>
                  <textarea
                    rows={2}
                    value={feedbackComments}
                    onChange={(e) => setFeedbackComments(e.target.value)}
                    placeholder="Feedback or suggestions..."
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                <button
                  onClick={handleSubmitFeedback}
                  className="w-full py-2.5 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs cursor-pointer shadow-sm"
                >
                  Submit Feedback
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CUSTOMER WELCOME & CHECK-IN MODAL */}
      <AnimatePresence>
        {isCheckInModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95 }}
              className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-5 ${
                isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"
              }`}
            >
              <div className="text-center space-y-2 border-b border-stone-200 dark:border-stone-800 pb-4 relative">
                <button
                  type="button"
                  onClick={() => setIsCheckInModalOpen(false)}
                  className="absolute right-0 top-0 p-1.5 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
                  title="Browse Menu First"
                >
                  <Icons.X className="w-5 h-5" />
                </button>
                <div className="w-14 h-14 rounded-2xl bg-[#1D3D59]/10 text-[#1D3D59] flex items-center justify-center mx-auto mb-2">
                  <Icons.UserCheck className="w-8 h-8 text-[#1D3D59] dark:text-amber-400" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#B83A24]">
                  Table 0{tableNumber} • Customer Check-In
                </span>
                <h3 className="font-serif font-black text-xl text-[#1D3D59] dark:text-stone-100">
                  Welcome to CBLOCK
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Enter your details to order live, or browse the menu.
                </p>
              </div>

              {/* Returning Customer Greeting Banner */}
              {returningCustomer && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2 font-semibold">
                  <Icons.Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>Welcome Back, {returningCustomer.name || customerName}!</span>
                </div>
              )}

              {/* Validation Error Alert */}
              {checkInError && (
                <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs flex items-center gap-2 font-semibold">
                  <Icons.AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{checkInError}</span>
                </div>
              )}

              {/* Customer Details Form */}
              <form onSubmit={handleCustomerCheckIn} className="space-y-4">
                <div>
                  <label className="text-xs font-bold block mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    className={`w-full p-3 text-xs rounded-xl border focus:outline-none focus:border-[#1D3D59] ${
                      isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-stone-800"
                    }`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500 font-mono">
                      🇮🇳 +91
                    </span>
                    <input
                      type="tel"
                      placeholder="98765 43210"
                      maxLength={10}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ""))}
                      required
                      className={`w-full p-3 pl-18 text-xs font-mono rounded-xl border focus:outline-none focus:border-[#1D3D59] ${
                        isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-stone-800"
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Number of Members at Table</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5, 6].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setMembersCount(num)}
                        className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                          membersCount === num
                            ? "bg-[#1D3D59] text-white border-[#1D3D59]"
                            : "bg-stone-50 dark:bg-stone-950 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400"
                        }`}
                      >
                        {num}{num === 6 ? "+" : ""}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-[#1D3D59] hover:bg-[#152e44] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Save & Start Ordering</span>
                    <Icons.ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCheckInModalOpen(false)}
                    className="w-full py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 font-bold text-xs hover:bg-stone-200 dark:hover:bg-stone-700 transition-all cursor-pointer"
                  >
                    Browse Menu First
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
