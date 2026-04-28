'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye } from 'lucide-react';
import { returnService, salesService } from '@/lib/services';
import toast from 'react-hot-toast';

export default function ReturnsPage() {
  const [returns, setReturns] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [formData, setFormData] = useState({ returnNumber: '', salesOrderId: '', reason: '', items: [{ orderItemId: '', quantity: 1 }] });

  const fetchData = async () => {
    try {
      const [rRes, sRes] = await Promise.all([
        returnService.findAll(),
        salesService.findAll({ status: 'COMPLETED' })
      ]);
      setReturns(rRes.data || []);
      setSales(sRes.data || []);
    } catch { toast.error('Failed to fetch returns data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = returns.filter((r: any) =>
    (r.returnNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  const addItem = () => setFormData({ ...formData, items: [...formData.items, { orderItemId: '', quantity: 1 }] });
  const removeItem = (i: number) => setFormData({ ...formData, items: formData.items.filter((_: any, idx: number) => idx !== i) });
  const updateItem = (i: number, field: string, value: any) => {
    const items = formData.items.map((item: any, idx: number) => idx === i ? { ...item, [field]: value } : item);
    setFormData({ ...formData, items });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await returnService.create(formData);
      toast.success('Return processed successfully');
      setShowModal(false);
      setFormData({ returnNumber: '', salesOrderId: '', reason: '', items: [{ orderItemId: '', quantity: 1 }] });
      fetchData();
    } catch (error: any) { toast.error(error.response?.data?.message || 'Operation failed'); }
  };

  if (loading) return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Returns</h1>
          <p className="text-slate-500">Process sales returns</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
          <Plus size={18} /> Process Return
        </button>
      </div>

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="text" placeholder="Search by return number..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Return #</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Sales Order</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Reason</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-400">No returns found</td></tr>
            ) : (
              filtered.map((r: any) => (
                <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="px-6 py-4 text-sm font-medium text-slate-800">{r.returnNumber || r.id?.slice(0, 8)}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{r.salesOrderId || '-'}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{r.reason || '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => setShowDetail(r)} className="p-1.5 text-slate-400 hover:text-indigo-600"><Eye size={16} /></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Process Return</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Return Number *</label><input type="text" value={formData.returnNumber} onChange={(e) => setFormData({ ...formData, returnNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required /></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Sales Order *</label>
                  <select value={formData.salesOrderId} onChange={(e) => setFormData({ ...formData, salesOrderId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                    <option value="">Select order</option>
                    {sales.map((s: any) => <option key={s.id} value={s.id}>{s.orderNumber || s.id}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Reason</label><textarea value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" rows={2} /></div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-slate-700">Return Items *</label>
                  <button type="button" onClick={addItem} className="text-xs text-indigo-600">+ Add Item</button>
                </div>
                {formData.items.map((item: any, i: number) => (
                  <div key={i} className="flex gap-2 mb-2 items-end">
                    <div className="flex-1"><input type="text" value={item.orderItemId} onChange={(e) => updateItem(i, 'orderItemId', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="Order Item ID" required /></div>
                    <div className="w-24"><input type="number" value={item.quantity} onChange={(e) => updateItem(i, 'quantity', parseInt(e.target.value) || 1)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" min={1} required /></div>
                    {formData.items.length > 1 && <button type="button" onClick={() => removeItem(i)} className="p-2 text-red-400">X</button>}
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Process Return</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowDetail(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Return Details</h2>
            <div className="space-y-2 text-sm">
              <p><span className="text-slate-500">Return #:</span> <span className="font-medium">{showDetail.returnNumber || showDetail.id}</span></p>
              <p><span className="text-slate-500">Sales Order:</span> {showDetail.salesOrderId || '-'}</p>
              <p><span className="text-slate-500">Reason:</span> {showDetail.reason || '-'}</p>
            </div>
            <button onClick={() => setShowDetail(null)} className="mt-4 px-4 py-2 text-sm bg-slate-100 rounded-lg hover:bg-slate-200">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
