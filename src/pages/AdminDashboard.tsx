import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import * as Icons from "lucide-react";
import QRCode from "react-qr-code";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";
import { restaurantStore } from "../data/store";
import { CBlockLogo } from "../components/CBlockLogo";
import { 
  MenuItem, 
  Order, 
  Category, 
  OrderStatus, 
  Customer, 
  TableConfig, 
  TableType,
  Offer, 
  Feedback, 
  RestaurantInfo,
  UserRole
} from "../types";

import { 
  filterCustomers, 
  calculateCustomerMetrics, 
  exportCustomersPDF, 
  exportCustomersExcel, 
  exportCustomersCSV, 
  CustomerFilterType 
} from "../utils/customerExportUtils";

export default function AdminDashboard() {
  // Reactive Store sync
  const [menuItems, setMenuItems] = useState<MenuItem[]>(restaurantStore.getMenuItems());
  const [categories, setCategories] = useState(restaurantStore.getCategories());
  const [orders, setOrders] = useState<Order[]>(restaurantStore.getOrders());
  const [customers, setCustomers] = useState<Customer[]>(restaurantStore.getCustomers());
  const [tables, setTables] = useState<TableConfig[]>(restaurantStore.getTables());
  const [offers, setOffers] = useState<Offer[]>(restaurantStore.getOffers());
  const [feedback, setFeedback] = useState<Feedback[]>(restaurantStore.getFeedback());
  const [restaurantInfo, setRestaurantInfo] = useState<RestaurantInfo>(restaurantStore.getRestaurantInfo());

  useEffect(() => {
    const unsubscribe = restaurantStore.subscribe(() => {
      setMenuItems(restaurantStore.getMenuItems());
      setCategories(restaurantStore.getCategories());
      setOrders(restaurantStore.getOrders());
      setCustomers(restaurantStore.getCustomers());
      setTables(restaurantStore.getTables());
      setOffers(restaurantStore.getOffers());
      setFeedback(restaurantStore.getFeedback());
      setRestaurantInfo(restaurantStore.getRestaurantInfo());
    });
    return unsubscribe;
  }, []);

  // UI Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    "overview" | "orders" | "customers" | "menu" | "categories" | "tables" | "offers" | "reports" | "feedback" | "roles" | "ai" | "settings"
  >("overview");

  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  // CRM Filter & Profile Modal State
  const [customerSearch, setCustomerSearch] = useState("");
  const [crmFilterType, setCrmFilterType] = useState<CustomerFilterType>("all");
  const [crmStartDate, setCrmStartDate] = useState("");
  const [crmEndDate, setCrmEndDate] = useState("");
  const [selectedProfileCustomer, setSelectedProfileCustomer] = useState<Customer | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Menu Form Modal State
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [menuForm, setMenuForm] = useState<Partial<MenuItem>>({
    name: "", description: "", price: 0, offerPrice: undefined, category: "", isVeg: true, isPopular: false, isChefSpecial: false, isAvailable: true, image: "", calories: 350, prepTime: "15 mins", ingredients: "", allergens: ""
  });

  // Menu Search, Filtering & Sorting State
  const [menuSearchQuery, setMenuSearchQuery] = useState("");
  const [menuFilterCategory, setMenuFilterCategory] = useState("all");
  const [menuFilterAvailability, setMenuFilterAvailability] = useState<"all" | "in_stock" | "out_of_stock">("all");
  const [menuSortBy, setMenuSortBy] = useState<"order" | "price_low" | "price_high" | "rating">("order");

  // Variant & Addon Modal State
  const [formVariants, setFormVariants] = useState<{ id: string; name: string; price: number; isDefault?: boolean }[]>([]);
  const [formAddons, setFormAddons] = useState<{ id: string; name: string; price: number }[]>([]);
  const [newVariantName, setNewVariantName] = useState("");
  const [newVariantPrice, setNewVariantPrice] = useState<number>(0);
  const [newAddonName, setNewAddonName] = useState("");
  const [newAddonPrice, setNewAddonPrice] = useState<number>(0);

  // Category Inline Creation State
  const [showInlineCatModal, setShowInlineCatModal] = useState(false);
  const [inlineCatName, setInlineCatName] = useState("");

  const handleCreateCategoryInline = async () => {
    if (!inlineCatName.trim()) return;
    const catSlug = inlineCatName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const newCategory: Category = {
      id: catSlug || `cat-${Date.now()}`,
      name: inlineCatName.trim(),
      iconName: "Utensils",
      orderIndex: categories.length + 1
    };
    await restaurantStore.addCategory(newCategory);
    setMenuForm(prev => ({ ...prev, category: newCategory.id }));
    setInlineCatName("");
    setShowInlineCatModal(false);
  };

  // Table Modal State
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableConfig | null>(null);
  const [tableForm, setTableForm] = useState<Partial<TableConfig>>({
    tableNumber: "", name: "", type: "Indoor", capacity: 4, status: "available", notes: ""
  });
  const [tableValidationError, setTableValidationError] = useState<string | null>(null);
  const [isSavingTable, setIsSavingTable] = useState(false);
  const [selectedQrTable, setSelectedQrTable] = useState<TableConfig | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrRegenKey, setQrRegenKey] = useState(0);
  const [qrToastMsg, setQrToastMsg] = useState<string | null>(null);

  // Compute clean, deduplicated and sorted tables list for UI rendering
  const uniqueTables = useMemo(() => {
    const map = new Map<string, TableConfig>();
    tables.forEach(t => {
      const numKey = (t.tableNumber || "").trim();
      if (numKey && !map.has(numKey)) {
        map.set(numKey, t);
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      const numA = parseInt(a.tableNumber, 10);
      const numB = parseInt(b.tableNumber, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.tableNumber.localeCompare(b.tableNumber);
    });
  }, [tables]);

  // Helper functions to manage active modal exclusively (prevent modal stacking)
  const closeAllModals = () => {
    setIsExportModalOpen(false);
    setSelectedProfileCustomer(null);
    setSelectedQrTable(null);
    setIsMenuModalOpen(false);
    setIsTableModalOpen(false);
    setShowInlineCatModal(false);
  };

  const openCustomerProfileModal = (customer: Customer) => {
    closeAllModals();
    setSelectedProfileCustomer(customer);
  };

  const openExportModal = () => {
    closeAllModals();
    setIsExportModalOpen(true);
  };

  const openMenuModal = (item: MenuItem | null = null) => {
    closeAllModals();
    if (item) {
      setEditingMenuItem(item);
      setMenuForm(item);
      setFormVariants(item.variants || []);
      setFormAddons(item.addons || []);
    } else {
      setEditingMenuItem(null);
      setFormVariants([]);
      setFormAddons([]);
      setMenuForm({
        name: "",
        description: "No description added.",
        price: 0,
        offerPrice: undefined,
        category: categories[0]?.id || "coffee",
        isVeg: true,
        isPopular: false,
        isChefSpecial: false,
        isAvailable: true,
        image: "",
        calories: 0,
        prepTime: "10 mins",
        ingredients: "",
        allergens: ""
      });
    }
    setIsMenuModalOpen(true);
  };

  const openTableModal = (table: TableConfig | null = null) => {
    closeAllModals();
    setTableValidationError(null);
    setIsSavingTable(false);

    if (table) {
      setEditingTable(table);
      setTableForm({
        tableNumber: table.tableNumber,
        name: table.name,
        type: table.type,
        capacity: table.capacity,
        status: table.status,
        notes: table.notes || ""
      });
    } else {
      setEditingTable(null);
      // Find smallest positive integer not currently used as a table number
      const existingNums = new Set(
        tables
          .map(t => parseInt(t.tableNumber, 10))
          .filter(n => !isNaN(n) && n > 0)
      );
      let nextNum = 1;
      while (existingNums.has(nextNum)) {
        nextNum++;
      }
      const suggestedNum = String(nextNum);

      setTableForm({
        tableNumber: suggestedNum,
        name: `Table ${suggestedNum}`,
        type: "Indoor",
        capacity: 4,
        status: "available",
        notes: ""
      });
    }
    setIsTableModalOpen(true);
  };

  const getAppOrigin = () => {
    if (typeof window !== "undefined" && window.location && window.location.origin) {
      return window.location.origin.replace(/\/$/, "");
    }
    const configuredDomain = (import.meta as any).env.VITE_APP_URL || (import.meta as any).env.VITE_PUBLIC_DOMAIN;
    if (configuredDomain && typeof configuredDomain === "string" && configuredDomain.startsWith("http")) {
      return configuredDomain.replace(/\/$/, "");
    }
    return "";
  };

  const openQrModal = (table: TableConfig) => {
    closeAllModals();
    setSelectedQrTable(table);
  };

  const handleCopyQrLink = (tableNum: string) => {
    const targetUrl = `${getAppOrigin()}/table/${tableNum}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(targetUrl).catch(() => {
        const textarea = document.createElement("textarea");
        textarea.value = targetUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      });
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = targetUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRegenerateQr = (tableNum: string) => {
    setQrRegenKey(prev => prev + 1);
    setQrToastMsg(`QR Code regenerated for Table 0${tableNum}!`);
    setTimeout(() => setQrToastMsg(null), 3000);
  };

  const handleDownloadQrImage = (tableNum: string) => {
    const svgEl = document.getElementById(`admin-qr-svg-${tableNum}`) as any;
    if (!svgEl) return;

    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#F3EEE4";
    ctx.fillRect(0, 0, 800, 800);

    ctx.strokeStyle = "#1D3D59";
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 752, 752);

    ctx.strokeStyle = "#B83A24";
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, 720, 720);

    ctx.fillStyle = "#1D3D59";
    ctx.font = "900 36px 'Impact', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CBLOCK SPECIALTY COFFEE", 400, 100);

    ctx.fillStyle = "#B83A24";
    ctx.font = "bold 18px 'Inter', sans-serif";
    ctx.fillText("Scan QR to View Menu & Order Live", 400, 140);

    const xml = new XMLSerializer().serializeToString(svgEl);
    const svg64 = btoa(xml);
    const image64 = "data:image/svg+xml;base64," + svg64;

    const img = new Image();
    img.src = image64;
    img.onload = () => {
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(29, 61, 89, 0.12)";
      ctx.shadowBlur = 30;
      ctx.fillRect(220, 180, 360, 360);

      ctx.shadowColor = "transparent";
      ctx.drawImage(img, 240, 200, 320, 320);

      ctx.fillStyle = "#1D3D59";
      ctx.font = "bold 32px 'Inter', sans-serif";
      ctx.fillText(`TABLE 0${tableNum}`, 400, 600);

      ctx.fillStyle = "#16120E";
      ctx.font = "500 16px 'Inter', sans-serif";
      ctx.fillText("Indiranagar 100ft Road, Bengaluru", 400, 640);

      ctx.fillStyle = "#B83A24";
      ctx.font = "bold 13px 'JetBrains Mono', monospace";
      ctx.fillText(`${getAppOrigin()}/table/${tableNum}`, 400, 680);

      const pngUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `cblock_table_0${tableNum}_qr_placard.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };
  };

  // Category Form State
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("Utensils");

  // Offer Form State
  const [newOfferCode, setNewOfferCode] = useState("");
  const [newOfferTitle, setNewOfferTitle] = useState("");
  const [newOfferValue, setNewOfferValue] = useState(10);

  // Order Search & Filter
  const [ordersSearch, setOrdersSearch] = useState("");
  const [orderDateFilter, setOrderDateFilter] = useState<"all" | "today" | "yesterday" | "week" | "month">("today");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all" | OrderStatus>("all");

  // Dark Mode toggle
  useEffect(() => {
    const savedTheme = localStorage.getItem("admin-theme");
    if (savedTheme === "dark") setIsDarkMode(true);
  }, []);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem("admin-theme", newMode ? "dark" : "light");
  };

  // Pre-fill categories on load if empty
  useEffect(() => {
    if (categories.length > 0 && !menuForm.category) {
      setMenuForm(prev => ({ ...prev, category: categories[0].id }));
    }
  }, [categories, menuForm.category]);

  // ================= DYNAMIC FINANCIAL & METRICS CALCULATION =================
  const metrics = useMemo(() => {
    const now = new Date();
    const todayStr = now.toDateString();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();

    const completedOrders = orders.filter(o => o.status === "completed");
    
    // Today's completed orders
    const todayCompletedOrders = completedOrders.filter(o => new Date(o.timestamp).toDateString() === todayStr);
    const todayRevenue = todayCompletedOrders.reduce((sum, o) => sum + o.total, 0);

    // Today's total placed orders
    const todayPlacedOrders = orders.filter(o => new Date(o.timestamp).toDateString() === todayStr);
    const todayCustomersCount = new Set(todayPlacedOrders.map(o => o.phoneNumber)).size;

    // Monthly Revenue
    const monthlyCompletedOrders = completedOrders.filter(o => {
      const d = new Date(o.timestamp);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    const monthlyRevenue = monthlyCompletedOrders.reduce((sum, o) => sum + o.total, 0);

    // Yearly Revenue
    const yearlyCompletedOrders = completedOrders.filter(o => new Date(o.timestamp).getFullYear() === currentYear);
    const yearlyRevenue = yearlyCompletedOrders.reduce((sum, o) => sum + o.total, 0);

    // Lifetime Revenue (ALL completed orders in database - never resets!)
    const lifetimeRevenue = completedOrders.reduce((sum, o) => sum + o.total, 0);

    // Order status counts
    const pendingOrders = orders.filter(o => o.status === "pending").length;
    const preparingOrders = orders.filter(o => o.status === "preparing").length;
    const readyOrders = orders.filter(o => o.status === "ready").length;
    const completedOrdersCount = completedOrders.length;
    const cancelledOrders = orders.filter(o => o.status === "cancelled").length;

    // Table occupancy
    const activeTableNumbers = new Set(orders.filter(o => o.status !== "completed" && o.status !== "cancelled").map(o => o.tableNumber));
    const tablesOccupied = activeTableNumbers.size;

    // Average Order Value
    const avgOrderValue = completedOrders.length > 0 ? Math.round((lifetimeRevenue / completedOrders.length) * 100) / 100 : 0;

    // Best & Least Selling Item
    const itemSalesCount: { [name: string]: number } = {};
    orders.forEach(o => {
      o.items.forEach(it => {
        itemSalesCount[it.name] = (itemSalesCount[it.name] || 0) + it.quantity;
      });
    });

    const sortedItems = Object.entries(itemSalesCount).sort((a, b) => b[1] - a[1]);
    const bestSellingItem = sortedItems.length > 0 ? sortedItems[0][0] : "None yet";
    const leastSellingItem = sortedItems.length > 1 ? sortedItems[sortedItems.length - 1][0] : "None yet";

    // Peak Hour calculation
    const hourHistogram: { [hour: number]: number } = {};
    orders.forEach(o => {
      const h = new Date(o.timestamp).getHours();
      hourHistogram[h] = (hourHistogram[h] || 0) + 1;
    });
    const peakHourVal = Object.entries(hourHistogram).sort((a, b) => b[1] - a[1])[0];
    const peakHour = peakHourVal ? `${peakHourVal[0]}:00 - ${Number(peakHourVal[0]) + 1}:00` : "N/A";

    return {
      todayRevenue,
      todayOrdersCount: todayPlacedOrders.length,
      todayCustomersCount,
      tablesOccupied,
      pendingOrders,
      preparingOrders,
      readyOrders,
      completedOrdersCount,
      cancelledOrders,
      avgOrderValue,
      bestSellingItem,
      leastSellingItem,
      peakHour,
      monthlyRevenue,
      yearlyRevenue,
      lifetimeRevenue
    };
  }, [orders]);

  // Chart Data Generators
  const revenueChartData = useMemo(() => {
    // Generate last 7 days revenue points
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('en-US', { weekday: 'short' });
      const fullDateStr = d.toDateString();

      const dayRevenue = orders
        .filter(o => o.status === "completed" && new Date(o.timestamp).toDateString() === fullDateStr)
        .reduce((sum, o) => sum + o.total, 0);

      days.push({ day: dateStr, revenue: dayRevenue });
    }
    return days;
  }, [orders]);

  const orderTrafficData = useMemo(() => {
    const hours = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
    return hours.map(h => {
      const count = orders.filter(o => new Date(o.timestamp).getHours() === h).length;
      return { hour: `${h}:00`, orders: count };
    });
  }, [orders]);

  const customerGrowthData = useMemo(() => {
    const total = customers.length;
    if (total === 0) {
      return [
        { week: "W1", customers: 0 },
        { week: "W2", customers: 0 },
        { week: "W3", customers: 0 },
        { week: "W4", customers: 0 }
      ];
    }
    return [
      { week: "W1", customers: Math.min(total, Math.floor(total * 0.25)) },
      { week: "W2", customers: Math.min(total, Math.floor(total * 0.50)) },
      { week: "W3", customers: Math.min(total, Math.floor(total * 0.75)) },
      { week: "W4", customers: total }
    ];
  }, [customers]);

  // Filtered Orders Calculation
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const todayStr = now.toDateString();

    return orders.filter(o => {
      const orderDate = new Date(o.timestamp);
      
      let matchesDate = true;
      if (orderDateFilter === "today") {
        matchesDate = orderDate.toDateString() === todayStr;
      } else if (orderDateFilter === "yesterday") {
        const yest = new Date(now);
        yest.setDate(yest.getDate() - 1);
        matchesDate = orderDate.toDateString() === yest.toDateString();
      } else if (orderDateFilter === "week") {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        matchesDate = orderDate >= weekAgo;
      } else if (orderDateFilter === "month") {
        matchesDate = orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
      }

      let matchesStatus = orderStatusFilter === "all" || o.status === orderStatusFilter;

      let matchesSearch = 
        o.id.toLowerCase().includes(ordersSearch.toLowerCase()) ||
        o.tableNumber.includes(ordersSearch) ||
        o.phoneNumber.includes(ordersSearch) ||
        (o.customerName && o.customerName.toLowerCase().includes(ordersSearch.toLowerCase()));

      return matchesDate && matchesStatus && matchesSearch;
    });
  }, [orders, orderDateFilter, orderStatusFilter, ordersSearch]);

  // Filtered CRM Customers & Report Metrics
  const filteredCustomers = useMemo(() => {
    return filterCustomers(customers, orders, {
      filterType: crmFilterType,
      customStartDate: crmStartDate,
      customEndDate: crmEndDate,
      searchQuery: customerSearch
    });
  }, [customers, orders, crmFilterType, crmStartDate, crmEndDate, customerSearch]);

  const crmSummaryMetrics = useMemo(() => {
    return calculateCustomerMetrics(filteredCustomers);
  }, [filteredCustomers]);

  // Filtered & Sorted Menu Catalog
  const filteredMenuItems = useMemo(() => {
    let result = menuItems.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(menuSearchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(menuSearchQuery.toLowerCase());

      const matchesCat = menuFilterCategory === "all" || item.category === menuFilterCategory;

      let matchesAvail = true;
      if (menuFilterAvailability === "in_stock") matchesAvail = item.isAvailable;
      if (menuFilterAvailability === "out_of_stock") matchesAvail = !item.isAvailable;

      return matchesSearch && matchesCat && matchesAvail;
    });

    if (menuSortBy === "price_low") {
      result.sort((a, b) => (a.offerPrice ?? a.price) - (b.offerPrice ?? b.price));
    } else if (menuSortBy === "price_high") {
      result.sort((a, b) => (b.offerPrice ?? b.price) - (a.offerPrice ?? a.price));
    } else if (menuSortBy === "rating") {
      result.sort((a, b) => (b.rating || 5) - (a.rating || 5));
    }

    return result;
  }, [menuItems, menuSearchQuery, menuFilterCategory, menuFilterAvailability, menuSortBy]);

  // Menu Handlers
  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuForm.name || !menuForm.price) return;

    if (editingMenuItem) {
      const updated: MenuItem = {
        ...editingMenuItem,
        name: menuForm.name,
        description: menuForm.description || "No description added.",
        price: Number(menuForm.price) || 0,
        offerPrice: menuForm.offerPrice ? Number(menuForm.offerPrice) : undefined,
        category: menuForm.category || categories[0]?.id || "coffee",
        isVeg: menuForm.isVeg !== undefined ? !!menuForm.isVeg : true,
        isPopular: !!menuForm.isPopular,
        isChefSpecial: !!menuForm.isChefSpecial,
        isAvailable: menuForm.isAvailable !== undefined ? !!menuForm.isAvailable : true,
        image: menuForm.image || "",
        calories: Number(menuForm.calories) || 0,
        prepTime: menuForm.prepTime || "10 mins",
        ingredients: menuForm.ingredients || "",
        allergens: menuForm.allergens || "",
        variants: formVariants,
        addons: formAddons,
        updatedAt: new Date().toISOString()
      };
      await restaurantStore.updateMenuItem(updated);
    } else {
      const created: MenuItem = {
        id: `item-${Date.now()}`,
        name: menuForm.name,
        description: menuForm.description || "No description added.",
        price: Number(menuForm.price) || 0,
        offerPrice: menuForm.offerPrice ? Number(menuForm.offerPrice) : undefined,
        category: menuForm.category || categories[0]?.id || "coffee",
        isVeg: menuForm.isVeg !== undefined ? !!menuForm.isVeg : true,
        isPopular: !!menuForm.isPopular,
        isChefSpecial: !!menuForm.isChefSpecial,
        isAvailable: true,
        image: menuForm.image || "",
        calories: Number(menuForm.calories) || 0,
        prepTime: menuForm.prepTime || "10 mins",
        ingredients: menuForm.ingredients || "",
        allergens: menuForm.allergens || "",
        variants: formVariants,
        addons: formAddons,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await restaurantStore.addMenuItem(created);
    }

    setIsMenuModalOpen(false);
    setEditingMenuItem(null);
  };

  const handleExportMenuCSV = () => {
    const headers = ["ID", "Name", "Category", "Price", "OfferPrice", "Available", "Description", "Image"];
    const rows = menuItems.map(item => [
      item.id,
      `"${item.name.replace(/"/g, '""')}"`,
      item.category,
      item.price,
      item.offerPrice || "",
      item.isAvailable,
      `"${item.description.replace(/"/g, '""')}"`,
      `"${item.image}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `royal_spoon_menu_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Table Handlers
  const handleSaveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingTable) return;

    const rawNum = tableForm.tableNumber ? String(tableForm.tableNumber).trim() : "";
    if (!rawNum) {
      setTableValidationError("Table number is required.");
      return;
    }

    // Check if table number already exists (excluding current table if editing)
    const isDuplicateNum = tables.some(
      t => t.tableNumber.trim() === rawNum && t.id !== editingTable?.id
    );

    if (isDuplicateNum) {
      setTableValidationError(`Table Number "${rawNum}" already exists! Please choose a unique table number.`);
      return;
    }

    setIsSavingTable(true);
    setTableValidationError(null);

    try {
      const tableId = editingTable ? editingTable.id : `table-${rawNum}`;
      const tbl: TableConfig = {
        id: tableId,
        tableNumber: rawNum,
        name: tableForm.name?.trim() || `Table ${rawNum}`,
        type: (tableForm.type as TableType) || "Indoor",
        capacity: Number(tableForm.capacity) > 0 ? Number(tableForm.capacity) : 4,
        status: tableForm.status || "available",
        notes: tableForm.notes?.trim() || ""
      };

      if (editingTable) {
        await restaurantStore.updateTable(tbl);
      } else {
        await restaurantStore.addTable(tbl);
      }

      setIsTableModalOpen(false);
      setEditingTable(null);
    } catch (err) {
      console.error("Error saving table:", err);
      setTableValidationError("An error occurred while saving the table. Please try again.");
    } finally {
      setIsSavingTable(false);
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? "bg-stone-950 text-stone-100" : "bg-[#FAF7F2] text-[#2A1B12]"} font-sans flex flex-col md:flex-row`}>
      
      {/* Sidebar Navigation */}
      <aside className={`w-full md:w-64 border-r ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-[#E5E1D8]"} p-4 flex flex-col justify-between shrink-0`}>
        <div className="space-y-6">
          
          <div className="flex items-center gap-3 px-2">
            <CBlockLogo size={42} />
            <div>
              <h2 className="font-serif font-bold text-lg leading-tight text-white">CBLOCK</h2>
              <span className="text-[10px] uppercase tracking-widest text-[#B83A24] font-bold block">CAFÉ OPERATING SYSTEM</span>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              { id: "overview", label: "Operations Overview", icon: "LayoutDashboard" },
              { id: "orders", label: "Order Completion", icon: "CheckSquare" },
              { id: "customers", label: "Customer CRM", icon: "Users" },
              { id: "menu", label: "Menu Catalog", icon: "Utensils" },
              { id: "categories", label: "Category Management", icon: "Grid" },
              { id: "tables", label: "Table & QR Management", icon: "QrCode" },
              { id: "offers", label: "Offers & Coupons", icon: "Ticket" },
              { id: "reports", label: "Reports & Analytics", icon: "BarChart3" },
              { id: "feedback", label: "Customer Feedback", icon: "Star" },
              { id: "roles", label: "Roles & Permissions", icon: "ShieldCheck" },
              { id: "ai", label: "AI Business Insights", icon: "Sparkles" },
              { id: "settings", label: "System Settings", icon: "Settings" }
            ].map((nav) => {
              const IconComp = (Icons as any)[nav.icon] || Icons.Circle;
              const isActive = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  onClick={() => setActiveTab(nav.id as any)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
                    isActive
                      ? "bg-[#2A1B12] text-white dark:bg-[#C5A059] dark:text-stone-950 shadow-sm"
                      : "text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                  }`}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span>{nav.label}</span>
                </button>
              );
            })}
          </nav>

        </div>

        {/* Bottom controls */}
        <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2">
          <button
            onClick={toggleDarkMode}
            className="w-full py-2.5 px-3 rounded-xl border border-stone-200 dark:border-stone-800 text-xs font-bold flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {isDarkMode ? <Icons.Sun className="w-4 h-4 text-amber-400" /> : <Icons.Moon className="w-4 h-4 text-stone-600" />}
              <span>{isDarkMode ? "Light Theme" : "Dark Theme"}</span>
            </span>
          </button>

          <Link to="/" className="block">
            <button className="w-full py-2.5 px-3 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-bold hover:bg-stone-200 transition-all flex items-center justify-center gap-2">
              <Icons.Home className="w-4 h-4" />
              Main Landing
            </button>
          </Link>
        </div>
      </aside>

      {/* Main Admin Dashboard View Content */}
      <main className="flex-1 p-6 max-w-7xl mx-auto space-y-6 overflow-x-hidden">
        
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#C5A059]">Stripe & Shopify Style Operations</span>
            <h1 className="font-serif font-bold text-2xl capitalize">{activeTab.replace("_", " ")}</h1>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/chef">
              <button className="px-3.5 py-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold hover:bg-amber-500/20 flex items-center gap-1.5 cursor-pointer">
                <Icons.Flame className="w-4 h-4" /> Kitchen OS
              </button>
            </Link>
            <Link to="/waiter">
              <button className="px-3.5 py-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold hover:bg-blue-500/20 flex items-center gap-1.5 cursor-pointer">
                <Icons.ConciergeBell className="w-4 h-4" /> Waiter OS
              </button>
            </Link>
          </div>
        </div>

        {/* TAB 1: OPERATIONS OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            
            {/* Top Operational Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <div className={`p-5 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} shadow-xs space-y-2`}>
                <div className="flex justify-between items-center text-stone-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Today's Orders</span>
                  <Icons.ShoppingBag className="w-5 h-5 text-blue-500" />
                </div>
                <div className="text-2xl font-serif font-bold text-blue-600 font-mono">
                  {metrics.todayOrdersCount}
                </div>
                <p className="text-[10px] text-stone-400">Placed today across all café tables.</p>
              </div>

              <div className={`p-5 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} shadow-xs space-y-2`}>
                <div className="flex justify-between items-center text-stone-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Completed Orders</span>
                  <Icons.CheckCircle2 className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="text-2xl font-serif font-bold text-emerald-600 font-mono">
                  {metrics.completedOrdersCount}
                </div>
                <p className="text-[10px] text-stone-400">Successfully fulfilled by kitchen & staff.</p>
              </div>

              <div className={`p-5 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} shadow-xs space-y-2`}>
                <div className="flex justify-between items-center text-stone-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Cancelled Orders</span>
                  <Icons.XCircle className="w-5 h-5 text-red-500" />
                </div>
                <div className="text-2xl font-serif font-bold text-red-600 font-mono">
                  {metrics.cancelledOrders}
                </div>
                <p className="text-[10px] text-stone-400">Orders voided or rejected.</p>
              </div>

              <div className="p-5 rounded-3xl bg-gradient-to-br from-[#2A1B12] via-stone-900 to-[#2A1B12] text-white border border-[#C5A059] shadow-lg space-y-2">
                <div className="flex justify-between items-center text-[#C5A059]">
                  <span className="text-xs font-bold uppercase tracking-wider">Occupied Tables</span>
                  <Icons.QrCode className="w-5 h-5" />
                </div>
                <div className="text-2xl font-serif font-bold text-[#C5A059] font-mono">
                  {metrics.tablesOccupied} / {tables.length}
                </div>
                <p className="text-[10px] text-stone-300">Active dining tables with open orders.</p>
              </div>

            </div>

            {/* Sub Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-stone-900/60">
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Pending Orders</span>
                <span className="text-xl font-bold font-mono text-amber-600">{metrics.pendingOrders}</span>
              </div>

              <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-stone-900/60">
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Preparing in Kitchen</span>
                <span className="text-xl font-bold font-mono text-blue-600">{metrics.preparingOrders}</span>
              </div>

              <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-stone-900/60">
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Ready for Pickup</span>
                <span className="text-xl font-bold font-mono text-purple-600">{metrics.readyOrders}</span>
              </div>

              <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-stone-900/60">
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Today's Diners</span>
                <span className="text-xl font-bold font-mono">{metrics.todayCustomersCount}</span>
              </div>

              <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-stone-900/60">
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Peak Hour</span>
                <span className="text-xs font-bold text-[#C5A059] block mt-1">{metrics.peakHour}</span>
              </div>

              <div className="p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-stone-900/60">
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Top Item</span>
                <span className="text-xs font-bold text-stone-700 dark:text-stone-200 truncate block mt-1">{metrics.bestSellingItem}</span>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              <div className={`p-6 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} shadow-xs space-y-4`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-serif font-bold text-base">Hourly Order Traffic Density</h3>
                  <span className="text-xs font-bold text-[#C5A059]">Live Peak Tracking</span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={orderTrafficData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                      <XAxis dataKey="hour" stroke="#888888" fontSize={11} />
                      <YAxis stroke="#888888" fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#1D3D59" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`p-6 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} shadow-xs space-y-4`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-serif font-bold text-base">Customer Visits & Growth</h3>
                  <span className="text-xs font-bold text-emerald-600">Weekly Guest Flow</span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={customerGrowthData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                      <XAxis dataKey="week" stroke="#888888" fontSize={11} />
                      <YAxis stroke="#888888" fontSize={11} />
                      <Tooltip />
                      <Line type="monotone" dataKey="customers" stroke="#C5A059" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: ORDER COMPLETION DASHBOARD */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            
            {/* Header Description & Search Bar */}
            <div className={`p-5 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4`}>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <h2 className="font-serif font-bold text-lg">Order Completion Dashboard</h2>
                  <p className="text-xs text-stone-500">Track incoming table orders and mark orders complete as staff serves guests.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600">
                    {filteredOrders.filter(o => o.status !== "completed" && o.status !== "cancelled").length} Active Orders
                  </span>
                </div>
              </div>

              {/* Toolbar Controls */}
              <div className="flex flex-col md:flex-row gap-3 justify-between items-center pt-2">
                
                {/* Search Input */}
                <div className="relative w-full md:w-80">
                  <Icons.Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Search table, customer name, phone, or order ID..."
                    value={ordersSearch}
                    onChange={(e) => setOrdersSearch(e.target.value)}
                    className={`w-full py-2.5 pl-10 pr-3 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-stone-800"}`}
                  />
                </div>

                {/* Status Filter Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                  <span className="text-[10px] font-bold uppercase text-stone-400 shrink-0 mr-1">Status:</span>
                  {(["all", "pending", "preparing", "ready", "completed", "cancelled"] as const).map(st => (
                    <button
                      key={st}
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                        orderStatusFilter === st
                          ? "bg-[#1D3D59] text-white dark:bg-[#C5A059] dark:text-stone-950 shadow-xs"
                          : "bg-stone-100 dark:bg-stone-800 text-stone-500 hover:text-stone-800"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {/* Date Period Filter */}
                <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto">
                  <span className="text-[10px] font-bold uppercase text-stone-400 shrink-0 mr-1">Period:</span>
                  {(["today", "yesterday", "week", "month", "all"] as const).map(p => (
                    <button
                      key={p}
                      onClick={() => setOrderDateFilter(p)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                        orderDateFilter === p
                          ? "bg-[#2A1B12] text-white dark:bg-[#C5A059] dark:text-stone-950"
                          : "bg-stone-100 dark:bg-stone-800 text-stone-500"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

              </div>
            </div>

            {/* Orders Table */}
            <div className={`rounded-3xl border overflow-hidden ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-400" : "bg-stone-50 border-stone-200 text-stone-500"} uppercase font-bold text-[10px]`}>
                    <tr>
                      <th className="p-4">Table</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Order Number</th>
                      <th className="p-4">Items Ordered</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Times</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-stone-400 italic">
                          No matching orders found.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord, ordIdx) => (
                        <tr key={ord.id ? `order-${ord.id}` : `order-idx-${ordIdx}`} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/50">
                          <td className="p-4">
                            <span className="px-3 py-1 rounded-xl bg-[#1D3D59]/10 text-[#1D3D59] dark:text-amber-400 font-bold font-mono text-xs block w-max">
                              Table {ord.tableNumber}
                            </span>
                          </td>
                          <td className="p-4">
                            <p className="font-bold text-stone-900 dark:text-stone-100">{ord.customerName || "Diner"}</p>
                            <span className="text-[10px] text-stone-400 font-mono">{ord.phoneNumber}</span>
                          </td>
                          <td className="p-4 font-mono font-bold text-amber-600">
                            #{ord.id}
                          </td>
                          <td className="p-4 max-w-xs">
                            <p className="font-bold text-xs">{ord.items.length} items</p>
                            <div className="text-[11px] text-stone-500 dark:text-stone-400 space-y-0.5 mt-1">
                              {ord.items.map((it, idx) => (
                                <div key={idx} className="flex justify-between gap-2">
                                  <span>{it.quantity}x {it.name}</span>
                                  {it.selectedVariant && <span className="text-[9px] text-amber-600 font-semibold">({it.selectedVariant.name})</span>}
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              ord.status === "completed" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" :
                              ord.status === "preparing" ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" :
                              ord.status === "ready" ? "bg-purple-500/10 text-purple-600 border border-purple-500/20" :
                              ord.status === "cancelled" ? "bg-red-500/10 text-red-600 border border-red-500/20" :
                              "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                            }`}>
                              {ord.status}
                            </span>
                          </td>
                          <td className="p-4 space-y-0.5 text-[10px] text-stone-400 font-mono">
                            <div>Placed: {new Date(ord.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                            {ord.completedAt && (
                              <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                Done: {new Date(ord.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            )}
                          </td>
                          <td className="p-4 text-right">
                            {ord.status !== "completed" && ord.status !== "cancelled" ? (
                              <button
                                onClick={() => restaurantStore.updateOrderStatus(ord.id, "completed")}
                                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer ml-auto transition-all"
                              >
                                <Icons.CheckCircle2 className="w-4 h-4" />
                                <span>Mark Completed</span>
                              </button>
                            ) : ord.status === "completed" ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                                <Icons.Check className="w-4 h-4" /> Served
                              </span>
                            ) : (
                              <span className="text-stone-400 font-bold text-xs">Cancelled</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: CUSTOMER MANAGEMENT (CRM) */}
        {activeTab === "customers" && (
          <div className="space-y-6">

            {/* CRM Report Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Total Customers</p>
                <p className="text-xl font-extrabold text-[#1D3D59] dark:text-stone-100 mt-1">{crmSummaryMetrics.totalCustomers}</p>
                <span className="text-[10px] text-stone-400">In Database</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">New Customers</p>
                <p className="text-xl font-extrabold text-emerald-600 mt-1">{crmSummaryMetrics.newCustomers}</p>
                <span className="text-[10px] text-stone-400">First-time diners</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Returning</p>
                <p className="text-xl font-extrabold text-blue-600 mt-1">{crmSummaryMetrics.returningCustomers}</p>
                <span className="text-[10px] text-stone-400">&gt; 1 Visit</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-500">VIP Members</p>
                <p className="text-xl font-extrabold text-amber-600 mt-1">{crmSummaryMetrics.vipCustomers}</p>
                <span className="text-[10px] text-stone-400">Loyalty Guests</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-500">Avg Spend / Guest</p>
                <p className="text-xl font-extrabold text-purple-600 font-mono mt-1">₹{crmSummaryMetrics.averageSpending.toFixed(0)}</p>
                <span className="text-[10px] text-stone-400">Per Customer</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800 text-amber-400" : "bg-amber-500/10 border-amber-500/30 text-amber-700"}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">Total Revenue</p>
                <p className="text-xl font-extrabold font-mono mt-1">₹{crmSummaryMetrics.totalRevenue.toFixed(0)}</p>
                <span className="text-[10px] opacity-70">Selected Guests</span>
              </div>
            </div>

            {/* CRM Search & Filter Toolbar */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} flex flex-col md:flex-row justify-between items-center gap-4`}>
              
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                {/* Search Input */}
                <div className="relative w-full sm:w-64">
                  <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Search name or mobile..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className={`w-full py-2 pl-9 pr-3 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                {/* Date / Status Filter Dropdown */}
                <select
                  value={crmFilterType}
                  onChange={(e) => setCrmFilterType(e.target.value as CustomerFilterType)}
                  className={`py-2 px-3 text-xs rounded-xl border font-bold focus:outline-none focus:border-[#C5A059] cursor-pointer ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-200" : "bg-stone-50 border-stone-200 text-stone-800"}`}
                >
                  <option value="all">All Customers</option>
                  <option value="vip">VIP Customers Only</option>
                  <option value="today">Today's Guests</option>
                  <option value="this_week">This Week</option>
                  <option value="this_month">This Month</option>
                  <option value="custom">Custom Date Range</option>
                </select>

                {/* Custom Date Pickers */}
                {crmFilterType === "custom" && (
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={crmStartDate}
                      onChange={(e) => setCrmStartDate(e.target.value)}
                      className={`py-1.5 px-2 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-200" : "bg-stone-50 border-stone-200 text-stone-800"}`}
                    />
                    <span className="text-xs text-stone-400">to</span>
                    <input
                      type="date"
                      value={crmEndDate}
                      onChange={(e) => setCrmEndDate(e.target.value)}
                      className={`py-1.5 px-2 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-200" : "bg-stone-50 border-stone-200 text-stone-800"}`}
                    />
                  </div>
                )}
              </div>

              {/* Export Customers Button */}
              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                <button
                  onClick={() => openExportModal()}
                  className="px-4 py-2.5 rounded-xl bg-[#1D3D59] hover:bg-[#152e44] text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer transition-all"
                >
                  <Icons.Download className="w-4 h-4 text-amber-400" />
                  <span>Export Customers ({filteredCustomers.length})</span>
                </button>
              </div>

            </div>

            {/* Customers Data Table */}
            <div className={`rounded-3xl border overflow-hidden ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-400" : "bg-stone-50 border-stone-200 text-stone-500"} uppercase font-bold text-[10px]`}>
                    <tr>
                      <th className="p-4">Customer Name</th>
                      <th className="p-4">Mobile Number</th>
                      <th className="p-4">Visits</th>
                      <th className="p-4">Total Orders</th>
                      <th className="p-4">Total Spent</th>
                      <th className="p-4">Avg Bill</th>
                      <th className="p-4">Favorite Dish</th>
                      <th className="p-4">Status Tag</th>
                      <th className="p-4">Last Visit</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="p-8 text-center text-stone-400">
                          No customers found matching the search or filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((cust, custIdx) => (
                        <tr 
                          key={cust.id ? `cust-${cust.id}` : `cust-idx-${custIdx}`} 
                          onClick={() => openCustomerProfileModal(cust)}
                          className="hover:bg-stone-50/80 dark:hover:bg-stone-800/50 cursor-pointer transition-colors"
                        >
                          <td className="p-4 font-bold text-[#1D3D59] dark:text-stone-100">{cust.name}</td>
                          <td className="p-4 font-mono">+91 {cust.phone}</td>
                          <td className="p-4 font-bold">{cust.visitsCount || 1} visits</td>
                          <td className="p-4 font-bold font-mono">{cust.totalOrders || 1}</td>
                          <td className="p-4 font-bold font-mono text-emerald-600">₹{(cust.totalSpent || 0).toFixed(0)}</td>
                          <td className="p-4 font-mono text-stone-500">₹{(cust.averageBill || cust.totalSpent || 0).toFixed(0)}</td>
                          <td className="p-4 text-amber-600 font-semibold">{cust.favoriteFood || "Cold Coffee"}</td>
                          <td className="p-4">
                            <div className="flex flex-col gap-1 items-start">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30 flex items-center gap-1">
                                <Icons.UserCheck className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                Active Customer
                              </span>
                              {cust.isVip && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-[#B83A24]/10 text-[#B83A24] border border-[#B83A24]/20">
                                  👑 VIP
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-stone-400 font-mono">
                            {cust.lastVisit ? new Date(cust.lastVisit).toLocaleDateString("en-IN") : "Today"}
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openCustomerProfileModal(cust);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-bold text-xs flex items-center gap-1.5 ml-auto cursor-pointer"
                            >
                              <Icons.Eye className="w-3.5 h-3.5 text-amber-500" />
                              Profile
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: MENU MANAGEMENT */}
        {activeTab === "menu" && (
          <div className="space-y-6">
            
            {/* Action Bar & Search Header */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} flex flex-col lg:flex-row justify-between items-center gap-4`}>
              
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                <div className="relative w-full sm:w-64">
                  <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Search menu items..."
                    value={menuSearchQuery}
                    onChange={(e) => setMenuSearchQuery(e.target.value)}
                    className={`w-full py-2 pl-9 pr-3 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                <select
                  value={menuFilterCategory}
                  onChange={(e) => setMenuFilterCategory(e.target.value)}
                  className={`py-2 px-3 text-xs rounded-xl border font-semibold focus:outline-none focus:border-[#C5A059] cursor-pointer ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-200" : "bg-stone-50 border-stone-200 text-stone-800"}`}
                >
                  <option value="all">All Categories ({categories.length})</option>
                  {categories.map((c, cIdx) => (
                    <option key={c.id ? `cat-select-${c.id}` : `cat-select-idx-${cIdx}`} value={c.id}>{c.name}</option>
                  ))}
                </select>

                <select
                  value={menuFilterAvailability}
                  onChange={(e) => setMenuFilterAvailability(e.target.value as any)}
                  className={`py-2 px-3 text-xs rounded-xl border font-semibold focus:outline-none focus:border-[#C5A059] cursor-pointer ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-200" : "bg-stone-50 border-stone-200 text-stone-800"}`}
                >
                  <option value="all">All Availability</option>
                  <option value="in_stock">In Stock Only</option>
                  <option value="out_of_stock">Out of Stock Only</option>
                </select>

                <select
                  value={menuSortBy}
                  onChange={(e) => setMenuSortBy(e.target.value as any)}
                  className={`py-2 px-3 text-xs rounded-xl border font-semibold focus:outline-none focus:border-[#C5A059] cursor-pointer ${isDarkMode ? "bg-stone-950 border-stone-800 text-stone-200" : "bg-stone-50 border-stone-200 text-stone-800"}`}
                >
                  <option value="order">Default Order</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>

              <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
                <button
                  onClick={handleExportMenuCSV}
                  className="px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Icons.Download className="w-3.5 h-3.5" /> Export CSV
                </button>

                <button
                  onClick={() => openMenuModal()}
                  className="px-4 py-2 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs hover:bg-[#b08c48] cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Icons.Plus className="w-4 h-4" /> Add Item
                </button>
              </div>

            </div>

            {/* Menu Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMenuItems.map((item, index) => (
                <div
                  key={item.id ? `menu-item-${item.id}` : `menu-item-idx-${index}`}
                  className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 ${!item.isAvailable ? "opacity-60" : ""} ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}
                >
                  <div className="flex gap-4">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-20 h-20 rounded-2xl object-cover shrink-0" />
                    ) : (
                      <div className="w-20 h-20 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[#C5A059] flex flex-col items-center justify-center shrink-0">
                        <Icons.Coffee className="w-8 h-8 opacity-70" />
                        <span className="text-[9px] font-bold mt-1 uppercase tracking-wider">CBLOCK</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="font-serif font-bold text-sm">{item.name}</h4>
                        <div className="text-right">
                          {item.price && item.price > 0 ? (
                            item.offerPrice ? (
                              <div>
                                <span className="font-mono font-bold text-emerald-600 text-xs">₹{item.offerPrice}</span>
                                <span className="text-[10px] text-stone-400 line-through block font-mono">₹{item.price}</span>
                              </div>
                            ) : (
                              <span className="font-mono font-bold text-emerald-600 text-xs">₹{item.price}</span>
                            )
                          ) : item.variants && item.variants.length > 0 ? (
                            <span className="font-mono font-bold text-emerald-600 text-xs">₹{item.variants[0].price}</span>
                          ) : (
                            <span className="text-[10px] text-amber-500 font-bold bg-amber-500/10 px-2 py-0.5 rounded">Price Not Configured</span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-stone-400 line-clamp-2 mt-1">{item.description || "No description added."}</p>
                      
                      {/* Badges for variants & addons */}
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {item.variants && item.variants.length > 0 && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-[#C5A059]/10 text-[#C5A059]">
                            {item.variants.length} Variants
                          </span>
                        )}
                        {item.addons && item.addons.length > 0 && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-500">
                            {item.addons.length} Addons
                          </span>
                        )}
                        {item.isBestSeller && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600">
                            Bestseller
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center border-t border-stone-100 dark:border-stone-800 pt-2.5">
                    <button
                      onClick={() => restaurantStore.toggleMenuItemAvailability(item.id)}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-lg cursor-pointer ${item.isAvailable ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-500"}`}
                    >
                      {item.isAvailable ? "● In Stock" : "○ Out of Stock"}
                    </button>

                    <div className="flex items-center gap-1">
                      {/* Reorder Buttons */}
                      <button
                        onClick={() => restaurantStore.reorderMenuItems(index, index - 1)}
                        disabled={index === 0}
                        className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <Icons.ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => restaurantStore.reorderMenuItems(index, index + 1)}
                        disabled={index === filteredMenuItems.length - 1}
                        className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <Icons.ArrowDown className="w-3 h-3" />
                      </button>

                      {/* Duplicate Item Button */}
                      <button
                        onClick={() => restaurantStore.duplicateMenuItem(item.id)}
                        className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 cursor-pointer"
                        title="Duplicate Item"
                      >
                        <Icons.Copy className="w-3.5 h-3.5" />
                      </button>

                      {/* Edit Button */}
                      <button
                        onClick={() => openMenuModal(item)}
                        className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-600 dark:text-stone-300 cursor-pointer"
                        title="Edit Item"
                      >
                        <Icons.Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => restaurantStore.deleteMenuItem(item.id)}
                        className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 cursor-pointer"
                        title="Delete Item"
                      >
                        <Icons.Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB 5: CATEGORY MANAGEMENT */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            
            <div className={`p-5 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4 max-w-lg`}>
              <h3 className="font-serif font-bold text-base">Add New Category</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Category Name (e.g. Desserts)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className={`flex-1 p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                />
                <button
                  onClick={() => {
                    if (!newCatName.trim()) return;
                    restaurantStore.addCategory({
                      id: newCatName.toLowerCase().replace(/\s+/g, "-"),
                      name: newCatName.trim(),
                      iconName: newCatIcon
                    });
                    setNewCatName("");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs hover:bg-[#b08c48] cursor-pointer"
                >
                  Add Category
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat, idx) => (
                <div key={cat.id ? `cat-card-${cat.id}` : `cat-card-idx-${idx}`} className={`p-4 rounded-2xl border flex items-center justify-between ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#C5A059]/10 text-[#C5A059]">
                      <Icons.Folder className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">{cat.name}</h4>
                      <span className="text-[10px] text-stone-400 font-mono">ID: {cat.id}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => restaurantStore.reorderCategories(idx, idx - 1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 disabled:opacity-30 cursor-pointer text-stone-600 dark:text-stone-300"
                      title="Move Up"
                    >
                      <Icons.ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => restaurantStore.reorderCategories(idx, idx + 1)}
                      disabled={idx === categories.length - 1}
                      className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 disabled:opacity-30 cursor-pointer text-stone-600 dark:text-stone-300"
                      title="Move Down"
                    >
                      <Icons.ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => restaurantStore.deleteCategory(cat.id)}
                      className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 cursor-pointer"
                      title="Delete Category"
                    >
                      <Icons.Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB 6: TABLE & QR MANAGEMENT */}
        {activeTab === "tables" && (
          <div className="space-y-6">
            
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-serif font-bold text-lg">Tables & QR Setup</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">Manage dining tables, seating layout, and generate printed QR placards for guests.</p>
              </div>
              <button
                onClick={() => openTableModal()}
                className="px-4 py-2.5 rounded-xl bg-[#1D3D59] hover:bg-[#152e44] text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Icons.Plus className="w-4 h-4 text-amber-400" /> Add New Table
              </button>
            </div>

            {uniqueTables.length === 0 ? (
              <div className={`p-12 text-center rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <Icons.Table className="w-12 h-12 text-stone-400 mx-auto mb-3" />
                <h4 className="font-serif font-bold text-lg mb-1">No Tables Found</h4>
                <p className="text-xs text-stone-500 dark:text-stone-400 mb-4">Add your first dining table to auto-generate guest QR menu placards.</p>
                <button
                  onClick={() => openTableModal()}
                  className="px-4 py-2 bg-[#1D3D59] text-white text-xs font-bold rounded-xl"
                >
                  + Add First Table
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {uniqueTables.map((tbl) => (
                  <div
                    key={`tbl-card-${tbl.id}`}
                    className={`p-6 rounded-3xl border flex flex-col justify-between gap-4 transition-all hover:shadow-md ${isDarkMode ? "bg-stone-900 border-stone-800 text-stone-100" : "bg-white border-stone-200 text-[#2A1B12]"}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#B83A24] tracking-wider block">
                          {tbl.type} • Capacity {tbl.capacity}
                        </span>
                        <h4 className="font-serif font-bold text-xl">{tbl.name}</h4>
                        {tbl.notes && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 italic mt-0.5">
                            Note: {tbl.notes}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => openQrModal(tbl)}
                        className="p-2.5 rounded-xl bg-[#B83A24]/10 text-[#B83A24] hover:bg-[#B83A24]/20 cursor-pointer transition-all flex items-center gap-1 shrink-0"
                        title="Manage QR Placard"
                      >
                        <Icons.QrCode className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-stone-50 dark:bg-stone-950 p-2.5 rounded-2xl border border-stone-200/60 dark:border-stone-800 text-xs">
                      <span className="text-stone-600 dark:text-stone-300 font-mono text-[11px]">/table/{tbl.tableNumber}</span>
                      <button
                        onClick={() => openQrModal(tbl)}
                        className="text-[11px] font-bold text-[#1D3D59] dark:text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <Icons.QrCode className="w-3.5 h-3.5 text-[#B83A24]" />
                        Manage QR
                      </button>
                    </div>

                    <div className="flex justify-between items-center border-t border-stone-100 dark:border-stone-800 pt-3 text-xs">
                      <span className="text-stone-500 dark:text-stone-400">
                        Table No: <strong className="text-stone-800 dark:text-stone-200 font-bold">{tbl.tableNumber}</strong>
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => openTableModal(tbl)}
                          className="font-bold text-[#1D3D59] dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => restaurantStore.deleteTable(tbl.id)}
                          className="font-bold text-red-500 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* TAB 7: OFFERS & COUPONS */}
        {activeTab === "offers" && (
          <div className="space-y-6 max-w-2xl">
            
            <div className={`p-5 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4`}>
              <h3 className="font-serif font-bold text-base">Create Offer / Coupon</h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Coupon Code (e.g. ROYAL20)"
                  value={newOfferCode}
                  onChange={(e) => setNewOfferCode(e.target.value)}
                  className={`p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                />
                <input
                  type="text"
                  placeholder="Offer Title"
                  value={newOfferTitle}
                  onChange={(e) => setNewOfferTitle(e.target.value)}
                  className={`p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                />
              </div>
              <button
                onClick={() => {
                  if (!newOfferCode.trim()) return;
                  restaurantStore.addOffer({
                    id: newOfferCode.trim(),
                    code: newOfferCode.trim().toUpperCase(),
                    title: newOfferTitle.trim() || `${newOfferCode} Discount`,
                    description: "Flat discount offer for guests",
                    discountType: "percentage",
                    discountValue: 15,
                    active: true
                  });
                  setNewOfferCode("");
                  setNewOfferTitle("");
                }}
                className="w-full py-2.5 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs hover:bg-[#b08c48] cursor-pointer"
              >
                Create Offer Coupon
              </button>
            </div>

            <div className="space-y-3">
              {offers.map((off, offIdx) => (
                <div key={off.id ? `off-card-${off.id}` : `off-card-idx-${offIdx}`} className={`p-4 rounded-2xl border flex items-center justify-between ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                  <div>
                    <span className="font-mono font-bold text-amber-600 text-xs px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">{off.code}</span>
                    <h4 className="font-serif font-bold text-sm mt-1">{off.title}</h4>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => restaurantStore.toggleOffer(off.id)}
                      className={`text-xs font-bold px-3 py-1 rounded-xl ${off.active ? "bg-emerald-500/10 text-emerald-600" : "bg-stone-200 text-stone-500"}`}
                    >
                      {off.active ? "Active" : "Disabled"}
                    </button>
                    <button onClick={() => restaurantStore.deleteOffer(off.id)} className="text-red-500">
                      <Icons.Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB 8: REPORTS & ANALYTICS */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            
            {/* Top Operational Metrics Overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Today's Orders</span>
                <span className="text-xl font-extrabold text-blue-600 font-mono mt-1 block">{metrics.todayOrdersCount}</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Completed Orders</span>
                <span className="text-xl font-extrabold text-emerald-600 font-mono mt-1 block">{metrics.completedOrdersCount}</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Cancelled Orders</span>
                <span className="text-xl font-extrabold text-red-500 font-mono mt-1 block">{metrics.cancelledOrders}</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Customer Visits</span>
                <span className="text-xl font-extrabold text-purple-600 font-mono mt-1 block">{customers.length}</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Avg Prep Time</span>
                <span className="text-xl font-extrabold text-amber-600 font-mono mt-1 block">12 mins</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Peak Hour</span>
                <span className="text-xs font-bold text-[#C5A059] mt-2 block">{metrics.peakHour}</span>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} col-span-2`}>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Top Selling Item</span>
                <span className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100 truncate block mt-1">{metrics.bestSellingItem}</span>
              </div>
            </div>

            {/* Visual Analytics Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Peak Hours Traffic Density Chart */}
              <div className={`p-6 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-serif font-bold text-base">Peak Hours Order Volume</h3>
                  <span className="text-xs font-bold text-[#C5A059]">Shift Density</span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={orderTrafficData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                      <XAxis dataKey="hour" stroke="#888888" fontSize={11} />
                      <YAxis stroke="#888888" fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#1D3D59" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Customer Visits Trend */}
              <div className={`p-6 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-serif font-bold text-base">Customer Visits & Loyalty Growth</h3>
                  <span className="text-xs font-bold text-emerald-600">Weekly Guests</span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={customerGrowthData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                      <XAxis dataKey="week" stroke="#888888" fontSize={11} />
                      <YAxis stroke="#888888" fontSize={11} />
                      <Tooltip />
                      <Line type="monotone" dataKey="customers" stroke="#C5A059" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            {/* Most Ordered Items & Category Popularity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Most Ordered Items List */}
              <div className={`p-6 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4`}>
                <h3 className="font-serif font-bold text-base">Most Ordered Items Ranking</h3>
                <div className="space-y-3">
                  {menuItems.slice(0, 5).map((item, idx) => (
                    <div key={item.id} className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2.5">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-600 font-bold text-xs flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-xs">{item.name}</p>
                          <span className="text-[10px] text-stone-400 capitalize">{item.category}</span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-mono text-xs font-bold">
                        {item.isPopular ? "High Demand" : "Popular"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Popular Categories */}
              <div className={`p-6 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4`}>
                <h3 className="font-serif font-bold text-base">Most Popular Categories</h3>
                <div className="space-y-3">
                  {categories.map((cat, idx) => (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{cat.name}</span>
                        <span className="text-[#C5A059] font-mono">{100 - idx * 15}% volume</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                        <div 
                          className="h-full bg-[#1D3D59] dark:bg-[#C5A059] rounded-full"
                          style={{ width: `${Math.max(20, 100 - idx * 15)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB 9: CUSTOMER FEEDBACK */}
        {activeTab === "feedback" && (
          <div className="space-y-4">
            {feedback.length === 0 ? (
              <p className="text-stone-400 text-xs">No feedback recorded yet.</p>
            ) : (
              feedback.map((fb, fbIdx) => (
                <div key={fb.id ? `fb-card-${fb.id}` : `fb-card-idx-${fbIdx}`} className={`p-4 rounded-2xl border space-y-2 ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"}`}>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{fb.customerName || "Diner"} (Table {fb.tableNumber})</span>
                    <div className="flex gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Icons.Star key={s} className={`w-3.5 h-3.5 ${s <= fb.overallRating ? "fill-amber-400" : "text-stone-300"}`} />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-stone-400 italic">"{fb.comments}"</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 10: ROLES & PERMISSIONS */}
        {activeTab === "roles" && (
          <div className="space-y-4 max-w-2xl">
            <div className={`p-5 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-3`}>
              <h3 className="font-serif font-bold text-base">Role Matrix Config</h3>
              {["Owner", "Admin", "Manager", "Chef", "Waiter", "Cashier"].map(r => (
                <div key={r} className="flex justify-between items-center border-b border-stone-100 dark:border-stone-800 pb-2 text-xs">
                  <span className="font-bold">{r} Role</span>
                  <span className="text-[#C5A059] font-mono font-semibold">Full Access Enabled</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 11: AI BUSINESS INSIGHTS */}
        {activeTab === "ai" && (
          <div className="space-y-4 max-w-3xl">
            <div className="p-6 rounded-3xl bg-gradient-to-r from-[#2A1B12] via-stone-900 to-[#2A1B12] text-white border border-[#C5A059] space-y-4">
              <div className="flex items-center gap-2 text-[#C5A059]">
                <Icons.Sparkles className="w-6 h-6 animate-pulse" />
                <h3 className="font-serif font-bold text-xl">AI Executive Summary for Owner</h3>
              </div>
              <ul className="space-y-2.5 text-xs text-stone-200">
                <li className="flex items-start gap-2">
                  <span className="text-[#C5A059] font-bold">1. Order Trends:</span> {metrics.bestSellingItem !== 'None yet' ? `Top selling item is currently ${metrics.bestSellingItem}. Ensure sufficient Arabica micro-lot beans and fresh dairy.` : 'No live orders recorded yet today. All CBLOCK terminals ready for customer orders.'}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#C5A059] font-bold">2. Peak Shift Density:</span> {metrics.peakHour !== 'N/A' ? `Highest order volume recorded during ${metrics.peakHour}.` : 'Awaiting live order timestamps to track peak customer shift traffic.'}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#C5A059] font-bold">3. Real-Time Catalog:</span> Menu catalog, prices, and orders are synchronized strictly with Firebase Firestore in real-time.
                </li>
                </ul>
            </div>
          </div>
        )}

        {/* TAB 12: SYSTEM SETTINGS */}
        {activeTab === "settings" && (
          <div className="space-y-4 max-w-xl">
            <div className={`p-6 rounded-3xl border ${isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"} space-y-4`}>
              <h3 className="font-serif font-bold text-lg">Restaurant Metadata & Tax</h3>
              <div>
                <label className="text-xs font-bold block mb-1">Restaurant Name</label>
                <input
                  type="text"
                  value={restaurantInfo.name}
                  onChange={(e) => setRestaurantInfo({ ...restaurantInfo, name: e.target.value })}
                  className={`w-full p-2.5 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">GST Number</label>
                <input
                  type="text"
                  value={restaurantInfo.gstNumber || ""}
                  onChange={(e) => setRestaurantInfo({ ...restaurantInfo, gstNumber: e.target.value })}
                  className={`w-full p-2.5 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                />
              </div>
              <button
                onClick={() => restaurantStore.updateSettings(restaurantInfo)}
                className="w-full py-2.5 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs cursor-pointer shadow-sm"
              >
                Save Settings
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Customer CRM Export Modal */}
      <AnimatePresence>
        {isExportModalOpen && (
          <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md p-6 rounded-3xl shadow-2xl space-y-5 border ${
                isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-stone-900"
              }`}
            >
              <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-[#1D3D59]/10 text-[#1D3D59] dark:text-amber-400">
                    <Icons.FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif font-extrabold text-lg">Export Customer CRM</h3>
                    <p className="text-[11px] text-stone-500">Download formatted reports & records</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsExportModalOpen(false)}
                  className="p-1 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 cursor-pointer"
                >
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>

              {/* Selected Dataset Summary Box */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs space-y-1">
                <div className="flex justify-between font-bold">
                  <span>Selected Filter:</span>
                  <span className="uppercase text-[#B83A24]">{crmFilterType.replace("_", " ")}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Records:</span>
                  <strong className="font-mono text-sm">{filteredCustomers.length} Customers</strong>
                </div>
                {customerSearch && (
                  <div className="flex justify-between text-[11px] text-stone-600 dark:text-stone-400">
                    <span>Search term:</span>
                    <span className="italic font-semibold">"{customerSearch}"</span>
                  </div>
                )}
              </div>

              {/* Export Format Cards */}
              <div className="space-y-2.5">
                <button
                  onClick={() => {
                    const filterLabels: Record<CustomerFilterType, string> = {
                      all: "All Customers",
                      vip: "VIP Customers",
                      today: "Today's Customers",
                      this_week: "This Week",
                      this_month: "This Month",
                      custom: "Custom Date Range"
                    };
                    exportCustomersPDF(filteredCustomers, crmSummaryMetrics, restaurantInfo, filterLabels[crmFilterType]);
                    setIsExportModalOpen(false);
                  }}
                  className="w-full p-4 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-[#1D3D59] hover:bg-[#1D3D59]/5 flex items-center justify-between transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-red-500/10 text-red-600 group-hover:scale-110 transition-transform">
                      <Icons.FileText className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <h4 className="font-bold text-xs">PDF Executive Report</h4>
                      <p className="text-[11px] text-stone-500">Includes Header, Summary Cards, Table & Footers</p>
                    </div>
                  </div>
                  <Icons.Download className="w-4 h-4 text-stone-400 group-hover:text-[#1D3D59]" />
                </button>

                <button
                  onClick={() => {
                    const filterLabels: Record<CustomerFilterType, string> = {
                      all: "All Customers",
                      vip: "VIP Customers",
                      today: "Today's Customers",
                      this_week: "This Week",
                      this_month: "This Month",
                      custom: "Custom Date Range"
                    };
                    exportCustomersExcel(filteredCustomers, crmSummaryMetrics, restaurantInfo, filterLabels[crmFilterType]);
                    setIsExportModalOpen(false);
                  }}
                  className="w-full p-4 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-emerald-600 hover:bg-emerald-500/5 flex items-center justify-between transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:scale-110 transition-transform">
                      <Icons.FileSpreadsheet className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <h4 className="font-bold text-xs">Excel Workbook (.xlsx)</h4>
                      <p className="text-[11px] text-stone-500">Structured columns for sorting & filtering in Excel</p>
                    </div>
                  </div>
                  <Icons.Download className="w-4 h-4 text-stone-400 group-hover:text-emerald-600" />
                </button>

                <button
                  onClick={() => {
                    const filterLabels: Record<CustomerFilterType, string> = {
                      all: "All Customers",
                      vip: "VIP Customers",
                      today: "Today's Customers",
                      this_week: "This Week",
                      this_month: "This Month",
                      custom: "Custom Date Range"
                    };
                    exportCustomersCSV(filteredCustomers, filterLabels[crmFilterType]);
                    setIsExportModalOpen(false);
                  }}
                  className="w-full p-4 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-blue-600 hover:bg-blue-500/5 flex items-center justify-between transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 group-hover:scale-110 transition-transform">
                      <Icons.Table className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <h4 className="font-bold text-xs">Standard CSV File</h4>
                      <p className="text-[11px] text-stone-500">Universal comma-separated data for Google Sheets</p>
                    </div>
                  </div>
                  <Icons.Download className="w-4 h-4 text-stone-400 group-hover:text-blue-600" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Customer Profile & History Modal */}
      <AnimatePresence>
        {selectedProfileCustomer && (
          <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-2xl p-6 rounded-3xl shadow-2xl space-y-6 border my-8 ${
                isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-stone-900"
              }`}
            >
              {/* Profile Header */}
              <div className="flex justify-between items-start border-b border-stone-200 dark:border-stone-800 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#1D3D59] text-amber-400 font-serif font-black text-2xl flex items-center justify-center shadow-md">
                    {selectedProfileCustomer.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif font-black text-2xl text-[#1D3D59] dark:text-stone-100">
                        {selectedProfileCustomer.name}
                      </h3>
                      {selectedProfileCustomer.isVip && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-500/10 text-amber-600 border border-amber-500/30">
                          👑 VIP
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-stone-500 mt-0.5">+91 {selectedProfileCustomer.phone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const updated = { ...selectedProfileCustomer, isVip: !selectedProfileCustomer.isVip };
                      restaurantStore.saveCustomer(updated);
                      setSelectedProfileCustomer(updated);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedProfileCustomer.isVip
                        ? "bg-amber-500/10 border-amber-500/40 text-amber-600 hover:bg-amber-500/20"
                        : "bg-stone-100 dark:bg-stone-800 border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300"
                    }`}
                  >
                    {selectedProfileCustomer.isVip ? "👑 VIP Member" : "+ Make VIP"}
                  </button>
                  <button
                    onClick={() => setSelectedProfileCustomer(null)}
                    className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 cursor-pointer"
                  >
                    <Icons.X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Lifetime Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className={`p-3.5 rounded-2xl border text-center ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}>
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Total Visits</span>
                  <strong className="text-lg font-extrabold text-[#1D3D59] dark:text-stone-100">{selectedProfileCustomer.visitsCount || 1}</strong>
                </div>

                <div className={`p-3.5 rounded-2xl border text-center ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}>
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Lifetime Spent</span>
                  <strong className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">₹{(selectedProfileCustomer.totalSpent || 0).toFixed(0)}</strong>
                </div>

                <div className={`p-3.5 rounded-2xl border text-center ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}>
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Average Bill</span>
                  <strong className="text-lg font-extrabold text-purple-600 dark:text-purple-400 font-mono">₹{(selectedProfileCustomer.averageBill || selectedProfileCustomer.totalSpent || 0).toFixed(0)}</strong>
                </div>

                <div className={`p-3.5 rounded-2xl border text-center ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}>
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Last Visit</span>
                  <strong className="text-xs font-bold font-mono text-stone-800 dark:text-stone-200 block mt-1">
                    {selectedProfileCustomer.lastVisit ? new Date(selectedProfileCustomer.lastVisit).toLocaleDateString("en-IN") : "Today"}
                  </strong>
                </div>
              </div>

              {/* Preferences & Milestones */}
              <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"} grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs`}>
                <div>
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Favorite Food / Drink</span>
                  <strong className="text-amber-700 dark:text-amber-400 font-bold block mt-0.5">{selectedProfileCustomer.favoriteFood || "Cold Coffee"}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Birthday</span>
                  <strong className="text-stone-800 dark:text-stone-200 font-mono block mt-0.5">{selectedProfileCustomer.birthday || "Not specified"}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-400 block">Anniversary</span>
                  <strong className="text-stone-800 dark:text-stone-200 font-mono block mt-0.5">{selectedProfileCustomer.anniversary || "Not specified"}</strong>
                </div>
              </div>

              {/* Customer Order History */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-serif font-extrabold text-base text-[#1D3D59] dark:text-stone-100 flex items-center gap-2">
                    <Icons.ShoppingBag className="w-4 h-4 text-amber-500" />
                    Customer Order History
                  </h4>
                  <span className="text-xs font-mono font-bold text-stone-600 dark:text-stone-400">
                    {orders.filter(o => o.phoneNumber === selectedProfileCustomer.phone || o.customerName?.toLowerCase() === selectedProfileCustomer.name.toLowerCase()).length} Orders
                  </span>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {orders.filter(o => o.phoneNumber === selectedProfileCustomer.phone || o.customerName?.toLowerCase() === selectedProfileCustomer.name.toLowerCase()).length === 0 ? (
                    <p className="text-xs text-stone-600 dark:text-stone-400 italic p-4 text-center border rounded-2xl border-dashed">
                      No past order receipts recorded for this customer phone number yet.
                    </p>
                  ) : (
                    orders
                      .filter(o => o.phoneNumber === selectedProfileCustomer.phone || o.customerName?.toLowerCase() === selectedProfileCustomer.name.toLowerCase())
                      .map((ord) => (
                        <div
                          key={`cust-ord-${ord.id}`}
                          className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 ${
                            isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs text-[#1D3D59] dark:text-amber-400">#{ord.id}</span>
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                                Table 0{ord.tableNumber}
                              </span>
                              <span className="text-[10px] text-stone-600 dark:text-stone-400 font-mono">
                                {new Date(ord.timestamp).toLocaleDateString("en-IN")}
                              </span>
                            </div>
                            <p className="text-xs text-stone-600 dark:text-stone-400">
                              {ord.items.map(i => `${i.quantity}x ${i.name}`).join(", ")}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-0 pt-2 sm:pt-0">
                            <strong className="font-mono text-sm text-emerald-600">₹{ord.total.toFixed(0)}</strong>
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              ord.status === "completed" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" :
                              ord.status === "preparing" ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" :
                              "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                            }`}>
                              {ord.status}
                            </span>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* QR Placard Download Modal */}
      <AnimatePresence>
        {selectedQrTable && (
          <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white text-stone-950 w-full max-w-sm p-6 rounded-3xl shadow-2xl text-center space-y-4 border border-stone-200">
              
              <div className="flex items-center justify-center gap-2">
                <CBlockLogo size={36} />
                <span className="font-serif font-black text-xl text-[#1D3D59]">CBLOCK</span>
              </div>

              <div className="space-y-1">
                <div className="inline-block bg-[#B83A24]/10 border border-[#B83A24]/30 text-[#B83A24] text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Table 0{selectedQrTable.tableNumber} • {selectedQrTable.name}
                </div>
                <p className="text-xs text-stone-500 font-medium pt-1">
                  Printed Table Placard QR Setup
                </p>
              </div>
              
              {/* Clickable QR Code Image for Developer/Owner Testing */}
              <div className="space-y-2">
                <div 
                  onClick={() => window.open(`/table/${selectedQrTable.tableNumber}`, '_blank')}
                  className="p-4 bg-[#F3EEE4] border border-stone-300 rounded-2xl inline-block cursor-pointer hover:scale-105 hover:shadow-lg transition-all group relative"
                  title="Click to test customer ordering menu view"
                >
                  <QRCode 
                    id={`admin-qr-svg-${selectedQrTable.tableNumber}`} 
                    value={`${getAppOrigin()}/table/${selectedQrTable.tableNumber}?v=${qrRegenKey}`} 
                    size={170}
                    fgColor="#16120E"
                    bgColor="#F3EEE4"
                    level="M"
                  />
                  <div className="absolute inset-0 bg-[#1D3D59]/15 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="bg-[#1D3D59] text-white text-[10px] font-bold px-2.5 py-1 rounded-lg shadow-md flex items-center gap-1">
                      <Icons.ExternalLink className="w-3 h-3 text-amber-400" /> Test Menu View
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-stone-500 font-medium">
                  <button 
                    type="button"
                    onClick={() => window.open(`/table/${selectedQrTable.tableNumber}`, '_blank')}
                    className="hover:underline text-[#1D3D59] font-semibold flex items-center justify-center gap-1 mx-auto cursor-pointer"
                  >
                    <Icons.MousePointerClick className="w-3.5 h-3.5 text-[#B83A24]" />
                    Click QR code image to test customer menu view
                  </button>
                </p>
              </div>

              {qrToastMsg && (
                <div className="bg-emerald-600 text-white text-xs font-bold py-1.5 px-3 rounded-lg animate-fade-in text-center">
                  {qrToastMsg}
                </div>
              )}

              {/* Staff Operations Actions */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleDownloadQrImage(selectedQrTable.tableNumber)}
                  className="py-2.5 px-3 rounded-xl bg-[#1D3D59] hover:bg-[#152e44] text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-xs"
                >
                  <Icons.Download className="w-3.5 h-3.5 text-amber-400" />
                  Download QR
                </button>

                <button
                  onClick={() => window.print()}
                  className="py-2.5 px-3 rounded-xl bg-[#B83A24] hover:bg-[#962d1b] text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-xs"
                >
                  <Icons.Printer className="w-3.5 h-3.5" />
                  Print Placard
                </button>

                <button
                  onClick={() => handleCopyQrLink(selectedQrTable.tableNumber)}
                  className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all border border-stone-200"
                >
                  {copiedLink ? <Icons.Check className="w-3.5 h-3.5 text-emerald-600" /> : <Icons.Copy className="w-3.5 h-3.5 text-stone-500" />}
                  {copiedLink ? "Copied Link!" : "Copy QR Link"}
                </button>

                <button
                  onClick={() => handleRegenerateQr(selectedQrTable.tableNumber)}
                  className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all border border-stone-200"
                >
                  <Icons.RefreshCw className="w-3.5 h-3.5 text-stone-500" />
                  Regenerate QR
                </button>
              </div>

              <button
                onClick={() => setSelectedQrTable(null)}
                className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 font-bold text-xs cursor-pointer transition-all mt-1"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Menu Item Form Modal */}
      <AnimatePresence>
        {isMenuModalOpen && (
          <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <form onSubmit={handleSaveMenuItem} className={`w-full max-w-2xl my-8 p-6 rounded-3xl border shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto ${isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"}`}>
              
              <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3">
                <h3 className="font-serif font-bold text-xl">{editingMenuItem ? "Edit Menu Item" : "Add New Beverage / Food"}</h3>
                <button type="button" onClick={() => setIsMenuModalOpen(false)} className="text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 cursor-pointer">
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>

              {/* General Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">Item Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Cortado, Choco Nut Latte"
                    value={menuForm.name || ""}
                    onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold">Category *</label>
                    <button
                      type="button"
                      onClick={() => setShowInlineCatModal(true)}
                      className="text-[10px] font-bold text-[#C5A059] hover:underline cursor-pointer"
                    >
                      + Create New Category
                    </button>
                  </div>
                  <select
                    value={menuForm.category || categories[0]?.id || "coffee"}
                    onChange={(e) => {
                      if (e.target.value === "__NEW__") {
                        setShowInlineCatModal(true);
                      } else {
                        setMenuForm({ ...menuForm, category: e.target.value });
                      }
                    }}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] cursor-pointer ${isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-stone-900"}`}
                  >
                    {categories.map((c, cIdx) => (
                      <option key={c.id ? `mod-cat-${c.id}` : `mod-cat-idx-${cIdx}`} value={c.id}>{c.name}</option>
                    ))}
                    <option value="__NEW__">+ Create New Category...</option>
                  </select>
                </div>
              </div>

              {/* Price & Offer Price */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">Base Price (₹) *</label>
                  <input
                    type="number"
                    step="1"
                    required
                    placeholder="e.g. 140"
                    value={menuForm.price !== undefined ? menuForm.price : 0}
                    onChange={(e) => setMenuForm({ ...menuForm, price: Number(e.target.value) })}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Offer Price (₹)</label>
                  <input
                    type="number"
                    step="1"
                    placeholder="Optional discount"
                    value={menuForm.offerPrice || ""}
                    onChange={(e) => setMenuForm({ ...menuForm, offerPrice: e.target.value ? Number(e.target.value) : undefined })}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Prep Time</label>
                  <input
                    type="text"
                    placeholder="10 mins"
                    value={menuForm.prepTime || "10 mins"}
                    onChange={(e) => setMenuForm({ ...menuForm, prepTime: e.target.value })}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={menuForm.calories || 0}
                    onChange={(e) => setMenuForm({ ...menuForm, calories: Number(e.target.value) })}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-bold block mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Rich espresso blended with velvety steamed milk..."
                  value={menuForm.description || ""}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                />
              </div>

              {/* Image Upload & URL */}
              <div>
                <label className="text-xs font-bold block mb-1">Item Image</label>
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <input
                    type="text"
                    placeholder="Paste image URL (https://...)"
                    value={menuForm.image || ""}
                    onChange={(e) => setMenuForm({ ...menuForm, image: e.target.value })}
                    className={`flex-1 w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  />
                  <label className="px-3 py-2.5 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 rounded-xl text-xs font-bold cursor-pointer border border-stone-200 dark:border-stone-700 shrink-0 flex items-center gap-1.5">
                    <Icons.Upload className="w-3.5 h-3.5 text-[#C5A059]" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setMenuForm({ ...menuForm, image: reader.result as string });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                  {menuForm.image && (
                    <div className="relative group">
                      <img src={menuForm.image} alt="Preview" className="w-10 h-10 rounded-xl object-cover border border-[#C5A059]" />
                      <button
                        type="button"
                        onClick={() => setMenuForm({ ...menuForm, image: "" })}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 text-[8px] hover:scale-110"
                        title="Remove image"
                      >
                        <Icons.X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* VARIANTS BUILDER SECTION */}
              <div className="border-t border-stone-200 dark:border-stone-800 pt-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase text-[#C5A059]">Product Variants (e.g. Hot / Iced / Double Shot)</span>
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 font-medium">{formVariants.length} Added</span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Variant name (e.g. Hot, Cold, Double Shot)"
                    value={newVariantName}
                    onChange={(e) => setNewVariantName(e.target.value)}
                    className={`flex-1 p-2 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800 text-white placeholder:text-stone-400" : "bg-stone-50 border-stone-200 text-stone-900 placeholder:text-stone-500"}`}
                  />
                  <input
                    type="number"
                    step="1"
                    placeholder="Price (₹)"
                    value={newVariantPrice}
                    onChange={(e) => setNewVariantPrice(Number(e.target.value))}
                    className={`w-28 p-2 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800 text-white placeholder:text-stone-400" : "bg-stone-50 border-stone-200 text-stone-900 placeholder:text-stone-500"}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newVariantName.trim()) return;
                      setFormVariants([...formVariants, { id: `var-${Date.now()}`, name: newVariantName.trim(), price: newVariantPrice }]);
                      setNewVariantName("");
                      setNewVariantPrice(0);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    + Add
                  </button>
                </div>

                {formVariants.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {formVariants.map((v, i) => (
                      <div key={v.id ? `variant-${v.id}-${i}` : `variant-${v.name}-${i}`} className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-200">
                        <span>{v.name} (+₹{v.price})</span>
                        <button
                          type="button"
                          onClick={() => setFormVariants(formVariants.filter((_, idx) => idx !== i))}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Icons.X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ADDONS BUILDER SECTION */}
              <div className="border-t border-stone-200 dark:border-stone-800 pt-3 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase text-[#C5A059]">Product Addons (e.g. Extra Oat Milk, Whipped Cream)</span>
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 font-medium">{formAddons.length} Added</span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Addon name (e.g. Oat Milk, Hazelnut Syrup)"
                    value={newAddonName}
                    onChange={(e) => setNewAddonName(e.target.value)}
                    className={`flex-1 p-2 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800 text-white placeholder:text-stone-400" : "bg-stone-50 border-stone-200 text-stone-900 placeholder:text-stone-500"}`}
                  />
                  <input
                    type="number"
                    step="1"
                    placeholder="Price (₹)"
                    value={newAddonPrice}
                    onChange={(e) => setNewAddonPrice(Number(e.target.value))}
                    className={`w-24 p-2 text-xs rounded-xl border ${isDarkMode ? "bg-stone-950 border-stone-800 text-white placeholder:text-stone-400" : "bg-stone-50 border-stone-200 text-stone-900 placeholder:text-stone-500"}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newAddonName.trim()) return;
                      setFormAddons([...formAddons, { id: `add-${Date.now()}`, name: newAddonName.trim(), price: newAddonPrice }]);
                      setNewAddonName("");
                      setNewAddonPrice(0);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    + Add
                  </button>
                </div>

                {formAddons.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {formAddons.map((a, i) => (
                      <div key={a.id ? `addon-${a.id}-${i}` : `addon-${a.name}-${i}`} className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center gap-2 text-xs font-semibold">
                        <span>{a.name} (+₹{a.price})</span>
                        <button
                          type="button"
                          onClick={() => setFormAddons(formAddons.filter((_, idx) => idx !== i))}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Icons.X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tags & Flags */}
              <div className="border-t border-stone-200 dark:border-stone-800 pt-3 flex flex-wrap gap-4 text-xs font-bold">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!menuForm.isVeg}
                    onChange={(e) => setMenuForm({ ...menuForm, isVeg: e.target.checked })}
                    className="accent-[#C5A059]"
                  />
                  <span>Veg / Beverage</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!menuForm.isChefSpecial}
                    onChange={(e) => setMenuForm({ ...menuForm, isChefSpecial: e.target.checked })}
                    className="accent-[#C5A059]"
                  />
                  <span>Chef Special</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!menuForm.isPopular}
                    onChange={(e) => setMenuForm({ ...menuForm, isPopular: e.target.checked })}
                    className="accent-[#C5A059]"
                  />
                  <span>Bestseller / Popular</span>
                </label>
              </div>

              {/* Submit Controls */}
              <div className="flex gap-2 pt-3 border-t border-stone-200 dark:border-stone-800">
                <button type="submit" className="flex-1 py-3 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs hover:bg-[#b08c48] cursor-pointer shadow-md">
                  Save Item to Firestore Catalog
                </button>
                <button type="button" onClick={() => setIsMenuModalOpen(false)} className="py-3 px-5 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-500 font-bold text-xs cursor-pointer">
                  Cancel
                </button>
              </div>

            </form>
          </div>
        )}
      </AnimatePresence>

      {/* Table Form Modal */}
      <AnimatePresence>
        {isTableModalOpen && (
          <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <form onSubmit={handleSaveTable} className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-4 ${isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"}`}>
              <div className="flex justify-between items-center border-b border-stone-100 dark:border-stone-800 pb-3">
                <div>
                  <h3 className="font-serif font-bold text-xl">{editingTable ? "Edit Table Setup" : "Add New Dining Table"}</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Configure dining table details for guest QR ordering.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTableModalOpen(false)}
                  className="p-1 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
                >
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>

              {tableValidationError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold rounded-xl flex items-center gap-2">
                  <Icons.AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{tableValidationError}</span>
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Table Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 6"
                    value={tableForm.tableNumber || ""}
                    onChange={(e) => {
                      setTableForm({ ...tableForm, tableNumber: e.target.value });
                      setTableValidationError(null);
                    }}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-[#2A1B12]"}`}
                  />
                  <p className="text-[10px] text-stone-400 mt-1">Unique identifier used for guest QR code URLs (/table/[number]).</p>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Table Name <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VIP Booth 06"
                    value={tableForm.name || ""}
                    onChange={(e) => setTableForm({ ...tableForm, name: e.target.value })}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-[#2A1B12]"}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                      Seating Capacity
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      placeholder="4"
                      value={tableForm.capacity || 4}
                      onChange={(e) => setTableForm({ ...tableForm, capacity: Number(e.target.value) })}
                      className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-[#2A1B12]"}`}
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                      Table Type
                    </label>
                    <select
                      value={tableForm.type || "Indoor"}
                      onChange={(e) => setTableForm({ ...tableForm, type: e.target.value as any })}
                      className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-[#2A1B12]"}`}
                    >
                      <option value="Indoor">Indoor</option>
                      <option value="Outdoor">Outdoor</option>
                      <option value="Window">Window</option>
                      <option value="Private">Private</option>
                      <option value="Standard">Standard</option>
                      <option value="VIP">VIP</option>
                      <option value="Family">Family</option>
                      <option value="Private Cabin">Private Cabin</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Notes <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Near window, power socket nearby"
                    value={tableForm.notes || ""}
                    onChange={(e) => setTableForm({ ...tableForm, notes: e.target.value })}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800 text-white" : "bg-stone-50 border-stone-200 text-[#2A1B12]"}`}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSavingTable}
                  className="flex-1 py-2.5 rounded-xl bg-[#C5A059] hover:bg-[#b08d48] text-stone-950 font-bold text-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1 transition-all"
                >
                  {isSavingTable ? (
                    <>
                      <Icons.Loader2 className="w-4 h-4 animate-spin" /> Saving...
                    </>
                  ) : editingTable ? (
                    "Update Table"
                  ) : (
                    "Create Table"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsTableModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 font-bold text-xs cursor-pointer hover:bg-stone-200 dark:hover:bg-stone-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </AnimatePresence>

      {/* Inline Create New Category Modal */}
      <AnimatePresence>
        {showInlineCatModal && (
          <div className="fixed inset-0 z-[70] bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className={`w-full max-w-sm p-6 rounded-3xl border shadow-2xl space-y-4 ${isDarkMode ? "bg-stone-900 border-stone-800 text-white" : "bg-white border-stone-200 text-[#2A1B12]"}`}>
              <div className="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-2">
                <h4 className="font-serif font-bold text-lg text-[#C5A059]">Create Category</h4>
                <button type="button" onClick={() => setShowInlineCatModal(false)} className="text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 cursor-pointer">
                  <Icons.X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300">Add a custom category to group your CBLOCK Café menu items.</p>
              <div>
                <label className="text-xs font-bold block mb-1">Category Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Desserts, Sandwiches, Combos"
                  value={inlineCatName}
                  onChange={(e) => setInlineCatName(e.target.value)}
                  className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:border-[#C5A059] ${isDarkMode ? "bg-stone-950 border-stone-800" : "bg-stone-50 border-stone-200"}`}
                  autoFocus
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCreateCategoryInline}
                  className="flex-1 py-2.5 rounded-xl bg-[#C5A059] text-stone-950 font-bold text-xs hover:bg-[#b08c48] cursor-pointer"
                >
                  Create & Select
                </button>
                <button
                  type="button"
                  onClick={() => setShowInlineCatModal(false)}
                  className="py-2.5 px-4 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-500 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
