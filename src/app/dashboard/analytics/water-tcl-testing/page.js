'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  Droplet,
  AlertTriangle,
  ShieldCheck,
  Activity,
  BellRing,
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
  parseMahinaField,
  prepareWaterTclAnalytics
} from '@/lib/dataProcessing';
import {
  exportToCSV,
  exportMultipleToExcel,
  exportDashboardToPDF,
  prepareWaterQualityExport
} from '@/lib/exportUtils';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const stageColorMap = {
  Compliant: '#22c55e',
  Caution: '#facc15',
  Watch: '#f97316',
  Critical: '#ef4444'
};

export default function WaterTCLTestingDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedTaluka, setSelectedTaluka] = useState('all');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/water-quality-tcl?limit=5000');
      const result = await response.json();

      if (result?.success && Array.isArray(result.data)) {
        setData(result.data);
      } else if (Array.isArray(result)) {
        setData(result);
      } else {
        throw new Error('Unexpected API response for water TCL data');
      }

      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching TCL data:', err);
      setError(err.message || 'Failed to load water TCL data');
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
    if (!data.length) return [];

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
  }, [data, selectedTaluka, selectedYear]);

  const analytics = useMemo(
    () => prepareWaterTclAnalytics(filteredData),
    [filteredData]
  );

  const focusTaluka = useMemo(() => {
    if (selectedTaluka !== 'all') {
      return analytics.talukaSummary.find(item => item.taluka === selectedTaluka) || null;
    }
    return analytics.worstTaluka;
  }, [analytics.talukaSummary, analytics.worstTaluka, selectedTaluka]);

  const stageDonutSeries = useMemo(
    () => analytics.stageSummary.map(item => item.samples),
    [analytics.stageSummary]
  );

  const stageDonutOptions = useMemo(() => ({
    chart: { type: 'donut', height: 320 },
    labels: analytics.stageSummary.map(item => item.stage),
    colors: analytics.stageSummary.map(item => stageColorMap[item.stage] || '#94a3b8'),
    dataLabels: {
      enabled: true,
      formatter: val => `${Number(val).toFixed(1)}%`,
      style: { fontSize: '11px' }
    },
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    tooltip: {
      y: {
        formatter: (val, { seriesIndex }) => {
          const samples = analytics.stageSummary[seriesIndex]?.samples || 0;
          return `${formatNumber(samples)} samples`;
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
              formatter: value => formatNumber(Number(value))
            },
            total: {
              show: true,
              label: 'Total Samples',
              formatter: () => formatNumber(analytics.kpis.totalSamples)
            }
          }
        }
      }
    }
  }), [analytics.stageSummary, analytics.kpis.totalSamples]);

  const monthlyCombinedSeries = useMemo(() => {
    const combined = analytics.monthlySeries.map(series => ({ ...series }));
    if (analytics.complianceTrendSeries.length) {
      combined.push({ ...analytics.complianceTrendSeries[0], type: 'line' });
    }
    return combined;
  }, [analytics.monthlySeries, analytics.complianceTrendSeries]);

  const monthlyOptions = useMemo(() => {
    const hasComplianceLine = analytics.complianceTrendSeries.length > 0;
    const complianceIndex = hasComplianceLine ? monthlyCombinedSeries.length - 1 : -1;

    return {
      chart: {
        type: 'line',
        stacked: false,
        height: 380,
        toolbar: { show: false }
      },
      stroke: {
        width: hasComplianceLine ? [0, 0, 3] : [0, 0],
        curve: 'smooth'
      },
      plotOptions: {
        bar: {
          columnWidth: '45%',
          borderRadius: 8
        }
      },
      dataLabels: {
        enabled: hasComplianceLine,
        enabledOnSeries: hasComplianceLine ? [complianceIndex] : [],
        formatter: val => `${Number(val).toFixed(1)}%`,
        style: { fontSize: '11px' }
      },
      colors: hasComplianceLine ? ['#0ea5e9', '#f97316', '#22c55e'] : ['#0ea5e9', '#f97316'],
      xaxis: {
        categories: analytics.monthlyCategories,
        labels: { style: { fontSize: '11px' } }
      },
      yaxis: [
        {
          title: { text: 'Sample Count' },
          labels: {
            formatter: val => formatNumber(Math.round(val || 0))
          }
        },
        {
          opposite: true,
          min: 0,
          max: 100,
          title: { text: 'Compliance Rate (%)' },
          labels: {
            formatter: val => `${Number(val).toFixed(0)}%`
          }
        }
      ],
      tooltip: {
        shared: true,
        intersect: false,
        y: {
          formatter: (val, { seriesIndex }) => {
            if (hasComplianceLine && seriesIndex === complianceIndex) {
              return `${Number(val).toFixed(2)}%`;
            }
            return `${formatNumber(val)} samples`;
          }
        }
      },
      legend: { position: 'top' }
    };
  }, [analytics.monthlyCategories, analytics.complianceTrendSeries, monthlyCombinedSeries]);

  const talukaBarOptions = useMemo(() => ({
    chart: {
      type: 'bar',
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 8,
        borderRadiusApplication: 'end'
      }
    },
    dataLabels: {
      enabled: true,
      formatter: val => `${Number(val).toFixed(1)}%`,
      style: {
        fontSize: '11px',
        fontWeight: 600,
        colors: ['#1f2937']
      }
    },
    colors: ['#f97316'],
    xaxis: {
      categories: analytics.talukaBarCategories,
      labels: { style: { fontSize: '11px' } }
    },
    yaxis: {
      labels: { style: { fontSize: '11px', fontWeight: 600 } }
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
            { from: 3, to: 7, name: 'Watch', color: '#fde68a' },
            { from: 7, to: 100, name: 'Critical', color: '#fca5a5' }
          ]
        }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: val => `${Number(val).toFixed(1)}%`,
      style: { fontSize: '10px', colors: ['#1f2937'] }
    },
    xaxis: {
      type: 'category',
      labels: { style: { fontSize: '11px' } }
    },
    yaxis: {
      labels: { style: { fontSize: '11px' } }
    },
    legend: {
      position: 'top',
      horizontalAlign: 'left'
    }
  }), []);

  const radialOptions = useMemo(() => {
    const compliance = focusTaluka?.complianceRate ?? analytics.kpis.complianceRate;
    const baseColor = compliance >= 95 ? '#22c55e' : compliance >= 85 ? '#facc15' : '#ef4444';
    const gradientTo = compliance >= 95 ? ['#16a34a'] : compliance >= 85 ? ['#f59e0b'] : ['#f97316'];

    return {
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
              formatter: val => `${Number(val).toFixed(1)}%`,
              fontSize: '28px',
              fontWeight: 700,
              color: '#111827'
            },
            total: {
              show: true,
              label: 'Target',
              formatter: () => '≥ 95%'
            }
          }
        }
      },
      fill: {
        type: 'gradient',
        gradient: {
          shade: 'light',
          type: 'horizontal',
          shadeIntensity: 0.45,
          gradientToColors: gradientTo,
          inverseColors: false,
          opacityFrom: 1,
          opacityTo: 0.6,
          stops: [0, 100]
        }
      },
      colors: [baseColor],
      stroke: {
        lineCap: 'round'
      }
    };
  }, [analytics.kpis.complianceRate, focusTaluka?.complianceRate]);

  const radialSeries = useMemo(
    () => [Number((focusTaluka?.complianceRate ?? analytics.kpis.complianceRate).toFixed(2))],
    [analytics.kpis.complianceRate, focusTaluka?.complianceRate]
  );

  const talukaSummaryRows = useMemo(() => (
    analytics.talukaSummary.map(item => ({
      Taluka: item.taluka,
      'Samples Tested': item.tested,
      'Below Threshold': item.belowThreshold,
      'Compliance %': item.complianceRate,
      'Failure %': item.failureRate,
      Alerts: item.alerts,
      Stage: item.stage
    }))
  ), [analytics.talukaSummary]);

  const monthlySummaryRows = useMemo(() => (
    analytics.monthlyCategories.map((label, index) => ({
      Month: label,
      'Adequate Samples': analytics.monthlySeries[0]?.data[index] ?? 0,
      'Below Threshold Samples': analytics.monthlySeries[1]?.data[index] ?? 0,
      'Compliance Rate %': analytics.complianceTrendSeries[0]?.data[index] ?? 0
    }))
  ), [analytics.monthlyCategories, analytics.monthlySeries, analytics.complianceTrendSeries]);

  const detailRows = useMemo(() => (
    filteredData.map((item, index) => {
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
      let derivedMonth = monthMeta;
      if ((monthMeta.monthIndex === -1 || monthMeta.sortKey === '0000-00') && item?.sampleDate) {
        const sampleDate = new Date(item.sampleDate);
        if (!Number.isNaN(sampleDate.getTime())) {
          const monthName = sampleDate.toLocaleString('en-US', { month: 'long' });
          const yearStr = sampleDate.getFullYear().toString();
          const monthIndex = sampleDate.getMonth();
          const paddedMonth = String(monthIndex + 1).padStart(2, '0');
          derivedMonth = {
            month: monthName,
            year: yearStr,
            monthIndex,
            shortLabel: `${monthName.slice(0, 3)} '${yearStr.slice(-2)}`,
            displayLabel: `${monthName} ${yearStr}`,
            sortKey: `${yearStr}-${paddedMonth}`
          };
        }
      }
      const samples = parseInt(
        item?.['ekun prapt TCL namune'] ??
        item?.totalTclSamples ??
        item?.totalSamples ??
        item?.samplesTested ??
        0,
        10
      ) || 0;
      const below = parseInt(
        item?.['mlorin matr 20 % peksa kami alele TCL namune'] ??
        item?.belowThresholdSamples ??
        item?.failedSamples ??
        0,
        10
      ) || 0;
      const isSampleRecord = samples === 0 && below === 0 && (item?.testResult || item?.sampleDate);
      const effectiveSamples = isSampleRecord ? 1 : samples;
      const failed = (item?.testResult || '').toString().toLowerCase() === 'failed';
      const chlorineLow = typeof item?.chloride === 'number' && item.chloride < 0.2;
      const effectiveBelow = isSampleRecord ? (failed || chlorineLow ? 1 : 0) : below;
      let failureRate = Number(item?.['Ayogya takkevari']);
      if (!Number.isFinite(failureRate)) {
        failureRate = effectiveSamples > 0 ? (effectiveBelow / effectiveSamples) * 100 : 0;
      }
      failureRate = Number(failureRate.toFixed(2));
      const complianceRate = Number((100 - failureRate).toFixed(2));
      const alertText = (
        item?.['Alert Sent'] ??
        item?.alertSent ??
        item?.remarks ??
        item?.testResult ??
        ''
      ).toString().trim() || '—';

      return {
        id: item._id || item.id || `${taluka}-${index}`,
        taluka,
        month: derivedMonth.displayLabel,
        samples: effectiveSamples,
        below: effectiveBelow,
        failureRate,
        complianceRate,
        alert: alertText
      };
    })
  ), [filteredData]);

  const alertsTableRows = analytics.alertsList;

  const chartReady = typeof window !== 'undefined' && !loading;

  const handleExportCSV = useCallback(() => {
    if (!filteredData.length) return;
    const exportRows = prepareWaterQualityExport(filteredData, 'tcl');
    exportToCSV(exportRows, 'water-tcl-dashboard.csv');
  }, [filteredData]);

  const handleExportExcel = useCallback(() => {
    if (
      !filteredData.length &&
      !analytics.talukaSummary.length &&
      !analytics.monthlyCategories.length
    ) {
      return;
    }

    const rawSheet = prepareWaterQualityExport(filteredData, 'tcl');
    const stageSheet = analytics.stageSummary.map(item => ({
      Stage: item.stage,
      Samples: item.samples,
      Percent: item.percent
    }));
    const talukaSheet = analytics.talukaSummary.map(item => ({
      Taluka: item.taluka,
      'Samples Tested': item.tested,
      'Below Threshold': item.belowThreshold,
      'Compliance %': item.complianceRate,
      'Failure %': item.failureRate,
      Alerts: item.alerts,
      Stage: item.stage
    }));
    const monthlySheet = analytics.monthlyCategories.map((label, index) => ({
      Month: label,
      'Adequate Samples': analytics.monthlySeries[0]?.data[index] ?? 0,
      'Below Threshold Samples': analytics.monthlySeries[1]?.data[index] ?? 0,
      'Compliance Rate %': analytics.complianceTrendSeries[0]?.data[index] ?? 0
    }));
    const alertsSheet = analytics.alertsList.map(item => ({
      Taluka: item.taluka,
      Month: item.month,
      Tested: item.tested,
      'Below Threshold': item.belowThreshold,
      'Failure %': item.failureRate,
      'Compliance %': item.complianceRate
    }));

    exportMultipleToExcel({
      'Raw Records': rawSheet,
      'Stage Mix': stageSheet,
      'Taluka Summary': talukaSheet,
      'Monthly Summary': monthlySheet,
      'Alert Hotspots': alertsSheet
    }, 'water-tcl-dashboard.xlsx');
  }, [
    analytics.alertsList,
    analytics.complianceTrendSeries,
    analytics.monthlyCategories,
    analytics.monthlySeries,
    analytics.stageSummary,
    analytics.talukaSummary,
    filteredData
  ]);

  const handleExportPDF = useCallback(() => {
    const kpiData = [
      { label: 'Total Samples', value: formatNumber(analytics.kpis.totalSamples) },
      { label: 'Below Threshold Samples', value: formatNumber(analytics.kpis.totalBelowThreshold) },
      { label: 'Compliance Rate', value: formatPercentage(analytics.kpis.complianceRate, 1) },
      { label: 'Failure Rate', value: formatPercentage(analytics.kpis.failureRate, 1) },
      { label: 'Alerts Logged', value: formatNumber(analytics.kpis.alertCount) }
    ];

    const pdfRows = analytics.talukaSummary.slice(0, 12).map(item => ({
      Taluka: item.taluka,
      'Samples Tested': formatNumber(item.tested),
      'Below Threshold': formatNumber(item.belowThreshold),
      'Compliance %': formatPercentage(item.complianceRate, 1),
      'Failure %': formatPercentage(item.failureRate, 1)
    }));

    exportDashboardToPDF(
      'Water & Sanitation - TCL Residual Chlorine Monitoring',
      kpiData,
      pdfRows,
      'water-tcl-dashboard.pdf'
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
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Water & Sanitation • Residual Chlorine (TCL)
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {lastUpdated ? `Last refreshed: ${lastUpdated.toLocaleString('en-IN')}` : 'Live sample analytics'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedYear}
              onChange={event => setSelectedYear(event.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Years</option>
              {yearOptions.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>

            <select
              value={selectedTaluka}
              onChange={event => setSelectedTaluka(event.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Talukas</option>
              {talukaOptions.map(taluka => (
                <option key={taluka} value={taluka}>{taluka}</option>
              ))}
            </select>

            <button
              onClick={() => {
                setSelectedYear('all');
                setSelectedTaluka('all');
              }}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
            >
              Reset
            </button>

            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 flex items-center gap-2 disabled:opacity-60"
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

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-5">
          {[{
            label: 'Total Samples Processed',
            value: formatNumber(analytics.kpis.totalSamples),
            icon: Droplet,
            tone: 'from-blue-500 to-blue-600'
          }, {
            label: 'Below Threshold Samples',
            value: formatNumber(analytics.kpis.totalBelowThreshold),
            icon: AlertTriangle,
            tone: 'from-rose-500 to-rose-600'
          }, {
            label: 'Compliance Rate',
            value: formatPercentage(analytics.kpis.complianceRate, 1),
            icon: ShieldCheck,
            tone: 'from-emerald-500 to-emerald-600'
          }, {
            label: 'Failure Rate',
            value: formatPercentage(analytics.kpis.failureRate, 1),
            icon: Activity,
            tone: 'from-amber-500 to-amber-600'
          }, {
            label: 'Alerts Logged',
            value: formatNumber(analytics.kpis.alertCount),
            icon: BellRing,
            tone: 'from-purple-500 to-purple-600'
          }].map((card, index) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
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

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6 xl:col-span-2"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Monthly Residual Chlorine Compliance</h2>
              <span className="text-xs text-gray-400">Adequate vs below threshold</span>
            </div>
            {chartReady && monthlyCombinedSeries.length ? (
              <Chart options={monthlyOptions} series={monthlyCombinedSeries} type="line" height={380} />
            ) : (
              <p className="text-sm text-gray-500">Monthly analytics will appear when data is available.</p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Compliance Spotlight</h2>
              <Target className="w-5 h-5 text-purple-400" />
            </div>
            {chartReady && radialSeries.length ? (
              <Chart options={radialOptions} series={radialSeries} type="radialBar" height={320} />
            ) : (
              <p className="text-sm text-gray-500">Awaiting data to compute compliance spotlight.</p>
            )}
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">{focusTaluka ? focusTaluka.taluka : 'All Talukas'}</p>
              <p className="text-xs text-gray-400 mt-1">Compared against 95% residual chlorine compliance target</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {analytics.stageSummary.map(item => (
                <div key={item.stage} className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2">
                  <span className="text-sm font-semibold text-gray-700">{item.stage}</span>
                  <span className="text-sm text-gray-500">{formatPercentage(item.percent, 1)}</span>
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
            <h2 className="text-xl font-semibold text-gray-900">Stage Distribution of Samples</h2>
            <span className="text-xs text-gray-400">Based on failure-rate thresholds</span>
          </div>
          {chartReady && stageDonutSeries.length ? (
            <Chart options={stageDonutOptions} series={stageDonutSeries} type="donut" height={320} />
          ) : (
            <p className="text-sm text-gray-500">Stage distribution will show once samples are processed.</p>
          )}
        </motion.div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Top Talukas by Non-compliance</h2>
              <span className="text-xs text-gray-400">Failure rate leaders</span>
            </div>
            {chartReady && analytics.talukaBarSeries.length ? (
              <Chart options={talukaBarOptions} series={analytics.talukaBarSeries} type="bar" height={380} />
            ) : (
              <p className="text-sm text-gray-500">Taluka comparison will appear after data refresh.</p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Taluka vs Month Compliance Heatmap</h2>
              <span className="text-xs text-gray-400">Top hotspots</span>
            </div>
            {chartReady && analytics.heatmapSeries.length ? (
              <Chart options={heatmapOptions} series={analytics.heatmapSeries} type="heatmap" height={380} />
            ) : (
              <p className="text-sm text-gray-500">Heatmap requires at least two months of data.</p>
            )}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Alert Hotspots</h2>
            <span className="text-xs text-gray-400">Highest failure combinations</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-3 pr-4">Taluka</th>
                  <th className="py-3 pr-4">Month</th>
                  <th className="py-3 pr-4 text-right">Samples</th>
                  <th className="py-3 pr-4 text-right">Below Threshold</th>
                  <th className="py-3 pr-4 text-right">Failure %</th>
                  <th className="py-3 pr-4 text-right">Compliance %</th>
                </tr>
              </thead>
              <tbody>
                {alertsTableRows.length ? alertsTableRows.map(row => (
                  <tr key={`${row.taluka}-${row.month}`} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 pr-4 font-semibold text-gray-800">{row.taluka}</td>
                    <td className="py-3 pr-4 text-gray-600">{row.month}</td>
                    <td className="py-3 pr-4 text-right text-gray-700">{formatNumber(row.tested)}</td>
                    <td className="py-3 pr-4 text-right text-rose-600">{formatNumber(row.belowThreshold)}</td>
                    <td className="py-3 pr-4 text-right">
                      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                        {formatPercentage(row.failureRate, 1)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right text-emerald-600">{formatPercentage(row.complianceRate, 1)}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-sm text-gray-500">
                      No alert-worthy combinations detected under the current filters.
                    </td>
                  </tr>
                )}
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
            <h2 className="text-xl font-semibold text-gray-900">Taluka Compliance Registry</h2>
            <span className="text-xs text-gray-400">Sorted by failure rate</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-3 pr-4">Taluka</th>
                  <th className="py-3 pr-4 text-right">Samples Tested</th>
                  <th className="py-3 pr-4 text-right">Below Threshold</th>
                  <th className="py-3 pr-4 text-right">Compliance %</th>
                  <th className="py-3 pr-4 text-right">Failure %</th>
                  <th className="py-3 pr-4 text-right">Alerts</th>
                  <th className="py-3 pr-4 text-right">Stage</th>
                </tr>
              </thead>
              <tbody>
                {analytics.talukaSummary.map(item => (
                  <tr key={item.taluka} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 pr-4 font-semibold text-gray-800">{item.taluka}</td>
                    <td className="py-3 pr-4 text-right text-gray-700">{formatNumber(item.tested)}</td>
                    <td className="py-3 pr-4 text-right text-rose-600">{formatNumber(item.belowThreshold)}</td>
                    <td className="py-3 pr-4 text-right text-emerald-600">{formatPercentage(item.complianceRate, 1)}</td>
                    <td className="py-3 pr-4 text-right">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        item.failureRate >= 15 ? 'bg-rose-100 text-rose-700' : item.failureRate >= 8 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {formatPercentage(item.failureRate, 1)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right text-gray-600">{formatNumber(item.alerts)}</td>
                    <td className="py-3 pr-4 text-right text-gray-500">{item.stage}</td>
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
            <h2 className="text-xl font-semibold text-gray-900">Sample Register (Filtered)</h2>
            <span className="text-xs text-gray-400">First 120 rows</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-3 pr-4">Taluka</th>
                  <th className="py-3 pr-4">Month</th>
                  <th className="py-3 pr-4 text-right">Samples</th>
                  <th className="py-3 pr-4 text-right">Below Threshold</th>
                  <th className="py-3 pr-4 text-right">Failure %</th>
                  <th className="py-3 pr-4 text-right">Compliance %</th>
                  <th className="py-3 pr-4 text-right">Alert</th>
                </tr>
              </thead>
              <tbody>
                {detailRows.slice(0, 120).map(row => (
                  <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 pr-4 text-gray-700">{row.taluka}</td>
                    <td className="py-3 pr-4 text-gray-600">{row.month}</td>
                    <td className="py-3 pr-4 text-right text-gray-700">{formatNumber(row.samples)}</td>
                    <td className="py-3 pr-4 text-right text-rose-600">{formatNumber(row.below)}</td>
                    <td className="py-3 pr-4 text-right">{formatPercentage(row.failureRate, 1)}</td>
                    <td className="py-3 pr-4 text-right text-emerald-600">{formatPercentage(row.complianceRate, 1)}</td>
                    <td className="py-3 pr-4 text-right text-gray-500">{row.alert}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {loading && (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
