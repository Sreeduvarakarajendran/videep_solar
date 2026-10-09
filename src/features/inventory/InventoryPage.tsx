import React, { useState, useEffect } from 'react';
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
  DollarSign, 
  Layers, 
  Edit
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
import { ProductFormModal } from './components/ProductFormModal';
import { StockInwardModal } from './components/StockInwardModal';
import { StockTransferModal } from './components/StockTransferModal';

type ActiveTab = 'products' | 'locations' | 'movements' | 'transfers';

export const InventoryPage: React.FC = () => {
  const { profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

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

  const showNotification = (message: string, type: 'success' | 'warning' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Load inventory data
  const loadInventoryData = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);

    try {
      // 1. Seed or fetch default locations & categories if empty
      let locs = await inventoryService.getLocations(orgId);
      if (locs.length === 0) {
        locs = await inventoryService.seedDefaultLocations(orgId);
      }
      setLocations(locs);

      let cats = await inventoryService.getCategories(orgId);
      if (cats.length === 0) {
        cats = await inventoryService.seedDefaultCategories(orgId);
      }
      setCategories(cats);

      // 2. Fetch products, movements, transfers & stats
      const [prodsList, movementsList, transfersList, allLocStocks, dashStats] = await Promise.all([
        inventoryService.getProducts(orgId),
        inventoryService.getStockMovements(orgId, 100),
        inventoryService.getTransfers(orgId),
        inventoryService.getAllLocationStocks(orgId),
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
    } catch (err) {
      console.error('Error loading inventory:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadInventoryData();
  }, [orgId]);

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.brand && p.brand.toLowerCase().includes(searchTerm.toLowerCase()));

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

  // Filtered Movements
  const filteredMovements = movements.filter((m) => {
    const matchesSearch = 
      m.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.movementNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.referenceDocument?.documentNumber && m.referenceDocument.documentNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesLocation = locationFilter === 'ALL' || m.locationId === locationFilter;
    return matchesSearch && matchesLocation;
  });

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
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className={`p-4 rounded-xl border flex items-center justify-between text-xs animate-in slide-in-from-top-4 duration-300 shadow-lg ${
          notification.type === 'warning'
            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            : notification.type === 'info'
            ? 'bg-sky-500/15 border-sky-500/30 text-sky-300'
            : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
        }`}>
          <div className="flex items-center gap-2">
            {notification.type === 'warning' ? (
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            )}
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-muted-foreground hover:text-foreground">
            ✕
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Boxes className="h-7 w-7 text-solar-500" />
            Solar Hardware Inventory & Stock Ledger
          </h1>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Strict Invariant Formula:</span>
            <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
              Available Stock = Physical Stock - Reserved Stock
            </span>
            <span className="text-slate-400">• ACID Firestore Transaction Locked</span>
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={() => loadInventoryData(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 border border-border transition-colors"
            title="Refresh Stock Data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Sync Ledger'}</span>
          </button>

          <button
            onClick={() => {
              setSelectedProductId(products[0]?.id);
              setIsInwardModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors shadow-sm"
          >
            <ArrowDownToLine className="h-4 w-4" />
            <span>Stock Inward (GRN)</span>
          </button>

          <button
            onClick={() => {
              setSelectedProductId(products[0]?.id);
              setIsTransferModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors shadow-sm"
          >
            <ArrowRightLeft className="h-4 w-4" />
            <span>Stock Transfer</span>
          </button>

          <button
            onClick={() => {
              setEditingProduct(undefined);
              setIsProductModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-xs font-bold hover:from-amber-400 hover:to-amber-500 shadow-md shadow-amber-500/20"
          >
            <Plus className="h-4 w-4" />
            <span>New Product</span>
          </button>
        </div>
      </div>

      {/* 8-Card Inventory Dashboard Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Products
            <Boxes className="h-3.5 w-3.5 text-solar-500" />
          </span>
          <p className="text-xl font-bold text-white mt-1">{stats?.totalProducts ?? products.length}</p>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Catalog Items</span>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Physical Stock
            <Layers className="h-3.5 w-3.5 text-blue-400" />
          </span>
          <p className="text-xl font-bold text-blue-400 mt-1">{stats?.totalPhysicalStock ?? 0}</p>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">On Shelves</span>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Reserved Stock
            <PackageCheck className="h-3.5 w-3.5 text-amber-400" />
          </span>
          <p className="text-xl font-bold text-amber-400 mt-1">{stats?.totalReservedStock ?? 0}</p>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Locked for SOs</span>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Available Stock
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          </span>
          <p className="text-xl font-bold text-emerald-400 mt-1">{stats?.totalAvailableStock ?? 0}</p>
          <span className="text-[10px] text-emerald-400/80 mt-0.5 block">Free to Commit</span>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Damaged Stock
            <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
          </span>
          <p className="text-xl font-bold text-rose-400 mt-1">{stats?.totalDamagedStock ?? 0}</p>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Quarantined</span>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Stock Value
            <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
          </span>
          <p className="text-base font-bold text-white mt-1.5 truncate">
            {formatCurrencyINR(stats?.totalStockValue ?? 0)}
          </p>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Cost Basis</span>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Low Stock
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          </span>
          <p className="text-xl font-bold text-amber-400 mt-1">{stats?.lowStockCount ?? 0}</p>
          <span className="text-[10px] text-amber-400/80 mt-0.5 block">Near Reorder</span>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-[11px] text-muted-foreground flex items-center justify-between">
            Out of Stock
            <PackageX className="h-3.5 w-3.5 text-rose-400" />
          </span>
          <p className="text-xl font-bold text-rose-400 mt-1">{stats?.outOfStockCount ?? 0}</p>
          <span className="text-[10px] text-rose-400/80 mt-0.5 block">0 Available</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-border gap-2">
        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'products'
              ? 'border-solar-500 text-solar-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Boxes className="h-4 w-4" />
          <span>Products Catalog ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('locations')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'locations'
              ? 'border-solar-500 text-solar-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Location Stock Matrix ({locations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('movements')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'movements'
              ? 'border-solar-500 text-solar-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <History className="h-4 w-4" />
          <span>Stock Movements Ledger ({movements.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('transfers')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'transfers'
              ? 'border-solar-500 text-solar-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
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
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-card/40 p-3 rounded-xl border border-border">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products by SKU, name, brand..."
                className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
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
                className="px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Only</option>
                <option value="LOW_STOCK">⚠️ Low Stock Alerts</option>
                <option value="OUT_OF_STOCK">🚫 Out of Stock</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-3 px-4 font-medium">Product / SKU</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Prices (Purchase / Selling)</th>
                    <th className="py-3 px-4 font-medium">Physical Stock</th>
                    <th className="py-3 px-4 font-medium">Reserved Stock</th>
                    <th className="py-3 px-4 font-medium">Available Stock</th>
                    <th className="py-3 px-4 font-medium">Thresholds</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-muted-foreground">
                        Loading solar hardware catalog...
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-muted-foreground">
                        No products match your criteria. Click "+ New Product" to add.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const isLow = p.totalAvailableStock <= p.reorderLevel && p.totalAvailableStock > 0;
                      const isOut = p.totalAvailableStock <= 0;

                      return (
                        <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-foreground">{p.name}</div>
                            <div className="text-[11px] font-mono text-solar-400 mt-0.5">{p.sku}</div>
                            {p.hsnCode && (
                              <div className="text-[10px] text-muted-foreground">HSN: {p.hsnCode} • {p.taxRate}% GST</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-secondary font-medium">
                              {p.category}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-foreground font-medium">
                              {formatCurrencyINR(p.sellingPrice)}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              Cost: {formatCurrencyINR(p.purchasePrice)}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-foreground">
                            {p.totalPhysicalStock} {p.unit}
                          </td>
                          <td className="py-3 px-4 font-semibold text-amber-400">
                            {p.totalReservedStock} {p.unit}
                          </td>
                          <td className="py-3 px-4">
                            <div className={`font-bold flex items-center gap-1 ${
                              isOut ? 'text-rose-400' : isLow ? 'text-amber-400' : 'text-emerald-400'
                            }`}>
                              {p.totalAvailableStock} {p.unit}
                              {isOut && <PackageX className="h-3.5 w-3.5 text-rose-400" />}
                              {isLow && <AlertTriangle className="h-3.5 w-3.5 text-amber-400 animate-pulse" />}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {p.totalPhysicalStock} - {p.totalReservedStock}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground text-[11px]">
                            <div>Min: {p.minStock} {p.unit}</div>
                            <div>Reorder: {p.reorderLevel} {p.unit}</div>
                          </td>
                          <td className="py-3 px-4">
                            {isOut ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                OUT OF STOCK
                              </span>
                            ) : isLow ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
                                LOW STOCK
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                OPTIMAL
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedProductId(p.id);
                                  setIsInwardModalOpen(true);
                                }}
                                title="Inward Stock (GRN)"
                                className="p-1.5 rounded bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors"
                              >
                                <ArrowDownToLine className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedProductId(p.id);
                                  setIsTransferModalOpen(true);
                                }}
                                title="Transfer Stock"
                                className="p-1.5 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors"
                              >
                                <ArrowRightLeft className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingProduct(p);
                                  setIsProductModalOpen(true);
                                }}
                                title="Edit Product"
                                className="p-1.5 rounded bg-secondary text-foreground hover:bg-solar-500 hover:text-slate-950 transition-colors"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                            </div>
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
          categories={categories}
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
