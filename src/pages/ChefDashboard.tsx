import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import * as Icons from "lucide-react";
import { restaurantStore } from "../data/store";
import { Order, OrderStatus } from "../types";
import { CBlockLogo } from "../components/CBlockLogo";

const CHEFS = ["Head Barista Marco", "Barista Priya", "Sous Chef Antoine", "Pastry Chef Pierre"];

export default function ChefDashboard() {
  const [orders, setOrders] = useState<Order[]>(restaurantStore.getOrders());
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");
  const [searchTerm, setSearchTerm] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Reference to keep track of orders count to trigger audio alert on new orders
  const prevOrdersCountRef = useRef(orders.length);

  useEffect(() => {
    const unsubscribe = restaurantStore.subscribe(() => {
      const updatedOrders = restaurantStore.getOrders();
      
      // Play a high-quality synth audio chime when a new order arrives
      if (soundEnabled && updatedOrders.length > prevOrdersCountRef.current) {
        playIncomingChime();
      }
      
      setOrders(updatedOrders);
      prevOrdersCountRef.current = updatedOrders.length;
    });
    return unsubscribe;
  }, [soundEnabled]);

  const playIncomingChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      gain1.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start();
      osc1.stop(audioCtx.currentTime + 0.3);

      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(880.00, audioCtx.currentTime);
        gain2.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.4);
      }, 150);

    } catch (e) {
      console.log("Audio feedback error:", e);
    }
  };

  const handleUpdateStatus = (orderId: string, currentStatus: OrderStatus, direction: "next" | "cancel") => {
    let nextStatus: OrderStatus = currentStatus;
    
    if (direction === "cancel") {
      nextStatus = "completed";
    } else {
      switch (currentStatus) {
        case "pending": nextStatus = "accepted"; break;
        case "accepted": nextStatus = "preparing"; break;
        case "preparing": nextStatus = "ready"; break;
        case "ready": nextStatus = "completed"; break;
        default: break;
      }
    }
    
    restaurantStore.updateOrderStatus(orderId, nextStatus);
  };

  const handleAssignChef = (orderId: string, chefName: string) => {
    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      restaurantStore.updateOrderStatus(orderId, ord.status, chefName);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const isCompleted = order.status === "completed";
    const matchesTab = activeTab === "completed" ? isCompleted : !isCompleted;
    
    const matchesSearch = 
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.tableNumber.includes(searchTerm) ||
      order.phoneNumber.includes(searchTerm) ||
      (order.customerName && order.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      order.items.some(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()));

    return matchesTab && matchesSearch;
  });

  const activeCount = orders.filter(o => o.status !== "completed").length;
  const completedCount = orders.filter(o => o.status === "completed").length;
  const pendingCount = orders.filter(o => o.status === "pending").length;
  const cookingCount = orders.filter(o => o.status === "preparing").length;
  const readyCount = orders.filter(o => o.status === "ready").length;

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? "bg-stone-950 text-stone-100" : "bg-[#FAF7F2] text-[#2A1B12]"} font-sans pb-16`}>
      
      {/* Top Banner Line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#1D3D59] via-[#B83A24] to-[#1D3D59]" />

      {/* Header bar */}
      <header className={`border-b ${isDarkMode ? "border-stone-800 bg-stone-900/80" : "border-[#E5E1D8] bg-white/80"} backdrop-blur-md sticky top-0 z-40`}>
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <CBlockLogo size={42} />
            <div>
              <h1 className="font-serif font-bold text-xl tracking-tight flex items-center gap-2 text-stone-900 dark:text-white">
                CBLOCK <span className="text-xs bg-[#B83A24] text-white px-2.5 py-0.5 rounded-full font-sans font-bold uppercase tracking-wider">BARISTA & KITCHEN OS</span>
              </h1>
              <p className="text-stone-600 dark:text-stone-400 text-xs font-medium">Real-Time Preparation Terminal</p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end flex-wrap">
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2.5 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 cursor-pointer"
            >
              {isDarkMode ? <Icons.Sun className="w-4 h-4 text-amber-400" /> : <Icons.Moon className="w-4 h-4 text-stone-700" />}
            </button>

            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                playIncomingChime();
              }}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${soundEnabled ? "bg-[#C5A059]/10 border-[#C5A059]/30 text-[#C5A059]" : "bg-stone-200 dark:bg-stone-800 border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-400"}`}
              title="Toggle Audio Beeps"
            >
              {soundEnabled ? <Icons.Volume2 className="w-4 h-4" /> : <Icons.VolumeX className="w-4 h-4" />}
            </button>

            <Link to="/waiter">
              <button className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold px-3 py-2 rounded-xl hover:bg-amber-500/20 flex items-center gap-1 cursor-pointer">
                <Icons.ConciergeBell className="w-3.5 h-3.5" />
                Waiter OS
              </button>
            </Link>

            <Link to="/">
              <button className="bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-semibold px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-300 dark:hover:bg-stone-700 transition-colors flex items-center gap-1.5 cursor-pointer">
                <Icons.Home className="w-3.5 h-3.5" />
                Home
              </button>
            </Link>
          </div>

        </div>
      </header>

      {/* Stats Widgets */}
      <section className="max-w-7xl mx-auto px-4 mt-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          
          <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} flex items-center gap-3`}>
            <div className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
              <Icons.Inbox className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-stone-600 dark:text-stone-400 font-bold uppercase tracking-wider block">Incoming</span>
              <span className="text-2xl font-bold font-mono text-stone-900 dark:text-stone-100">{pendingCount}</span>
            </div>
          </div>

          <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} flex items-center gap-3`}>
            <div className="p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl animate-pulse">
              <Icons.Flame className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-stone-600 dark:text-stone-400 font-bold uppercase tracking-wider block">Cooking</span>
              <span className="text-2xl font-bold font-mono text-stone-900 dark:text-stone-100">{cookingCount}</span>
            </div>
          </div>

          <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} flex items-center gap-3`}>
            <div className="p-3 bg-green-500/10 text-green-600 dark:text-green-400 rounded-xl">
              <Icons.CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-stone-600 dark:text-stone-400 font-bold uppercase tracking-wider block">Ready</span>
              <span className="text-2xl font-bold font-mono text-stone-900 dark:text-stone-100">{readyCount}</span>
            </div>
          </div>

          <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} flex items-center gap-3`}>
            <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Icons.Truck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-stone-600 dark:text-stone-400 font-bold uppercase tracking-wider block">Completed</span>
              <span className="text-2xl font-bold font-mono text-stone-900 dark:text-stone-100">{completedCount}</span>
            </div>
          </div>

          <div className="col-span-2 md:col-span-1 p-4 rounded-2xl bg-[#C5A059] text-stone-950 flex items-center gap-3">
            <div className="p-3 bg-stone-950/10 rounded-xl text-stone-950">
              <Icons.Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider block text-stone-900">Total Orders</span>
              <span className="text-2xl font-black font-mono text-stone-950">{orders.length}</span>
            </div>
          </div>

        </div>
      </section>

      {/* Tab bar navigation & search */}
      <section className="max-w-7xl mx-auto px-4 mt-8 flex flex-col md:flex-row items-center justify-between gap-4">
        
        <div className={`flex p-1.5 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} w-full md:w-auto`}>
          <button
            onClick={() => setActiveTab("active")}
            className={`flex-1 md:flex-none px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === "active" ? "bg-[#C5A059] text-stone-950" : "text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"}`}
          >
            <Icons.Layers className="w-3.5 h-3.5" />
            Active Orders
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${activeTab === "active" ? "bg-stone-950 text-white" : "bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"}`}>
              {activeCount}
            </span>
          </button>
          
          <button
            onClick={() => setActiveTab("completed")}
            className={`flex-1 md:flex-none px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === "completed" ? "bg-[#C5A059] text-stone-950" : "text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"}`}
          >
            <Icons.ArchiveRestore className="w-3.5 h-3.5" />
            Completed History
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${activeTab === "completed" ? "bg-stone-950 text-white" : "bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"}`}>
              {completedCount}
            </span>
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Icons.Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500 dark:text-stone-400" />
          <input
            type="text"
            placeholder="Search orders, tables, items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full border py-2.5 pl-10 pr-4 rounded-xl text-xs font-medium focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-900 border-stone-800 text-white placeholder:text-stone-400" : "bg-white border-stone-300 text-stone-900 placeholder:text-stone-500"}`}
          />
        </div>

      </section>

      {/* Order Grid Container */}
      <main className="max-w-7xl mx-auto px-4 mt-8">
        
        {filteredOrders.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-stone-300 dark:border-stone-800 rounded-3xl space-y-4">
            <span className="text-4xl">📭</span>
            <h3 className="font-serif text-lg font-bold">No active orders found</h3>
            <p className="text-stone-500 text-xs max-w-xs mx-auto">
              Any new dining table requests placed by customers will stream directly into this dashboard with real-time updates.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredOrders.map((order) => {
                const isCompleted = order.status === "completed";
                const isCancelled = order.status === "cancelled";
                const isReady = order.status === "ready";
                const isActive = order.status === "pending" || order.status === "accepted" || order.status === "preparing";

                // Calculate elapsed or completed preparation time (frozen when completed/ready)
                const elapsedMinutes = order.completedPrepTimeMinutes !== undefined
                  ? order.completedPrepTimeMinutes
                  : Math.max(0, Math.floor((Date.now() - new Date(order.timestamp).getTime()) / 60000));

                // Active order priority flags (ONLY FOR ACTIVE ORDERS)
                const isLate = isActive && elapsedMinutes >= 10 && elapsedMinutes < 15;
                const isVeryLate = isActive && elapsedMinutes >= 15;

                // Border & Container Background Theme
                let statusBorderColor = isDarkMode ? "border-stone-800 bg-stone-900" : "border-stone-200 bg-white";
                if (isCompleted) {
                  statusBorderColor = isDarkMode 
                    ? "border-emerald-900/60 bg-emerald-950/20 text-stone-100" 
                    : "border-emerald-200 bg-emerald-50/50 text-stone-900";
                } else if (isCancelled) {
                  statusBorderColor = isDarkMode ? "border-stone-800 bg-stone-950/80 text-stone-300" : "border-stone-200 bg-stone-100 text-stone-700";
                } else if (isReady) {
                  statusBorderColor = isDarkMode ? "border-green-800/60 bg-green-950/30" : "border-green-200 bg-green-50/60";
                } else if (order.status === "preparing") {
                  statusBorderColor = "border-amber-500/40 ring-1 ring-amber-500/20";
                } else if (order.status === "pending" || order.status === "accepted") {
                  statusBorderColor = "border-blue-500/40 ring-1 ring-blue-500/20";
                }

                return (
                  <motion.div
                    key={order.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ type: "spring", damping: 20 }}
                    className={`rounded-3xl border p-6 flex flex-col justify-between gap-5 relative overflow-hidden shadow-lg ${statusBorderColor}`}
                  >
                    <div>
                      {/* Header Row */}
                      <div className="flex items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800/80 pb-3 mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-serif text-xl font-bold uppercase tracking-tight text-[#1D3D59] dark:text-stone-100">
                              TABLE {order.tableNumber}
                            </h4>
                            <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                              isCompleted ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30" :
                              isCancelled ? "bg-stone-500/10 text-stone-500 border-stone-500/30" :
                              isReady ? "bg-green-500/10 text-green-600 border-green-500/30" :
                              order.status === "preparing" ? "bg-amber-500/10 text-amber-600 border-amber-500/30" :
                              "bg-blue-500/10 text-blue-600 border-blue-500/30"
                            }`}>
                              {isCompleted ? "Completed" : isCancelled ? "Cancelled" : isReady ? "Ready" : order.status}
                            </span>
                          </div>
                          <p className="text-[10px] text-stone-500 dark:text-stone-400 font-mono mt-0.5">
                            Order #{order.id} • {order.customerName || "Diner"}
                          </p>
                        </div>

                        {/* Top-Right Badge: Active Timers / Completion Badge */}
                        <div className="text-right">
                          {isCompleted ? (
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 flex items-center gap-1.5 justify-end">
                              <Icons.CheckCircle2 className="w-3.5 h-3.5" />
                              Served & Paid
                            </span>
                          ) : isCancelled ? (
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-stone-500/10 text-stone-600 dark:text-stone-400 border border-stone-500/30 flex items-center gap-1.5 justify-end">
                              <Icons.XCircle className="w-3.5 h-3.5" />
                              Cancelled
                            </span>
                          ) : isReady ? (
                            <div className="text-right">
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-500/10 text-green-600 border border-green-500/30 inline-flex items-center gap-1">
                                <Icons.Check className="w-3.5 h-3.5" />
                                Ready ({elapsedMinutes}m)
                              </span>
                              <span className="text-[9px] uppercase font-bold text-green-600 block mt-1 tracking-wider">
                                🔔 Waiting for Waiter
                              </span>
                            </div>
                          ) : (
                            /* Active Orders Timers & Priority Badges */
                            <div className="text-right">
                              <span className={`text-xs px-2.5 py-1 rounded-full border inline-flex items-center gap-1 font-mono ${
                                isVeryLate ? "bg-red-500 text-white border-red-600 font-bold animate-pulse" :
                                isLate ? "bg-amber-500 text-stone-950 border-amber-600 font-bold" :
                                "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                              }`}>
                                <Icons.Timer className="w-3.5 h-3.5" />
                                {elapsedMinutes <= 0 ? "Just now" : `${elapsedMinutes} min`}
                              </span>
                              {isVeryLate && (
                                <span className="text-[9px] uppercase font-bold text-red-500 block mt-1 tracking-wider">
                                  🚨 Urgent Priority
                                </span>
                              )}
                              {isLate && (
                                <span className="text-[9px] uppercase font-bold text-amber-500 block mt-1 tracking-wider">
                                  ⚠️ High Priority
                                </span>
                              )}
                              {!isLate && !isVeryLate && (
                                <span className="text-[9px] uppercase font-semibold text-stone-600 dark:text-stone-400 block mt-1">
                                  Normal Priority
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Middle Metadata Box */}
                      {isCompleted ? (
                        /* Completed Order Details (NO TIMERS, NO PRIORITY BADGES) */
                        <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 grid grid-cols-2 gap-2 text-xs mb-4">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Order ID</span>
                            <span className="font-mono font-bold text-[#1D3D59] dark:text-emerald-400">
                              #{order.id}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Assigned Staff</span>
                            <span className="font-bold text-stone-800 dark:text-stone-200">
                              {order.assignedChef || "Barista"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Status</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                              {order.status}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Completed Time</span>
                            <span className="font-mono text-stone-600 dark:text-stone-300">
                              {order.completedAt 
                                ? new Date(order.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) 
                                : new Date(order.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        </div>
                      ) : isCancelled ? (
                        <div className="p-3.5 rounded-2xl bg-stone-200/50 dark:bg-stone-950/60 border border-stone-300 dark:border-stone-800 text-xs mb-4">
                          <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Cancellation Note</span>
                          <p className="text-stone-600 dark:text-stone-300 italic font-medium mt-0.5">
                            {order.cancellationReason || "Order cancelled by customer or kitchen staff"}
                          </p>
                        </div>
                      ) : (
                        /* Active & Ready Orders Prep Info Box */
                        <div className="grid grid-cols-2 gap-2 text-xs mb-4 p-3 rounded-2xl bg-stone-100 dark:bg-stone-950/60 border border-stone-200/60 dark:border-stone-800/60">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">
                              {isReady ? "Prep Time Taken" : "Est. Prep Time"}
                            </span>
                            <span className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                              <Icons.Clock className="w-3.5 h-3.5" />
                              {isReady ? `${elapsedMinutes} Mins` : `${order.estimatedPrepTimeMinutes || 10} Mins`}
                            </span>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Assigned Chef</span>
                            <select
                              value={order.assignedChef || "Head Barista"}
                              onChange={(e) => handleAssignChef(order.id, e.target.value)}
                              className="bg-transparent text-xs font-bold focus:outline-none cursor-pointer border-b border-stone-300 dark:border-stone-700 pb-0.5 text-[#C5A059]"
                            >
                              {CHEFS.map(c => (
                                <option key={c} value={c} className="bg-stone-900 text-white">{c}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}

                      {/* Food Items List */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Ordered Items</span>
                        <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="p-2 rounded-xl bg-stone-100/70 dark:bg-stone-950/40 border border-stone-200/50 dark:border-stone-800/50 space-y-1">
                              <div className="flex items-start justify-between text-xs gap-3">
                                <div className="flex items-start gap-1.5 min-w-0">
                                  <span className={`w-3.5 h-3.5 border flex items-center justify-center rounded-[2px] p-[2.5px] mt-0.5 shrink-0 ${item.isVeg ? "border-green-600" : "border-red-700"}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${item.isVeg ? "bg-green-600" : "bg-red-700"}`} />
                                  </span>
                                  <p className="font-bold truncate leading-tight text-stone-900 dark:text-stone-100">
                                    {item.name}
                                  </p>
                                </div>
                                <span className="font-bold shrink-0 font-mono text-emerald-600 dark:text-emerald-400">
                                  x{item.quantity}
                                </span>
                              </div>

                              {item.selectedVariantName && (
                                <span className="text-[10px] text-[#C5A059] font-bold block ml-5">
                                  Option: {item.selectedVariantName}
                                </span>
                              )}
                              {item.selectedAddonsNames && item.selectedAddonsNames.length > 0 && (
                                <span className="text-[10px] text-stone-600 dark:text-stone-400 block ml-5">
                                  Addons: {item.selectedAddonsNames.join(", ")}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Quick Preferences / Kitchen Notes */}
                      {(order.specialInstructions || (order.quickPrefs && order.quickPrefs.length > 0)) && (
                        <div className="mt-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl p-2.5 text-xs text-amber-700 dark:text-amber-300 space-y-1">
                          {order.quickPrefs && order.quickPrefs.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {order.quickPrefs.map((qp, i) => (
                                <span key={i} className="bg-amber-500/20 px-2 py-0.5 rounded-md text-[10px] font-bold">
                                  {qp}
                                </span>
                              ))}
                            </div>
                          )}
                          {order.specialInstructions && (
                            <p className="italic text-[11px]">"{order.specialInstructions}"</p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Status Controls */}
                    <div className="border-t border-stone-200 dark:border-stone-800/80 pt-4">
                      
                      <div className="flex justify-between items-center text-xs text-stone-600 dark:text-stone-400 mb-3 font-mono">
                        <span>Paid Total:</span>
                        <span className="text-[#B83A24] dark:text-amber-400 font-bold text-sm">₹{order.total.toFixed(0)}</span>
                      </div>

                      {/* Buttons Action Progression */}
                      <div className="flex gap-2">
                        {isCompleted ? (
                          <div className="w-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-xl py-2.5 text-center text-xs font-extrabold flex items-center justify-center gap-2">
                            <Icons.CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            Completed & Served
                          </div>
                        ) : isCancelled ? (
                          <div className="w-full bg-stone-500/10 text-stone-500 border border-stone-500/30 rounded-xl py-2.5 text-center text-xs font-bold flex items-center justify-center gap-2">
                            <Icons.XCircle className="w-4 h-4" />
                            Cancelled Order
                          </div>
                        ) : (
                          <>
                            {order.status === "pending" && (
                              <button
                                onClick={() => handleUpdateStatus(order.id, order.status, "next")}
                                className="flex-grow bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-sm transition-all"
                              >
                                <Icons.ThumbsUp className="w-3.5 h-3.5" />
                                Accept Order
                              </button>
                            )}

                            {order.status === "accepted" && (
                              <button
                                onClick={() => handleUpdateStatus(order.id, order.status, "next")}
                                className="flex-grow bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-bold py-2.5 px-4 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-sm transition-all"
                              >
                                <Icons.Flame className="w-3.5 h-3.5" />
                                Start Cooking
                              </button>
                            )}

                            {order.status === "preparing" && (
                              <button
                                onClick={() => handleUpdateStatus(order.id, order.status, "next")}
                                className="flex-grow bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-sm transition-all"
                              >
                                <Icons.BellRing className="w-3.5 h-3.5 animate-bounce" />
                                Mark Ready
                              </button>
                            )}

                            {order.status === "ready" && (
                              <button
                                onClick={() => handleUpdateStatus(order.id, order.status, "next")}
                                className="flex-grow bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-sm transition-all"
                              >
                                <Icons.Sparkles className="w-3.5 h-3.5" />
                                Mark Served
                              </button>
                            )}

                            <button
                              onClick={() => handleUpdateStatus(order.id, order.status, "cancel")}
                              className="p-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer border border-stone-200 dark:border-stone-700/60 transition-colors"
                              title="Archive/Cancel Order"
                            >
                              <Icons.Archive className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>

                    </div>

                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

      </main>

    </div>
  );
}
