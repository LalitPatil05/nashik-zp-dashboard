'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Home, Droplet, TrendingUp, MapPin, DollarSign, Download, RefreshCw } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import {
  calculateJJMKPIs,
  groupByWaterSource,
  groupByDistributionType,
  formatCurrency,
  formatNumber
} from '@/lib/dataProcessing';
import {
  getBilingualTaluka,
  getBilingualWaterSource,
  getBilingualDistribution,
  formatAxisLabel,
  formatLegendLabel
} from '@/lib/localization';
import {
  exportToCSV,
  exportToExcel,
  exportDashboardToPDF,
  prepareJJMExport
} from '@/lib/exportUtils';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function WaterJJMDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [kpis, setKpis] = useState({
    villagesCovered: 0,
    houseConnectionsProvided: 0,
    houseConnectionsPlanned: 0,
    totalExpenditure: 0,
    capexPerConnection: 0
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/water-quality-jjm');
      const result = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
        const calculatedKPIs = calculateJJMKPIs(result.data);
        setKpis(calculatedKPIs);
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error('Error fetching JJM data:', error);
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

  // Group data
  const talukaGrouped = {};
  data.forEach(item => {
    const talukaRaw = item.block || item.Block || 'Unknown';
    const { english, marathi } = getBilingualTaluka(talukaRaw);
    const taluka = formatLegendLabel(english, marathi);
    if (!talukaGrouped[taluka]) {
      talukaGrouped[taluka] = {
        taluka,
        expenditure: 0,
        connections: 0,
        schemes: 0
      };
    }
    const totalExpenditure = parseFloat(item.totalExpenditure ?? item['Total expenditure'] ?? 0);
    const connectionsProvided = parseInt(item.houseConnectionsProvided ?? item['House connections provided'] ?? 0, 10) || 0;
    talukaGrouped[taluka].expenditure += totalExpenditure;
    talukaGrouped[taluka].connections += connectionsProvided;
    talukaGrouped[taluka].schemes++;
  });

  const talukaData = Object.values(talukaGrouped).sort((a, b) => b.expenditure - a.expenditure);

  // Scheme type grouping
  const schemeTypeGrouped = {};
  data.forEach(item => {
    const type = item.typeOfScheme || item['Type of schemes'] || 'Unknown';
    if (!schemeTypeGrouped[type]) {
      schemeTypeGrouped[type] = {
        type,
        estCost: 0,
        expenditure: 0,
        count: 0
      };
    }
    const estCost = parseFloat(item.totalEstCost ?? item['Total Est. Cost'] ?? 0);
    const totalExpenditure = parseFloat(item.totalExpenditure ?? item['Total expenditure'] ?? 0);
    schemeTypeGrouped[type].estCost += estCost;
    schemeTypeGrouped[type].expenditure += totalExpenditure;
    schemeTypeGrouped[type].count++;
  });

  const schemeTypeData = Object.values(schemeTypeGrouped);

  const waterSourceData = groupByWaterSource(data).map((item) => {
    const { english, marathi } = getBilingualWaterSource(item.source);
    return {
      ...item,
      label: formatLegendLabel(english, marathi)
    };
  });

  const distributionTypeData = groupByDistributionType(data).map((item) => {
    const { english, marathi } = getBilingualDistribution(item.distribution);
    return {
      ...item,
      label: formatLegendLabel(english, marathi)
    };
  });

  // Export functions
  const handleExportCSV = () => {
    const exportData = prepareJJMExport(data);
    exportToCSV(exportData, 'water-jjm-data.csv');
  };

  const handleExportExcel = () => {
    const exportData = prepareJJMExport(data);
    const talukaExport = talukaData.map(t => ({
      Taluka: t.taluka,
      Schemes: t.schemes,
      'Total Expenditure': formatCurrency(t.expenditure, 'auto'),
      'House Connections': formatNumber(t.connections)
    }));
    
    exportToExcel({
      'Scheme Data': exportData,
      'Taluka Summary': talukaExport,
      'Water Source': waterSourceData.map(w => ({
        'Source Type': w.label,
        Count: w.count,
        Expenditure: formatCurrency(w.expenditure, 'auto')
      })),
      'Distribution Type': distributionTypeData.map(d => ({
        'Distribution Type': d.label,
        Count: d.count,
        Expenditure: formatCurrency(d.expenditure, 'auto')
      }))
    }, 'water-jjm-dashboard.xlsx');
  };

  const handleExportPDF = () => {
    const kpiData = [
      { label: 'Villages Covered', value: formatNumber(kpis.villagesCovered) },
      { label: 'House Connections Provided', value: formatNumber(kpis.houseConnectionsProvided) },
      { label: 'House Connections Planned', value: formatNumber(kpis.houseConnectionsPlanned) },
      { label: 'Total Expenditure', value: formatCurrency(kpis.totalExpenditure, 'auto') },
      { label: 'CAPEX per Connection', value: formatCurrency(kpis.capexPerConnection, 'auto') }
    ];
    
    const tableData = talukaData.map(t => ({
      Taluka: t.taluka,
      Schemes: t.schemes,
      'Expenditure (₹)': formatCurrency(t.expenditure, 'auto'),
      'Connections': formatNumber(t.connections)
    }));
    
    exportDashboardToPDF(
      'Rural Water Supply - Jal Jeevan Mission',
      kpiData,
      tableData,
      'water-jjm-dashboard.pdf'
    );
  };

  // Taluka Expenditure vs Connections Chart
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
        borderRadius: 6
      }
    },
    dataLabels: {
      enabled: true,
      enabledOnSeries: [0],
      formatter: (val) => formatCurrency(val, 'lakhs'),
      offsetY: -20,
      style: { fontSize: '9px', colors: ['#304758'] }
    },
    stroke: {
      show: true,
      width: 2,
      colors: ['transparent']
    },
    xaxis: {
      categories: talukaData.map(t => {
        const [english] = t.taluka.split(' • ');
        const { marathi } = getBilingualTaluka(english);
        return formatAxisLabel(english, marathi);
      }),
      labels: { style: { fontSize: '10px' } }
    },
    yaxis: [
      {
        title: { text: 'Expenditure (₹)' },
        labels: {
          formatter: (val) => formatCurrency(val, 'lakhs')
        }
      },
      {
        opposite: true,
        title: { text: 'House Connections' },
        labels: {
          formatter: (val) => formatNumber(val)
        }
      }
    ],
    fill: { opacity: 1 },
    tooltip: {
      y: {
        formatter: (val, { seriesIndex }) => {
          return seriesIndex === 0 ? formatCurrency(val, 'auto') : formatNumber(val);
        }
      }
    },
    colors: ['#06b6d4', '#f59e0b']
  };

  const talukaChartSeries = [
    {
      name: 'Total Expenditure',
      type: 'column',
      data: talukaData.map(t => t.expenditure)
    },
    {
      name: 'House Connections',
      type: 'line',
      data: talukaData.map(t => t.connections)
    }
  ];

  // Scheme Type Comparison Chart
  const schemeTypeOptions = {
    chart: {
      type: 'bar',
      height: 350,
      toolbar: { show: true }
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '50%',
        borderRadius: 6
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => formatCurrency(val, 'crores'),
      offsetY: -20,
      style: { fontSize: '10px' }
    },
    xaxis: {
      categories: schemeTypeData.map(s => s.type),
      labels: { style: { fontSize: '11px' } }
    },
    yaxis: {
      title: { text: 'Amount (₹)' },
      labels: {
        formatter: (val) => formatCurrency(val, 'crores')
      }
    },
    fill: { opacity: 1 },
    tooltip: {
      y: {
        formatter: (val) => formatCurrency(val, 'auto')
      }
    },
    colors: ['#3b82f6', '#10b981']
  };

  const schemeTypeSeries = [
    {
      name: 'Estimated Cost',
      data: schemeTypeData.map(s => s.estCost)
    },
    {
      name: 'Total Expenditure',
      data: schemeTypeData.map(s => s.expenditure)
    }
  ];

  // House Connections Pie Chart
  const connectionsPieOptions = {
    chart: {
      type: 'pie',
      height: 350
    },
    labels: talukaData.map(t => t.taluka),
    responsive: [{
      breakpoint: 480,
      options: {
        chart: { width: 300 },
        legend: { position: 'bottom' }
      }
    }],
    colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'],
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    tooltip: {
      y: {
        formatter: (val) => `${formatNumber(val)} connections`
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => `${val.toFixed(1)}%`
    }
  };

  const connectionsPieSeries = talukaData.map(t => t.connections);

  // Water Source Donut Chart
  const waterSourceOptions = {
    chart: {
      type: 'donut',
      height: 350
    },
    labels: waterSourceData.map(w => w.label),
    responsive: [{
      breakpoint: 480,
      options: {
        chart: { width: 300 },
        legend: { position: 'bottom' }
      }
    }],
    colors: ['#06b6d4', '#3b82f6', '#8b5cf6', '#10b981'],
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    tooltip: {
      y: {
        formatter: (val, { seriesIndex }) => {
          return formatCurrency(waterSourceData[seriesIndex].expenditure, 'auto');
        }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => `${val.toFixed(1)}%`
    },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Total Expenditure',
              formatter: () => {
                const total = waterSourceData.reduce((sum, w) => sum + w.expenditure, 0);
                return formatCurrency(total, 'auto');
              }
            }
          }
        }
      }
    }
  };

  const waterSourceSeries = waterSourceData.map(w => w.expenditure);

  // Water Distribution Donut Chart
  const distributionOptions = {
    chart: {
      type: 'donut',
      height: 350
    },
    labels: distributionTypeData.map(d => d.label),
    responsive: [{
      breakpoint: 480,
      options: {
        chart: { width: 300 },
        legend: { position: 'bottom' }
      }
    }],
    colors: ['#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#8b5cf6', '#ec4899'],
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    tooltip: {
      y: {
        formatter: (val, { seriesIndex }) => {
          return formatCurrency(distributionTypeData[seriesIndex].expenditure, 'auto');
        }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => `${val.toFixed(1)}%`
    },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Total Expenditure',
              formatter: () => {
                const total = distributionTypeData.reduce((sum, d) => sum + d.expenditure, 0);
                return formatCurrency(total, 'auto');
              }
            }
          }
        }
      }
    }
  };

  const distributionSeries = distributionTypeData.map(d => d.expenditure);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
              Rural Water Supply - Jal Jeevan Mission
            </h1>
            <p className="text-gray-600 mt-1">
              {lastUpdated && `Last updated: ${lastUpdated.toLocaleString('en-IN')}`}
            </p>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors flex items-center gap-2 disabled:opacity-50"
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

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {[
            {
              label: 'Villages Covered',
              value: formatNumber(kpis.villagesCovered),
              icon: MapPin,
              color: 'from-cyan-500 to-cyan-600',
              bgColor: 'bg-cyan-50'
            },
            {
              label: 'House Connections Provided',
              value: formatNumber(kpis.houseConnectionsProvided),
              icon: Home,
              color: 'from-green-500 to-green-600',
              bgColor: 'bg-green-50'
            },
            {
              label: 'House Connections Planned',
              value: formatNumber(kpis.houseConnectionsPlanned),
              icon: Droplet,
              color: 'from-blue-500 to-blue-600',
              bgColor: 'bg-blue-50'
            },
            {
              label: 'Total Expenditure',
              value: formatCurrency(kpis.totalExpenditure, 'auto'),
              icon: DollarSign,
              color: 'from-purple-500 to-purple-600',
              bgColor: 'bg-purple-50'
            },
            {
              label: 'CAPEX per Connection',
              value: formatCurrency(kpis.capexPerConnection, 'auto'),
              icon: TrendingUp,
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

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Taluka Expenditure vs Connections */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-6 shadow-lg lg:col-span-2"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">Taluka-wise Expenditure & House Connections</h2>
            {!loading && typeof window !== 'undefined' && (
              <Chart
                options={talukaChartOptions}
                series={talukaChartSeries}
                type="bar"
                height={400}
              />
            )}
          </motion.div>

          {/* Scheme Type Comparison */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-6 shadow-lg lg:col-span-2"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">New Scheme vs Retrofit - Est. Cost vs Expenditure</h2>
            {!loading && typeof window !== 'undefined' && (
              <Chart
                options={schemeTypeOptions}
                series={schemeTypeSeries}
                type="bar"
                height={350}
              />
            )}
          </motion.div>

          {/* House Connections Pie */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-6 shadow-lg"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">Taluka-wise House Connections</h2>
            {!loading && typeof window !== 'undefined' && (
              <Chart
                options={connectionsPieOptions}
                series={connectionsPieSeries}
                type="pie"
                height={350}
              />
            )}
          </motion.div>

          {/* Water Source Donut */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl p-6 shadow-lg"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">Water Source Type by Expenditure</h2>
            {!loading && typeof window !== 'undefined' && (
              <Chart
                options={waterSourceOptions}
                series={waterSourceSeries}
                type="donut"
                height={350}
              />
            )}
          </motion.div>

          {/* Water Distribution Donut */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-2xl p-6 shadow-lg lg:col-span-2"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">Water Distribution Type by Expenditure</h2>
            {!loading && typeof window !== 'undefined' && (
              <Chart
                options={distributionOptions}
                series={distributionSeries}
                type="donut"
                height={350}
              />
            )}
          </motion.div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-cyan-600"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
