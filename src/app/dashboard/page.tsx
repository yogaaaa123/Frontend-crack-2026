'use client';

import React, { useState, useEffect } from 'react';
import {
  Package,
  ShoppingCart,
  ShoppingBag,
  AlertTriangle,
} from 'lucide-react';
import { productService, salesService, purchaseService, inventoryService } from '@/lib/services';

interface StatCard {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<StatCard[]>([
    { title: 'Total Products', value: '...', icon: Package, color: 'text-blue-600', bgColor: 'bg-blue-100' },
    { title: 'Total Sales', value: '...', icon: ShoppingCart, color: 'text-green-600', bgColor: 'bg-green-100' },
    { title: 'Total Purchases', value: '...', icon: ShoppingBag, color: 'text-purple-600', bgColor: 'bg-purple-100' },
    { title: 'Low Stock Items', value: '...', icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-100' },
  ]);

  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [recentPurchases, setRecentPurchases] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, salesRes, purchasesRes, lowStockRes] = await Promise.all([
          productService.findAll(),
          salesService.findAll({ take: 5 }),
          purchaseService.findAll({ take: 5 }),
          inventoryService.getLowStock(),
        ]);

        const products = productsRes.data || [];
        const sales = salesRes.data || [];
        const purchases = purchasesRes.data || [];
        const lowStock = lowStockRes.data || [];

        setStats([
          { title: 'Total Products', value: Array.isArray(products) ? products.length : 0, icon: Package, color: 'text-blue-600', bgColor: 'bg-blue-100' },
          { title: 'Total Sales', value: Array.isArray(sales) ? sales.length : 0, icon: ShoppingCart, color: 'text-green-600', bgColor: 'bg-green-100' },
          { title: 'Total Purchases', value: Array.isArray(purchases) ? purchases.length : 0, icon: ShoppingBag, color: 'text-purple-600', bgColor: 'bg-purple-100' },
          { title: 'Low Stock Items', value: Array.isArray(lowStock) ? lowStock.length : 0, icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-100' },
        ]);

        setRecentSales(sales.slice(0, 5));
        setRecentPurchases(purchases.slice(0, 5));
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      }
    };
    fetchData();
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500">Overview of your inventory system</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">{stat.title}</p>
                <p className="text-2xl font-bold text-slate-800 mt-1">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon size={24} className={stat.color} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">Recent Sales Orders</h2>
          </div>
          <div className="p-6">
            {recentSales.length === 0 ? (
              <p className="text-slate-400 text-sm">No sales orders yet</p>
            ) : (
              <div className="space-y-3">
                {recentSales.map((sale: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <div>
                      <p className="font-medium text-sm text-slate-700">{sale.orderNumber || `SO-${i + 1}`}</p>
                      <p className="text-xs text-slate-400">{sale.customerId || 'Walk-in Customer'}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      sale.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                      sale.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {sale.status || 'COMPLETED'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Purchases */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">Recent Purchase Orders</h2>
          </div>
          <div className="p-6">
            {recentPurchases.length === 0 ? (
              <p className="text-slate-400 text-sm">No purchase orders yet</p>
            ) : (
              <div className="space-y-3">
                {recentPurchases.map((purchase: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <div>
                      <p className="font-medium text-sm text-slate-700">{purchase.orderNumber || `PO-${i + 1}`}</p>
                      <p className="text-xs text-slate-400">{purchase.supplierId || 'Unknown Supplier'}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      purchase.status === 'RECEIVED' ? 'bg-green-100 text-green-700' :
                      purchase.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {purchase.status || 'RECEIVED'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
