import React, { useState, useEffect } from 'react';
import { 
  X, 
  Package, 
  Check, 
  AlertCircle
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { inventoryService, CreateProductInput } from '@/services/inventoryService';
import { Product, Category, Location, ProductUnit } from '@/types';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (product: Product) => void;
  productToEdit?: Product | null;
  categories: Category[];
  locations: Location[];
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  productToEdit,
  categories,
  locations,
}) => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState<ProductUnit>('NOS');
  const [purchasePrice, setPurchasePrice] = useState<string>('0');
  const [sellingPrice, setSellingPrice] = useState<string>('0');
  const [taxRate, setTaxRate] = useState<string>('12');
  const [minStock, setMinStock] = useState<string>('5');
  const [reorderLevel, setReorderLevel] = useState<string>('10');
  const [active, setActive] = useState<boolean>(true);
  const [imageUrl, setImageUrl] = useState<string>('');

  // Initial stock fields for brand new products
  const [initialStock, setInitialStock] = useState<string>('0');
  const [initialLocationId, setInitialLocationId] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (productToEdit) {
      setName(productToEdit.name);
      setSku(productToEdit.sku);
      setCategory(productToEdit.category);
      setCategoryId(productToEdit.categoryId);
      setDescription(productToEdit.description || '');
      setUnit(productToEdit.unit || 'NOS');
      setPurchasePrice(String(productToEdit.purchasePrice || 0));
      setSellingPrice(String(productToEdit.sellingPrice || 0));
      setTaxRate(String(productToEdit.taxRate || 12));
      setMinStock(String(productToEdit.minStock || 5));
      setReorderLevel(String(productToEdit.reorderLevel || 10));
      setActive(productToEdit.active !== false);
      setImageUrl(productToEdit.imageUrl || '');
      setInitialStock('0');
      setInitialLocationId('');
    } else {
      setName('');
      setSku(`SOL-${Date.now().toString(36).toUpperCase()}`);
      if (categories.length > 0) {
        setCategory(categories[0].name);
        setCategoryId(categories[0].id);
        setTaxRate(String(categories[0].defaultGstRate || 12));
      } else {
        setCategory('Solar Panels');
        setCategoryId('');
        setTaxRate('12');
      }
      setDescription('');
      setUnit('NOS');
      setPurchasePrice('0');
      setSellingPrice('0');
      setMinStock('5');
      setReorderLevel('10');
      setActive(true);
      setImageUrl('');
      setInitialStock('0');
      setInitialLocationId(locations[0]?.id || '');
    }
    setError(null);
  }, [isOpen, productToEdit, categories, locations]);

  const handleCategoryChange = (catName: string) => {
    setCategory(catName);
    const found = categories.find(c => c.name === catName);
    if (found) {
      setCategoryId(found.id);
      setTaxRate(String(found.defaultGstRate || 12));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Product Name is required.');
      return;
    }
    if (!sku.trim()) {
      setError('SKU is required.');
      return;
    }

    setLoading(true);
    try {
      if (productToEdit) {
        const updated = await inventoryService.updateProduct(
          productToEdit.id,
          {
            name: name.trim(),
            sku: sku.trim().toUpperCase(),
            category: category.trim(),
            categoryId: categoryId || productToEdit.categoryId,
            description: description.trim(),
            unit,
            purchasePrice: Math.max(0, parseFloat(purchasePrice) || 0),
            sellingPrice: Math.max(0, parseFloat(sellingPrice) || 0),
            taxRate: Math.max(0, parseFloat(taxRate) || 0),
            minStock: Math.max(0, parseInt(minStock) || 0),
            reorderLevel: Math.max(0, parseInt(reorderLevel) || 0),
            active,
            imageUrl: imageUrl.trim() || undefined,
          },
          { uid: user?.uid || 'user_1', name: user?.displayName || 'Admin' }
        );
        onSuccess(updated);
        onClose();
      } else {
        const input: CreateProductInput = {
          organizationId: orgId,
          sku: sku.trim().toUpperCase(),
          name: name.trim(),
          category: category.trim(),
          categoryId,
          description: description.trim(),
          unit,
          purchasePrice: Math.max(0, parseFloat(purchasePrice) || 0),
          sellingPrice: Math.max(0, parseFloat(sellingPrice) || 0),
          taxRate: Math.max(0, parseFloat(taxRate) || 0),
          minStock: Math.max(0, parseInt(minStock) || 0),
          reorderLevel: Math.max(0, parseInt(reorderLevel) || 0),
          active,
          imageUrl: imageUrl.trim() || undefined,
          initialStock: Math.max(0, parseInt(initialStock) || 0),
          initialLocationId: initialLocationId || undefined,
        };

        const created = await inventoryService.createProduct(input, {
          uid: user?.uid || 'user_1',
          name: user?.displayName || 'Admin',
        });
        onSuccess(created);
        onClose();
      }
    } catch (err: any) {
      console.error('Failed to save product:', err);
      setError(err.message || 'Failed to save product to inventory.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-solar-500/10 border border-solar-500/30 flex items-center justify-center text-solar-500">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                {productToEdit ? `Edit Product: ${productToEdit.name}` : 'Create New Inventory Product'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Manage solar PV modules, inverters, structures, balance of system and accessories.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-muted-foreground font-medium mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Waaree 550W Mono PERC Bifacial Solar PV Module"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                SKU / Part Number *
              </label>
              <input
                type="text"
                required
                placeholder="SOL-PNL-550-BIF"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none uppercase"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Standard Unit *
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as ProductUnit)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
              >
                <option value="NOS">Numbers (NOS)</option>
                <option value="SET">Sets (SET)</option>
                <option value="MTR">Meters (MTR)</option>
                <option value="KG">Kilograms (KG)</option>
                <option value="PKT">Packets (PKT)</option>
                <option value="LOT">Lot (LOT)</option>
                <option value="JOB">Job (JOB)</option>
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                GST Tax Rate (%) *
              </label>
              <input
                type="number"
                step="any"
                required
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Product Description & Technical Specifications
            </label>
            <textarea
              rows={2}
              placeholder="Module dimensions, cell type, efficiency, MPPT channels, inverter warranties..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none text-xs"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 rounded-lg border border-border bg-secondary/20">
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Selling Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Min Stock Level
              </label>
              <input
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Reorder Level (Alert)
              </label>
              <input
                type="number"
                min="0"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>
          </div>

          {/* Initial Stock row only for new items */}
          {!productToEdit && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-lg border border-solar-500/20 bg-solar-500/5">
              <div>
                <label className="block text-solar-400 font-medium mb-1">
                  Opening Physical Stock (Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-solar-400 font-medium mb-1">
                  Initial Receiving Warehouse Location
                </label>
                <select
                  value={initialLocationId}
                  onChange={(e) => setInitialLocationId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            <div className="md:col-span-2">
              <label className="block text-muted-foreground font-medium mb-1">
                Product Image URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://domain.com/solar-module-waaree.png"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id="productActiveToggle"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-input text-solar-500 focus:ring-solar-500"
              />
              <label htmlFor="productActiveToggle" className="font-medium text-foreground cursor-pointer">
                Product Active in Catalog
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-secondary text-muted-foreground hover:text-foreground font-medium text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 hover:from-amber-400 hover:to-amber-500 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              {loading ? (
                <span>Saving Product...</span>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>{productToEdit ? 'Save Changes' : 'Create Product'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
