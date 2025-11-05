'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Users, Home, TrendingUp, FileText, Trash2 } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

function StatCard({ title, value, icon: Icon, color = 'blue' }) {
  const colors = { blue: 'from-blue-500 to-blue-600', green: 'from-green-500 to-green-600', purple: 'from-purple-500 to-purple-600', indigo: 'from-indigo-500 to-indigo-600' };
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
      <div className="p-6"><div className="flex items-center justify-between"><div className="flex-1"><p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p><p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p></div><div className={`p-4 rounded-xl bg-gradient-to-br ${colors[color]}`}><Icon className="w-8 h-8 text-white" /></div></div></div>
      <div className={`h-1 bg-gradient-to-r ${colors[color]}`}></div>
    </motion.div>
  );
}

export default function SocialWelfarePage() {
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
      const response = await fetch(`/api/samaj-kalyan-1?${params}`);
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
      const response = await fetch(`/api/samaj-kalyan-1/${id}`, { method: 'DELETE' });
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
    { header: 'Taluka', key: 'taluka', render: (row) => <div className="font-medium text-gray-900 dark:text-white">{row.taluka}</div> },
    ...Object.keys(data[0] || {}).filter(k => !['_id', '__v', 'taluka', 'createdAt', 'updatedAt'].includes(k)).map(key => ({
      header: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
      key,
      render: (row) => row[key]?.toLocaleString() || '-'
    })),
    ...(session?.user?.role === 'admin' ? [{ header: 'Actions', key: 'actions', render: (row) => (<button onClick={() => handleDelete(row._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg dark:hover:bg-red-900/20"><Trash2 className="w-4 h-4" /></button>), className: 'text-center' }] : []),
  ];

  const totalBeneficiaries = data.reduce((sum, row) => {
    return sum + Object.keys(row).filter(k => !['_id', '__v', 'taluka', 'createdAt', 'updatedAt'].includes(k)).reduce((s, k) => s + (row[k] || 0), 0);
  }, 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Housing Scheme</h1><p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Social welfare housing program (Samaj Kalyan 1)</p></div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Records" value={pagination.total.toLocaleString()} icon={FileText} color="blue" />
          <StatCard title="Total Beneficiaries" value={totalBeneficiaries.toLocaleString()} icon={Users} color="green" />
          <StatCard title="Talukas Covered" value={new Set(data.map(d => d.taluka)).size.toString()} icon={Home} color="purple" />
          <StatCard title="Avg Beneficiaries" value={Math.round(totalBeneficiaries / (data.length || 1)).toLocaleString()} icon={TrendingUp} color="indigo" />
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
          <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">All Housing Records</h3>
          <DataTable data={data} columns={columns} pagination={pagination} onPageChange={setPage} onLimitChange={setLimit} onSearch={(value) => setSearch(value)} onFilter={(key, value) => setFilters({ ...filters, [key]: value })} loading={loading} searchPlaceholder="Search by taluka..." filterOptions={[]} />
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
