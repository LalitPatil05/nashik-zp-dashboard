'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, CheckCircle, XCircle, Download, RefreshCw } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { formatNumber } from '@/lib/dataProcessing';

export default function SocialDisabilityDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({
    totalApproved: 0,
    paidAtLeastOnce: 0,
    startedRate: 0,
    fullyCompleted: 0,
    notStarted: 0,
    completionRate: 0
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/samaj-kalyan-1');
      const result = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
        
        // Calculate KPIs
        let totalApproved = 0;
        let paidAtLeastOnce = 0;
        let fullyCompleted = 0;
        let notStarted = 0;
        
        result.data.forEach(item => {
          totalApproved += parseInt(item['Manjur labharti sankhya'] || 0);
          paidAtLeastOnce += parseInt(item['Ada labharthi pahila hapta'] || 0);
          fullyCompleted += parseInt(item['Ada labharthi tisara hapta'] || 0);
          notStarted += parseInt(item['Gharakul Apurna -  radr'] || 0);
        });
        
        setKpis({
          totalApproved,
          paidAtLeastOnce,
          startedRate: totalApproved > 0 ? (paidAtLeastOnce / totalApproved * 100) : 0,
          fullyCompleted,
          notStarted,
          completionRate: totalApproved > 0 ? (fullyCompleted / totalApproved * 100) : 0
        });
      }
    } catch (error) {
      console.error('Error fetching disability cess data:', error);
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
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
            Social Welfare - 5% Disabled Cess
          </h1>
          <button
            onClick={fetchData}
            disabled={loading}
            className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </motion.div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Total Approved', value: formatNumber(kpis.totalApproved), icon: Users, color: 'from-blue-500 to-blue-600' },
            { label: 'Paid At Least Once', value: formatNumber(kpis.paidAtLeastOnce), icon: CheckCircle, color: 'from-green-500 to-green-600' },
            { label: 'Started %', value: `${kpis.startedRate.toFixed(1)}%`, icon: CheckCircle, color: 'from-cyan-500 to-cyan-600' },
            { label: 'Fully Completed', value: formatNumber(kpis.fullyCompleted), icon: CheckCircle, color: 'from-purple-500 to-purple-600' },
            { label: 'Not Started', value: formatNumber(kpis.notStarted), icon: XCircle, color: 'from-red-500 to-red-600' },
            { label: 'Completion %', value: `${kpis.completionRate.toFixed(1)}%`, icon: CheckCircle, color: 'from-pink-500 to-pink-600' }
          ].map((kpi, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-4 shadow-lg">
              <div className={`w-10 h-10 bg-gradient-to-br ${kpi.color} rounded-xl flex items-center justify-center mb-3`}>
                <kpi.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800">{kpi.value}</h3>
              <p className="text-gray-600 text-xs">{kpi.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="text-xl font-bold mb-4">Taluka-wise Data</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Taluka</th>
                  <th className="text-right py-3 px-4">Approved</th>
                  <th className="text-right py-3 px-4">1st Installment</th>
                  <th className="text-right py-3 px-4">2nd Installment</th>
                  <th className="text-right py-3 px-4">3rd Installment</th>
                  <th className="text-right py-3 px-4">Incomplete</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">{row.taluka}</td>
                    <td className="py-3 px-4 text-right">{row['Manjur labharti sankhya']}</td>
                    <td className="py-3 px-4 text-right text-green-600">{row['Ada labharthi pahila hapta']}</td>
                    <td className="py-3 px-4 text-right text-blue-600">{row['Ada labharthi dusara hapta']}</td>
                    <td className="py-3 px-4 text-right text-purple-600">{row['Ada labharthi tisara hapta']}</td>
                    <td className="py-3 px-4 text-right text-red-600">{row['Gharakul Apurna -  radr']}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {loading && (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-pink-600"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
