import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Boxes, 
  Plus, 
  Search, 
  ArrowRightLeft, 
  ShieldCheck, 
  AlertTriangle, 
  ArrowDownToLine, 
  Building2, 
  History, 
  AlertCircle, 
  RefreshCw, 
  CheckCircle2, 
  PackageCheck, 
  PackageX, 
  IndianRupee, 
  Layers, 
  Edit,
  Trash2
} from 'lucide-react';
import { 
  Product, 
  Category, 
  Location, 
  StockMovement, 
  StockTransfer, 
  InventoryDashboardStats,
  LocationStock 
} from '@/types';
import { inventoryService } from '@/services/inventoryService';
import { useAuthStore } from '@/stores/useAuthStore';
import { formatCurrencyINR } from '@/lib/utils';
import { useDebounce } from '@/lib/useDebounce';
import { ProductFormModal } from './components/ProductFormModal';
import { StockInwardModal } from './components/StockInwardModal';
import { StockTransferModal } from './components/StockTransferModal';
import { CountingNumber } from '@/components/ui/counting-number';
import { Button } from '@/components/ui/Button';

type ActiveTab = 'products' | 'locations' | 'movements' | 'transfers';

export const InventoryPage: React.FC = () => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';
  const isAdmin = profile?.role === 'ADMIN';
  const canManageInventory = isAdmin || profile?.role === 'INVENTORY' || profile?.role === 'MANAGER';
  const isSalesUser = profile?.role === 'SALES';

  // State
  const [activeTab, setActiveTab] = useState<ActiveTab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [locationStocks, setLocationStocks] = useState<LocationStock[]>([]);
  const [stats, setStats] = useState<InventoryDashboardStats | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 200);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('ALL');

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);
  const [isInwardModalOpen, setIsInwardModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | undefined>(undefined);

  // Notification state
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'warning' | 'info' } | null>(null);

  const showNotification = useCallback((message: string, type: 'success' | 'warning' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  // Load inventory data
  const loadInventoryData = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);

    try {
      // 1. Fetch locations & categories non-blockingly so missing/restricted collections never block products
      const [locs, cats] = await Promise.all([
        inventoryService.getLocations(orgId).catch(() => []),
        inventoryService.getCategories(orgId).catch(() => []),
      ]);
      setLocations(locs);
      setCategories(cats);

      // 2. Fetch products, movements, transfers & stats
      const [prodsList, movementsList, transfersList, allLocStocks, dashStats] = await Promise.all([
        inventoryService.getProducts(orgId),
        inventoryService.getStockMovements(orgId, 100).catch(() => []),
        inventoryService.getTransfers(orgId).catch(() => []),
        inventoryService.getAllLocationStocks(orgId).catch(() => []),
        inventoryService.getInventoryDashboardStats(orgId),
      ]);

      setProducts(prodsList);
      setMovements(movementsList);
      setTransfers(transfersList);
      setLocationStocks(allLocStocks);
      setStats(dashStats);

      // Check for low stock items and notify if present
      const lowStockItems = prodsList.filter(p => p.totalAvailableStock <= p.reorderLevel && p.totalAvailableStock > 0);
      const outOfStockItems = prodsList.filter(p => p.totalAvailableStock <= 0);
      if (outOfStockItems.length > 0) {
        showNotification(`Critical: ${outOfStockItems.length} products are OUT OF STOCK!`, 'warning');
      } else if (lowStockItems.length > 0) {
        showNotification(`Alert: ${lowStockItems.length} products have fallen below reorder level.`, 'info');
      }
    } catch (err: any) {
      console.error('Error loading inventory:', err);
      showNotification(err?.message || 'Failed to load inventory products from Firebase.', 'warning');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orgId, showNotification]);

  useEffect(() => {
    loadInventoryData();

    // Real-time listener for cross-device product & dashboard metric synchronization
    const unsubscribe = inventoryService.subscribeToProducts(
      orgId,
      (liveProducts) => {
        setProducts(liveProducts);
        let totalPhysicalStock = 0;
        let totalReservedStock = 0;
        let totalDamagedStock = 0;
        let totalStockValue = 0;
        let lowStockCount = 0;
        let outOfStockCount = 0;

        for (const p of liveProducts) {
          totalPhysicalStock += p.totalPhysicalStock || 0;
          totalReservedStock += p.totalReservedStock || 0;
          totalDamagedStock += p.totalDamagedStock || 0;
          totalStockValue += (p.totalPhysicalStock || 0) * (p.purchasePrice || 0);
          const available = (p.totalPhysicalStock || 0) - (p.totalReservedStock || 0);
          if (available <= 0) {
            outOfStockCount++;
          } else if (available <= (p.reorderLevel || 10)) {
            lowStockCount++;
          }
        }

        setStats((prev) => ({
          totalProducts: liveProducts.length,
          totalPhysicalStock,
          totalReservedStock,
          totalAvailableStock: Math.max(0, totalPhysicalStock - totalReservedStock),
          totalDamagedStock,
          totalStockValue,
          lowStockCount,
          outOfStockCount,
          locationWiseStock: prev?.locationWiseStock || [],
          recentMovements: prev?.recentMovements || [],
        }));
      },
      (err) => {
        showNotification(`Real-time sync warning: ${err.message}`, 'warning');
      }
    );

    return () => unsubscribe();
  }, [orgId, loadInventoryData, showNotification]);

  // Filtered Products (Memoized)
  const filteredProducts = useMemo(() => {
    const query = debouncedSearchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch = !query || 
        p.name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query) ||
        (p.brand && p.brand.toLowerCase().includes(query));

      const matchesCategory = categoryFilter === 'ALL' || p.categoryId === categoryFilter || p.category === categoryFilter;

      let matchesStatus = true;
      if (statusFilter === 'LOW_STOCK') {
        matchesStatus = p.totalAvailableStock <= p.reorderLevel && p.totalAvailableStock > 0;
      } else if (statusFilter === 'OUT_OF_STOCK') {
        matchesStatus = p.totalAvailableStock <= 0;
      } else if (statusFilter === 'ACTIVE') {
        matchesStatus = p.active;
      }

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, debouncedSearchTerm, categoryFilter, statusFilter]);

  // Filtered Movements (Memoized)
  const filteredMovements = useMemo(() => {
    const query = debouncedSearchTerm.trim().toLowerCase();
    return movements.filter((m) => {
      const matchesSearch = !query || 
        m.productName.toLowerCase().includes(query) ||
        m.sku.toLowerCase().includes(query) ||
        m.movementNumber.toLowerCase().includes(query) ||
        (m.referenceDocument?.documentNumber && m.referenceDocument.documentNumber.toLowerCase().includes(query));

      const matchesLocation = locationFilter === 'ALL' || m.locationId === locationFilter;
      return matchesSearch && matchesLocation;
    });
  }, [movements, debouncedSearchTerm, locationFilter]);

  // Helper for Movement Type Badges
  const getMovementBadge = (type: StockMovement['movementType']) => {
    switch (type) {
      case 'STOCK_IN':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">STOCK IN</span>;
      case 'STOCK_OUT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">STOCK OUT</span>;
      case 'RESERVATION':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">RESERVED</span>;
      case 'RESERVATION_RELEASE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">RELEASED</span>;
      case 'TRANSFER':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">TRANSFER</span>;
      case 'DISPATCH':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">DISPATCH</span>;
      case 'DAMAGE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-600/10 text-red-500 border border-red-500/20">DAMAGE</span>;
      case 'ADJUSTMENT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-500/10 text-slate-400 border border-slate-500/20">ADJUST</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-secondary text-foreground">{type}</span>;
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* Toast Notification */}
      {notification && (
        <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs shadow-md transition-all ${
          notification.type === 'warning'
            ? 'bg-amber-50 border-amber-200 text-amber-800'
            : notification.type === 'info'
            ? 'bg-blue-50 border-blue-200 text-blue-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center gap-2">
            {notification.type === 'warning' ? (
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* 2. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Solar Hardware Inventory & Stock Ledger
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Strict Invariant Formula:</span>
              <span className="font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Available Stock = Physical Stock - Reserved Stock
              </span>
              <span className="text-slate-400">• ACID Firestore Transaction Locked</span>
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <Button
            variant="secondary"
            onClick={() => loadInventoryData(true)}
            disabled={refreshing}
            icon={<RefreshCw className={`h-4 w-4 text-amber-500 ${refreshing ? 'animate-spin' : ''}`} />}
            title="Refresh Stock Data"
          >
            {refreshing ? 'Syncing...' : 'Sync Ledger'}
          </Button>

          {canManageInventory && (
            <>
              <Button
                variant="export"
                onClick={() => {
                  setSelectedProductId(products[0]?.id);
                  setIsInwardModalOpen(true);
                }}
                icon={<ArrowDownToLine className="h-4 w-4 stroke-[2.2]" />}
              >
                Stock Inward (GRN)
              </Button>

              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedProductId(products[0]?.id);
                  setIsTransferModalOpen(true);
                }}
                icon={<ArrowRightLeft className="h-4 w-4 text-blue-600 stroke-[2.2]" />}
              >
                Stock Transfer
              </Button>

              <Button
                variant="primary"
                onClick={() => {
                  setEditingProduct(undefined);
                  setIsProductModalOpen(true);
                }}
                icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
              >
                New Product
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 3. 8-Card Inventory Dashboard Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Products
            <Boxes className="h-3.5 w-3.5 text-amber-500" />
          </span>
          <p className="text-xl font-black text-slate-900 mt-1">
            <CountingNumber number={stats?.totalProducts ?? products.length} inView />
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Catalog Items</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Physical Stock
            <Layers className="h-3.5 w-3.5 text-blue-500" />
          </span>
          <p className="text-xl font-black text-blue-600 mt-1">
            <CountingNumber number={stats?.totalPhysicalStock ?? 0} inView />
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">On Shelves</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Reserved Stock
            <PackageCheck className="h-3.5 w-3.5 text-amber-500" />
          </span>
          <p className="text-xl font-black text-amber-600 mt-1">
            <CountingNumber number={stats?.totalReservedStock ?? 0} inView />
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Locked for SOs</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Available Stock
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          </span>
          <p className="text-xl font-black text-emerald-600 mt-1">
            <CountingNumber number={stats?.totalAvailableStock ?? 0} inView />
          </p>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">Free to Commit</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Damaged Stock
            <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
          </span>
          <p className="text-xl font-black text-rose-600 mt-1">
            <CountingNumber number={stats?.totalDamagedStock ?? 0} inView />
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Quarantined</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Stock Value
            <IndianRupee className="h-3.5 w-3.5 text-emerald-500" />
          </span>
          <p className="text-base font-black text-slate-900 mt-1.5 truncate">
            <CountingNumber number={stats?.totalStockValue ?? 0} prefix="₹" decimalPlaces={2} currency inView />
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Cost Basis</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Low Stock
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          </span>
          <p className="text-xl font-black text-amber-600 mt-1">
            <CountingNumber number={stats?.lowStockCount ?? 0} inView />
          </p>
          <span className="text-[10px] text-amber-600 font-semibold mt-0.5 block">Near Reorder</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Out of Stock
            <PackageX className="h-3.5 w-3.5 text-rose-500" />
          </span>
          <p className="text-xl font-black text-rose-600 mt-1">
            <CountingNumber number={stats?.outOfStockCount ?? 0} inView />
          </p>
          <span className="text-[10px] text-rose-600 font-semibold mt-0.5 block">0 Available</span>
        </div>
      </div>

      {/* 4. Tabs Navigation */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'products'
              ? 'border-amber-500 text-amber-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Boxes className="h-4 w-4" />
          <span>Products Catalog ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('locations')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'locations'
              ? 'border-amber-500 text-amber-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Location Stock Matrix ({locations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('movements')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'movements'
              ? 'border-amber-500 text-amber-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="h-4 w-4" />
          <span>Stock Movements Ledger ({movements.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('transfers')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'transfers'
              ? 'border-amber-500 text-amber-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowRightLeft className="h-4 w-4" />
          <span>Inter-Warehouse Transfers ({transfers.length})</span>
        </button>
      </div>

      {/* Tab 1: Products Catalog */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products by SKU, name, brand..."
                className="w-full pl-9 pr-4 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-md text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Only</option>
                <option value="LOW_STOCK">⚠️ Low Stock Alerts</option>
                <option value="OUT_OF_STOCK">🚫 Out of Stock</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Product / SKU</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Prices (Purchase / Selling)</th>
                    <th className="py-3 px-4">Physical Stock</th>
                    <th className="py-3 px-4">Reserved Stock</th>
                    <th className="py-3 px-4">Available Stock</th>
                    <th className="py-3 px-4">Thresholds</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-amber-500" />
                        <span>Loading solar hardware catalog...</span>
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <Boxes className="h-8 w-8 mx-auto mb-2 opacity-40 text-amber-500" />
                        <p className="text-sm font-semibold text-slate-800">No products found</p>
                        <p className="text-xs text-slate-400 mt-1">
                          No products match your criteria. Click "+ New Product" to add.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const isLow = p.totalAvailableStock <= p.reorderLevel && p.totalAvailableStock > 0;
                      const isOut = p.totalAvailableStock <= 0;

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{p.name}</div>
                            <div className="text-[11px] font-mono text-amber-600 mt-0.5">{p.sku}</div>
                            {p.hsnCode && (
                              <div className="text-[10px] text-slate-400">HSN: {p.hsnCode} • {p.taxRate}% GST</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 font-medium border border-slate-200">
                              {p.category || 'General'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-slate-900 font-semibold font-mono">
                              {formatCurrencyINR(p.sellingPrice)}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              Cost: {formatCurrencyINR(p.purchasePrice)}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                            {isSalesUser ? <span className="text-slate-400 font-sans text-xs">Restricted</span> : `${Number(p.totalPhysicalStock ?? 0)} ${p.unit || 'NOS'}`}
                          </td>
                          <td className="py-3 px-4 font-bold text-amber-600 font-mono">
                            {isSalesUser ? <span className="text-slate-400 font-sans text-xs">Restricted</span> : `${Number(p.totalReservedStock ?? 0)} ${p.unit || 'NOS'}`}
                          </td>
                          <td className="py-3 px-4">
                            {isSalesUser ? (
                              <span className="text-slate-400 font-sans text-xs">Via Reservation</span>
                            ) : (
                              <>
                                <div className={`font-bold font-mono flex items-center gap-1 ${
                                  isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-emerald-600'
                                }`}>
                                  {Number(p.totalAvailableStock ?? (Number(p.totalPhysicalStock ?? 0) - Number(p.totalReservedStock ?? 0)))} {p.unit || 'NOS'}
                                  {isOut && <PackageX className="h-3.5 w-3.5 text-rose-500" />}
                                  {isLow && <AlertTriangle className="h-3.5 w-3.5 text-amber-500 animate-pulse" />}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {Number(p.totalPhysicalStock ?? 0)} - {Number(p.totalReservedStock ?? 0)}
                                </div>
                              </>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-600 text-[11px] font-mono">
                            <div>Min: {p.minStock} {p.unit}</div>
                            <div>Reorder: {p.reorderLevel} {p.unit}</div>
                          </td>
                          <td className="py-3 px-4 align-middle whitespace-nowrap">
                            {isOut ? (
                              <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                OUT OF STOCK
                              </span>
                            ) : isLow ? (
                              <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                                LOW STOCK
                              </span>
                            ) : (
                              <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                OPTIMAL
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right align-middle whitespace-nowrap">
                            {canManageInventory ? (
                              <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                <button
                                  onClick={() => {
                                    setSelectedProductId(p.id);
                                    setIsInwardModalOpen(true);
                                  }}
                                  title="Inward Stock (GRN)"
                                  className="p-1.5 rounded bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white transition-colors cursor-pointer"
                                >
                                  <ArrowDownToLine className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedProductId(p.id);
                                    setIsTransferModalOpen(true);
                                  }}
                                  title="Transfer Stock"
                                  className="p-1.5 rounded bg-blue-500/10 text-blue-600 hover:bg-blue-500 hover:text-white transition-colors cursor-pointer"
                                >
                                  <ArrowRightLeft className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setIsProductModalOpen(true);
                                  }}
                                  title="Edit Product"
                                  className="p-1.5 rounded bg-secondary text-foreground hover:bg-solar-500 hover:text-slate-950 transition-colors cursor-pointer"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </button>
                                {isAdmin && (
                                  <button
                                    onClick={async () => {
                                      if (!window.confirm(`Archive/Delete product "${p.name}" (${p.sku})? Historical sales orders, invoices, and stock movements will remain intact.`)) {
                                        return;
                                      }
                                      try {
                                        await inventoryService.archiveProduct(orgId, p.id, {
                                          uid: user?.uid || 'admin',
                                          name: profile?.name || 'Admin',
                                        });
                                        showNotification(`Product "${p.name}" archived safely (historical records preserved).`, 'success');
                                        await loadInventoryData(true);
                                      } catch (err: any) {
                                        showNotification(err?.message || 'Failed to archive product.', 'warning');
                                      }
                                    }}
                                    title="Delete / Archive Product (Admin Only)"
                                    className="p-1.5 rounded bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-sans">Read-Only</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Location Stock Matrix */}
      {activeTab === 'locations' && (
        <div className="space-y-6">
          {/* Location Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {locations.map((loc) => {
              const locStocks = locationStocks.filter(ls => ls.locationId === loc.id);
              const physTotal = locStocks.reduce((sum, s) => sum + s.physicalStock, 0);
              const resTotal = locStocks.reduce((sum, s) => sum + s.reservedStock, 0);
              const availTotal = locStocks.reduce((sum, s) => sum + s.availableStock, 0);

              return (
                <div key={loc.id} className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-foreground text-sm flex items-center gap-1.5">
                        <Building2 className="h-4 w-4 text-solar-500" />
                        {loc.name}
                      </h3>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Code: <span className="font-mono text-solar-400">{loc.code}</span> • Type: {loc.type}
                      </p>
                    </div>
                    {loc.isPrimary && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        PRIMARY HUB
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50 text-center">
                    <div className="p-2 rounded-lg bg-secondary/30">
                      <div className="text-[10px] text-muted-foreground">Physical</div>
                      <div className="text-sm font-bold text-blue-400 mt-0.5">{physTotal}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-secondary/30">
                      <div className="text-[10px] text-muted-foreground">Reserved</div>
                      <div className="text-sm font-bold text-amber-400 mt-0.5">{resTotal}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-secondary/30">
                      <div className="text-[10px] text-muted-foreground">Available</div>
                      <div className="text-sm font-bold text-emerald-400 mt-0.5">{availTotal}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Breakdown by Product and Location */}
          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
            <div className="p-3 border-b border-border font-semibold text-xs text-foreground flex items-center gap-2">
              <Layers className="h-4 w-4 text-solar-500" />
              <span>Location Inventory Breakdown by Product</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-3 px-4 font-medium">Warehouse / Depot</th>
                    <th className="py-3 px-4 font-medium">Product Name & SKU</th>
                    <th className="py-3 px-4 font-medium">Physical Units</th>
                    <th className="py-3 px-4 font-medium">Reserved Units</th>
                    <th className="py-3 px-4 font-medium">Free Available</th>
                    <th className="py-3 px-4 font-medium">Damaged</th>
                    <th className="py-3 px-4 font-medium">Last Movement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {locationStocks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        No location-specific stock records found. Use "Stock Inward (GRN)" to stock a warehouse.
                      </td>
                    </tr>
                  ) : (
                    locationStocks.map((ls) => (
                      <tr key={ls.id} className="hover:bg-secondary/40 transition-colors">
                        <td className="py-3 px-4 font-medium text-foreground">
                          {ls.locationName || ls.locationId}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-foreground">{ls.productName || ls.productId}</div>
                          <div className="text-[10px] font-mono text-solar-400">{ls.sku}</div>
                        </td>
                        <td className="py-3 px-4 font-bold text-blue-400">
                          {ls.physicalStock}
                        </td>
                        <td className="py-3 px-4 font-bold text-amber-400">
                          {ls.reservedStock}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-400">
                          {ls.availableStock}
                        </td>
                        <td className="py-3 px-4 text-rose-400">
                          {ls.damagedStock || 0}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground text-[11px]">
                          {ls.lastStockMovementAt ? new Date(ls.lastStockMovementAt).toLocaleString() : 'N/A'}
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

      {/* Tab 3: Stock Movements Ledger */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-card/40 p-3 rounded-xl border border-border">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search ledger by movement #, doc, SKU..."
                className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              >
                <option value="ALL">All Warehouses</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-3 px-4 font-medium">Movement # / Time</th>
                    <th className="py-3 px-4 font-medium">Type</th>
                    <th className="py-3 px-4 font-medium">Product / SKU</th>
                    <th className="py-3 px-4 font-medium">Warehouse</th>
                    <th className="py-3 px-4 font-medium text-center">Qty Change</th>
                    <th className="py-3 px-4 font-medium text-center">Before → After</th>
                    <th className="py-3 px-4 font-medium">Ref Document</th>
                    <th className="py-3 px-4 font-medium">Operator / Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredMovements.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        No stock movement ledger records found.
                      </td>
                    </tr>
                  ) : (
                    filteredMovements.map((m) => (
                      <tr key={m.id} className="hover:bg-secondary/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-foreground">{m.movementNumber}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {new Date(m.timestamp).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {getMovementBadge(m.movementType)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-foreground">{m.productName}</div>
                          <div className="text-[10px] font-mono text-solar-400">{m.sku}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-foreground">{m.locationName}</div>
                          {m.toLocationName && (
                            <div className="text-[10px] text-indigo-400 flex items-center gap-1 mt-0.5">
                              → {m.toLocationName}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-bold">
                          {m.movementType === 'STOCK_IN' || m.movementType === 'RESERVATION_RELEASE' || m.movementType === 'RETURN' ? (
                            <span className="text-emerald-400">+{m.quantity}</span>
                          ) : (
                            <span className="text-rose-400">-{m.quantity}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-[11px] text-muted-foreground">
                          {m.beforeQuantity} → <strong className="text-foreground">{m.afterQuantity}</strong>
                        </td>
                        <td className="py-3 px-4">
                          {m.referenceDocument ? (
                            <div className="font-mono text-[11px] text-solar-400">
                              {m.referenceDocument.documentNumber}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-[10px]">Direct Adjustment</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-foreground font-medium text-[11px]">{m.userName || 'Warehouse Agent'}</div>
                          {m.remarks && <div className="text-[10px] text-muted-foreground truncate max-w-xs">{m.remarks}</div>}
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

      {/* Tab 4: Inter-Warehouse Transfers */}
      {activeTab === 'transfers' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-card/40 p-3 rounded-xl border border-border">
            <span className="text-xs font-semibold text-foreground flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-blue-400" />
              <span>Multi-Depot Stock Relocation Manifests</span>
            </span>
            <button
              onClick={() => {
                setSelectedProductId(products[0]?.id);
                setIsTransferModalOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Inter-Warehouse Transfer</span>
            </button>
          </div>

          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-3 px-4 font-medium">Transfer # / Date</th>
                    <th className="py-3 px-4 font-medium">Origin Depot</th>
                    <th className="py-3 px-4 font-medium">Destination Depot</th>
                    <th className="py-3 px-4 font-medium">Product / SKU</th>
                    <th className="py-3 px-4 font-medium text-center">Quantity</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Initiator / Approver</th>
                    <th className="py-3 px-4 font-medium">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {transfers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        No inter-warehouse transfers recorded.
                      </td>
                    </tr>
                  ) : (
                    transfers.map((t) => (
                      <tr key={t.id} className="hover:bg-secondary/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-foreground">{t.transferNumber}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {new Date(t.date || t.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-foreground font-medium">
                          {t.sourceLocationName}
                        </td>
                        <td className="py-3 px-4 text-foreground font-medium">
                          {t.destinationLocationName}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-foreground">{t.productName}</div>
                          <div className="text-[10px] font-mono text-solar-400">{t.sku}</div>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-foreground">
                          {t.quantity}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {t.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          <div>By: {t.createdByName || 'Logistics'}</div>
                          {t.approvedByName && <div className="text-[10px] text-emerald-400">Appr: {t.approvedByName}</div>}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground text-[11px] max-w-xs truncate">
                          {t.remarks || 'Standard transfer'}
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

      {/* Modals */}
      {isProductModalOpen && (
        <ProductFormModal
          isOpen={isProductModalOpen}
          onClose={() => setIsProductModalOpen(false)}
          onSuccess={() => {
            showNotification('Product saved successfully!');
            loadInventoryData(true);
          }}
          productToEdit={editingProduct}
          locations={locations}
        />
      )}

      {isInwardModalOpen && (
        <StockInwardModal
          isOpen={isInwardModalOpen}
          onClose={() => setIsInwardModalOpen(false)}
          onSuccess={() => {
            showNotification('Stock inward receipt successfully recorded in ledger!');
            loadInventoryData(true);
          }}
          products={products}
          locations={locations}
          selectedProductId={selectedProductId}
        />
      )}

      {isTransferModalOpen && (
        <StockTransferModal
          isOpen={isTransferModalOpen}
          onClose={() => setIsTransferModalOpen(false)}
          onSuccess={() => {
            showNotification('Inter-warehouse transfer executed successfully!');
            loadInventoryData(true);
          }}
          products={products}
          locations={locations}
          selectedProductId={selectedProductId}
        />
      )}
    </div>
  );
};
