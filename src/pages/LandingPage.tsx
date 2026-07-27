import { Link } from "react-router-dom";
import { motion } from "motion/react";
import * as Icons from "lucide-react";
import { CBlockLogo } from "../components/CBlockLogo";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#16120E] text-[#F3EEE4] font-sans overflow-x-hidden selection:bg-[#B83A24] selection:text-white">
      {/* Top Brand Accent Line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#1D3D59] via-[#B83A24] to-[#1D3D59]" />

      {/* Main Navbar */}
      <header className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between border-b border-stone-800/80">
        <CBlockLogo showText={true} className="h-11" />
        <div className="flex items-center gap-3">
          <Link
            to="/admin"
            className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-700 hover:border-[#B83A24] text-xs font-bold text-stone-200 transition-all flex items-center gap-2"
          >
            <Icons.SlidersHorizontal className="w-3.5 h-3.5 text-[#B83A24]" />
            Admin OS
          </Link>
          <Link
            to="/chef"
            className="px-4 py-2 rounded-xl bg-[#1D3D59] hover:bg-[#152e44] text-xs font-bold text-white transition-all flex items-center gap-2"
          >
            <Icons.Flame className="w-3.5 h-3.5 text-amber-400" />
            Kitchen Terminal
          </Link>
        </div>
      </header>

      {/* Hero presentation area */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Side Presentation Content */}
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 bg-[#1D3D59]/60 border border-[#1D3D59] text-stone-200 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#B83A24] animate-ping" />
            Official CBLOCK Restaurant Operating System
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-black tracking-tight leading-none text-white">
            Specialty Coffee & <br />
            <span className="text-[#B83A24] italic">Artisan Café OS</span>
          </h1>

          <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto lg:mx-0">
            Welcome to CBLOCK. A unified operating system powering single-origin arabica coffee micro-lots, zero-sugar smoothies, handcrafted mocktails, and fresh bakes with real-time kitchen terminals and management tools.
          </p>

          {/* Quick-link portals cards - Rebalanced 2-column grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto lg:mx-0 pt-2">
            <Link to="/chef" className="group">
              <div className="p-4 rounded-2xl border border-stone-800 bg-stone-900/90 hover:border-[#1D3D59] hover:shadow-xl transition-all flex items-center gap-3.5">
                <div className="p-3 bg-[#1D3D59]/40 text-amber-400 rounded-xl group-hover:scale-105 transition-transform shrink-0">
                  <Icons.Flame className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <span className="text-sm font-bold block text-white">Kitchen Terminal</span>
                  <span className="text-xs text-stone-300 block">Realtime orders stream for baristas & chefs</span>
                </div>
              </div>
            </Link>

            <Link to="/admin" className="group">
              <div className="p-4 rounded-2xl border border-stone-800 bg-stone-900/90 hover:border-[#B83A24] hover:shadow-xl transition-all flex items-center gap-3.5">
                <div className="p-3 bg-stone-800 text-stone-200 rounded-xl group-hover:scale-105 transition-transform shrink-0">
                  <Icons.ShieldCheck className="w-6 h-6 text-[#B83A24]" />
                </div>
                <div className="text-left">
                  <span className="text-sm font-bold block text-white">Admin OS</span>
                  <span className="text-xs text-stone-300 block">Menu, pricing, inventory & analytics</span>
                </div>
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-4 text-xs font-semibold text-stone-300">
            <span className="flex items-center gap-1.5">
              <Icons.Coffee className="w-4 h-4 text-[#B83A24]" />
              Single-Origin Arabica
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Icons.Zap className="w-4 h-4 text-amber-400" />
              Firebase Realtime Sync
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Icons.CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Variants & Add-ons
            </span>
          </div>
        </div>

        {/* Right Side Brand & Portals Showcase Card */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-stone-900 rounded-3xl p-6 border border-stone-800 shadow-2xl flex flex-col items-center gap-6 text-center relative overflow-hidden"
          >
            <div className="absolute top-4 right-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              System Active
            </div>

            <div className="space-y-2 pt-2">
              <CBlockLogo size={56} className="mx-auto" />
              <h3 className="font-serif text-2xl font-bold text-white tracking-tight">CBLOCK Hub</h3>
              <p className="text-stone-300 text-xs leading-relaxed px-2">
                Indiranagar 100ft Road, Bengaluru • Specialty Coffee Operating System
              </p>
            </div>

            {/* Portal Action Buttons */}
            <div className="space-y-3 w-full">
              <Link to="/chef" className="block">
                <button className="w-full bg-[#1D3D59] hover:bg-[#152e44] text-white text-xs font-bold py-3.5 px-4 rounded-xl transition-all cursor-pointer flex items-center justify-between shadow-md group">
                  <span className="flex items-center gap-2">
                    <Icons.Flame className="w-4 h-4 text-amber-400" />
                    Launch Kitchen Terminal
                  </span>
                  <Icons.ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </Link>

              <Link to="/admin" className="block">
                <button className="w-full bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-bold py-3.5 px-4 rounded-xl transition-all cursor-pointer flex items-center justify-between group">
                  <span className="flex items-center gap-2">
                    <Icons.SlidersHorizontal className="w-4 h-4 text-[#B83A24]" />
                    Launch Admin OS
                  </span>
                  <Icons.ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </Link>
            </div>

            <div className="pt-2 border-t border-stone-800/80 w-full text-left space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-300 block">
                Live System Capabilities
              </span>
              <ul className="text-xs text-stone-200 space-y-1.5 font-sans">
                <li className="flex items-center gap-2">
                  <Icons.Check className="w-3.5 h-3.5 text-[#B83A24]" />
                  <span>Real-time Order Synchronization</span>
                </li>
                <li className="flex items-center gap-2">
                  <Icons.Check className="w-3.5 h-3.5 text-[#B83A24]" />
                  <span>Custom Milk & Syrup Variant Engine</span>
                </li>
                <li className="flex items-center gap-2">
                  <Icons.Check className="w-3.5 h-3.5 text-[#B83A24]" />
                  <span>Order Completion & Kitchen Workflows</span>
                </li>
              </ul>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="bg-stone-950 border-t border-b border-stone-800/80 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto space-y-2 mb-12">
            <span className="text-[10px] uppercase font-bold text-[#B83A24] tracking-widest block">
              Specialty Café Infrastructure
            </span>
            <h2 className="font-serif text-3xl font-bold tracking-tight text-white">
              Engineered for Specialty Coffee & Dining
            </h2>
            <p className="text-stone-300 text-xs">
              Complete real-time synchronization between Customer, Kitchen, Waitstaff, and Cashier
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3 p-5 rounded-2xl bg-stone-900 border border-stone-800 text-center md:text-left">
              <div className="w-10 h-10 bg-[#B83A24]/20 text-[#B83A24] rounded-xl flex items-center justify-center mx-auto md:mx-0">
                <Icons.Coffee className="w-5 h-5" />
              </div>
              <h4 className="font-serif font-bold text-lg text-white">Custom Drink Variants & Add-ons</h4>
              <p className="text-stone-300 text-xs leading-relaxed">
                Hot & Iced coffee variants, almond milk, extra espresso shots, syrups, and sugar levels customized seamlessly by guests.
              </p>
            </div>

            <div className="space-y-3 p-5 rounded-2xl bg-stone-900 border border-stone-800 text-center md:text-left">
              <div className="w-10 h-10 bg-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center mx-auto md:mx-0">
                <Icons.Flame className="w-5 h-5 animate-pulse" />
              </div>
              <h4 className="font-serif font-bold text-lg text-white">Live Kitchen Terminal</h4>
              <p className="text-stone-300 text-xs leading-relaxed">
                Orders stream instantly to baristas and chefs with audio alerts, prep timers, and single-click state progression.
              </p>
            </div>

            <div className="space-y-3 p-5 rounded-2xl bg-stone-900 border border-stone-800 text-center md:text-left">
              <div className="w-10 h-10 bg-[#1D3D59]/40 text-[#1D3D59] rounded-xl flex items-center justify-center mx-auto md:mx-0">
                <Icons.SlidersHorizontal className="w-5 h-5 text-stone-200" />
              </div>
              <h4 className="font-serif font-bold text-lg text-white">Full Menu Management</h4>
              <p className="text-stone-300 text-xs leading-relaxed">
                Add, edit, delete categories and food cards, change prices, toggle out-of-stock, and update offer badges live via Firebase.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Elegant Footer */}
      <footer className="py-12 text-center text-xs text-stone-300 space-y-3">
        <CBlockLogo size={36} className="mx-auto" />
        <p className="font-serif font-bold text-stone-300 text-sm">CBLOCK Specialty Coffee & Artisan Café</p>
        <p>© 2026 CBLOCK. All rights reserved. Indiranagar, Bengaluru.</p>
      </footer>
    </div>
  );
}
