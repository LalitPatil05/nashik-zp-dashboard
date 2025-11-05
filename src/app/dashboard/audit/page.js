'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import { FileText, UserCheck, Trash2, Download, Upload, Activity } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import DataTable from '@/components/tables/DataTable';
import { formatIndiaTime } from '@/utils/helpers';

export default function AuditPage() {
  const { data: session } = useSession();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });
  const [stats, setStats] = useState({ total: 0, creates: 0, updates: 0, deletes: 0, imports: 0, exports: 0 });

  useEffect(() => {
    if (session?.user?.role === 'admin') {
      fetchLogs();
    }
  }, [session, page, limit]);

  if (session?.user?.role !== 'admin') {
    return (
      <DashboardLayout>
        <div className="p-6 bg-red-50 border border-red-200 rounded-xl dark:bg-red-900/20 dark:border-red-800">
          <p className="text-red-800 dark:text-red-200">You do not have permission to access this page.</p>
        </div>
      </DashboardLayout>
    );
  }

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      const response = await fetch(`/api/audit?${params}`);
      const result = await response.json();

      if (result.success) {
        setLogs(result.data);
        setPagination(result.pagination);
        
        // Calculate stats
        const total = result.pagination.total;
        const creates = result.data.filter(l => l.action === 'CREATE').length;
        const updates = result.data.filter(l => l.action === 'UPDATE').length;
        const deletes = result.data.filter(l => l.action === 'DELETE').length;
        const imports = result.data.filter(l => l.action === 'IMPORT').length;
        const exports = result.data.filter(l => l.action === 'EXPORT').length;
        
        setStats({ total, creates, updates, deletes, imports, exports });
      } else {
        toast.error('Failed to fetch audit logs');
      }
    } catch (error) {
      toast.error('Error fetching audit logs');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getActionBadge = (action) => {
    const colors = {
      CREATE: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      UPDATE: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      DELETE: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      IMPORT: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      EXPORT: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    };
    return <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${colors[action] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}`}>{action}</span>;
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
    { header: 'Timestamp', key: 'timestamp', render: (row) => <div className="font-medium text-gray-900 dark:text-white">{formatIndiaTime(new Date(row.timestamp), 'dd/MM/yyyy HH:mm:ss')}</div> },
    { header: 'User', key: 'userEmail' },
    { header: 'Action', key: 'action', render: (row) => getActionBadge(row.action) },
    { header: 'Resource', key: 'resource' },
    { header: 'Resource ID', key: 'resourceId', render: (row) => <span className="text-xs text-gray-600 dark:text-gray-400">{row.resourceId ? row.resourceId.substring(0, 8) + '...' : '-'}</span> },
    { header: 'IP Address', key: 'ipAddress', render: (row) => row.ipAddress || '-' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Audit Logs</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Track all system activities and changes</p>
        </div>

        {!loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
            <StatCard title="Total Logs" value={pagination.total?.toLocaleString() || '0'} icon={FileText} color="from-blue-600 to-blue-700" />
            <StatCard title="Creates" value={stats.creates.toLocaleString()} icon={UserCheck} color="from-green-600 to-green-700" />
            <StatCard title="Updates" value={stats.updates.toLocaleString()} icon={Activity} color="from-purple-600 to-purple-700" />
            <StatCard title="Deletes" value={stats.deletes.toLocaleString()} icon={Trash2} color="from-red-600 to-red-700" />
            <StatCard title="Imports" value={stats.imports.toLocaleString()} icon={Upload} color="from-indigo-600 to-indigo-700" />
            <StatCard title="Exports" value={stats.exports.toLocaleString()} icon={Download} color="from-orange-600 to-orange-700" />
          </div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700">
          <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">Activity Log</h3>
          <DataTable 
            data={logs} 
            columns={columns} 
            pagination={pagination} 
            onPageChange={setPage} 
            onLimitChange={setLimit} 
            loading={loading} 
            searchPlaceholder="Search by user, action, or resource..."
          />
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
