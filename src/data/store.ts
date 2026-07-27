import { 
  MenuItem, 
  Order, 
  OrderStatus, 
  Category, 
  Customer, 
  WaiterRequest, 
  TableConfig, 
  Offer, 
  Feedback, 
  RestaurantInfo 
} from "../types";
import { menuItems as initialMenuItems, categories as initialCategories, restaurantInfo as defaultRestaurantInfo } from "./menuData";
import { db } from "../lib/firebase";
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  onSnapshot, 
  serverTimestamp, 
  query, 
  orderBy, 
  writeBatch,
  getDocs
} from "firebase/firestore";

const STORE_UPDATE_EVENT = "royal_spoon_store_update";

function cleanPayload<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

class RestaurantStore {
  private tablesSeededInitial: boolean = false;
  private categoriesSeededInitial: boolean = false;
  private menuSeededInitial: boolean = false;
  private menuItemsCache: MenuItem[] = [...initialMenuItems];
  private ordersCache: Order[] = [];
  private categoriesCache: Category[] = [...initialCategories];
  private customersCache: Customer[] = [];
  private waiterRequestsCache: WaiterRequest[] = [];
  private tablesCache: TableConfig[] = [
    { id: "1", tableNumber: "1", name: "Table 1 (Window)", type: "Standard", capacity: 4, status: "available" },
    { id: "2", tableNumber: "2", name: "VIP Suite 02", type: "VIP", capacity: 6, status: "available" },
    { id: "3", tableNumber: "3", name: "Family Booth 03", type: "Family", capacity: 8, status: "available" },
    { id: "4", tableNumber: "4", name: "Outdoor Deck 04", type: "Outdoor", capacity: 2, status: "available" },
    { id: "5", tableNumber: "5", name: "Private Cabin 05", type: "Private Cabin", capacity: 10, status: "available" }
  ];
  private offersCache: Offer[] = [
    { id: "ROYAL10", code: "ROYAL10", title: "10% Royal Privilege", description: "10% off on bills above ₹500", discountType: "percentage", discountValue: 10, minOrderValue: 500, active: true },
    { id: "FLAT50", code: "FLAT50", title: "Flat ₹50 Off", description: "Flat ₹50 discount on any brew", discountType: "flat", discountValue: 50, minOrderValue: 200, active: true }
  ];
  private feedbackCache: Feedback[] = [];
  private restaurantInfoCache: RestaurantInfo = {
    ...defaultRestaurantInfo
  };

  constructor() {
    this.initRealtimeListeners();
  }

  // Continuous subscriptions via onSnapshot for true real-time synchronization across all devices
  private initRealtimeListeners() {
    try {
      // 1. Subscribe to Categories in Firestore
      const catQuery = query(collection(db, "categories"), orderBy("orderIndex", "asc"));
      onSnapshot(catQuery, (snapshot) => {
        const cats: Category[] = [];
        snapshot.forEach((docSnap) => {
          cats.push({ id: docSnap.id, ...docSnap.data() } as Category);
        });
        if (cats.length > 0) {
          this.categoriesCache = cats;
        } else {
          this.categoriesCache = [];
          if (snapshot.empty && !this.categoriesSeededInitial) {
            this.categoriesSeededInitial = true;
            this.seedCategories();
          }
        }
        this.categoriesSeededInitial = true;
        this.notify();
      }, (error) => {
        console.error("Firestore categories subscription error:", error);
      });

      // 2. Subscribe to Menu Items (foods and menuItems) in Firestore
      const menuQuery = query(collection(db, "menuItems"), orderBy("orderIndex", "asc"));
      onSnapshot(menuQuery, (snapshot) => {
        const officialCBlockNames = new Set(initialMenuItems.map(i => i.name.toLowerCase().trim()));
        const officialCBlockIds = new Set(initialMenuItems.map(i => i.id));

        const validItems: MenuItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as MenuItem;
          const docId = docSnap.id;
          const itemName = (data.name || "").toLowerCase().trim();

          // Only keep official CBLOCK items or items created explicitly by Admin in CBLOCK
          if (officialCBlockIds.has(docId) || officialCBlockNames.has(itemName) || data.createdAt) {
            validItems.push({ ...data, id: docId });
          } else {
            // Delete non-CBLOCK demo item from Firestore
            console.warn(`Purging non-CBLOCK demo item: ${data.name || docId}`);
            deleteDoc(doc(db, "menuItems", docId)).catch(() => {});
            deleteDoc(doc(db, "foods", docId)).catch(() => {});
          }
        });

        if (validItems.length > 0) {
          this.menuItemsCache = validItems;
        } else {
          this.menuItemsCache = [];
          if (snapshot.empty && !this.menuSeededInitial) {
            this.menuSeededInitial = true;
            this.seedMenuItems();
          }
        }
        this.menuSeededInitial = true;
        this.notify();
      }, (error) => {
        console.error("Firestore menuItems subscription error:", error);
      });

      // 3. Subscribe to Orders in Firestore
      const ordersQuery = query(collection(db, "orders"), orderBy("createdAt", "desc"));
      onSnapshot(ordersQuery, (snapshot) => {
        const list: Order[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const docId = docSnap.id;
          
          const mappedItems = (data.orderedItems || data.items || []).map((item: any) => ({
            menuItemId: item.menuItemId || "",
            name: item.name || "",
            price: Number(item.price) || 0,
            quantity: Number(item.quantity) || 0,
            isVeg: item.isVeg !== undefined ? item.isVeg : true,
            selectedVariantName: item.selectedVariantName || "",
            selectedAddonsNames: item.selectedAddonsNames || []
          }));

          const itemsSum = mappedItems.reduce((sum: number, it: any) => sum + (it.price * it.quantity), 0);
          const subtotalVal = Number(data.subtotal) || itemsSum || Number(data.total) || 0;
          const rawTotal = Number(data.total) || 0;
          // Ensure total is at least equal to item prices sum if rawTotal was corrupt (e.g., 5 rupees)
          const finalTotalVal = (rawTotal >= itemsSum && rawTotal > 0) ? rawTotal : (itemsSum > 0 ? itemsSum : rawTotal);

          const mapped: Order = {
            id: data.orderId || data.id || docId,
            tableNumber: data.tableNumber || "1",
            phoneNumber: data.customerPhone || data.phoneNumber || "",
            customerName: data.customerName || "Valued Diner",
            membersCount: data.numberOfMembers || data.membersCount || 1,
            specialInstructions: data.specialInstructions || "",
            quickPrefs: data.quickPrefs || [],
            items: mappedItems,
            subtotal: subtotalVal,
            tax: Number(data.tax) || Math.round(subtotalVal * 0.05),
            discount: Number(data.discount) || 0,
            total: finalTotalVal,
            status: (data.status || "pending").toLowerCase() as OrderStatus,
            paymentMethod: data.paymentMethod || "upi",
            assignedChef: data.assignedChef || "Head Barista",
            estimatedPrepTimeMinutes: data.estimatedPrepTimeMinutes || 10,
            readyAt: data.readyAt || undefined,
            completedAt: data.completedAt || undefined,
            completedPrepTimeMinutes: data.completedPrepTimeMinutes || undefined,
            cancellationReason: data.cancellationReason || undefined,
            invoiceNumber: data.invoiceNumber || `INV-${(data.orderId || docId).slice(-8).toUpperCase()}`,
            timestamp: data.createdAt?.seconds 
              ? new Date(data.createdAt.seconds * 1000).toISOString() 
              : (data.timestamp || new Date().toISOString())
          };
          list.push(mapped);
        });
        
        this.ordersCache = list;
        this.notify();
      }, (error) => {
        console.error("Firestore orders subscription error:", error);
      });

      // 4. Subscribe to Waiter Requests
      const waiterQuery = query(collection(db, "waiterRequests"), orderBy("createdAt", "desc"));
      onSnapshot(waiterQuery, (snapshot) => {
        const requests: WaiterRequest[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          requests.push({
            id: docSnap.id,
            tableNumber: data.tableNumber || "1",
            customerName: data.customerName || "Diner",
            requestType: data.requestType || "Call Waiter",
            status: data.status || "pending",
            timestamp: data.createdAt?.seconds 
              ? new Date(data.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          });
        });
        this.waiterRequestsCache = requests;
        this.notify();
      }, (error) => {
        console.error("Firestore waiterRequests subscription error:", error);
      });

      // 5. Subscribe to Customers
      const customersQuery = query(collection(db, "customers"));
      onSnapshot(customersQuery, (snapshot) => {
        const custs: Customer[] = [];
        snapshot.forEach((docSnap) => {
          custs.push(docSnap.data() as Customer);
        });
        this.customersCache = custs;
        this.notify();
      }, (error) => {
        console.error("Firestore customers error:", error);
      });

      // 6. Subscribe to Tables
      const tablesQuery = query(collection(db, "tables"));
      onSnapshot(tablesQuery, (snapshot) => {
        const seenNumbers = new Map<string, TableConfig>();
        const duplicatesToDelete: string[] = [];

        snapshot.forEach((docSnap) => {
          const tableData = { ...docSnap.data(), id: docSnap.id } as TableConfig;
          const numKey = (tableData.tableNumber || "").trim();

          if (!numKey) return;

          if (seenNumbers.has(numKey)) {
            const existing = seenNumbers.get(numKey)!;
            // Duplicate table document found in Firestore. Mark the duplicate for cleanup.
            if (docSnap.id.startsWith("tbl-") && !existing.id.startsWith("tbl-")) {
              duplicatesToDelete.push(docSnap.id);
            } else if (existing.id.startsWith("tbl-") && !docSnap.id.startsWith("tbl-")) {
              duplicatesToDelete.push(existing.id);
              seenNumbers.set(numKey, tableData);
            } else {
              duplicatesToDelete.push(docSnap.id);
            }
          } else {
            seenNumbers.set(numKey, tableData);
          }
        });

        // Clean up any lingering duplicate documents from Firestore
        duplicatesToDelete.forEach((dupId) => {
          deleteDoc(doc(db, "tables", dupId)).catch(() => {});
        });

        const tbls = Array.from(seenNumbers.values());

        if (tbls.length > 0) {
          tbls.sort((a, b) => {
            const numA = parseInt(a.tableNumber, 10);
            const numB = parseInt(b.tableNumber, 10);
            if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
            return a.tableNumber.localeCompare(b.tableNumber);
          });
          this.tablesCache = tbls;
        } else {
          this.tablesCache = [];
          if (snapshot.empty && !this.tablesSeededInitial) {
            this.tablesSeededInitial = true;
            this.seedTables();
          }
        }

        this.tablesSeededInitial = true;
        this.notify();
      }, (error) => {
        console.error("Firestore tables error:", error);
      });

      // 7. Subscribe to Offers
      const offersQuery = query(collection(db, "offers"));
      onSnapshot(offersQuery, (snapshot) => {
        const offs: Offer[] = [];
        snapshot.forEach((docSnap) => {
          offs.push(docSnap.data() as Offer);
        });
        if (offs.length > 0) {
          this.offersCache = offs;
        }
        this.notify();
      }, (error) => {
        console.error("Firestore offers error:", error);
      });

      // 8. Subscribe to Feedback
      const feedbackQuery = query(collection(db, "feedback"), orderBy("createdAt", "desc"));
      onSnapshot(feedbackQuery, (snapshot) => {
        const fbs: Feedback[] = [];
        snapshot.forEach((docSnap) => {
          fbs.push(docSnap.data() as Feedback);
        });
        this.feedbackCache = fbs;
        this.notify();
      }, (error) => {
        console.error("Firestore feedback error:", error);
      });

    } catch (e) {
      console.error("Error setting up Firestore listeners:", e);
    }
  }

  // Seed initial categories
  private async seedCategories() {
    try {
      for (const cat of initialCategories) {
        await setDoc(doc(db, "categories", cat.id), cat);
      }
    } catch (e) {
      console.warn("Unable to seed categories:", e);
    }
  }

  // Seed initial menu items to both menuItems and foods collections
  private async seedMenuItems() {
    try {
      const menuSnap = await getDocs(collection(db, "menuItems"));
      if (!menuSnap.empty) return;

      for (const item of initialMenuItems) {
        const payload = cleanPayload({
          ...item,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        await setDoc(doc(db, "menuItems", item.id), payload);
        await setDoc(doc(db, "foods", item.id), payload);
      }
    } catch (e) {
      console.warn("Unable to seed menuItems/foods:", e);
    }
  }

  private async seedTables() {
    try {
      const defaultTables: TableConfig[] = [
        { id: "1", tableNumber: "1", name: "Table 1 (Window)", type: "Window", capacity: 4, status: "available" },
        { id: "2", tableNumber: "2", name: "VIP Suite 02", type: "VIP", capacity: 6, status: "available" },
        { id: "3", tableNumber: "3", name: "Family Booth 03", type: "Family", capacity: 8, status: "available" },
        { id: "4", tableNumber: "4", name: "Outdoor Deck 04", type: "Outdoor", capacity: 2, status: "available" },
        { id: "5", tableNumber: "5", name: "Private Cabin 05", type: "Private Cabin", capacity: 10, status: "available" }
      ];
      for (const table of defaultTables) {
        await setDoc(doc(db, "tables", table.id), cleanPayload(table), { merge: true });
      }
    } catch (e) {
      console.warn("Unable to seed default tables:", e);
    }
  }

  private async seedDefaults() {
    try {
      for (const cat of initialCategories) {
        await setDoc(doc(db, "categories", cat.id), cat, { merge: true });
      }
      for (const offer of this.offersCache) {
        await setDoc(doc(db, "offers", offer.id), offer, { merge: true });
      }
      // Seed addons
      const addons = [
        { id: "add-1", name: "Extra Espresso Shot", price: 40 },
        { id: "add-2", name: "Extra Chocolate", price: 30 },
        { id: "add-3", name: "Extra Foam", price: 20 },
        { id: "add-4", name: "Almond Milk", price: 40 },
        { id: "add-5", name: "Soy Milk", price: 35 }
      ];
      for (const addon of addons) {
        await setDoc(doc(db, "addons", addon.id), addon, { merge: true });
      }
      // Seed settings
      await setDoc(doc(db, "settings", "restaurant"), defaultRestaurantInfo, { merge: true });
      // Seed staff
      const defaultStaff = [
        { id: "staff-1", name: "Head Barista", role: "Barista", phone: "+91 98765 11111", active: true },
        { id: "staff-2", name: "Kitchen Chef", role: "Chef", phone: "+91 98765 22222", active: true },
        { id: "staff-3", name: "Floor Manager", role: "Manager", phone: "+91 98765 33333", active: true }
      ];
      for (const st of defaultStaff) {
        await setDoc(doc(db, "staff", st.id), st, { merge: true });
      }
      // Seed menu items
      await this.seedMenuItems();
    } catch (e) {
      console.warn("Unable to seed defaults:", e);
    }
  }

  // Public getters reading from memory caches
  getMenuItems(): MenuItem[] {
    return this.menuItemsCache;
  }

  getOrders(): Order[] {
    return this.ordersCache;
  }

  getCategories(): Category[] {
    return this.categoriesCache;
  }

  getCustomers(): Customer[] {
    return this.customersCache;
  }

  getWaiterRequests(): WaiterRequest[] {
    return this.waiterRequestsCache;
  }

  getTables(): TableConfig[] {
    return this.tablesCache;
  }

  getOffers(): Offer[] {
    return this.offersCache;
  }

  getFeedback(): Feedback[] {
    return this.feedbackCache;
  }

  getRestaurantInfo(): RestaurantInfo {
    return this.restaurantInfoCache;
  }

  // Customer Lookup by phone number
  getCustomerByPhone(phone: string): Customer | undefined {
    const cleanPhone = phone.trim().replace(/\D/g, "");
    if (!cleanPhone) return undefined;
    return this.customersCache.find(c => c.phone.replace(/\D/g, "") === cleanPhone);
  }

  // Create order in Firestore & update Customer profile
  async addOrder(order: Order): Promise<void> {
    try {
      const orderRef = doc(db, "orders", order.id);
      
      const computedSubtotal = order.items.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity)), 0);
      const subtotal = order.subtotal || computedSubtotal || order.total;
      const taxRate = (this.restaurantInfoCache.taxRatePercent ?? 5) / 100;
      const tax = order.tax !== undefined ? order.tax : Math.round(subtotal * taxRate * 100) / 100;
      const discount = order.discount || 0;
      const grandTotal = (order.total && order.total > 0) ? order.total : (subtotal + tax - discount);
      
      await setDoc(orderRef, cleanPayload({
        orderId: order.id,
        id: order.id,
        tableNumber: order.tableNumber,
        restaurantId: "royal-spoon-1",
        customerPhone: order.phoneNumber,
        phoneNumber: order.phoneNumber,
        customerName: order.customerName || "Valued Customer",
        numberOfMembers: order.membersCount,
        membersCount: order.membersCount,
        specialInstructions: order.specialInstructions || "",
        quickPrefs: order.quickPrefs || [],
        orderedItems: order.items.map(item => ({
          menuItemId: item.menuItemId,
          name: item.name,
          price: Number(item.price),
          quantity: Number(item.quantity),
          isVeg: item.isVeg,
          selectedVariantName: item.selectedVariantName || "",
          selectedAddonsNames: item.selectedAddonsNames || []
        })),
        items: order.items.map(item => ({
          ...item,
          price: Number(item.price),
          quantity: Number(item.quantity)
        })),
        subtotal: subtotal,
        tax: tax,
        discount: discount,
        total: grandTotal,
        status: order.status || "pending",
        paymentMethod: order.paymentMethod || "upi",
        assignedChef: "Head Barista",
        estimatedPrepTimeMinutes: 10,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        timestamp: order.timestamp || new Date().toISOString()
      }));

      // Upsert Customer CRM record in Firestore
      if (order.phoneNumber) {
        const cleanPhone = order.phoneNumber.trim();
        const existingCust = this.getCustomerByPhone(cleanPhone);
        
        const favItemName = order.items.length > 0 ? order.items[0].name : "Cappuccino";
        const totalSpent = (existingCust?.totalSpent || 0) + order.total;
        const totalOrders = (existingCust?.totalOrders || 0) + 1;
        const visitsCount = (existingCust?.visitsCount || 0) + 1;
        
        const customerDoc: Customer = cleanPayload({
          id: cleanPhone,
          phone: cleanPhone,
          name: order.customerName || existingCust?.name || "Valued Customer",
          birthday: existingCust?.birthday || "",
          anniversary: existingCust?.anniversary || "",
          favoriteFood: existingCust?.favoriteFood || favItemName,
          totalOrders: totalOrders,
          totalSpent: totalSpent,
          averageBill: Math.round((totalSpent / totalOrders) * 100) / 100,
          isVip: totalSpent > 500 || totalOrders >= 3,
          isBlacklisted: existingCust?.isBlacklisted || false,
          lastVisit: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          visitsCount: visitsCount,
          isPhoneVerified: true,
          verifiedNumber: true,
          sessionStartTime: existingCust?.sessionStartTime || new Date().toISOString()
        });

        await setDoc(doc(db, "customers", cleanPhone), customerDoc, { merge: true });
      }

    } catch (e) {
      console.error("Error adding order to Firestore:", e);
      this.ordersCache = [order, ...this.ordersCache];
      this.notify();
      throw e;
    }
  }

  // Update order status directly in Firestore
  async updateOrderStatus(orderId: string, status: OrderStatus, assignedChef?: string, cancellationReason?: string): Promise<void> {
    try {
      const orderRef = doc(db, "orders", orderId);
      const existingOrder = this.ordersCache.find(o => o.id === orderId);
      const nowIso = new Date().toISOString();
      const updatePayload: any = {
        status: status,
        updatedAt: serverTimestamp()
      };
      if (assignedChef) {
        updatePayload.assignedChef = assignedChef;
      }
      if (cancellationReason) {
        updatePayload.cancellationReason = cancellationReason;
      }
      if (status === "ready" && (!existingOrder?.readyAt)) {
        updatePayload.readyAt = nowIso;
        if (existingOrder?.timestamp) {
          const prepMin = Math.max(1, Math.round((Date.now() - new Date(existingOrder.timestamp).getTime()) / 60000));
          updatePayload.completedPrepTimeMinutes = prepMin;
        }
      }
      if (status === "completed" && (!existingOrder?.completedAt)) {
        updatePayload.completedAt = nowIso;
        if (existingOrder?.timestamp && !existingOrder?.completedPrepTimeMinutes) {
          const prepMin = Math.max(1, Math.round((Date.now() - new Date(existingOrder.timestamp).getTime()) / 60000));
          updatePayload.completedPrepTimeMinutes = prepMin;
        }
      }
      await updateDoc(orderRef, updatePayload);
    } catch (e) {
      console.error("Error updating order status in Firestore:", e);
      const nowIso = new Date().toISOString();
      this.ordersCache = this.ordersCache.map(o => {
        if (o.id !== orderId) return o;
        const prepMin = o.completedPrepTimeMinutes || Math.max(1, Math.round((Date.now() - new Date(o.timestamp).getTime()) / 60000));
        return {
          ...o,
          status,
          ...(assignedChef ? { assignedChef } : {}),
          ...(cancellationReason ? { cancellationReason } : {}),
          ...(status === "ready" ? { readyAt: o.readyAt || nowIso, completedPrepTimeMinutes: prepMin } : {}),
          ...(status === "completed" ? { completedAt: o.completedAt || nowIso, completedPrepTimeMinutes: prepMin } : {})
        };
      });
      this.notify();
    }
  }

  // Waiter Requests
  async addWaiterRequest(req: Omit<WaiterRequest, "id" | "status" | "timestamp">): Promise<void> {
    try {
      const reqId = `WR-${Date.now()}`;
      await setDoc(doc(db, "waiterRequests", reqId), {
        ...req,
        status: "pending",
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.error("Error adding waiter request:", e);
    }
  }

  async updateWaiterRequestStatus(requestId: string, status: WaiterRequest["status"]): Promise<void> {
    try {
      await updateDoc(doc(db, "waiterRequests", requestId), {
        status: status,
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      console.error("Error updating waiter request:", e);
    }
  }

  // Customer Management
  async saveCustomer(customer: Customer): Promise<void> {
    try {
      await setDoc(doc(db, "customers", customer.phone), customer, { merge: true });
    } catch (e) {
      console.error("Error saving customer:", e);
    }
  }

  // Admin MENU CRUD Operations
  async addMenuItem(item: MenuItem): Promise<void> {
    try {
      const now = new Date().toISOString();
      const payload = cleanPayload({
        ...item,
        orderIndex: item.orderIndex ?? (this.menuItemsCache.length + 1),
        createdAt: item.createdAt || now,
        updatedAt: now
      });
      await setDoc(doc(db, "menuItems", item.id), payload);
      await setDoc(doc(db, "foods", item.id), payload);
    } catch (e) {
      console.error("Error adding menu item in Firestore:", e);
      this.menuItemsCache.push(item);
      this.notify();
    }
  }

  async updateMenuItem(item: MenuItem): Promise<void> {
    try {
      const now = new Date().toISOString();
      const payload = cleanPayload({
        ...item,
        updatedAt: now
      });
      await setDoc(doc(db, "menuItems", item.id), payload);
      await setDoc(doc(db, "foods", item.id), payload);
    } catch (e) {
      console.error("Error updating menu item in Firestore:", e);
      this.menuItemsCache = this.menuItemsCache.map(i => i.id === item.id ? item : i);
      this.notify();
    }
  }

  async toggleMenuItemAvailability(itemId: string): Promise<void> {
    const item = this.menuItemsCache.find(i => i.id === itemId);
    if (item) {
      try {
        const newStatus = !item.isAvailable;
        const updateData = {
          isAvailable: newStatus,
          updatedAt: new Date().toISOString()
        };
        await updateDoc(doc(db, "menuItems", itemId), updateData);
        await updateDoc(doc(db, "foods", itemId), updateData).catch(() => {});
      } catch (e) {
        item.isAvailable = !item.isAvailable;
        this.notify();
      }
    }
  }

  async duplicateMenuItem(itemOrId: MenuItem | string): Promise<void> {
    const item = typeof itemOrId === "string" ? this.menuItemsCache.find(i => i.id === itemOrId) : itemOrId;
    if (!item) return;
    const newId = `item-${Date.now()}`;
    const duplicated: MenuItem = {
      ...item,
      id: newId,
      name: `${item.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await this.addMenuItem(duplicated);
  }

  async deleteMenuItem(itemId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, "menuItems", itemId));
      await deleteDoc(doc(db, "foods", itemId)).catch(() => {});
    } catch (e) {
      console.error("Error deleting menu item in Firestore:", e);
      this.menuItemsCache = this.menuItemsCache.filter(i => i.id !== itemId);
      this.notify();
    }
  }

  // Categories CRUD
  async addCategory(category: Category): Promise<void> {
    try {
      const payload = cleanPayload({
        ...category,
        orderIndex: category.orderIndex ?? (this.categoriesCache.length + 1)
      });
      await setDoc(doc(db, "categories", category.id), payload);
    } catch (e) {
      this.categoriesCache.push(category);
      this.notify();
    }
  }

  async updateCategory(category: Category): Promise<void> {
    try {
      await setDoc(doc(db, "categories", category.id), cleanPayload(category), { merge: true });
    } catch (e) {
      this.categoriesCache = this.categoriesCache.map(c => c.id === category.id ? category : c);
      this.notify();
    }
  }

  async deleteCategory(catId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, "categories", catId));
    } catch (e) {
      this.categoriesCache = this.categoriesCache.filter(c => c.id !== catId);
      this.notify();
    }
  }

  async reorderCategories(fromIndexOrArray: number | Category[], toIndex?: number): Promise<void> {
    try {
      let reordered: Category[] = [];
      if (Array.isArray(fromIndexOrArray)) {
        reordered = fromIndexOrArray;
      } else if (typeof fromIndexOrArray === "number" && typeof toIndex === "number") {
        if (toIndex < 0 || toIndex >= this.categoriesCache.length) return;
        reordered = [...this.categoriesCache];
        const [moved] = reordered.splice(fromIndexOrArray, 1);
        reordered.splice(toIndex, 0, moved);
      }

      const batch = writeBatch(db);
      reordered.forEach((cat, idx) => {
        const ref = doc(db, "categories", cat.id);
        batch.update(ref, { orderIndex: idx + 1 });
      });
      await batch.commit();
      this.categoriesCache = reordered;
      this.notify();
    } catch (e) {
      console.error("Error reordering categories:", e);
    }
  }

  async reorderMenuItems(fromIndexOrArray: number | MenuItem[], toIndex?: number): Promise<void> {
    try {
      let reordered: MenuItem[] = [];
      if (Array.isArray(fromIndexOrArray)) {
        reordered = fromIndexOrArray;
      } else if (typeof fromIndexOrArray === "number" && typeof toIndex === "number") {
        if (toIndex < 0 || toIndex >= this.menuItemsCache.length) return;
        reordered = [...this.menuItemsCache];
        const [moved] = reordered.splice(fromIndexOrArray, 1);
        reordered.splice(toIndex, 0, moved);
      }

      const batch = writeBatch(db);
      reordered.forEach((item, idx) => {
        const ref = doc(db, "menuItems", item.id);
        batch.update(ref, { orderIndex: idx + 1 });
      });
      await batch.commit();
      this.menuItemsCache = reordered;
      this.notify();
    } catch (e) {
      console.error("Error reordering menu items:", e);
    }
  }

  // Tables
  async addTable(table: TableConfig): Promise<void> {
    try {
      const payload = cleanPayload(table);
      await setDoc(doc(db, "tables", table.id), payload);
      this.tablesCache = [
        ...this.tablesCache.filter(t => t.id !== table.id && t.tableNumber !== table.tableNumber),
        table
      ].sort((a, b) => {
        const numA = parseInt(a.tableNumber, 10);
        const numB = parseInt(b.tableNumber, 10);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return a.tableNumber.localeCompare(b.tableNumber);
      });
      this.notify();
    } catch (e) {
      console.error("Error adding table in Firestore:", e);
      this.tablesCache = [
        ...this.tablesCache.filter(t => t.id !== table.id && t.tableNumber !== table.tableNumber),
        table
      ];
      this.notify();
    }
  }

  async updateTable(table: TableConfig): Promise<void> {
    try {
      const payload = cleanPayload(table);
      await setDoc(doc(db, "tables", table.id), payload, { merge: true });
      this.tablesCache = this.tablesCache.map(t => t.id === table.id ? table : t);
      this.notify();
    } catch (e) {
      console.error("Error updating table in Firestore:", e);
      this.tablesCache = this.tablesCache.map(t => t.id === table.id ? table : t);
      this.notify();
    }
  }

  async deleteTable(tableId: string): Promise<void> {
    try {
      const targetTable = this.tablesCache.find(t => t.id === tableId);
      const targetNum = targetTable?.tableNumber;

      // Filter local memory cache immediately so UI update is instant
      this.tablesCache = this.tablesCache.filter(
        t => t.id !== tableId && (targetNum ? t.tableNumber !== targetNum : true)
      );
      this.notify();

      // Delete target document in Firestore
      await deleteDoc(doc(db, "tables", tableId)).catch(() => {});

      // Clean up any duplicate table documents in Firestore with the same tableNumber
      if (targetNum) {
        const snap = await getDocs(collection(db, "tables"));
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.tableNumber === targetNum || docSnap.id === tableId) {
            deleteDoc(doc(db, "tables", docSnap.id)).catch(() => {});
          }
        });
      }
    } catch (e) {
      console.error("Error deleting table:", e);
      this.tablesCache = this.tablesCache.filter(t => t.id !== tableId);
      this.notify();
    }
  }

  // Offers
  async addOffer(offer: Offer): Promise<void> {
    try {
      await setDoc(doc(db, "offers", offer.id), cleanPayload(offer));
    } catch (e) {
      this.offersCache.push(offer);
      this.notify();
    }
  }

  async toggleOffer(offerId: string): Promise<void> {
    const offer = this.offersCache.find(o => o.id === offerId);
    if (offer) {
      try {
        await updateDoc(doc(db, "offers", offerId), { active: !offer.active });
      } catch (e) {
        offer.active = !offer.active;
        this.notify();
      }
    }
  }

  async deleteOffer(offerId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, "offers", offerId));
    } catch (e) {
      this.offersCache = this.offersCache.filter(o => o.id !== offerId);
      this.notify();
    }
  }

  // Feedback
  async addFeedback(feedback: Feedback): Promise<void> {
    try {
      await setDoc(doc(db, "feedback", feedback.id), cleanPayload({
        ...feedback,
        createdAt: new Date().toISOString()
      }));
    } catch (e) {
      this.feedbackCache.unshift(feedback);
      this.notify();
    }
  }

  // Settings
  async updateSettings(info: RestaurantInfo): Promise<void> {
    try {
      await setDoc(doc(db, "restaurants", "royal-spoon-1"), cleanPayload(info), { merge: true });
      this.restaurantInfoCache = info;
      this.notify();
    } catch (e) {
      this.restaurantInfoCache = info;
      this.notify();
    }
  }

  async saveCustomerSession(params: {
    phone: string;
    name: string;
    isPhoneVerified: boolean;
    verifiedNumber: boolean;
    sessionStartTime: string;
  }): Promise<void> {
    try {
      const cleanPhone = params.phone.trim();
      const existingCust = this.getCustomerByPhone(cleanPhone);
      const customerDoc: Customer = cleanPayload({
        id: cleanPhone,
        phone: cleanPhone,
        name: params.name || existingCust?.name || "Valued Diner",
        birthday: existingCust?.birthday || "",
        anniversary: existingCust?.anniversary || "",
        favoriteFood: existingCust?.favoriteFood || "CBLOCK Signature Blend",
        totalOrders: existingCust?.totalOrders || 0,
        totalSpent: existingCust?.totalSpent || 0,
        averageBill: existingCust?.averageBill || 0,
        isVip: existingCust?.isVip || false,
        isBlacklisted: existingCust?.isBlacklisted || false,
        lastVisit: existingCust?.lastVisit || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        visitsCount: existingCust?.visitsCount || 1,
        isPhoneVerified: true,
        verifiedNumber: true,
        sessionStartTime: params.sessionStartTime
      });
      await setDoc(doc(db, "customers", cleanPhone), customerDoc, { merge: true });
      const idx = this.customersCache.findIndex(c => c.id === cleanPhone);
      if (idx >= 0) {
        this.customersCache[idx] = customerDoc;
      } else {
        this.customersCache.push(customerDoc);
      }
      this.notify();
    } catch (e) {
      console.error("Error saving customer session:", e);
    }
  }

  private notify() {
    window.dispatchEvent(new CustomEvent(STORE_UPDATE_EVENT));
  }

  subscribe(callback: () => void) {
    window.addEventListener(STORE_UPDATE_EVENT, callback);
    return () => {
      window.removeEventListener(STORE_UPDATE_EVENT, callback);
    };
  }

  // Reset back to official CBLOCK menu
  async resetAll(): Promise<void> {
    try {
      for (const item of this.menuItemsCache) {
        await deleteDoc(doc(db, "menuItems", item.id)).catch(() => {});
        await deleteDoc(doc(db, "foods", item.id)).catch(() => {});
      }
      await this.seedMenuItems();
      this.notify();
    } catch (e) {
      console.error("Error resetting data:", e);
    }
  }
}

export const restaurantStore = new RestaurantStore();
