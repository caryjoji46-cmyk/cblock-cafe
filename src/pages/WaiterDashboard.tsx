import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import * as Icons from "lucide-react";
import { restaurantStore } from "../data/store";
import { WaiterRequest, Order, TableConfig } from "../types";
import { CBlockLogo } from "../components/CBlockLogo";

export default function WaiterDashboard() {
  const [requests, setRequests] = useState<WaiterRequest[]>(restaurantStore.getWaiterRequests());
  const [orders, setOrders] = useState<Order[]>(restaurantStore.getOrders());
  const [tables, setTables] = useState<TableConfig[]>(restaurantStore.getTables());
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"requests" | "tables" | "active_orders">("requests");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "accepted" | "completed">("pending");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const lastRequestCountRef = useRef<number>(0);

  useEffect(() => {
    const updateState = () => {
      const newRequests = restaurantStore.getWaiterRequests();
      const currentPending = newRequests.filter(r => r.status === "pending").length;
      
      // Play chime on new pending request if sound is enabled
      if (soundEnabled && currentPending > lastRequestCountRef.current && lastRequestCountRef.current !== 0) {
        try {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(660, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15);
          gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.3);
        } catch (e) {
          console.log("Audio alert playback error:", e);
        }
      }
      
      lastRequestCountRef.current = currentPending;
      setRequests(newRequests);
      setOrders(restaurantStore.getOrders());
      setTables(restaurantStore.getTables());
    };

    updateState();
    const unsubscribe = restaurantStore.subscribe(updateState);
    return () => unsubscribe();
  }, [soundEnabled]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === "all") return requests;
    return requests.filter(r => r.status === statusFilter);
  }, [requests, statusFilter]);

  const pendingCount = useMemo(() => requests.filter(r => r.status === "pending").length, [requests]);

  const handleUpdateStatus = (id: string, status: WaiterRequest["status"]) => {
    restaurantStore.updateWaiterRequestStatus(id, status);
  };

  const getRequestIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "need water": return <Icons.GlassWater className="w-5 h-5 text-blue-500" />;
      case "need spoon": return <Icons.UtensilsCrossed className="w-5 h-5 text-amber-500" />;
      case "need tissue": return <Icons.Smile className="w-5 h-5 text-purple-500" />;
      case "need bill": return <Icons.Receipt className="w-5 h-5 text-emerald-500" />;
      case "need cleaning": return <Icons.Sparkles className="w-5 h-5 text-indigo-500" />;
      case "need baby chair": return <Icons.Baby className="w-5 h-5 text-pink-500" />;
      default: return <Icons.BellRing className="w-5 h-5 text-amber-500" />;
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? "bg-stone-950 text-stone-100" : "bg-[#FAF7F2] text-[#2A1B12]"} font-sans`}>
      
      {/* Top Banner & Navigation */}
      <header className={`sticky top-0 z-40 border-b ${isDarkMode ? "bg-stone-900/90 border-stone-800" : "bg-white/90 border-[#E5E1D8]"} backdrop-blur-md px-4 py-3 shadow-sm`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <CBlockLogo size={42} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#B83A24]">CBLOCK Service Terminal</span>
                {pendingCount > 0 && (
                  <span className="bg-[#B83A24] text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce">
                    {pendingCount} PENDING
                  </span>
                )}
              </div>
              <h1 className="font-serif font-bold text-xl leading-none text-stone-900 dark:text-white">Waiter Operations Dashboard</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                soundEnabled 
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400" 
                  : "bg-stone-200 dark:bg-stone-800 border-transparent text-stone-600 dark:text-stone-400"
              }`}
            >
              {soundEnabled ? <Icons.Volume2 className="w-4 h-4" /> : <Icons.VolumeX className="w-4 h-4" />}
              {soundEnabled ? "Chime On" : "Muted"}
            </button>

            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 cursor-pointer"
            >
              {isDarkMode ? <Icons.Sun className="w-4 h-4 text-amber-400" /> : <Icons.Moon className="w-4 h-4 text-stone-700" />}
            </button>

            <Link
              to="/chef"
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold text-xs hover:bg-amber-500/20 flex items-center gap-1"
            >
              <Icons.Flame className="w-3.5 h-3.5" />
              Kitchen
            </Link>

            <Link
              to="/admin"
              className="px-3 py-1.5 rounded-xl bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-semibold text-xs hover:bg-stone-300 dark:hover:bg-stone-700 flex items-center gap-1"
            >
              <Icons.Sliders className="w-3.5 h-3.5" />
              Admin
            </Link>

          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        
        {/* Navigation Tabs & Status Filter */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-stone-200/60 dark:bg-stone-900 border border-stone-300/60 dark:border-stone-800 w-full md:w-auto">
            <button
              onClick={() => setActiveTab("requests")}
              className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "requests" 
                  ? "bg-white dark:bg-stone-800 text-[#2A1B12] dark:text-white shadow-sm" 
                  : "text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              <Icons.BellRing className="w-4 h-4 text-[#C5A059]" />
              Table Calls ({requests.length})
            </button>

            <button
              onClick={() => setActiveTab("tables")}
              className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "tables" 
                  ? "bg-white dark:bg-stone-800 text-[#2A1B12] dark:text-white shadow-sm" 
                  : "text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              <Icons.Grid className="w-4 h-4 text-blue-500" />
              Floor Layout ({tables.length})
            </button>

            <button
              onClick={() => setActiveTab("active_orders")}
              className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "active_orders" 
                  ? "bg-white dark:bg-stone-800 text-[#2A1B12] dark:text-white shadow-sm" 
                  : "text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              <Icons.ShoppingBag className="w-4 h-4 text-emerald-500" />
              Serving Stream ({orders.filter(o => o.status !== "completed" && o.status !== "cancelled").length})
            </button>
          </div>

          {activeTab === "requests" && (
            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
              {(["pending", "accepted", "completed", "all"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    statusFilter === st 
                      ? "bg-[#2A1B12] text-white dark:bg-[#C5A059] dark:text-stone-950" 
                      : "bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}

        </div>

        {/* Tab 1: Live Table Calls & Service Requests */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            
            {filteredRequests.length === 0 ? (
              <div className="p-12 text-center rounded-3xl border border-dashed border-stone-300 dark:border-stone-800 bg-white/50 dark:bg-stone-900/50 space-y-3">
                <Icons.Smile className="w-12 h-12 text-stone-400 dark:text-stone-600 mx-auto" />
                <h3 className="font-serif font-bold text-lg">No {statusFilter !== "all" ? statusFilter : ""} requests right now</h3>
                <p className="text-xs text-stone-600 dark:text-stone-400">All customer requests across tables are fully attended to!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {filteredRequests.map((req) => (
                    <motion.div
                      key={req.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`p-5 rounded-3xl border transition-all relative overflow-hidden shadow-sm ${
                        req.status === "pending"
                          ? "bg-amber-500/5 border-amber-500/40 ring-2 ring-amber-500/20"
                          : req.status === "accepted"
                          ? "bg-blue-500/5 border-blue-500/30"
                          : "bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 opacity-70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                            {getRequestIcon(req.requestType)}
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-[#C5A059] block tracking-wider">
                              Table {req.tableNumber}
                            </span>
                            <h3 className="font-serif font-bold text-base leading-tight">
                              {req.requestType}
                            </h3>
                          </div>
                        </div>

                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          req.status === "pending" ? "bg-amber-500 text-stone-950 animate-pulse" :
                          req.status === "accepted" ? "bg-blue-600 text-white" :
                          req.status === "completed" ? "bg-emerald-600 text-white" : "bg-stone-400 text-white"
                        }`}>
                          {req.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400 border-t border-stone-100 dark:border-stone-800/80 pt-3 mt-3">
                        <span className="flex items-center gap-1 font-mono">
                          <Icons.Clock className="w-3.5 h-3.5" />
                          {req.timestamp}
                        </span>
                        <span className="font-semibold text-stone-700 dark:text-stone-300">
                          {req.customerName || "Table Customer"}
                        </span>
                      </div>

                      {/* Action buttons */}
                      <div className="grid grid-cols-2 gap-2 mt-4">
                        {req.status === "pending" && (
                          <button
                            onClick={() => handleUpdateStatus(req.id, "accepted")}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Icons.CheckCircle2 className="w-4 h-4" />
                            Accept
                          </button>
                        )}

                        {req.status !== "completed" && (
                          <button
                            onClick={() => handleUpdateStatus(req.id, "completed")}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Icons.Check className="w-4 h-4" />
                            Complete
                          </button>
                        )}

                        <button
                          onClick={() => handleUpdateStatus(req.id, "dismissed")}
                          className="bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer col-span-2"
                        >
                          Dismiss
                        </button>
                      </div>

                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

          </div>
        )}

        {/* Tab 2: Restaurant Floor Layout */}
        {activeTab === "tables" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tables.map((tbl) => {
              const activeTableOrders = orders.filter(
                o => o.tableNumber === tbl.tableNumber && o.status !== "completed" && o.status !== "cancelled"
              );
              const isOccupied = activeTableOrders.length > 0;

              return (
                <div
                  key={tbl.id}
                  className={`p-6 rounded-3xl border transition-all ${
                    isOccupied 
                      ? "bg-amber-500/10 border-amber-500/30 ring-1 ring-amber-500/20" 
                      : "bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800"
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <span className="text-[10px] font-bold text-[#C5A059] uppercase tracking-wider block">
                        {tbl.type} • Capacity {tbl.capacity}
                      </span>
                      <h3 className="font-serif font-bold text-xl">{tbl.name}</h3>
                    </div>
                    <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase ${
                      isOccupied ? "bg-amber-500 text-stone-950" : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                    }`}>
                      {isOccupied ? "Occupied" : "Available"}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs mb-5">
                    <div className="flex justify-between text-stone-600 dark:text-stone-400 border-b border-stone-100 dark:border-stone-800 pb-2">
                      <span>Active Orders:</span>
                      <span className="font-bold text-[#2A1B12] dark:text-stone-200">{activeTableOrders.length}</span>
                    </div>
                    {isOccupied && (
                      <div className="flex justify-between text-stone-600 dark:text-stone-400">
                        <span>Latest Bill Total:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">₹{activeTableOrders.reduce((acc, o) => acc + o.total, 0).toFixed(0)}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        restaurantStore.addWaiterRequest({
                          tableNumber: tbl.tableNumber,
                          customerName: `Staff for Table ${tbl.tableNumber}`,
                          requestType: "Need Water"
                        });
                      }}
                      className="p-2 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Icons.GlassWater className="w-3.5 h-3.5 text-blue-500" />
                      Send Water
                    </button>

                    <button
                      onClick={() => {
                        restaurantStore.addWaiterRequest({
                          tableNumber: tbl.tableNumber,
                          customerName: `Staff for Table ${tbl.tableNumber}`,
                          requestType: "Need Bill"
                        });
                      }}
                      className="p-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Icons.Receipt className="w-3.5 h-3.5" />
                      Issue Bill
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Active Orders Serving Stream */}
        {activeTab === "active_orders" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {orders.filter(o => o.status !== "completed" && o.status !== "cancelled").map((ord) => (
                <div
                  key={ord.id}
                  className="p-5 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4"
                >
                  <div className="flex justify-between items-start border-b border-stone-100 dark:border-stone-800 pb-3">
                    <div>
                      <span className="text-[10px] font-bold text-[#C5A059] uppercase tracking-wider block">
                        Table 0{ord.tableNumber} • {ord.customerName}
                      </span>
                      <h4 className="font-mono font-bold text-sm">Order #{ord.id}</h4>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full uppercase bg-amber-500/10 text-amber-600 border border-amber-500/20">
                      {ord.status}
                    </span>
                  </div>

                  <ul className="space-y-1.5 text-xs">
                    {ord.items.map((it, idx) => (
                      <li key={idx} className="flex justify-between text-stone-600 dark:text-stone-300">
                        <span>{it.quantity}x {it.name}</span>
                        <span className="font-semibold">₹{(it.price * it.quantity).toFixed(0)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex justify-between items-center text-xs">
                    <span className="text-stone-600 dark:text-stone-400 font-medium">Total Bill</span>
                    <span className="font-bold text-base text-emerald-600 dark:text-emerald-400">₹{ord.total.toFixed(0)}</span>
                  </div>

                  {ord.status === "ready" && (
                    <button
                      onClick={() => restaurantStore.updateOrderStatus(ord.id, "completed")}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Icons.CheckCircle className="w-4 h-4" />
                      Mark Served & Completed
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

    </div>
  );
}
