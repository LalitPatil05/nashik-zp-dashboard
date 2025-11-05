'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  Droplet,
  AlertTriangle,
  Activity,
  Flame,
  Target,
  Download,
  RefreshCw
} from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import {
  formatNumber,
  formatPercentage,
  extractYearsFromMahina,
  extractTalukas,
  prepareWaterBiologicalAnalytics,
  parseMahinaField
} from '@/lib/dataProcessing';
import {
  exportToCSV,
  exportMultipleToExcel,
  exportDashboardToPDF
} from '@/lib/exportUtils';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function WaterBiologicalDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedTaluka, setSelectedTaluka] = useState('all');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/water-biological?limit=5000');
      const result = await response.json();

      if (result?.success && Array.isArray(result.data)) {
        setData(result.data);
      } else if (Array.isArray(result)) {
        setData(result);
      } else {
        console.error('Unexpected response shape for biological water data', result);
        setData([]);
      }

      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching biological data:', error);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const yearOptions = useMemo(() => extractYearsFromMahina(data), [data]);
  const talukaOptions = useMemo(() => extractTalukas(data), [data]);

  const filteredData = useMemo(() => {
    if (!data || data.length === 0) return [];

    return data.filter(item => {
      const taluka = item?.Taluka || item?.taluka || item?.talukaName || item?.block || item?.Block || 'Unknown';
      const monthMeta = parseMahinaField(
        item?.Mahina ||
        item?.mahina ||
        item?.monthLabel ||
        item?.month ||
        item?.waterSourceType ||
        item?.sampleType ||
        ''
      );
      const matchesYear = selectedYear === 'all' || monthMeta.year === selectedYear;
      const matchesTaluka = selectedTaluka === 'all' || taluka === selectedTaluka;
      return matchesYear && matchesTaluka;
    });
  }, [data, selectedYear, selectedTaluka]);

  const analytics = useMemo(
    () => prepareWaterBiologicalAnalytics(filteredData),
    [filteredData]
  );

  const focusTaluka = useMemo(() => {
    if (selectedTaluka !== 'all') {
      return analytics.talukaMetrics.find(item => item.taluka === selectedTaluka) || null;
    }
    return analytics.worstTaluka;
  }, [analytics.talukaMetrics, analytics.worstTaluka, selectedTaluka]);

  const talukaSummaryRows = useMemo(() => (
    analytics.talukaMetrics.map(item => ({
      Taluka: item.taluka,
      'Samples Tested': item.tested,
      'Samples Contaminated': item.contaminated,
      'Avg Contamination %': Number(item.contaminationRate.toFixed(2)),
      'Alerts Raised': item.alerts
    }))
  ), [analytics.talukaMetrics]);

  const monthlySummaryRows = useMemo(() => {
    if (!analytics.monthlyCategories.length || analytics.monthlySeries.length === 0) {
      return [];
    }

    const testedSeries = analytics.monthlySeries[0]?.data || [];
    const contaminatedSeries = analytics.monthlySeries[1]?.data || [];
    const rateSeries = analytics.contaminationTrendSeries[0]?.data || [];

    return analytics.monthlyCategories.map((label, index) => ({
      Month: label,
      'Tested Samples': testedSeries[index] ?? 0,
      'Contaminated Samples': contaminatedSeries[index] ?? 0,
      'Contamination %': rateSeries[index] ?? 0
    }));
  }, [analytics.monthlyCategories, analytics.monthlySeries, analytics.contaminationTrendSeries]);

  const detailedRows = useMemo(() => (
    filteredData.map(item => {
      const taluka = item?.Taluka || item?.taluka || item?.talukaName || item?.block || item?.Block || 'Unknown';
      const monthMeta = parseMahinaField(
        item?.Mahina ||
        item?.mahina ||
        item?.monthLabel ||
        item?.month ||
        item?.waterSourceType ||
        item?.sampleType ||
        ''
      );
      const tested = parseInt(
        item?.['Tapaslele Namune'] ??
        item?.testedSamples ??
        item?.totalTested ??
        item?.population ??
        item?.totalSamples ??
        0,
        10
      ) || 0;
      const contaminated = parseInt(
        item?.['Dooshit namoone'] ??
        item?.contaminatedSamples ??
        item?.totalContaminated ??
        item?.households ??
        item?.contaminated ??
        0,
        10
      ) || 0;
      const rate = tested > 0 ? (contaminated / tested) * 100 : 0;
      const alertValue = (
        item?.['Alert Sent'] ??
        item?.alertSent ??
        item?.remarks ??
        item?.alert ??
        ''
      ).toString().trim();

      return {
        Taluka: taluka,
        Month: monthMeta.displayLabel,
        'Tested Samples': tested,
        'Contaminated Samples': contaminated,
        'Contamination %': Number(rate.toFixed(2)),
        'Alert Sent': alertValue
      };
    })
  ), [filteredData]);

  const handleExportCSV = useCallback(() => {
    if (!detailedRows.length) return;
    exportToCSV(detailedRows, 'water-biological-detailed.csv');
  }, [detailedRows]);

  const handleExportExcel = useCallback(() => {
    if (!talukaSummaryRows.length && !monthlySummaryRows.length && !detailedRows.length) {
      return;
    }
    exportMultipleToExcel({
      'Taluka Summary': talukaSummaryRows,
      'Monthly Summary': monthlySummaryRows,
      'Sample Details': detailedRows
    }, 'water-biological-dashboard.xlsx');
  }, [detailedRows, monthlySummaryRows, talukaSummaryRows]);

  const handleExportPDF = useCallback(() => {
    const kpiData = [
      { label: 'Total Samples Tested', value: formatNumber(analytics.kpis.totalTested) },
      { label: 'Contaminated Samples', value: formatNumber(analytics.kpis.totalContaminated) },
      { label: 'Avg Contamination Rate', value: formatPercentage(analytics.kpis.avgContaminationRate, 2) },
      { label: 'Alerts Triggered', value: formatNumber(analytics.kpis.alertCount) }
    ];

    exportDashboardToPDF(
      'Water & Sanitation - Biological Sample Inspection',
      kpiData,
      talukaSummaryRows,
      'water-biological-dashboard.pdf'
    );
  }, [analytics.kpis, talukaSummaryRows]);

  const trendOptions = useMemo(() => ({
    chart: {
      type: 'area',
      toolbar: { show: false },
      zoom: { enabled: false }
    },
    stroke: { curve: 'smooth', width: 3 },
    dataLabels: { enabled: false },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 0.45,
        opacityFrom: 0.6,
        opacityTo: 0.1,
        stops: [0, 90, 100]
      }
    },
    grid: {
      borderColor: '#e5e7eb',
      strokeDashArray: 4
    },
    colors: ['#0ea5e9', '#f97316'],
    xaxis: {
      categories: analytics.monthlyCategories,
      axisBorder: { show: false },
      labels: { style: { colors: '#4b5563', fontSize: '12px' } }
    },
    yaxis: {
      title: { text: 'Number of Samples' },
      labels: {
        formatter: val => formatNumber(Math.round(val || 0)),
        style: { colors: '#4b5563', fontSize: '12px' }
      }
    },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: val => formatNumber(Math.round(val || 0))
      }
    },
    legend: {
      position: 'top',
      horizontalAlign: 'left'
    }
  }), [analytics.monthlyCategories]);

  const contaminationRateOptions = useMemo(() => ({
    chart: {
      type: 'line',
      toolbar: { show: false }
    },
    stroke: {
      curve: 'smooth',
      width: 3
    },
    colors: ['#ef4444'],
    dataLabels: {
      enabled: true,
      formatter: val => `${Number(val).toFixed(2)}%`,
      style: { colors: ['#ef4444'], fontSize: '11px' },
      background: {
        enabled: true,
        foreColor: '#ef4444',
        borderRadius: 4,
        padding: 6,
        borderWidth: 0,
        opacity: 0.1
      }
    },
    annotations: {
      yaxis: [
        {
          y: 5,
          borderColor: '#f97316',
          label: {
            borderColor: '#f97316',
            style: { color: '#fff', background: '#f97316', fontSize: '10px' },
            text: 'Alert Threshold (5%)'
          }
        }
      ]
    },
    grid: {
      borderColor: '#e5e7eb',
      strokeDashArray: 4
    },
    xaxis: {
      categories: analytics.monthlyCategories,
      labels: { style: { colors: '#4b5563', fontSize: '12px' } }
    },
    yaxis: {
      min: 0,
      labels: {
        formatter: val => `${Number(val).toFixed(1)}%`,
        style: { colors: '#4b5563', fontSize: '12px' }
      },
      title: { text: 'Contamination Rate (%)' }
    },
    tooltip: {
      y: {
        formatter: val => `${Number(val).toFixed(2)}%`
      }
    }
  }), [analytics.monthlyCategories]);

  const talukaBarOptions = useMemo(() => ({
    chart: {
      type: 'bar',
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 6,
        borderRadiusApplication: 'end',
        dataLabels: {
          position: 'top'
        }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: val => `${Number(val).toFixed(2)}%`,
      style: {
        colors: ['#1f2937'],
        fontSize: '11px',
        fontWeight: 600
      }
    },
    colors: ['#8b5cf6'],
    xaxis: {
      categories: analytics.talukaBarCategories,
      labels: {
        style: { colors: '#4b5563', fontSize: '12px' }
      }
    },
    yaxis: {
      labels: {
        style: { colors: '#4b5563', fontSize: '12px' }
      }
    },
    grid: {
      borderColor: '#e5e7eb',
      strokeDashArray: 4
    },
    tooltip: {
      y: {
        formatter: val => `${Number(val).toFixed(2)}%`
      }
    }
  }), [analytics.talukaBarCategories]);

  const heatmapOptions = useMemo(() => ({
    chart: {
      type: 'heatmap',
      toolbar: { show: false }
    },
    plotOptions: {
      heatmap: {
        shadeIntensity: 0.5,
        colorScale: {
          ranges: [
            { from: 0, to: 1, name: 'Excellent', color: '#dcfce7' },
            { from: 1, to: 3, name: 'Good', color: '#fef9c3' },
            { from: 3, to: 5, name: 'Watch', color: '#fde68a' },
            { from: 5, to: 100, name: 'Critical', color: '#fca5a5' }
          ]
        }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: val => `${Number(val).toFixed(1)}%`,
      style: { colors: ['#1f2937'], fontSize: '10px' }
    },
    xaxis: {
      type: 'category',
      labels: { style: { colors: '#4b5563', fontSize: '11px' } }
    },
    yaxis: {
      labels: { style: { colors: '#4b5563', fontSize: '11px' } }
    },
    legend: {
      position: 'top',
      horizontalAlign: 'left'
    }
  }), []);

  const radialOptions = useMemo(() => ({
    chart: { type: 'radialBar' },
    plotOptions: {
      radialBar: {
        hollow: { size: '55%' },
        dataLabels: {
          name: {
            show: true,
            color: '#6b7280',
            fontSize: '14px',
            offsetY: -10
          },
          value: {
            formatter: val => `${Number(val).toFixed(2)}%`,
            fontSize: '28px',
            fontWeight: 700,
            color: '#111827'
          },
          total: {
            show: true,
            label: 'Target',
            formatter: () => '≤ 2%'
          }
        }
      }
    },
    fill: {
      type: 'gradient',
      gradient: {
        shade: 'dark',
        type: 'horizontal',
        shadeIntensity: 0.45,
        gradientToColors: focusTaluka && focusTaluka.contaminationRate > 5 ? ['#f87171'] : ['#22c55e'],
        inverseColors: false,
        opacityFrom: 1,
        opacityTo: 0.6,
        stops: [0, 100]
      }
    },
    colors: [focusTaluka && focusTaluka.contaminationRate > 5 ? '#ef4444' : '#10b981'],
    stroke: {
      lineCap: 'round'
    }
  }), [focusTaluka]);

  const radialSeries = useMemo(() => [
    Number((focusTaluka?.contaminationRate ?? 0).toFixed(2))
  ], [focusTaluka?.contaminationRate]);

  const chartReady = typeof window !== 'undefined' && !loading;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
              Water & Sanitation - Biological Sample Inspection
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {lastUpdated ? `Last refreshed: ${lastUpdated.toLocaleString('en-IN')}` : 'Real-time analytics view'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={selectedYear}
              onChange={event => setSelectedYear(event.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <option value="all">All Years</option>
              {yearOptions.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>

            <select
              value={selectedTaluka}
              onChange={event => setSelectedTaluka(event.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <option value="all">All Talukas</option>
              {talukaOptions.map(taluka => (
                <option key={taluka} value={taluka}>{taluka}</option>
              ))}
            </select>

            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors flex items-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <div className="relative group">
              <button className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export
              </button>
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20">
                <button onClick={handleExportCSV} className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50">
                  CSV (Filtered)
                </button>
                <button onClick={handleExportExcel} className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50">
                  Excel Workbook
                </button>
                <button onClick={handleExportPDF} className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 rounded-b-xl">
                  Executive PDF
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {[
            {
              label: 'Total Samples Tested',
              value: formatNumber(analytics.kpis.totalTested),
              icon: Droplet,
              gradient: 'from-cyan-500 to-sky-600',
              accent: 'bg-cyan-100 text-cyan-700'
            },
            {
              label: 'Contaminated Samples',
              value: formatNumber(analytics.kpis.totalContaminated),
              icon: AlertTriangle,
              gradient: 'from-rose-500 to-orange-500',
              accent: 'bg-rose-100 text-rose-700'
            },
            {
              label: 'Avg Contamination Rate',
              value: formatPercentage(analytics.kpis.avgContaminationRate, 2),
              icon: Activity,
              gradient: 'from-amber-500 to-orange-500',
              accent: 'bg-amber-100 text-amber-700'
            },
            {
              label: 'Alerts Triggered',
              value: formatNumber(analytics.kpis.alertCount),
              icon: Flame,
              gradient: 'from-purple-500 to-indigo-500',
              accent: 'bg-purple-100 text-purple-700'
            }
          ].map((card, index) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100"
            >
              <div className={`h-1 bg-gradient-to-r ${card.gradient}`}></div>
              <div className="p-6">
                <div className={`w-12 h-12 rounded-xl ${card.accent} flex items-center justify-center mb-4`}> 
                  <card.icon className="w-6 h-6" />
                </div>
                <p className="text-sm uppercase tracking-wide text-gray-500">{card.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{card.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6 xl:col-span-2"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Monthly Sampling vs Contamination</h2>
              <span className="text-xs text-gray-400">Interactive area chart</span>
            </div>
            {chartReady && analytics.monthlySeries.length > 0 && (
              <Chart
                options={trendOptions}
                series={analytics.monthlySeries}
                type="area"
                height={360}
              />
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Risk Spotlight</h2>
              <Target className="w-5 h-5 text-gray-400" />
            </div>
            {chartReady && focusTaluka && (
              <Chart
                options={radialOptions}
                series={radialSeries}
                type="radialBar"
                height={320}
              />
            )}
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-500">{focusTaluka ? focusTaluka.taluka : 'No taluka selected'}</p>
              <p className="text-xs text-gray-400 mt-1">Contamination compared against 2% compliance goal</p>
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Top Talukas by Contamination Rate</h2>
              <span className="text-xs text-gray-400">Hover for drill-down</span>
            </div>
            {chartReady && analytics.talukaBarSeries.length > 0 && (
              <Chart
                options={talukaBarOptions}
                series={analytics.talukaBarSeries}
                type="bar"
                height={380}
              />
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Contamination Rate Trend</h2>
              <span className="text-xs text-gray-400">Threshold-aware line</span>
            </div>
            {chartReady && analytics.contaminationTrendSeries.length > 0 && (
              <Chart
                options={contaminationRateOptions}
                series={analytics.contaminationTrendSeries}
                type="line"
                height={360}
              />
            )}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Taluka vs Month Contamination Heatmap</h2>
            <span className="text-xs text-gray-400">Top six talukas by risk</span>
          </div>
          {chartReady && analytics.heatmapSeries.length > 0 && (
            <Chart
              options={heatmapOptions}
              series={analytics.heatmapSeries}
              type="heatmap"
              height={380}
            />
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Taluka Risk Leaderboard</h2>
            <span className="text-xs text-gray-400">Sorted by alerts, then contamination</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 text-sm text-gray-500">
                  <th className="py-3 pr-4">Taluka</th>
                  <th className="py-3 pr-4 text-right">Samples Tested</th>
                  <th className="py-3 pr-4 text-right">Contaminated</th>
                  <th className="py-3 pr-4 text-right">Avg %</th>
                  <th className="py-3 pr-4 text-right">Alerts</th>
                </tr>
              </thead>
              <tbody>
                {analytics.talukaMetrics.slice(0, 12).map(item => (
                  <tr key={item.taluka} className="border-b border-gray-100 text-sm hover:bg-gray-50">
                    <td className="py-3 pr-4 font-medium text-gray-800">{item.taluka}</td>
                    <td className="py-3 pr-4 text-right text-gray-600">{formatNumber(item.tested)}</td>
                    <td className="py-3 pr-4 text-right text-rose-600">{formatNumber(item.contaminated)}</td>
                    <td className="py-3 pr-4 text-right">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        item.contaminationRate > 5 ? 'bg-rose-100 text-rose-700' : item.contaminationRate > 2 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {formatPercentage(item.contaminationRate, 2)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right text-gray-600">{formatNumber(item.alerts)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Sample-Level Detail</h2>
            <span className="text-xs text-gray-400">Slice limited to first 120 rows</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 text-sm text-gray-500">
                  <th className="py-3 pr-4">Taluka</th>
                  <th className="py-3 pr-4">Month</th>
                  <th className="py-3 pr-4 text-right">Tested</th>
                  <th className="py-3 pr-4 text-right">Contaminated</th>
                  <th className="py-3 pr-4 text-right">Contamination %</th>
                  <th className="py-3 pr-4 text-right">Alert</th>
                </tr>
              </thead>
              <tbody>
                {detailedRows.slice(0, 120).map((row, index) => (
                  <tr key={`${row.Taluka}-${row.Month}-${index}`} className="border-b border-gray-100 text-sm hover:bg-gray-50">
                    <td className="py-3 pr-4 text-gray-700">{row.Taluka}</td>
                    <td className="py-3 pr-4 text-gray-600">{row.Month}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(row['Tested Samples'])}</td>
                    <td className="py-3 pr-4 text-right text-rose-600">{formatNumber(row['Contaminated Samples'])}</td>
                    <td className="py-3 pr-4 text-right">{formatPercentage(row['Contamination %'], 2)}</td>
                    <td className="py-3 pr-4 text-right">
                      <span className={row['Alert Sent']?.toLowerCase() === 'yes' ? 'text-rose-600 font-semibold' : 'text-gray-400'}>
                        {row['Alert Sent'] || '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {loading && (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-cyan-500"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
