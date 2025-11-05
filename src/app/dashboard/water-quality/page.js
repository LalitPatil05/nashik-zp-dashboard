'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Droplet, TrendingUp, Users, IndianRupee, Home, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import DataTable from '@/components/tables/DataTable';
import { formatCurrency } from '@/utils/helpers';

export default function WaterQualityPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({});

  useEffect(() => {
    fetchData();
  }, [page, limit, search]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
      });

      const response = await fetch(`/api/water-quality?${params}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        setPagination(result.pagination);
        setStats(result.stats || {});
      } else {
        toast.error('Failed to fetch data');
      }
    } catch (error) {
      toast.error('Error fetching data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`p-6 bg-gradient-to-br ${color} rounded-xl`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-white/80">{title}</p>
          <h3 className="mt-2 text-3xl font-bold text-white">{value}</h3>
        </div>
        <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
          <Icon className="w-8 h-8 text-white" />
        </div>
      </div>
    </motion.div>
  );

  const columns = [
    { header: 'Scheme Name', key: 'schemeName', render: (row) => <div className="font-medium text-gray-900 dark:text-white">{row.schemeName}</div> },
    { header: 'Village', key: 'village' },
    { header: 'Block', key: 'block' },
    { header: 'Sanction Year', key: 'sanctionYear' },
    { header: 'Total Cost', key: 'totalEstCost', render: (row) => <div className="font-medium text-gray-900 dark:text-white">{formatCurrency(row.totalEstCost || 0)}</div>, className: 'text-right' },
    { header: 'Expenditure', key: 'totalExpenditure', render: (row) => formatCurrency(row.totalExpenditure || 0), className: 'text-right' },
    { 
      header: 'Progress', 
      key: 'physicalProgress', 
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-gray-200 rounded-full dark:bg-gray-700">
            <div className="h-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full" style={{ width: `${row.physicalProgress || 0}%` }}></div>
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{row.physicalProgress || 0}%</span>
        </div>
      ),
      className: 'min-w-[200px]'
    },
    { 
      header: 'Connections', 
      key: 'houseConnectionsProvided', 
      render: (row) => (
        <span className="inline-flex px-3 py-1 text-sm font-semibold text-blue-800 bg-blue-100 rounded-full dark:bg-blue-900 dark:text-blue-200">
          {row.houseConnectionsProvided || 0}/{row.houseConnectionsPlanned || 0}
        </span>
      ),
      className: 'text-center'
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Water Quality - JJM Schemes</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Jal Jeevan Mission water supply schemes and progress tracking</p>
        </div>

        {!loading && stats.totalSchemes > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Total Schemes" value={stats.totalSchemes?.toLocaleString() || '0'} icon={Droplet} color="from-blue-600 to-blue-700" />
            <StatCard title="Total Cost" value={`₹${(stats.totalCost / 10000000).toFixed(2)}Cr` || '₹0'} icon={IndianRupee} color="from-green-600 to-green-700" />
            <StatCard title="Expenditure" value={`₹${(stats.totalExpenditure / 10000000).toFixed(2)}Cr` || '₹0'} icon={TrendingUp} color="from-purple-600 to-purple-700" />
            <StatCard title="Avg Progress" value={`${stats.averageProgress?.toFixed(1) || '0'}%`} icon={Calendar} color="from-orange-600 to-orange-700" />
            <StatCard title="Connections" value={`${stats.totalConnections?.toLocaleString() || '0'}`} icon={Home} color="from-cyan-600 to-cyan-700" />
          </div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
          <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">JJM Schemes</h3>
          <DataTable 
            data={data} 
            columns={columns} 
            pagination={pagination} 
            onPageChange={setPage} 
            onLimitChange={setLimit}
            onSearch={(value) => setSearch(value)} 
            loading={loading} 
            searchPlaceholder="Search by village, scheme name, or block..."
          />
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
