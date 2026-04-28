'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye, CheckCircle, XCircle } from 'lucide-react';
import { salesService, productService } from '@/lib/services';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';

export default function SalesPage() {
  const { isAdmin } = useAuth();
  const [sales, setSales] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [creatingPending, setCreatingPending] = useState(false);
  const [formData, setFormData] = useState({ orderNumber: '', customerId: '', items: [{ productId: '', quantity: 1, unitPrice: '' }] });

  const fetchData = async () => {
    try {
      const [sRes, pRes] = await Promise.all([
        salesService.findAll(),
        productService.findAll()
      ]);
      setSales(sRes.data || []);
      setProducts(pRes.data || []);
    } catch { toast.error('Failed to fetch sales data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = sales.filter((s: any) =>
    (s.orderNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  const addItem = () => {
    setFormData({ ...formData, items: [...formData.items, { productId: '', quantity: 1, unitPrice: '' }] });
  };

  const removeItem = (index: number) => {
    const items = formData.items.filter((_: any, i: number) => i !== index);
    setFormData({ ...formData, items });
  };

  const updateItem = (index: number, field: string, value: any) => {
    const items = formData.items.map((item: any, i: number) =>
      i === index ? { ...item, [field]: value } : item
    );
    setFormData({ ...formData, items });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (creatingPending) {
        await salesService.createPending(formData);
        toast.success('Pending sales order created');
      } else {
        await salesService.create(formData);
        toast.success('Sales order completed');
      }
      setShowModal(false);
      setFormData({ orderNumber: '', customerId: '', items: [{ productId: '', quantity: 1, unitPrice: '' }] });
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleComplete = async (id: string) => {
    try { await salesService.complete(id); toast.success('Order completed'); fetchData(); }
    catch (error: any) { toast.error(error.response?.data?.message || 'Failed to complete'); }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this sales order?')) return;
    try { await salesService.cancel(id); toast.success('Order cancelled'); fetchData(); }
    catch (error: any) { toast.error(error.response?.data?.message || 'Failed to cancel'); }
  };

  const getProductPrice = (productId: string) => {
    const p = products.find((p: any) => p.id === productId);
    return p ? p.price : '0';
  };

  if (loading) return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sales Orders</h1>
          <p className="text-slate-500">Manage sales transactions</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setCreatingPending(true); setShowModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700">
            <Plus size={18} /> Pending Order
          </button>
          <button onClick={() => { setCreatingPending(false); setShowModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
            <Plus size={18} /> New Sale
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
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Customer</th>
              <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-400">No sales orders found</td></tr>
            ) : (
              filtered.map((s: any) => (
                <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="px-6 py-4 text-sm font-medium text-slate-800">{s.orderNumber || s.id?.slice(0, 8)}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{s.customerId || 'Walk-in'}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      s.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                      s.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>{s.status || 'COMPLETED'}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => setShowDetail(s)} className="p-1.5 text-slate-400 hover:text-indigo-600"><Eye size={16} /></button>
                    {s.status === 'PENDING' && (
                      <>
                        <button onClick={() => handleComplete(s.id)} className="p-1.5 text-slate-400 hover:text-green-600 ml-1"><CheckCircle size={16} /></button>
                        {isAdmin && <button onClick={() => handleCancel(s.id)} className="p-1.5 text-slate-400 hover:text-red-600 ml-1"><XCircle size={16} /></button>}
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
              {creatingPending ? 'Create Pending Sales Order' : 'Create Completed Sales Order'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Order Number *</label><input type="text" value={formData.orderNumber} onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required /></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Customer ID</label><input type="text" value={formData.customerId} onChange={(e) => setFormData({ ...formData, customerId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" /></div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-slate-700">Order Items</label>
                  <button type="button" onClick={addItem} className="text-xs text-indigo-600 hover:text-indigo-800">+ Add Item</button>
                </div>
                {formData.items.map((item: any, i: number) => (
                  <div key={i} className="flex gap-2 mb-2 items-end">
                    <div className="flex-1">
                      <select value={item.productId} onChange={(e) => {
                        const price = getProductPrice(e.target.value);
                        updateItem(i, 'productId', e.target.value);
                        if (!item.unitPrice) updateItem(i, 'unitPrice', price);
                      }} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" required>
                        <option value="">Select product</option>
                        {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div className="w-24">
                      <input type="number" value={item.quantity} onChange={(e) => updateItem(i, 'quantity', parseInt(e.target.value) || 1)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" min={1} required />
                    </div>
                    <div className="w-32">
                      <input type="text" value={item.unitPrice} onChange={(e) => updateItem(i, 'unitPrice', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="Price" required />
                    </div>
                    {formData.items.length > 1 && (
                      <button type="button" onClick={() => removeItem(i)} className="p-2 text-red-400 hover:text-red-600">X</button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  {creatingPending ? 'Create Pending' : 'Complete Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowDetail(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Sales Order Details</h2>
            <div className="space-y-2 text-sm">
              <p><span className="text-slate-500">Order:</span> <span className="font-medium">{showDetail.orderNumber || showDetail.id}</span></p>
              <p><span className="text-slate-500">Customer:</span> {showDetail.customerId || 'Walk-in'}</p>
              <p><span className="text-slate-500">Status:</span> <span className={`font-medium ${showDetail.status === 'COMPLETED' ? 'text-green-600' : showDetail.status === 'PENDING' ? 'text-yellow-600' : 'text-red-600'}`}>{showDetail.status || 'COMPLETED'}</span></p>
            </div>
            <button onClick={() => setShowDetail(null)} className="mt-4 px-4 py-2 text-sm bg-slate-100 rounded-lg hover:bg-slate-200">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
