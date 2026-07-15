'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  DollarSign, 
  AlertTriangle, 
  Activity, 
  Wrench, 
  TrendingDown, 
  AlertCircle,
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import { analyticsApi } from '@/lib/api';

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#6366f1']; // Green, Orange, Red, Indigo

export default function AnalyticsPage() {
  const [isMounted, setIsMounted] = useState(false);

  // Prevent SSR Hydration issues for charts
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const { data, isLoading, error } = useQuery({
    queryKey: ['iso-analytics'],
    queryFn: analyticsApi.getIsoDashboard,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <span className="mt-4 text-slate-500 text-sm font-medium">Computing Straight-Line Depreciation...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-6 flex flex-col items-start gap-3">
        <AlertTriangle className="h-6 w-6 text-red-600" />
        <div>
          <h3 className="font-bold">Failed to load analytics</h3>
          <p className="text-sm opacity-90">{(error as any).message || 'An error occurred while fetching dashboard statistics.'}</p>
        </div>
      </div>
    );
  }

  const { financial_stats, risk_distribution, lifespan_buckets, financial_tco_flagged } = data || {};

  // Donut chart calculations (Criticality level aggregates)
  const donutData = risk_distribution?.map((item: any) => ({
    name: item.criticality.replace('_', ' ').toUpperCase(),
    value: item.total
  })).filter((item: any) => item.value > 0) || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      
      {/* Upper Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Metric 1 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover-card-effect">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Book Value</span>
            <span className="text-2xl font-bold text-slate-800 block">${financial_stats?.total_assets_value?.toLocaleString()}</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover-card-effect">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
            <TrendingDown className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Net Book Value (NBV)</span>
            <span className="text-2xl font-bold text-slate-800 block">${financial_stats?.total_net_book_value?.toLocaleString()}</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover-card-effect">
          <div className="p-3 bg-amber-50 text-amber-700 rounded-xl">
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Maintenance</span>
            <span className="text-2xl font-bold text-slate-800 block">${financial_stats?.total_maintenance_cost?.toLocaleString()}</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover-card-effect">
          <div className="p-3 bg-rose-50 text-rose-700 rounded-xl">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Disposal Candidates</span>
            <span className="text-2xl font-bold text-rose-600 block">{financial_stats?.disposal_candidates_count}</span>
          </div>
        </div>

      </div>

      {/* Visual Analytics Section */}
      {isMounted && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          
          {/* Stacked Bar Chart: Lifespan vs Health */}
          <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="mb-4">
              <h3 className="font-bold text-slate-800 text-base">Asset Lifespan Categories</h3>
              <p className="text-xs text-slate-400">Aggregated health statuses (&quot;Good&quot;, &quot;Expired&quot;, &quot;EOL&quot;) against age buckets.</p>
            </div>
            
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lifespan_buckets}
                  margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="bucket" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', border: 'none' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="Good" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Warranty Expired" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="End-of-Life" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Donut Chart: Criticality Distribution */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
            <div className="mb-4">
              <h3 className="font-bold text-slate-800 text-base">Hardware Criticality Index</h3>
              <p className="text-xs text-slate-400">Concentration of mission-critical vs standard systems.</p>
            </div>
            
            <div className="flex-1 flex flex-col justify-center items-center">
              {donutData.length > 0 ? (
                <div className="h-56 w-full relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {donutData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', border: 'none' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Legend Overlay */}
                  <div className="absolute flex flex-col items-center">
                    <span className="text-xl font-bold text-slate-800">
                      {donutData.reduce((acc: number, cur: any) => acc + cur.value, 0)}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">Total Active</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-48 text-xs text-slate-400">
                  No active assets classified.
                </div>
              )}

              {/* Legends list */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-4 w-full">
                {donutData.map((item: any, index: number) => (
                  <div key={item.name} className="flex items-center gap-2 text-xs">
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                    <span className="text-slate-600 truncate">{item.name} ({item.value})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Financial TCO Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        
        {/* Table Header */}
        <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-800 text-base">Financial TCO Flagged Items</h3>
            <p className="text-xs text-slate-400">Assets where total maintenance costs have bled past their dynamic Net Book Value (NBV).</p>
          </div>
          <span className="text-xs bg-red-100 text-red-800 px-3 py-1.5 rounded-full font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            ISO 55001 Flagged
          </span>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          {financial_tco_flagged && financial_tco_flagged.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/30">
                  <th className="py-4 px-6">Asset Tag</th>
                  <th className="py-4 px-6">Profile</th>
                  <th className="py-4 px-6">Purchase Cost</th>
                  <th className="py-4 px-6">Age (Yrs)</th>
                  <th className="py-4 px-6">Net Book Value (NBV)</th>
                  <th className="py-4 px-6">Accum. Maintenance</th>
                  <th className="py-4 px-6 text-center">Status</th>
                  <th className="py-4 px-6 text-right">TCO Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {financial_tco_flagged.map((asset: any) => (
                  <tr key={asset.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-4 px-6 font-semibold text-indigo-700">{asset.asset_tag}</td>
                    <td className="py-4 px-6 font-medium text-slate-650">{asset.profile_name}</td>
                    <td className="py-4 px-6 text-slate-500">${asset.purchase_cost.toLocaleString()}</td>
                    <td className="py-4 px-6 text-slate-500">{asset.age_in_years}</td>
                    <td className="py-4 px-6 font-semibold text-slate-700">${asset.net_book_value.toLocaleString()}</td>
                    <td className="py-4 px-6 text-rose-600 font-semibold">${asset.accumulated_maintenance_cost.toLocaleString()}</td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        asset.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                        asset.status === 'maintenance' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-200 text-slate-800'
                      }`}>
                        {asset.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-xl shadow-sm border border-red-200">
                        Disposal Candidate
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="py-12 text-center text-slate-400 text-sm flex flex-col items-center justify-center gap-2">
              <AlertCircle className="h-8 w-8 text-emerald-400 opacity-60" />
              <div>
                <p className="font-semibold text-slate-600">All Assets are Financially Efficient</p>
                <p className="text-xs">No assets currently exceed their depreciation thresholds.</p>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
