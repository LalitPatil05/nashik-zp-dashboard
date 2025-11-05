'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Users, DollarSign, FileText, TrendingUp, Trash2 } from 'lucide-react';
import * as d3 from 'd3';
import DataTable from '@/components/tables/DataTable';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

function StatCard({ title, value, icon: Icon, color = 'blue' }) {
  const colors = { blue: 'from-blue-500 to-blue-600', green: 'from-green-500 to-green-600', purple: 'from-purple-500 to-purple-600', pink: 'from-pink-500 to-pink-600' };
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
      <div className="p-6"><div className="flex items-center justify-between"><div className="flex-1"><p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p><p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p></div><div className={`p-4 rounded-xl bg-gradient-to-br ${colors[color]}`}><Icon className="w-8 h-8 text-white" /></div></div></div>
      <div className={`h-1 bg-gradient-to-r ${colors[color]}`}></div>
    </motion.div>
  );
}

export default function SocialWelfare2Page() {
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
  
  useEffect(() => { fetchData(); }, [page, limit, search, filters]);
  useEffect(() => { if (stats && data.length > 0) createCharts(); }, [stats, data]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: page.toString(), limit: limit.toString(), ...(search && { search }), ...filters });
      const response = await fetch(`/api/samaj-kalyan-2?${params}`);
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
    if (chartRef.current && data.length > 0) {
      d3.select(chartRef.current).selectAll('*').remove();
      const schemeCount = {};
      data.forEach(d => { schemeCount[d.schemeName] = (schemeCount[d.schemeName] || 0) + 1; });
      const chartData = Object.entries(schemeCount).map(([name, count]) => ({ name, count })).slice(0, 5);
      const width = 300, height = 300, radius = Math.min(width, height) / 2;
      const svg = d3.select(chartRef.current).append('svg').attr('width', width).attr('height', height).append('g').attr('transform', `translate(${width / 2},${height / 2})`);
      const color = d3.scaleOrdinal(d3.schemeSet3);
      const pie = d3.pie().value(d => d.count);
      const arc = d3.arc().innerRadius(0).outerRadius(radius - 10);
      svg.selectAll('path').data(pie(chartData)).enter().append('path').attr('d', arc).attr('fill', d => color(d.data.name)).attr('stroke', 'white').attr('stroke-width', 2).style('opacity', 0.8).on('mouseover', function() { d3.select(this).style('opacity', 1); }).on('mouseout', function() { d3.select(this).style('opacity', 0.8); });
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return;
    try {
      const response = await fetch(`/api/samaj-kalyan-2/${id}`, { method: 'DELETE' });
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

  const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const columns = [
    { header: 'Taluka', key: 'taluka', render: (row) => <div className="font-medium text-gray-900 dark:text-white">{row.taluka}</div> },
    { header: 'Scheme Name', key: 'schemeName' },
    { header: 'Category', key: 'categoryType' },
    { header: 'Approved Amount', key: 'approvedAmount', render: (row) => <div className="font-medium text-gray-900 dark:text-white">{formatCurrency(row.approvedAmount || 0)}</div>, className: 'text-right' },
    { header: 'Beneficiaries', key: 'beneficiaryCount', render: (row) => row.beneficiaryCount?.toLocaleString() || '-' },
    { header: 'Status', key: 'status', render: (row) => (<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${row.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}`}>{row.status || 'N/A'}</span>) },
    ...(session?.user?.role === 'admin' ? [{ header: 'Actions', key: 'actions', render: (row) => (<button onClick={() => handleDelete(row._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg dark:hover:bg-red-900/20"><Trash2 className="w-4 h-4" /></button>), className: 'text-center' }] : []),
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Welfare Programs</h1><p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Social welfare schemes and programs (Samaj Kalyan 2)</p></div>
        {stats && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Programs" value={stats.count?.toLocaleString() || '0'} icon={FileText} color="blue" />
            <StatCard title="Total Amount" value={`₹${((stats.totalAmount || 0) / 10000000).toFixed(2)}Cr`} icon={DollarSign} color="green" />
            <StatCard title="Total Beneficiaries" value={stats.totalBeneficiaries?.toLocaleString() || '0'} icon={Users} color="purple" />
            <StatCard title="Avg per Program" value={`₹${((stats.totalAmount || 0) / (stats.count || 1) / 100000).toFixed(2)}L`} icon={TrendingUp} color="pink" />
          </div>
        )}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Scheme Distribution</h3>
            <div className="flex items-center justify-center"><div ref={chartRef}></div></div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Program Insights</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"><span className="text-sm text-gray-600 dark:text-gray-400">Unique Talukas</span><span className="font-semibold text-gray-900 dark:text-white">{new Set(data.map(d => d.taluka)).size}</span></div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"><span className="text-sm text-gray-600 dark:text-gray-400">Unique Schemes</span><span className="font-semibold text-gray-900 dark:text-white">{new Set(data.map(d => d.schemeName)).size}</span></div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"><span className="text-sm text-gray-600 dark:text-gray-400">Active Programs</span><span className="font-semibold text-green-600 dark:text-green-400">{data.filter(d => d.status === 'Active').length}</span></div>
            </div>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
          <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">All Welfare Programs</h3>
          <DataTable data={data} columns={columns} pagination={pagination} onPageChange={setPage} onLimitChange={setLimit} onSearch={(value) => setSearch(value)} onFilter={(key, value) => setFilters({ ...filters, [key]: value })} loading={loading} searchPlaceholder="Search by taluka, scheme, or category..." filterOptions={[{ label: 'Status', key: 'status', options: [{ label: 'Active', value: 'Active' }, { label: 'Inactive', value: 'Inactive' }] }]} />
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
