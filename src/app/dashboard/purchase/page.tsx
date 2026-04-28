'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye, CheckCircle, XCircle } from 'lucide-react';
import { purchaseService, productService, supplierService } from '@/lib/services';
import toast from 'react-hot-toast';

export default function PurchasePage() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [creatingPending, setCreatingPending] = useState(false);
  const [formData, setFormData] = useState({ orderNumber: '', supplierId: '', notes: '', items: [{ productId: '', quantity: 1, unitPrice: '' }] });

  const fetchData = async () => {
    try {
      const [pRes, prRes, sRes] = await Promise.all([
        purchaseService.findAll(),
        productService.findAll(),
        supplierService.findAll()
      ]);
      setPurchases(pRes.data || []);
      setProducts(prRes.data || []);
      setSuppliers(sRes.data || []);
    } catch { toast.error('Failed to fetch data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = purchases.filter((p: any) =>
    (p.orderNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  const addItem = () => setFormData({ ...formData, items: [...formData.items, { productId: '', quantity: 1, unitPrice: '' }] });
  const removeItem = (i: number) => setFormData({ ...formData, items: formData.items.filter((_: any, idx: number) => idx !== i) });
  const updateItem = (i: number, field: string, value: any) => {
    const items = formData.items.map((item: any, idx: number) => idx === i ? { ...item, [field]: value } : item);
    setFormData({ ...formData, items });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (creatingPending) {
        await purchaseService.createPending(formData);
        toast.success('Pending purchase order created');
      } else {
        await purchaseService.create(formData);
        toast.success('Purchase order received');
      }
      setShowModal(false);
      setFormData({ orderNumber: '', supplierId: '', notes: '', items: [{ productId: '', quantity: 1, unitPrice: '' }] });
      fetchData();
    } catch (error: any) { toast.error(error.response?.data?.message || 'Operation failed'); }
  };

  const handleReceive = async (id: string) => {
    try { await purchaseService.receive(id); toast.success('Order received'); fetchData(); }
    catch (error: any) { toast.error(error.response?.data?.message || 'Failed to receive'); }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this purchase order?')) return;
    try { await purchaseService.cancel(id); toast.success('Order cancelled'); fetchData(); }
    catch (error: any) { toast.error(error.response?.data?.message || 'Failed to cancel'); }
  };

  if (loading) return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Purchase Orders</h1>
          <p className="text-slate-500">Manage supplier purchases</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setCreatingPending(true); setShowModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700">
            <Plus size={18} /> Pending PO
          </button>
          <button onClick={() => { setCreatingPending(false); setShowModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
            <Plus size={18} /> New Purchase
          </button>
        </div>
      </div>

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="text" placeholder="Search by order number..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Order #</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Supplier</th>
              <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-400">No purchase orders found</td></tr>
            ) : (
              filtered.map((p: any) => (
                <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="px-6 py-4 text-sm font-medium text-slate-800">{p.orderNumber || p.id?.slice(0, 8)}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{suppliers.find((s: any) => s.id === p.supplierId)?.name || p.supplierId || '-'}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      p.status === 'RECEIVED' ? 'bg-green-100 text-green-700' :
                      p.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>{p.status || 'RECEIVED'}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {p.status === 'PENDING' && (
                      <>
                        <button onClick={() => handleReceive(p.id)} className="p-1.5 text-slate-400 hover:text-green-600"><CheckCircle size={16} /></button>
                        <button onClick={() => handleCancel(p.id)} className="p-1.5 text-slate-400 hover:text-red-600 ml-1"><XCircle size={16} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              {creatingPending ? 'Create Pending Purchase Order' : 'Create Received Purchase Order'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Order Number *</label><input type="text" value={formData.orderNumber} onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required /></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Supplier *</label>
                  <select value={formData.supplierId} onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                    <option value="">Select supplier</option>
                    {suppliers.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Notes</label><textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" rows={2} /></div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-slate-700">Items</label>
                  <button type="button" onClick={addItem} className="text-xs text-indigo-600 hover:text-indigo-800">+ Add Item</button>
                </div>
                {formData.items.map((item: any, i: number) => (
                  <div key={i} className="flex gap-2 mb-2 items-end">
                    <div className="flex-1">
                      <select value={item.productId} onChange={(e) => updateItem(i, 'productId', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" required>
                        <option value="">Select product</option>
                        {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div className="w-24"><input type="number" value={item.quantity} onChange={(e) => updateItem(i, 'quantity', parseInt(e.target.value) || 1)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" min={1} required /></div>
                    <div className="w-32"><input type="text" value={item.unitPrice} onChange={(e) => updateItem(i, 'unitPrice', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="Unit Price" required /></div>
                    {formData.items.length > 1 && <button type="button" onClick={() => removeItem(i)} className="p-2 text-red-400 hover:text-red-600">X</button>}
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  {creatingPending ? 'Create Pending' : 'Receive Purchase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
