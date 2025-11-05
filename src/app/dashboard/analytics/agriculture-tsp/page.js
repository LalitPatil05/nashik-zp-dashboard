'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Users, TrendingUp, DollarSign, AlertCircle, Download, RefreshCw } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import {
  calculateAgricultureKPIs,
  groupByTaluka,
  groupByStatus,
  groupByTalukaAndStatus,
  formatCurrency,
  formatNumber,
  sortByValue
} from '@/lib/dataProcessing';
import {
  exportToCSV,
  exportToExcel,
  exportDashboardToPDF,
  prepareAgricultureExport
} from '@/lib/exportUtils';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function AgricultureTSPDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [kpis, setKpis] = useState({
    totalBeneficiaries: 0,
    totalApproved: 0,
    totalDisbursed: 0,
    totalPending: 0
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/krushi-tsp');
      const result = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
        const calculatedKPIs = calculateAgricultureKPIs(result.data);
        setKpis(calculatedKPIs);
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error('Error fetching TSP data:', error);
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

  const talukaData = groupByTaluka(data);
  const sortedTalukaData = sortByValue(talukaData, 'pending', 'desc');
  const statusData = groupByStatus(data);
  const talukaStatusData = groupByTalukaAndStatus(data);

  const handleExportCSV = () => {
    const exportData = prepareAgricultureExport(data);
    exportToCSV(exportData, 'agriculture-tsp-data.csv');
  };

  const handleExportExcel = () => {
    const exportData = prepareAgricultureExport(data);
    const talukaExport = sortedTalukaData.map(t => ({
      Taluka: t.taluka,
      'Beneficiaries': t.count,
      'Approved Amount': formatCurrency(t.approved, 'auto'),
      'Disbursed Amount': formatCurrency(t.disbursed, 'auto'),
      'Pending Amount': formatCurrency(t.pending, 'auto')
    }));
    
    exportToExcel({
      'Beneficiary Data': exportData,
      'Taluka Summary': talukaExport
    }, 'agriculture-tsp-dashboard.xlsx');
  };

  const handleExportPDF = () => {
    const kpiData = [
      { label: 'Total Beneficiaries', value: formatNumber(kpis.totalBeneficiaries) },
      { label: 'Total Approved', value: formatCurrency(kpis.totalApproved, 'auto') },
      { label: 'Total Disbursed', value: formatCurrency(kpis.totalDisbursed, 'auto') },
      { label: 'Total Pending', value: formatCurrency(kpis.totalPending, 'auto') }
    ];
    
    const tableData = sortedTalukaData.map(t => ({
      Taluka: t.taluka,
      Beneficiaries: t.count,
      'Approved (₹)': formatCurrency(t.approved, 'auto'),
      'Disbursed (₹)': formatCurrency(t.disbursed, 'auto'),
      'Pending (₹)': formatCurrency(t.pending, 'auto')
    }));
    
    exportDashboardToPDF(
      'Agriculture - Birsa Munda Scheme (TSP)',
      kpiData,
      tableData,
      'agriculture-tsp-dashboard.pdf'
    );
  };

  const talukaChartOptions = {
    chart: {
      type: 'bar',
      height: 400,
      toolbar: { show: true }
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '60%',
        borderRadius: 8,
        dataLabels: { position: 'top' }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => formatCurrency(val, 'lakhs'),
      offsetY: -20,
      style: { fontSize: '10px', colors: ['#304758'] }
    },
    xaxis: {
      categories: sortedTalukaData.map(t => t.taluka),
      labels: { style: { fontSize: '11px' } }
    },
    yaxis: {
      title: { text: 'Pending Amount (₹)' },
      labels: { formatter: (val) => formatCurrency(val, 'lakhs') }
    },
    colors: ['#8b5cf6'],
    fill: {
      type: 'gradient',
      gradient: {
        shade: 'light',
        type: 'vertical',
        shadeIntensity: 0.25,
        gradientToColors: ['#a78bfa'],
        opacityFrom: 0.85,
        opacityTo: 0.85,
        stops: [50, 0, 100]
      }
    },
    tooltip: {
      y: {
        formatter: (val, { dataPointIndex }) => {
          const taluka = sortedTalukaData[dataPointIndex];
          return `
            <div>
              <div>Pending: ${formatCurrency(val, 'auto')}</div>
              <div>Beneficiaries: ${formatNumber(taluka.count)}</div>
              <div>Approved: ${formatCurrency(taluka.approved, 'auto')}</div>
              <div>Disbursed: ${formatCurrency(taluka.disbursed, 'auto')}</div>
            </div>
          `;
        }
      }
    }
  };

  const talukaChartSeries = [{
    name: 'Pending Amount',
    data: sortedTalukaData.map(t => t.pending)
  }];

  const allStatuses = [...new Set(data.map(item => item.Status))];
  const talukaStatusChartSeries = allStatuses.map(status => ({
    name: status,
    data: sortedTalukaData.map(taluka => {
      const talukaStatus = talukaStatusData[taluka.taluka];
      if (!talukaStatus) return 0;
      const total = Object.values(talukaStatus.statuses).reduce((a, b) => a + b, 0);
      const count = talukaStatus.statuses[status] || 0;
      return total > 0 ? ((count / total) * 100).toFixed(2) : 0;
    })
  }));

  const statusStackedOptions = {
    chart: {
      type: 'bar',
      height: 400,
      stacked: true,
      stackType: '100%',
      toolbar: { show: true }
    },
    plotOptions: {
      bar: { horizontal: false }
    },
    stroke: {
      width: 1,
      colors: ['#fff']
    },
    xaxis: {
      categories: sortedTalukaData.map(t => t.taluka),
      labels: { style: { fontSize: '11px' } }
    },
    yaxis: {
      title: { text: 'Status Distribution (%)' }
    },
    tooltip: {
      y: { formatter: (val) => `${val}%` }
    },
    fill: { opacity: 1 },
    legend: {
      position: 'bottom',
      horizontalAlign: 'center',
      fontSize: '12px'
    },
    colors: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
  };

  const statusGroupedOptions = {
    chart: {
      type: 'bar',
      height: 350,
      toolbar: { show: true }
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '55%',
        borderRadius: 4
      }
    },
    dataLabels: { enabled: false },
    stroke: {
      show: true,
      width: 2,
      colors: ['transparent']
    },
    xaxis: {
      categories: statusData.map(s => s.status),
      labels: {
        style: { fontSize: '10px' },
        rotate: -45,
        rotateAlways: true
      }
    },
    yaxis: [
      {
        title: { text: 'Beneficiaries Count' },
        labels: { formatter: (val) => formatNumber(val) }
      },
      {
        opposite: true,
        title: { text: 'Approved Subsidy (₹)' },
        labels: { formatter: (val) => formatCurrency(val, 'lakhs') }
      }
    ],
    fill: { opacity: 1 },
    tooltip: {
      y: {
        formatter: (val, { seriesIndex }) => {
          return seriesIndex === 0 ? formatNumber(val) : formatCurrency(val, 'auto');
        }
      }
    },
    colors: ['#8b5cf6', '#f97316']
  };

  const statusGroupedSeries = [
    {
      name: 'Beneficiaries',
      data: statusData.map(s => s.count)
    },
    {
      name: 'Approved Subsidy',
      data: statusData.map(s => s.approved)
    }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Agriculture - Birsa Munda Scheme (TSP)
            </h1>
            <p className="text-gray-600 mt-1">
              {lastUpdated && `Last updated: ${lastUpdated.toLocaleString('en-IN')}`}
            </p>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            
            <div className="relative group">
              <button className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export
              </button>
              
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <button onClick={handleExportCSV} className="w-full px-4 py-2 text-left hover:bg-gray-50 rounded-t-lg">
                  Export as CSV
                </button>
                <button onClick={handleExportExcel} className="w-full px-4 py-2 text-left hover:bg-gray-50">
                  Export as Excel
                </button>
                <button onClick={handleExportPDF} className="w-full px-4 py-2 text-left hover:bg-gray-50 rounded-b-lg">
                  Export as PDF
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              label: 'Total Beneficiaries',
              value: formatNumber(kpis.totalBeneficiaries),
              icon: Users,
              color: 'from-purple-500 to-purple-600',
              bgColor: 'bg-purple-50'
            },
            {
              label: 'Total Approved',
              value: formatCurrency(kpis.totalApproved, 'auto'),
              icon: DollarSign,
              color: 'from-green-500 to-green-600',
              bgColor: 'bg-green-50'
            },
            {
              label: 'Total Disbursed',
              value: formatCurrency(kpis.totalDisbursed, 'auto'),
              icon: TrendingUp,
              color: 'from-blue-500 to-blue-600',
              bgColor: 'bg-blue-50'
            },
            {
              label: 'Total Pending',
              value: formatCurrency(kpis.totalPending, 'auto'),
              icon: AlertCircle,
              color: 'from-orange-500 to-orange-600',
              bgColor: 'bg-orange-50'
            }
          ].map((kpi, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`${kpi.bgColor} rounded-2xl p-6 shadow-lg border border-gray-100`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 bg-gradient-to-br ${kpi.color} rounded-xl flex items-center justify-center shadow-lg`}>
                  <kpi.icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-1">{kpi.value}</h3>
              <p className="text-gray-600 text-sm">{kpi.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-6 shadow-lg"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">Taluka-wise Pending Funds</h2>
            {!loading && typeof window !== 'undefined' && (
              <Chart
                options={talukaChartOptions}
                series={talukaChartSeries}
                type="bar"
                height={400}
              />
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-6 shadow-lg"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">Status Distribution by Taluka</h2>
            {!loading && typeof window !== 'undefined' && (
              <Chart
                options={statusStackedOptions}
                series={talukaStatusChartSeries}
                type="bar"
                height={400}
              />
            )}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-6 shadow-lg"
        >
          <h2 className="text-xl font-bold text-gray-800 mb-4">Status-wise Beneficiaries & Approved Subsidy</h2>
          {!loading && typeof window !== 'undefined' && (
            <Chart
              options={statusGroupedOptions}
              series={statusGroupedSeries}
              type="bar"
              height={350}
            />
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl p-6 shadow-lg"
        >
          <h2 className="text-xl font-bold text-gray-800 mb-4">Taluka Summary</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Taluka</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Beneficiaries</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Approved</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Disbursed</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Pending</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">%Complete</th>
                </tr>
              </thead>
              <tbody>
                {sortedTalukaData.map((taluka, index) => (
                  <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{taluka.taluka}</td>
                    <td className="py-3 px-4 text-right">{formatNumber(taluka.count)}</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(taluka.approved, 'auto')}</td>
                    <td className="py-3 px-4 text-right text-green-600">{formatCurrency(taluka.disbursed, 'auto')}</td>
                    <td className="py-3 px-4 text-right text-orange-600 font-semibold">{formatCurrency(taluka.pending, 'auto')}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        (taluka.disbursed / taluka.approved * 100) >= 90 ? 'bg-green-100 text-green-700' :
                        (taluka.disbursed / taluka.approved * 100) >= 50 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {((taluka.disbursed / taluka.approved * 100) || 0).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
