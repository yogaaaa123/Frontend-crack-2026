'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { productService, categoryService, supplierService } from '@/lib/services';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';

interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  price: string;
  stockQuantity: number;
  reorderLevel?: number;
  categoryId?: string;
  supplierId?: string;
}

interface Category { id: string; name: string; }
interface Supplier { id: string; name: string; }

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formData, setFormData] = useState<any>({ sku: '', name: '', description: '', price: '', stockQuantity: 0, reorderLevel: 10, categoryId: '', supplierId: '' });
  const [search, setSearch] = useState('');

  const fetchData = async () => {
    try {
      const [pRes, cRes, sRes] = await Promise.all([
        productService.findAll(),
        categoryService.findAll(),
        supplierService.findAll()
      ]);
      setProducts(pRes.data || []);
      setCategories(cRes.data || []);
      setSuppliers(sRes.data || []);
    } catch { toast.error('Failed to fetch data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setEditing(null);
    setFormData({ sku: '', name: '', description: '', price: '', stockQuantity: 0, reorderLevel: 10, categoryId: '', supplierId: '' });
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setFormData({
      sku: p.sku, name: p.name, description: p.description || '',
      price: p.price, stockQuantity: p.stockQuantity, reorderLevel: p.reorderLevel || 10,
      categoryId: p.categoryId || '', supplierId: p.supplierId || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) { await productService.update(editing.id, formData); toast.success('Product updated'); }
      else { await productService.create(formData); toast.success('Product created'); }
      setShowModal(false); fetchData();
    } catch (error: any) { toast.error(error.response?.data?.message || 'Operation failed'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure?')) return;
    try { await productService.remove(id); toast.success('Product deleted'); fetchData(); }
    catch (error: any) { toast.error(error.response?.data?.message || 'Failed to delete'); }
  };

  const getCategoryName = (id?: string) => categories.find((c) => c.id === id)?.name || '-';
  const getSupplierName = (id?: string) => suppliers.find((s) => s.id === id)?.name || '-';

  if (loading) return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Products</h1>
          <p className="text-slate-500">Manage your product catalog</p>
        </div>
        {isAdmin && <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"><Plus size={18} /> Add Product</button>}
      </div>

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="text" placeholder="Search by name or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">SKU</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Name</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Category</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Price</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Stock</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Reorder</th>
              {isAdmin && <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={isAdmin ? 7 : 6} className="px-6 py-12 text-center text-slate-400">No products found</td></tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="px-6 py-4 text-sm font-mono text-slate-600">{p.sku}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-800">{p.name}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{getCategoryName(p.categoryId)}</td>
                  <td className="px-6 py-4 text-sm text-right text-slate-700">${parseFloat(p.price).toFixed(2)}</td>
                  <td className="px-6 py-4 text-sm text-right">
                    <span className={p.stockQuantity <= (p.reorderLevel || 0) ? 'text-red-600 font-medium' : 'text-slate-700'}>
                      {p.stockQuantity}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-right text-slate-500">{p.reorderLevel || '-'}</td>
                  {isAdmin && (
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => openEdit(p)} className="p-1.5 text-slate-400 hover:text-indigo-600"><Pencil size={16} /></button>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 text-slate-400 hover:text-red-600 ml-1"><Trash2 size={16} /></button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">{editing ? 'Edit Product' : 'Create Product'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-slate-700 mb-1">SKU *</label><input type="text" value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required /></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Name *</label><input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required /></div>
              </div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Description</label><textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" rows={2} /></div>
              <div className="grid grid-cols-3 gap-4">
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Price *</label><input type="text" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required /></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Stock Quantity</label><input type="number" value={formData.stockQuantity} onChange={(e) => setFormData({ ...formData, stockQuantity: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" /></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Reorder Level</label><input type="number" value={formData.reorderLevel} onChange={(e) => setFormData({ ...formData, reorderLevel: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">Select category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Supplier</label>
                  <select value={formData.supplierId} onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">Select supplier</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">{editing ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
