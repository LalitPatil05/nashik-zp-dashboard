'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Users, Home, Clock, Droplet, Trash2 } from 'lucide-react';
import * as d3 from 'd3';
import DataTable from '@/components/tables/DataTable';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

function StatCard({ title, value, icon: Icon, color = 'blue' }) {
  const colors = { blue: 'from-blue-500 to-blue-600', green: 'from-green-500 to-green-600', purple: 'from-purple-500 to-purple-600', cyan: 'from-cyan-500 to-cyan-600' };
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
      <div className="p-6"><div className="flex items-center justify-between"><div className="flex-1"><p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p><p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p></div><div className={`p-4 rounded-xl bg-gradient-to-br ${colors[color]}`}><Icon className="w-8 h-8 text-white" /></div></div></div>
      <div className={`h-1 bg-gradient-to-r ${colors[color]}`}></div>
    </motion.div>
  );
}

export default function WaterSupplyPage() {
  const { data: session } = useSession();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  
  useEffect(() => { fetchData(); }, [page, limit, search, filters]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: page.toString(), limit: limit.toString(), ...(search && { search }), ...filters });
      const response = await fetch(`/api/water-supply?${params}`);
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

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return;
    try {
      const response = await fetch(`/api/water-supply/${id}`, { method: 'DELETE' });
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
    { header: 'Population', key: 'population', render: (row) => row.population?.toLocaleString() || '-' },
    { header: 'Households', key: 'households', render: (row) => row.households?.toLocaleString() || '-' },
    { header: 'Water Source', key: 'waterSourceType' },
    { header: 'Supply Status', key: 'supplyStatus', render: (row) => (<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${row.supplyStatus === 'Good' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'}`}>{row.supplyStatus || 'N/A'}</span>) },
    { header: 'Supply Hours', key: 'hoursOfSupply', render: (row) => row.hoursOfSupply ? `${row.hoursOfSupply} hrs` : '-' },
    ...(session?.user?.role === 'admin' ? [{ header: 'Actions', key: 'actions', render: (row) => (<button onClick={() => handleDelete(row._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg dark:hover:bg-red-900/20"><Trash2 className="w-4 h-4" /></button>), className: 'text-center' }] : []),
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Water Supply Status</h1><p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Water supply infrastructure monitoring</p></div>
        {stats && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Population" value={stats.totalPopulation?.toLocaleString() || '0'} icon={Users} color="blue" />
            <StatCard title="Total Households" value={stats.totalHouseholds?.toLocaleString() || '0'} icon={Home} color="green" />
            <StatCard title="Avg Supply Hours" value={`${stats.averageSupplyHours?.toFixed(1) || '0'} hrs`} icon={Clock} color="purple" />
            <StatCard title="Total Villages" value={stats.count?.toLocaleString() || '0'} icon={Droplet} color="cyan" />
          </div>
        )}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
          <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">All Water Supply Records</h3>
          <DataTable data={data} columns={columns} pagination={pagination} onPageChange={setPage} onLimitChange={setLimit} onSearch={(value) => setSearch(value)} onFilter={(key, value) => setFilters({ ...filters, [key]: value })} loading={loading} searchPlaceholder="Search by district, taluka, or village..." filterOptions={[{ label: 'Supply Status', key: 'supplyStatus', options: [{ label: 'Good', value: 'Good' }, { label: 'Average', value: 'Average' }, { label: 'Poor', value: 'Poor' }] }]} />
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
