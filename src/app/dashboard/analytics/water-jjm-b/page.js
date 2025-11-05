'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Filter, TrendingUp, MapPin, Layers, RefreshCw } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { formatCurrency, formatNumber } from '@/lib/dataProcessing';
import { getBilingualTaluka, formatAxisLabel } from '@/lib/localization';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function WaterJJMBDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedSchemeType, setSelectedSchemeType] = useState('ALL');
  const [selectedSanctionYear, setSelectedSanctionYear] = useState('ALL');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/water-quality-jjm');
      const result = await response.json();

      if (result.success && result.data) {
        setData(result.data);
        setLastUpdated(new Date());
      } else {
        throw new Error(result.error || 'Failed to load JJM analytics');
      }
    } catch (err) {
      console.error('Error fetching JJM dashboard B data:', err);
      setError(err.message || 'Unexpected error');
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

  const sanctionYears = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.sanctionYear || 'Unspecified'))).sort();
  }, [data]);

  const schemeTypes = useMemo(() => {
    return Array.from(new Set(data.map((item) => item.typeOfScheme || 'Unspecified'))).sort();
  }, [data]);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchesScheme = selectedSchemeType === 'ALL' || item.typeOfScheme === selectedSchemeType;
      const matchesYear = selectedSanctionYear === 'ALL' || item.sanctionYear === selectedSanctionYear;
      return matchesScheme && matchesYear;
    });
  }, [data, selectedSchemeType, selectedSanctionYear]);

  const kpis = useMemo(() => {
    if (!filteredData.length) {
      return {
        totalSchemes: 0,
        avgProgress: 0,
        totalVillages: 0,
        capexPerConnection: 0
      };
    }

    const totals = filteredData.reduce(
      (acc, item) => {
        const progress = typeof item.physicalProgress === 'number' ? item.physicalProgress : 0;
        const connections = parseInt(item.houseConnectionsProvided || 0, 10) || 0;
        const expenditure = parseFloat(item.totalExpenditure || 0) || 0;
        const villages = parseInt(item.noOfVillagesCovered || 0, 10) || 0;

        acc.progress += progress;
        acc.connections += connections;
        acc.expenditure += expenditure;
        acc.villages += villages;
        return acc;
      },
      { progress: 0, connections: 0, expenditure: 0, villages: 0 }
    );

    return {
      totalSchemes: filteredData.length,
      avgProgress: totals.progress / filteredData.length,
      totalVillages: totals.villages,
      capexPerConnection: totals.connections ? totals.expenditure / totals.connections : 0
    };
  }, [filteredData]);

  const sanctionYearSeriesData = useMemo(() => {
    if (!filteredData.length) {
      return [];
    }

    const map = new Map();
    filteredData.forEach((item) => {
      const year = item.sanctionYear || 'Unspecified';
      if (!map.has(year)) {
        map.set(year, {
          year,
          estimated: 0,
          expenditure: 0,
          progressSum: 0,
          count: 0
        });
      }
      const entry = map.get(year);
      entry.estimated += parseFloat(item.totalEstCost || 0) || 0;
      entry.expenditure += parseFloat(item.totalExpenditure || 0) || 0;
      entry.progressSum += typeof item.physicalProgress === 'number' ? item.physicalProgress : 0;
      entry.count += 1;
    });

    return Array.from(map.values())
      .map((entry) => ({
        ...entry,
        avgProgress: entry.count ? entry.progressSum / entry.count : 0
      }))
      .sort((a, b) => a.year.localeCompare(b.year));
  }, [filteredData]);

  const talukaProgressData = useMemo(() => {
    if (!filteredData.length) {
      return [];
    }

    const map = new Map();
    filteredData.forEach((item) => {
      const taluka = item.block || 'Unknown';
      if (!map.has(taluka)) {
        map.set(taluka, {
          taluka,
          progressSum: 0,
          schemeCount: 0,
          expenditure: 0
        });
      }
      const entry = map.get(taluka);
      entry.progressSum += typeof item.physicalProgress === 'number' ? item.physicalProgress : 0;
      entry.expenditure += parseFloat(item.totalExpenditure || 0) || 0;
      entry.schemeCount += 1;
    });

    return Array.from(map.values())
      .map((entry) => ({
        ...entry,
        avgProgress: entry.schemeCount ? entry.progressSum / entry.schemeCount : 0
      }))
      .sort((a, b) => b.avgProgress - a.avgProgress)
      .slice(0, 10);
  }, [filteredData]);

  const schoolCoverageData = useMemo(() => {
    if (!filteredData.length) {
      return { labels: [], values: [] };
    }

    const counts = { Yes: 0, No: 0 };
    filteredData.forEach((item) => {
      const key = item.exclusivelyForSchools === 'Yes' ? 'Yes' : 'No';
      counts[key] += 1;
    });

    return {
      labels: ['School Focus', 'General Schemes'],
      values: [counts.Yes, counts.No]
    };
  }, [filteredData]);

  const bulkSchemeData = useMemo(() => {
    if (!filteredData.length) {
      return { labels: [], values: [] };
    }

    const counts = { Bulk: 0, Standard: 0 };
    filteredData.forEach((item) => {
      const key = item.isMVSBulkScheme === 'Yes' ? 'Bulk Distribution' : 'Standard Rollout';
      counts[key === 'Bulk Distribution' ? 'Bulk' : 'Standard'] += 1;
    });

    return {
      labels: ['Bulk Distribution', 'Standard Rollout'],
      values: [counts.Bulk, counts.Standard]
    };
  }, [filteredData]);

  const bubbleSeries = useMemo(() => {
    if (!filteredData.length) {
      return [];
    }

    const groups = new Map();
    filteredData.forEach((item) => {
      const type = item.typeOfScheme || 'Unspecified';
      if (!groups.has(type)) {
        groups.set(type, []);
      }
      const expenditure = parseFloat(item.totalExpenditure || 0) || 0;
      const connections = parseInt(item.houseConnectionsProvided || 0, 10) || 0;
      const progress = typeof item.physicalProgress === 'number' ? item.physicalProgress : 0;
      const bubbleSize = Math.max(Math.round(expenditure / 1000000), 1);

      groups.get(type).push({
        x: connections,
        y: progress,
        z: bubbleSize,
        schemeName: item.schemeName,
        taluka: item.block || 'Unknown',
        expenditure
      });
    });

    return Array.from(groups.entries()).map(([type, values]) => ({
      name: type,
      data: values
    }));
  }, [filteredData]);

  const sanctionYearOptions = {
    chart: {
      type: 'bar',
      height: 380,
      stacked: false,
      toolbar: { show: true }
    },
    plotOptions: {
      bar: {
        columnWidth: '50%',
        borderRadius: 6
      }
    },
    colors: ['#3b82f6', '#10b981', '#f59e0b'],
    dataLabels: {
      enabled: true,
      formatter: (val) => formatCurrency(val, 'auto'),
      style: { fontSize: '10px' }
    },
    xaxis: {
      categories: sanctionYearSeriesData.map((item) => item.year),
      labels: { style: { fontSize: '11px' } }
    },
    yaxis: [
      {
        title: { text: 'Amount (₹)' },
        labels: {
          formatter: (val) => formatCurrency(val, 'crores')
        }
      },
      {
        opposite: true,
        seriesName: 'Average Progress',
        max: 100,
        labels: {
          formatter: (val) => `${val.toFixed(0)}%`
        }
      }
    ],
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (val, { seriesIndex }) => {
          if (seriesIndex === 2) {
            return `${val.toFixed(1)}% average progress`;
          }
          return formatCurrency(val, 'auto');
        }
      }
    },
    legend: { position: 'top' }
  };

  const sanctionYearSeries = [
    {
      name: 'Estimated Cost',
      type: 'column',
      data: sanctionYearSeriesData.map((item) => item.estimated)
    },
    {
      name: 'Actual Expenditure',
      type: 'column',
      data: sanctionYearSeriesData.map((item) => item.expenditure)
    },
    {
      name: 'Average Progress',
      type: 'line',
      data: sanctionYearSeriesData.map((item) => parseFloat(item.avgProgress.toFixed(2)))
    }
  ];

  const talukaProgressOptions = {
    chart: {
      type: 'bar',
      height: 400,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 6,
        barHeight: '60%'
      }
    },
    colors: ['#6366f1'],
    dataLabels: {
      enabled: true,
      formatter: (val, opts) => {
        const expenditure = talukaProgressData[opts.dataPointIndex]?.expenditure || 0;
        return `${val.toFixed(1)}% • ${formatCurrency(expenditure, 'crores')}`;
      },
      offsetX: 10,
      style: { fontSize: '11px' }
    },
    xaxis: {
      title: { text: 'Average Physical Progress (%)' },
      max: 100,
      labels: {
        formatter: (val) => `${val.toFixed(0)}%`
      }
    },
    yaxis: {
      labels: {
        formatter: (label) => label,
        style: { fontSize: '11px' }
      }
    }
  };

  const talukaProgressSeries = [
    {
      name: 'Progress',
      data: talukaProgressData.map((item) => parseFloat(item.avgProgress.toFixed(2)))
    }
  ];

  const talukaCategories = talukaProgressData.map((item) => {
    const { english, marathi } = getBilingualTaluka(item.taluka);
    return formatAxisLabel(english, marathi);
  });
  talukaProgressOptions.yaxis.labels.formatter = (_, index) => talukaCategories[index];

  const donutBaseOptions = {
    chart: {
      type: 'donut',
      height: 300
    },
    legend: {
      position: 'bottom',
      fontSize: '12px'
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => `${val.toFixed(1)}%`
    },
    tooltip: {
      y: {
        formatter: (val) => `${formatNumber(val)} schemes`
      }
    }
  };

  const schoolCoverageOptions = {
    ...donutBaseOptions,
    labels: schoolCoverageData.labels,
    colors: ['#22c55e', '#9ca3af']
  };

  const bulkSchemeOptions = {
    ...donutBaseOptions,
    labels: bulkSchemeData.labels,
    colors: ['#f97316', '#3b82f6']
  };

  const bubbleOptions = {
    chart: {
      type: 'bubble',
      height: 420,
      toolbar: { show: true }
    },
    dataLabels: { enabled: false },
    colors: ['#ec4899', '#14b8a6', '#8b5cf6', '#f59e0b'],
    xaxis: {
      title: { text: 'House Connections Provided' },
      labels: {
        formatter: (val) => formatNumber(val)
      }
    },
    yaxis: {
      title: { text: 'Physical Progress (%)' },
      max: 100,
      labels: {
        formatter: (val) => `${val.toFixed(0)}%`
      }
    },
    tooltip: {
      shared: false,
      followCursor: true,
      custom: ({ seriesIndex, dataPointIndex, w }) => {
        const point = w.config.series[seriesIndex].data[dataPointIndex];
        if (!point) return null;
        return `
          <div class="p-3">
            <div class="font-semibold text-sm">${point.schemeName}</div>
            <div class="text-xs text-gray-500">${point.taluka}</div>
            <div class="text-xs mt-2">Connections: ${formatNumber(point.x)}</div>
            <div class="text-xs">Progress: ${point.y.toFixed(1)}%</div>
            <div class="text-xs">Expenditure: ${formatCurrency(point.expenditure, 'auto')}</div>
          </div>
        `;
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent">
              JJM Deep-Dive: Scheme Performance Diagnostics
            </h1>
            {lastUpdated && (
              <p className="text-sm text-gray-500 mt-1">Last refreshed {lastUpdated.toLocaleString('en-IN')}</p>
            )}
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="px-4 py-2 bg-sky-500 text-white rounded-lg hover:bg-sky-600 flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </motion.div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl">{error}</div>
        )}

        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-center gap-3 text-gray-700">
              <Filter className="w-5 h-5 text-sky-600" />
              <span className="font-medium">Filter analytics to compare cohorts</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="flex flex-col text-sm text-gray-600">
                Scheme type
                <select
                  value={selectedSchemeType}
                  onChange={(event) => setSelectedSchemeType(event.target.value)}
                  className="mt-1 rounded-lg border-gray-300 focus:border-sky-500 focus:ring-sky-500"
                >
                  <option value="ALL">All types</option>
                  {schemeTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col text-sm text-gray-600">
                Sanction year
                <select
                  value={selectedSanctionYear}
                  onChange={(event) => setSelectedSanctionYear(event.target.value)}
                  className="mt-1 rounded-lg border-gray-300 focus:border-sky-500 focus:ring-sky-500"
                >
                  <option value="ALL">All years</option>
                  {sanctionYears.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => {
                  setSelectedSchemeType('ALL');
                  setSelectedSanctionYear('ALL');
                }}
                className="mt-6 px-4 py-2 text-sm font-medium text-sky-600 border border-sky-200 rounded-lg hover:bg-sky-50"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[{
            label: 'Schemes in Scope',
            value: formatNumber(kpis.totalSchemes),
            icon: Layers,
            color: 'from-sky-500 to-sky-600'
          }, {
            label: 'Average Progress',
            value: `${kpis.avgProgress.toFixed(1)}%`,
            icon: TrendingUp,
            color: 'from-emerald-500 to-emerald-600'
          }, {
            label: 'Villages Covered',
            value: formatNumber(kpis.totalVillages),
            icon: MapPin,
            color: 'from-purple-500 to-purple-600'
          }, {
            label: 'CAPEX / Connection',
            value: formatCurrency(kpis.capexPerConnection, 'auto'),
            icon: TrendingUp,
            color: 'from-amber-500 to-amber-600'
          }].map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="bg-white rounded-2xl p-6 shadow-lg"
            >
              <div className={`w-12 h-12 bg-gradient-to-br ${item.color} rounded-xl flex items-center justify-center mb-4`}>
                <item.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">{item.value}</h3>
              <p className="text-gray-600 text-sm">{item.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Sanction Cohorts vs Actual Expenditure</h2>
              <span className="text-xs bg-sky-50 text-sky-600 px-2 py-1 rounded-full">Year-on-year trend</span>
            </div>
            {sanctionYearSeriesData.length ? (
              <Chart options={sanctionYearOptions} series={sanctionYearSeries} type="line" height={380} />
            ) : (
              <p className="text-sm text-gray-500">Select a broader filter to view sanction trends.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Top Talukas by Physical Progress</h2>
              <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded-full">Weighted average</span>
            </div>
            {talukaProgressData.length ? (
              <Chart options={talukaProgressOptions} series={talukaProgressSeries} type="bar" height={400} />
            ) : (
              <p className="text-sm text-gray-500">Taluka rankings will display once matching schemes are found.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Schemes Exclusively Serving Schools</h2>
              <span className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded-full">Focus split</span>
            </div>
            {schoolCoverageData.values.length ? (
              <Chart options={schoolCoverageOptions} series={schoolCoverageData.values} type="donut" height={300} />
            ) : (
              <p className="text-sm text-gray-500">School coverage mix appears when schemes match the filters.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Bulk Distribution Footprint</h2>
              <span className="text-xs bg-amber-50 text-amber-600 px-2 py-1 rounded-full">MVSB readiness</span>
            </div>
            {bulkSchemeData.values.length ? (
              <Chart options={bulkSchemeOptions} series={bulkSchemeData.values} type="donut" height={300} />
            ) : (
              <p className="text-sm text-gray-500">Bulk vs standard split will render for matched records.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg xl:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Scheme Performance Matrix</h2>
              <span className="text-xs bg-rose-50 text-rose-600 px-2 py-1 rounded-full">Connections vs progress vs CAPEX</span>
            </div>
            {bubbleSeries.length ? (
              <Chart options={bubbleOptions} series={bubbleSeries} type="bubble" height={420} />
            ) : (
              <p className="text-sm text-gray-500">No schemes available under the current filters.</p>
            )}
          </div>
        </div>

        {loading && (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-sky-500"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
