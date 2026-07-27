import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { Customer, Order, RestaurantInfo } from "../types";

export type CustomerFilterType = "all" | "vip" | "today" | "this_week" | "this_month" | "custom";

export interface FilterExportOptions {
  filterType: CustomerFilterType;
  customStartDate?: string;
  customEndDate?: string;
  searchQuery?: string;
}

export interface CustomerMetricsSummary {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  vipCustomers: number;
  averageSpending: number;
  totalRevenue: number;
}

/**
 * Filter customers list based on criteria & search query
 */
export function filterCustomers(
  customers: Customer[],
  orders: Order[],
  options: FilterExportOptions
): Customer[] {
  const { filterType, customStartDate, customEndDate, searchQuery } = options;

  let filtered = [...customers];

  // Search query filter
  if (searchQuery && searchQuery.trim().length > 0) {
    const q = searchQuery.toLowerCase().trim();
    filtered = filtered.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  if (filterType === "vip") {
    filtered = filtered.filter((c) => c.isVip);
  } else if (filterType === "today") {
    filtered = filtered.filter((c) => {
      if (!c.lastVisit) return false;
      const lv = new Date(c.lastVisit).getTime();
      return lv >= startOfDay;
    });
  } else if (filterType === "this_week") {
    const startOfWeek = startOfDay - now.getDay() * 24 * 60 * 60 * 1000;
    filtered = filtered.filter((c) => {
      if (!c.lastVisit) return false;
      const lv = new Date(c.lastVisit).getTime();
      return lv >= startOfWeek;
    });
  } else if (filterType === "this_month") {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    filtered = filtered.filter((c) => {
      if (!c.lastVisit) return false;
      const lv = new Date(c.lastVisit).getTime();
      return lv >= startOfMonth;
    });
  } else if (filterType === "custom" && customStartDate && customEndDate) {
    const start = new Date(customStartDate).getTime();
    const end = new Date(customEndDate).getTime() + 86400000; // End of day
    filtered = filtered.filter((c) => {
      if (!c.lastVisit) return false;
      const lv = new Date(c.lastVisit).getTime();
      return lv >= start && lv <= end;
    });
  }

  return filtered;
}

/**
 * Calculate Summary Metrics for selected customers
 */
export function calculateCustomerMetrics(customers: Customer[]): CustomerMetricsSummary {
  const totalCustomers = customers.length;
  const returningCustomers = customers.filter((c) => c.visitsCount > 1 || c.totalOrders > 1).length;
  const newCustomers = totalCustomers - returningCustomers;
  const vipCustomers = customers.filter((c) => c.isVip).length;

  const totalRevenue = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const averageSpending = totalCustomers > 0 ? totalRevenue / totalCustomers : 0;

  return {
    totalCustomers,
    newCustomers,
    returningCustomers,
    vipCustomers,
    averageSpending,
    totalRevenue
  };
}

/**
 * Export Customer Report to PDF
 */
export function exportCustomersPDF(
  customers: Customer[],
  summary: CustomerMetricsSummary,
  restaurantInfo: RestaurantInfo,
  filterName: string = "All Customers"
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const primaryColor: [number, number, number] = [29, 61, 89]; // #1D3D59
  const accentColor: [number, number, number] = [184, 58, 36]; // #B83A24

  // Top Header Banner
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, 297, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(restaurantInfo.name || "CBLOCK", 14, 16);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("CUSTOMER CRM REPORT", 283, 12, { align: "right" });
  doc.text(`Filter: ${filterName}`, 283, 18, { align: "right" });
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 283, 24, { align: "right" });

  let y = 35;

  // Report Summary Box Header
  doc.setFillColor(245, 247, 250);
  doc.setDrawColor(220, 225, 230);
  doc.roundedRect(14, y, 269, 22, 3, 3, "FD");

  doc.setTextColor(40, 40, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);

  // 6 Metric Columns inside summary box
  const colWidth = 269 / 6;

  const metricsList = [
    { label: "Total Customers", val: `${summary.totalCustomers}` },
    { label: "New Customers", val: `${summary.newCustomers}` },
    { label: "Returning", val: `${summary.returningCustomers}` },
    { label: "VIP Customers", val: `${summary.vipCustomers}` },
    { label: "Avg Spend", val: `${restaurantInfo.currencySymbol || "₹"}${summary.averageSpending.toFixed(0)}` },
    { label: "Total Revenue", val: `${restaurantInfo.currencySymbol || "₹"}${summary.totalRevenue.toFixed(0)}` }
  ];

  metricsList.forEach((m, idx) => {
    const x = 14 + idx * colWidth + colWidth / 2;
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(m.label, x, y + 7, { align: "center" });

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...(idx === 5 ? accentColor : primaryColor));
    doc.text(m.val, x, y + 16, { align: "center" });
  });

  y += 28;

  // Table Data
  const currency = restaurantInfo.currencySymbol || "₹";
  const tableBody = customers.map((c) => [
    c.name,
    `+91 ${c.phone}`,
    `${c.visitsCount || 1}`,
    `${c.totalOrders || 1}`,
    `${currency}${(c.totalSpent || 0).toFixed(0)}`,
    `${currency}${(c.averageBill || c.totalSpent || 0).toFixed(0)}`,
    c.favoriteFood || "Coffee",
    c.lastVisit ? new Date(c.lastVisit).toLocaleDateString("en-IN") : "Today",
    c.isVip ? "👑 VIP" : "Standard",
    c.birthday || "N/A",
    c.anniversary || "N/A"
  ]);

  autoTable(doc, {
    startY: y,
    head: [
      [
        "Customer Name",
        "Mobile Number",
        "Visits",
        "Orders",
        "Total Spent",
        "Avg Bill",
        "Favourite Item",
        "Last Visit",
        "Status",
        "Birthday",
        "Anniversary"
      ]
    ],
    body: tableBody,
    theme: "striped",
    headStyles: {
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5
    },
    bodyStyles: {
      fontSize: 8,
      cellPadding: 2.5
    },
    columnStyles: {
      0: { cellWidth: 35 },
      1: { cellWidth: 28 },
      2: { cellWidth: 14, halign: "center" },
      3: { cellWidth: 14, halign: "center" },
      4: { cellWidth: 22, halign: "right" },
      5: { cellWidth: 22, halign: "right" },
      6: { cellWidth: 32 },
      7: { cellWidth: 22 },
      8: { cellWidth: 20, halign: "center" },
      9: { cellWidth: 20 },
      10: { cellWidth: 20 }
    },
    margin: { left: 14, right: 14 }
  });

  // Footer on all pages
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "normal");
    doc.text("Generated by CBLOCK Restaurant OS", 14, 202);
    doc.text(`Page ${i} of ${totalPages}`, 283, 202, { align: "right" });
  }

  doc.save(`CBLOCK_Customers_Report_${filterName.replace(/\s+/g, "_")}.pdf`);
}

/**
 * Export Customers to Excel (.xlsx)
 */
export function exportCustomersExcel(
  customers: Customer[],
  summary: CustomerMetricsSummary,
  restaurantInfo: RestaurantInfo,
  filterName: string = "All Customers"
) {
  const currency = restaurantInfo.currencySymbol || "₹";

  // Data rows
  const data = customers.map((c) => ({
    "Customer Name": c.name,
    "Mobile Number": `+91 ${c.phone}`,
    "Visits Count": c.visitsCount || 1,
    "Total Orders": c.totalOrders || 1,
    [`Total Spent (${currency})`]: c.totalSpent || 0,
    [`Average Bill (${currency})`]: c.averageBill || c.totalSpent || 0,
    "Favourite Item": c.favoriteFood || "Coffee",
    "Last Visit Date": c.lastVisit ? new Date(c.lastVisit).toLocaleDateString("en-IN") : "Today",
    "VIP Status": c.isVip ? "VIP" : "Standard",
    "Birthday": c.birthday || "",
    "Anniversary": c.anniversary || ""
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);

  // Set column widths
  worksheet["!cols"] = [
    { wch: 22 }, // Name
    { wch: 16 }, // Phone
    { wch: 12 }, // Visits
    { wch: 12 }, // Orders
    { wch: 15 }, // Spent
    { wch: 15 }, // Avg Bill
    { wch: 20 }, // Favourite
    { wch: 15 }, // Last Visit
    { wch: 12 }, // VIP
    { wch: 14 }, // Birthday
    { wch: 14 }  // Anniversary
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Customers");

  XLSX.writeFile(workbook, `CBLOCK_Customers_${filterName.replace(/\s+/g, "_")}.xlsx`);
}

/**
 * Export Customers to CSV
 */
export function exportCustomersCSV(
  customers: Customer[],
  filterName: string = "All Customers"
) {
  const headers = [
    "Customer Name",
    "Mobile Number",
    "Total Visits",
    "Total Orders",
    "Total Spent (INR)",
    "Average Bill (INR)",
    "Favourite Item",
    "Last Visit",
    "VIP Status",
    "Birthday",
    "Anniversary"
  ];

  const rows = customers.map((c) => [
    `"${c.name.replace(/"/g, '""')}"`,
    `"+91 ${c.phone}"`,
    c.visitsCount || 1,
    c.totalOrders || 1,
    c.totalSpent || 0,
    c.averageBill || c.totalSpent || 0,
    `"${(c.favoriteFood || "Coffee").replace(/"/g, '""')}"`,
    `"${c.lastVisit ? new Date(c.lastVisit).toLocaleDateString("en-IN") : "Today"}"`,
    c.isVip ? "VIP" : "Standard",
    `"${c.birthday || ""}"`,
    `"${c.anniversary || ""}"`
  ]);

  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `CBLOCK_Customers_${filterName.replace(/\s+/g, "_")}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
