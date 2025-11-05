'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { TrendingUp, Beaker, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import * as d3 from 'd3';
import DataTable from '@/components/tables/DataTable';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

function StatCard({ title, value, icon: Icon, color = 'blue' }) {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    red: 'from-red-500 to-red-600',
    cyan: 'from-cyan-500 to-cyan-600',
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
          </div>
          <div className={`p-4 rounded-xl bg-gradient-to-br ${colors[color]}`}>
            <Icon className="w-8 h-8 text-white" />
          </div>
        </div>
      </div>
      <div className={`h-1 bg-gradient-to-r ${colors[color]}`}></div>
    </motion.div>
  );
}

export default function WaterTCLPage() {
  const { data: session } = useSession();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const chartRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, [page, limit, search, filters]);

  useEffect(() => {
    if (stats) createCharts();
  }, [stats]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
        ...filters,
      });
      const response = await fetch(`/api/water-quality-tcl?${params}`);
      const result = await response.json();
      if (result.success) {
        setData(result.data);
        setPagination(result.pagination);
        setStats(result.stats);
      } else {
        toast.error('Failed to fetch data');
      }
    } catch (error) {
      toast.error('Error fetching data');
    } finally {
      setLoading(false);
    }
  };

  const createCharts = () => {
    if (chartRef.current) {
      d3.select(chartRef.current).selectAll('*').remove();
      const width = 300, height = 300, radius = Math.min(width, height) / 2;
      const svg = d3.select(chartRef.current).append('svg').attr('width', width).attr('height', height).append('g').attr('transform', `translate(${width / 2},${height / 2})`);
      const resultData = [
        { result: 'Passed', count: stats.passedSamples },
        { result: 'Failed', count: stats.failedSamples },
      ];
      const color = d3.scaleOrdinal().domain(resultData.map(d => d.result)).range(['#22c55e', '#ef4444']);
      const pie = d3.pie().value(d => d.count);
      const arc = d3.arc().innerRadius(0).outerRadius(radius - 10);
      svg.selectAll('path').data(pie(resultData)).enter().append('path').attr('d', arc).attr('fill', d => color(d.data.result)).attr('stroke', 'white').attr('stroke-width', 2).style('opacity', 0.8).on('mouseover', function() { d3.select(this).style('opacity', 1); }).on('mouseout', function() { d3.select(this).style('opacity', 0.8); });
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return;
    try {
      const response = await fetch(`/api/water-quality-tcl/${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (result.success) {
        toast.success('Record deleted');
        fetchData();
      } else {
        toast.error(result.error || 'Failed to delete');
      }
    } catch (error) {
      toast.error('Error deleting record');
    }
  };

  const columns = [
    { header: 'District', key: 'district' },
    { header: 'Taluka', key: 'taluka' },
    { header: 'Village', key: 'village' },
    { header: 'Sample Date', key: 'sampleDate', render: (row) => row.sampleDate ? new Date(row.sampleDate).toLocaleDateString() : '-' },
    { header: 'Test Result', key: 'testResult', render: (row) => (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${row.testResult === 'Passed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>{row.testResult || 'N/A'}</span>
    )},
    { header: 'pH', key: 'phLevel', render: (row) => row.phLevel || '-' },
    { header: 'Fluoride', key: 'fluoride', render: (row) => row.fluoride || '-' },
    ...(session?.user?.role === 'admin' ? [{ header: 'Actions', key: 'actions', render: (row) => (
      <button onClick={() => handleDelete(row._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg dark:hover:bg-red-900/20"><Trash2 className="w-4 h-4" /></button>
    ), className: 'text-center' }] : []),
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Water Quality TCL Reports</h1><p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Testing & chemical level monitoring</p></div>
        {stats && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Samples" value={stats.totalSamples.toLocaleString()} icon={Beaker} color="blue" />
            <StatCard title="Passed Tests" value={stats.passedSamples.toLocaleString()} icon={CheckCircle} color="green" />
            <StatCard title="Failed Tests" value={stats.failedSamples.toLocaleString()} icon={XCircle} color="red" />
            <StatCard title="Pass Rate" value={`${((stats.passedSamples / stats.totalSamples) * 100).toFixed(1)}%`} icon={TrendingUp} color="cyan" />
          </div>
        )}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
          <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Test Results Distribution</h3>
          <div className="flex items-center justify-center"><div ref={chartRef}></div></div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
          <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">All Test Records</h3>
          <DataTable data={data} columns={columns} pagination={pagination} onPageChange={setPage} onLimitChange={setLimit} onSearch={(value) => setSearch(value)} onFilter={(key, value) => setFilters({ ...filters, [key]: value })} loading={loading} searchPlaceholder="Search by district, taluka, or village..." filterOptions={[{ label: 'Test Result', key: 'testResult', options: [{ label: 'Passed', value: 'Passed' }, { label: 'Failed', value: 'Failed' }] }]} />
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
