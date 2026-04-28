'use client';

import React, { useState, useEffect } from 'react';
import { Search, Package, AlertTriangle } from 'lucide-react';
import { inventoryService, productService } from '@/lib/services';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';

export default function InventoryPage() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ productId: '', quantityChange: 0, type: 'ADJUSTMENT', referenceId: '', notes: '' });

  const fetchData = async () => {
    try {
      const [pRes, lowRes] = await Promise.all([
        productService.findAll(),
        inventoryService.getLowStock()
      ]);
      setProducts(pRes.data || []);
      setLowStockProducts(lowRes.data || []);
    } catch { toast.error('Failed to fetch inventory data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = products.filter((p: any) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await inventoryService.adjustStock(adjustForm);
      toast.success('Stock adjusted successfully');
      setShowAdjustModal(false);
      setAdjustForm({ productId: '', quantityChange: 0, type: 'ADJUSTMENT', referenceId: '', notes: '' });
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to adjust stock');
    }
  };

  if (loading) return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  const lowStockCount = lowStockProducts.length;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Inventory</h1>
          <p className="text-slate-500">Monitor and manage stock levels</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowAdjustModal(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
            <Package size={18} /> Adjust Stock
          </button>
        )}
      </div>

      {/* Low Stock Alert */}
      {lowStockCount > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
          <AlertTriangle size={24} className="text-red-500 flex-shrink-0" />
          <div>
            <p className="font-medium text-red-800">{lowStockCount} product(s) are below reorder level</p>
            <p className="text-sm text-red-600">Please restock these items as soon as possible.</p>
          </div>
        </div>
      )}

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="text" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">SKU</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Product</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Stock</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Reorder Level</th>
              <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-400">No products found</td></tr>
            ) : (
              filtered.map((p: any) => {
                const isLow = p.stockQuantity <= (p.reorderLevel || 0);
                return (
                  <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm font-mono text-slate-600">{p.sku}</td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-800">{p.name}</td>
                    <td className="px-6 py-4 text-sm text-right font-medium">
                      <span className={isLow ? 'text-red-600' : 'text-green-600'}>{p.stockQuantity}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-right text-slate-500">{p.reorderLevel || '-'}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        isLow ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {isLow ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showAdjustModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowAdjustModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Adjust Stock</h2>
            <form onSubmit={handleAdjustStock} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Product</label>
                <select value={adjustForm.productId} onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                  <option value="">Select product</option>
                  {products.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku}) - Stock: {p.stockQuantity}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quantity Change</label>
                  <input type="number" value={adjustForm.quantityChange} onChange={(e) => setAdjustForm({ ...adjustForm, quantityChange: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required placeholder="e.g. 10 or -5" />
                  <p className="text-xs text-slate-400 mt-1">Positive to add, negative to remove</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select value={adjustForm.type} onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="ADJUSTMENT">Adjustment</option>
                    <option value="IN">In</option>
                    <option value="OUT">Out</option>
                    <option value="RETURN">Return</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reference ID</label>
                <input type="text" value={adjustForm.referenceId} onChange={(e) => setAdjustForm({ ...adjustForm, referenceId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea value={adjustForm.notes} onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" rows={2} />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowAdjustModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Adjust Stock</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
