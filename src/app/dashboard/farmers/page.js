'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { TrendingUp, Users, DollarSign, CheckCircle, Trash2, Edit } from 'lucide-react';
import * as d3 from 'd3';
import DataTable from '@/components/tables/DataTable';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

// Stat Card Component
function StatCard({ title, value, icon: Icon, trend, color = 'blue' }) {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
    >
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
            {trend && (
              <div className="flex items-center mt-2 text-sm text-green-600">
                <TrendingUp className="w-4 h-4 mr-1" />
                {trend}
              </div>
            )}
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

export default function FarmersPage() {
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
  const barChartRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, [page, limit, search, filters]);

  useEffect(() => {
    if (stats) {
      createCharts();
    }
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

      const response = await fetch(`/api/krushi-scp?${params}`);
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
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const createCharts = () => {
    // Create pie chart for status distribution
    if (chartRef.current) {
      d3.select(chartRef.current).selectAll('*').remove();

      const width = 300;
      const height = 300;
      const radius = Math.min(width, height) / 2;

      const svg = d3.select(chartRef.current)
        .append('svg')
        .attr('width', width)
        .attr('height', height)
        .append('g')
        .attr('transform', `translate(${width / 2},${height / 2})`);

      // Sample data - in production, get from API
      const statusData = [
        { status: 'Approved', count: Math.floor(stats.count * 0.6) },
        { status: 'Pending', count: Math.floor(stats.count * 0.25) },
        { status: 'Rejected', count: Math.floor(stats.count * 0.15) },
      ];

      const color = d3.scaleOrdinal()
        .domain(statusData.map(d => d.status))
        .range(['#22c55e', '#f59e0b', '#ef4444']);

      const pie = d3.pie().value(d => d.count);
      const arc = d3.arc().innerRadius(0).outerRadius(radius - 10);

      svg.selectAll('path')
        .data(pie(statusData))
        .enter()
        .append('path')
        .attr('d', arc)
        .attr('fill', d => color(d.data.status))
        .attr('stroke', 'white')
        .attr('stroke-width', 2)
        .style('opacity', 0.8)
        .on('mouseover', function() {
          d3.select(this).style('opacity', 1);
        })
        .on('mouseout', function() {
          d3.select(this).style('opacity', 0.8);
        });
    }

    // Create bar chart for fund disbursement
    if (barChartRef.current) {
      d3.select(barChartRef.current).selectAll('*').remove();

      const margin = { top: 20, right: 20, bottom: 30, left: 60 };
      const width = 400 - margin.left - margin.right;
      const height = 250 - margin.top - margin.bottom;

      const svg = d3.select(barChartRef.current)
        .append('svg')
        .attr('width', width + margin.left + margin.right)
        .attr('height', height + margin.top + margin.bottom)
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

      const fundData = [
        { category: 'Approved', amount: stats.totalApprovedSubsidy },
        { category: 'Disbursed', amount: stats.totalFundDisbursed },
      ];

      const x = d3.scaleBand()
        .range([0, width])
        .domain(fundData.map(d => d.category))
        .padding(0.3);

      const y = d3.scaleLinear()
        .domain([0, d3.max(fundData, d => d.amount)])
        .range([height, 0]);

      svg.append('g')
        .attr('transform', `translate(0,${height})`)
        .call(d3.axisBottom(x));

      svg.append('g')
        .call(d3.axisLeft(y).tickFormat(d => `₹${(d / 10000000).toFixed(1)}Cr`));

      svg.selectAll('rect')
        .data(fundData)
        .enter()
        .append('rect')
        .attr('x', d => x(d.category))
        .attr('y', height)
        .attr('width', x.bandwidth())
        .attr('height', 0)
        .attr('fill', '#465fff')
        .transition()
        .duration(800)
        .attr('y', d => y(d.amount))
        .attr('height', d => height - y(d.amount));
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this record?')) return;

    try {
      const response = await fetch(`/api/krushi-scp/${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      if (result.success) {
        toast.success('Record deleted successfully');
        fetchData();
      } else {
        toast.error(result.error || 'Failed to delete');
      }
    } catch (error) {
      toast.error('Error deleting record');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const columns = [
    {
      header: 'Name',
      key: 'name',
      render: (row) => (
        <div className="font-medium text-gray-900 dark:text-white">{row.name}</div>
      ),
    },
    {
      header: 'Mobile',
      key: 'mobile',
      render: (row) => row.mobile || '-',
    },
    {
      header: 'Village',
      key: 'village',
    },
    {
      header: 'Taluka',
      key: 'taluka',
    },
    {
      header: 'Status',
      key: 'status',
      render: (row) => (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          row.status === 'Approved' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
          row.status === 'Pending' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
          'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
        }`}>
          {row.status || 'N/A'}
        </span>
      ),
    },
    {
      header: 'Approved Subsidy',
      key: 'approvedSubsidy',
      render: (row) => (
        <div className="font-medium text-gray-900 dark:text-white">
          {formatCurrency(row.approvedSubsidy)}
        </div>
      ),
      className: 'text-right',
    },
    {
      header: 'Fund Disbursed',
      key: 'fundDisbursed',
      render: (row) => (
        <div className="font-medium text-green-600 dark:text-green-400">
          {formatCurrency(row.fundDisbursed)}
        </div>
      ),
      className: 'text-right',
    },
    ...(session?.user?.role === 'admin' ? [{
      header: 'Actions',
      key: 'actions',
      render: (row) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleDelete(row._id)}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg dark:hover:bg-red-900/20"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
      className: 'text-center',
    }] : []),
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Farmer Subsidies (SCP)
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Schedule Caste Population subsidy program
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Beneficiaries"
              value={stats.count.toLocaleString()}
              icon={Users}
              trend="+12.5% from last month"
              color="blue"
            />
            <StatCard
              title="Total Approved"
              value={`₹${(stats.totalApprovedSubsidy / 10000000).toFixed(2)}Cr`}
              icon={DollarSign}
              trend="+8.2% from last month"
              color="green"
            />
            <StatCard
              title="Total Disbursed"
              value={`₹${(stats.totalFundDisbursed / 10000000).toFixed(2)}Cr`}
              icon={CheckCircle}
              trend="+15.3% from last month"
              color="purple"
            />
            <StatCard
              title="Disbursement Rate"
              value={`${((stats.totalFundDisbursed / stats.totalApprovedSubsidy) * 100).toFixed(1)}%`}
              icon={TrendingUp}
              trend="+5.1% from last month"
              color="orange"
            />
          </div>
        )}

        {/* Charts Section */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
          >
            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
              Status Distribution
            </h3>
            <div className="flex items-center justify-center">
              <div ref={chartRef}></div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
          >
            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
              Fund Analysis
            </h3>
            <div className="flex items-center justify-center">
              <div ref={barChartRef}></div>
            </div>
          </motion.div>
        </div>

        {/* Data Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
        >
          <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">
            All Beneficiaries
          </h3>
          
          <DataTable
            data={data}
            columns={columns}
            pagination={pagination}
            onPageChange={setPage}
            onLimitChange={setLimit}
            onSearch={(value) => setSearch(value)}
            onFilter={(key, value) => setFilters({ ...filters, [key]: value })}
            loading={loading}
            searchPlaceholder="Search by name, mobile, or village..."
            filterOptions={[
              {
                label: 'Taluka',
                key: 'taluka',
                options: [
                  { label: 'Nashik', value: 'Nashik' },
                  { label: 'Malegaon', value: 'Malegaon' },
                  { label: 'Satana', value: 'Satana' },
                  { label: 'Igatpuri', value: 'Igatpuri' },
                ],
              },
              {
                label: 'Status',
                key: 'status',
                options: [
                  { label: 'Approved', value: 'Approved' },
                  { label: 'Pending', value: 'Pending' },
                  { label: 'Rejected', value: 'Rejected' },
                ],
              },
            ]}
          />
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
