'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  Download,
  RefreshCw,
  Users,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ClipboardList
} from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import {
  formatNumber,
  formatCurrency,
  prepareAgricultureAnalytics,
  normalizeAgricultureStatus
} from '@/lib/dataProcessing';
import {
  exportToCSV,
  exportMultipleToExcel,
  exportDashboardToPDF,
  prepareAgricultureExport
} from '@/lib/exportUtils';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const stageColorMap = {
  Disbursed: '#10b981',
  Processing: '#2563eb',
  'Approval Pending': '#f59e0b',
  'Applicant Action': '#ef4444',
  Rejected: '#8b5cf6'
};

export default function AgricultureSCPDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedTaluka, setSelectedTaluka] = useState('all');
  const [selectedStage, setSelectedStage] = useState('all');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/krushi-scp?limit=5000');
      const result = await response.json();

      if (result?.success && Array.isArray(result.data)) {
        setData(result.data);
        setLastUpdated(new Date());
      } else if (Array.isArray(result)) {
        setData(result);
        setLastUpdated(new Date());
      } else {
        throw new Error('Unexpected API response for agriculture SCP data');
      }
    } catch (err) {
      console.error('Error fetching SCP data:', err);
      setError(err.message || 'Failed to load data');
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

  const talukaOptions = useMemo(() => {
    const uniqueTalukas = new Set(
      data.map(item => item.Taluka || item.taluka || item.talukaName || item.Block || item.block)
    );
    return ['all', ...Array.from(uniqueTalukas).filter(Boolean).sort((a, b) => a.localeCompare(b))];
  }, [data]);

  const stageOptions = useMemo(() => ['all', 'Disbursed', 'Processing', 'Approval Pending', 'Applicant Action', 'Rejected'], []);

  const filteredRecords = useMemo(() => {
    if (!data.length) return [];
    return data.filter(item => {
      const rawTaluka = item.Taluka || item.taluka || item.talukaName || item.Block || item.block || 'Unknown';
      const stage = normalizeAgricultureStatus(item.Status || item.status || '');

      const talukaMatch = selectedTaluka === 'all' || rawTaluka === selectedTaluka;
      const stageMatch = selectedStage === 'all' || stage === selectedStage;
      return talukaMatch && stageMatch;
    });
  }, [data, selectedTaluka, selectedStage]);

  const analytics = useMemo(() => {
    const source = filteredRecords.length ? filteredRecords : data;
    return prepareAgricultureAnalytics(source);
  }, [filteredRecords, data]);

  const hasFilterResults = filteredRecords.length > 0 || selectedTaluka === 'all' && selectedStage === 'all';
  const chartReady = typeof window !== 'undefined' && !loading && hasFilterResults && analytics.stageDistribution.labels.length > 0;

  const stageDonutOptions = useMemo(() => ({
    chart: {
      type: 'donut',
      height: 340
    },
    labels: analytics.stageDistribution.labels,
    colors: analytics.stageDistribution.labels.map(label => stageColorMap[label] || '#94a3b8'),
    dataLabels: {
      enabled: true,
      formatter: val => `${val.toFixed(1)}%`,
      style: {
        fontSize: '12px'
      }
    },
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    stroke: {
      colors: ['#ffffff']
    },
    tooltip: {
      y: {
        formatter: (val, { seriesIndex }) => {
          const total = analytics.stageDistribution.beneficiaries[seriesIndex] || 0;
          return `${formatNumber(total)} beneficiaries`;
        }
      }
    },
    plotOptions: {
      pie: {
        donut: {
          size: '68%',
          labels: {
            show: true,
            name: {
              show: true,
              fontSize: '13px',
              color: '#475569'
            },
            value: {
              show: true,
              fontSize: '24px',
              fontWeight: 700,
              formatter: value => `${formatNumber(Number(value))}`
            },
            total: {
              show: true,
              label: 'Total Beneficiaries',
              formatter: () => formatNumber(analytics.kpis.totalBeneficiaries)
            }
          }
        }
      }
    }
  }), [analytics.stageDistribution, analytics.kpis.totalBeneficiaries]);

  const stageDonutSeries = useMemo(() => analytics.stageDistribution.beneficiaries, [analytics.stageDistribution]);

  const radialOptions = useMemo(() => ({
    chart: {
      type: 'radialBar',
      height: 320
    },
    plotOptions: {
      radialBar: {
        hollow: {
          size: '58%'
        },
        track: {
          background: '#f1f5f9'
        },
        dataLabels: {
          name: {
            offsetY: -10,
            color: '#64748b',
            fontSize: '13px'
          },
          value: {
            fontSize: '28px',
            fontWeight: 700,
            formatter: value => `${Number(value).toFixed(1)}%`
          },
          total: {
            show: true,
            label: 'Pending Value',
            formatter: () => formatCurrency(analytics.kpis.totalPending, 'auto')
          }
        }
      }
    },
    labels: ['Disbursement Rate'],
    colors: analytics.kpis.completionRate >= 75
      ? ['#10b981']
      : analytics.kpis.completionRate >= 50
        ? ['#f59e0b']
        : ['#ef4444']
  }), [analytics.kpis.completionRate, analytics.kpis.totalPending]);

  const radialSeries = useMemo(
    () => [Number(analytics.kpis.completionRate.toFixed(2))],
    [analytics.kpis.completionRate]
  );

  const talukaStackOptions = useMemo(() => ({
    chart: {
      type: 'bar',
      stacked: true,
      stackType: '100%',
      height: 420,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: '70%',
        borderRadius: 8
      }
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: analytics.talukaStackedSeries.categories,
      max: 100,
      labels: {
        formatter: val => `${Number(val).toFixed(0)}%`
      }
    },
    yaxis: {
      labels: {
        style: { fontSize: '12px', fontWeight: 600 }
      }
    },
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    colors: analytics.talukaStackedSeries.series.map(item => stageColorMap[item.name] || '#94a3b8'),
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: val => `${Number(val).toFixed(1)}%`
      }
    }
  }), [analytics.talukaStackedSeries]);

  const talukaStackSeries = useMemo(() => analytics.talukaStackedSeries.series, [analytics.talukaStackedSeries]);

  const stageAmountOptions = useMemo(() => ({
    chart: {
      type: 'bar',
      height: 380,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '55%',
        borderRadius: 10
      }
    },
    colors: ['#2563eb', '#f97316'],
    dataLabels: {
      enabled: true,
      formatter: val => formatCurrency(val, 'lakhs'),
      style: { fontSize: '10px' }
    },
    xaxis: {
      categories: analytics.stageAmountSeries.categories,
      labels: {
        style: { fontSize: '12px' }
      }
    },
    yaxis: {
      labels: {
        formatter: val => formatCurrency(val, 'crores')
      },
      title: {
        text: 'Amount (₹)'
      }
    },
    legend: {
      position: 'top'
    },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: val => formatCurrency(val, 'auto')
      }
    }
  }), [analytics.stageAmountSeries]);

  const stageAmountSeries = useMemo(() => analytics.stageAmountSeries.series, [analytics.stageAmountSeries]);

  const attentionTableRows = useMemo(() => analytics.attentionList.slice(0, 20), [analytics.attentionList]);

  const handleExportCSV = useCallback(() => {
    const source = filteredRecords.length ? filteredRecords : data;
    const exportData = prepareAgricultureExport(source);
    exportToCSV(exportData, 'agriculture-scp-data.csv');
  }, [filteredRecords, data]);

  const handleExportExcel = useCallback(() => {
    const source = filteredRecords.length ? filteredRecords : data;
    const rawSheet = prepareAgricultureExport(source);

    const stageSheet = analytics.stageSummary.map(entry => ({
      Stage: entry.stage,
      Beneficiaries: entry.beneficiaries,
      Approved: Math.round(entry.approved),
      Disbursed: Math.round(entry.disbursed),
      Pending: Math.round(entry.pending)
    }));

    const talukaSheet = analytics.talukaSummary.map(entry => ({
      Taluka: entry.taluka,
      Beneficiaries: entry.beneficiaries,
      Approved: Math.round(entry.approved),
      Disbursed: Math.round(entry.disbursed),
      Pending: Math.round(entry.pending),
      CompletionPercent: Number(entry.completionRate.toFixed(2))
    }));

    const attentionSheet = analytics.attentionList.map(row => ({
      Taluka: row.taluka,
      Village: row.village,
      Beneficiaries: row.beneficiaries,
      Pending: Math.round(row.pending),
      DominantStage: row.dominantStage,
      StatusSamples: row.statusSamples
    }));

    exportMultipleToExcel({
      'Raw Beneficiaries': rawSheet,
      'Stage Summary': stageSheet,
      'Taluka Summary': talukaSheet,
      'Follow-up Tracker': attentionSheet
    }, 'agriculture-scp-dashboard.xlsx');
  }, [filteredRecords, data, analytics.stageSummary, analytics.talukaSummary, analytics.attentionList]);

  const handleExportPDF = useCallback(() => {
    const kpiData = [
      { label: 'Total Beneficiaries', value: formatNumber(analytics.kpis.totalBeneficiaries) },
      { label: 'Total Approved', value: formatCurrency(analytics.kpis.totalApproved, 'auto') },
      { label: 'Total Disbursed', value: formatCurrency(analytics.kpis.totalDisbursed, 'auto') },
      { label: 'Completion Rate', value: `${analytics.kpis.completionRate.toFixed(1)}%` },
      { label: 'Follow-up Cases', value: formatNumber(analytics.kpis.followUpCases) }
    ];

    const tableData = analytics.talukaSummary.slice(0, 15).map(item => ({
      Taluka: item.taluka,
      Beneficiaries: formatNumber(item.beneficiaries),
      'Pending (₹)': formatCurrency(item.pending, 'auto'),
      'Disbursed (₹)': formatCurrency(item.disbursed, 'auto'),
      'Completion %': item.completionRate.toFixed(1)
    }));

    exportDashboardToPDF(
      'Agriculture – Dr. Babasaheb Ambedkar Self-Reliance (SCP)',
      kpiData,
      tableData,
      'agriculture-scp-dashboard.pdf'
    );
  }, [analytics.kpis, analytics.talukaSummary]);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6 pb-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Agriculture • Ambedkar Self-Reliance (SCP)
            </h1>
            {lastUpdated && (
              <p className="text-sm text-gray-500 mt-1">Last refreshed {lastUpdated.toLocaleString('en-IN')}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <select
                value={selectedTaluka}
                onChange={event => setSelectedTaluka(event.target.value)}
                className="rounded-lg border-gray-300 text-sm focus:border-blue-500 focus:ring-blue-500"
              >
                {talukaOptions.map(option => (
                  <option key={option} value={option}>
                    {option === 'all' ? 'All Talukas' : option}
                  </option>
                ))}
              </select>
              <select
                value={selectedStage}
                onChange={event => setSelectedStage(event.target.value)}
                className="rounded-lg border-gray-300 text-sm focus:border-blue-500 focus:ring-blue-500"
              >
                {stageOptions.map(option => (
                  <option key={option} value={option}>
                    {option === 'all' ? 'All Stages' : option}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  setSelectedTaluka('all');
                  setSelectedStage('all');
                }}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                Reset
              </button>
            </div>

            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <div className="relative group">
              <button className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export
              </button>
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20">
                <button onClick={handleExportCSV} className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 rounded-t-xl">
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

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-5">
          {[{
            label: 'Beneficiaries in Scope',
            value: formatNumber(analytics.kpis.totalBeneficiaries),
            icon: Users,
            tone: 'from-blue-500 to-blue-600'
          }, {
            label: 'Total Subsidy Approved',
            value: formatCurrency(analytics.kpis.totalApproved, 'auto'),
            icon: DollarSign,
            tone: 'from-green-500 to-green-600'
          }, {
            label: 'Amount Disbursed',
            value: formatCurrency(analytics.kpis.totalDisbursed, 'auto'),
            icon: TrendingUp,
            tone: 'from-purple-500 to-purple-600'
          }, {
            label: 'Open Pending Value',
            value: formatCurrency(analytics.kpis.totalPending, 'auto'),
            icon: AlertTriangle,
            tone: 'from-amber-500 to-amber-600'
          }, {
            label: 'Follow-up Cases',
            value: formatNumber(analytics.kpis.followUpCases),
            icon: ClipboardList,
            tone: 'from-rose-500 to-rose-600'
          }].map((card, index) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6"
            >
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.tone} flex items-center justify-center text-white mb-3`}>
                <card.icon className="w-5 h-5" />
              </div>
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Stage Distribution</h2>
              <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">Beneficiary share</span>
            </div>
            {chartReady && stageDonutSeries.length ? (
              <Chart options={stageDonutOptions} series={stageDonutSeries} type="donut" height={340} />
            ) : (
              <p className="text-sm text-gray-500">No records match the selected filters.</p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Disbursement Progress</h2>
              <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">vs pending value</span>
            </div>
            {chartReady ? (
              <Chart options={radialOptions} series={radialSeries} type="radialBar" height={320} />
            ) : (
              <p className="text-sm text-gray-500">Awaiting data to compute completion rate.</p>
            )}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {analytics.stageSummary.map(item => (
                <div key={item.stage} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">{item.stage}</p>
                    <p className="text-xs text-gray-500">{formatNumber(item.beneficiaries)} beneficiaries</p>
                  </div>
                  <span className="text-sm font-semibold text-gray-800">{formatCurrency(item.pending, 'lakhs')}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Stage Mix by Taluka</h2>
            <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">Top 8 talukas</span>
          </div>
          {chartReady && talukaStackSeries.length && analytics.talukaStackedSeries.categories.length ? (
            <Chart options={talukaStackOptions} series={talukaStackSeries} type="bar" height={420} />
          ) : (
            <p className="text-sm text-gray-500">Not enough stage diversity to render the taluka mix.</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Financial Exposure by Stage</h2>
            <span className="text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded-full">Disbursed vs pending</span>
          </div>
          {chartReady && stageAmountSeries.length ? (
            <Chart options={stageAmountOptions} series={stageAmountSeries} type="bar" height={380} />
          ) : (
            <p className="text-sm text-gray-500">No financial variance detected for the chosen filters.</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Follow-up Funnel • Top Villages</h2>
            <span className="text-xs text-rose-600 bg-rose-50 px-2 py-1 rounded-full">Pending priority</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-3 pr-4 text-left">Taluka</th>
                  <th className="py-3 pr-4 text-left">Village</th>
                  <th className="py-3 pr-4 text-right">Beneficiaries</th>
                  <th className="py-3 pr-4 text-right">Pending (₹)</th>
                  <th className="py-3 pr-4 text-right">Dominant Stage</th>
                  <th className="py-3 pr-4 text-left">Status Signals</th>
                </tr>
              </thead>
              <tbody>
                {attentionTableRows.length ? attentionTableRows.map(row => (
                  <tr key={`${row.taluka}-${row.village}`} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 pr-4 font-semibold text-gray-800">{row.taluka}</td>
                    <td className="py-3 pr-4 text-gray-700">{row.village}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(row.beneficiaries)}</td>
                    <td className="py-3 pr-4 text-right text-rose-600 font-semibold">{formatCurrency(row.pending, 'auto')}</td>
                    <td className="py-3 pr-4 text-right">
                      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {row.dominantStage}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-gray-500 max-w-xs">
                      {row.statusSamples || '—'}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-sm text-gray-500">
                      No villages require attention under the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        {loading && (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500" />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
