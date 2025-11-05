'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Home, DollarSign, AlertCircle, Download, RefreshCw } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { formatCurrency, formatNumber, parseCurrency } from '@/lib/dataProcessing';

export default function SocialSettlementDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({
    totalSanctioned: 0,
    avgSanctionedPerWork: 0,
    final10Pending: 0,
    final10PendingPct: 0
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/samaj-kalyan-2');
      const result = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
        
        // Calculate KPIs
        let totalSanctioned = 0;
        let projectCount = 0;
        let final10Pending = 0;
        
        result.data.forEach(item => {
          const sanctioned = parseCurrency(item['Prasasakiya manyata manjur rakkam'] || 0);
          totalSanctioned += sanctioned;
          projectCount++;
          
          const status = item.shera || '';
          if (status.includes('अप्राप्त')) {
            final10Pending++;
          }
        });
        
        setKpis({
          totalSanctioned,
          avgSanctionedPerWork: projectCount > 0 ? totalSanctioned / projectCount : 0,
          final10Pending,
          final10PendingPct: projectCount > 0 ? (final10Pending / projectCount * 100) : 0
        });
      }
    } catch (error) {
      console.error('Error fetching settlement data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center"
        >
          <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Social Welfare - SC & Neo-Buddhist Settlement Development
          </h1>
          <button
            onClick={fetchData}
            disabled={loading}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </motion.div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Sanctioned', value: formatCurrency(kpis.totalSanctioned, 'auto'), icon: DollarSign, color: 'from-orange-500 to-orange-600' },
            { label: 'Avg Sanctioned/Work', value: formatCurrency(kpis.avgSanctionedPerWork, 'auto'), icon: Home, color: 'from-blue-500 to-blue-600' },
            { label: 'Final 10% Pending', value: formatNumber(kpis.final10Pending), icon: AlertCircle, color: 'from-red-500 to-red-600' },
            { label: 'Final 10% Pending %', value: `${kpis.final10PendingPct.toFixed(1)}%`, icon: AlertCircle, color: 'from-purple-500 to-purple-600' }
          ].map((kpi, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-6 shadow-lg">
              <div className={`w-12 h-12 bg-gradient-to-br ${kpi.color} rounded-xl flex items-center justify-center mb-4`}>
                <kpi.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">{kpi.value}</h3>
              <p className="text-gray-600 text-sm">{kpi.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="text-xl font-bold mb-4">Project Data</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Year</th>
                  <th className="text-left py-3 px-4">Taluka</th>
                  <th className="text-left py-3 px-4">Village</th>
                  <th className="text-left py-3 px-4">Settlement</th>
                  <th className="text-left py-3 px-4">Work Type</th>
                  <th className="text-right py-3 px-4">Sanctioned Amount</th>
                  <th className="text-center py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 20).map((row, i) => (
                  <tr key={i} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">{row.varsh}</td>
                    <td className="py-3 px-4">{row['talukacya naw']}</td>
                    <td className="py-3 px-4">{row['Gavache naw']}</td>
                    <td className="py-3 px-4">{row['Wastiche naw']}</td>
                    <td className="py-3 px-4">{row['Manjur kamache naw']}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(row['Prasasakiya manyata manjur rakkam'], 'auto')}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        row.shera?.includes('अप्राप्त') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {row.shera}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {loading && (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-orange-600"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
