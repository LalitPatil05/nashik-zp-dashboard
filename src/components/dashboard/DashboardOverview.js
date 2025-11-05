'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, DollarSign, Droplet, Home, TrendingUp, CheckCircle, Beaker, FileText } from 'lucide-react';
import { toast } from 'react-hot-toast';

function StatCard({ title, value, icon: Icon, trend, color = 'blue', delay = 0 }) {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    cyan: 'from-cyan-500 to-cyan-600',
    indigo: 'from-indigo-500 to-indigo-600',
    pink: 'from-pink-500 to-pink-600',
    emerald: 'from-emerald-500 to-emerald-600',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="relative overflow-hidden bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
    >
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
            {trend && (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400">{trend}</p>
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

function CategoryCard({ title, stats, icon: Icon, color, delay = 0 }) {
  const colors = {
    green: 'from-green-500 to-emerald-600',
    blue: 'from-blue-500 to-cyan-600',
    purple: 'from-purple-500 to-pink-600',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="relative overflow-hidden bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
    >
      <div className={`h-2 bg-gradient-to-r ${colors[color]}`}></div>
      <div className="p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className={`p-3 rounded-lg bg-gradient-to-br ${colors[color]}`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
        </div>
        <div className="space-y-3">
          {stats.map((stat, idx) => (
            <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</span>
              <span className="font-semibold text-gray-900 dark:text-white">{stat.value}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default function DashboardOverview() {
  const [loading, setLoading] = useState(true);
  const [agriculture, setAgriculture] = useState({ scp: null, tsp: null, otsp: null });
  const [water, setWater] = useState({ jjm: null, tcl: null, supply: null });
  const [social, setSocial] = useState({ sk1: null, sk2: null });

  useEffect(() => {
    fetchAllStats();
  }, []);

  const fetchAllStats = async () => {
    try {
      setLoading(true);
      const [scpRes, tspRes, otspRes, jjmRes, tclRes, supplyRes, sk1Res, sk2Res] = await Promise.all([
        fetch('/api/krushi-scp?page=1&limit=1').then(r => r.json()),
        fetch('/api/krushi-tsp?page=1&limit=1').then(r => r.json()),
        fetch('/api/krushi-otsp?page=1&limit=1').then(r => r.json()),
        fetch('/api/water-quality-jjm?page=1&limit=1').then(r => r.json()),
        fetch('/api/water-quality-tcl?page=1&limit=1').then(r => r.json()),
        fetch('/api/water-supply?page=1&limit=1').then(r => r.json()),
        fetch('/api/samaj-kalyan-1?page=1&limit=1').then(r => r.json()),
        fetch('/api/samaj-kalyan-2?page=1&limit=1').then(r => r.json()),
      ]);

      setAgriculture({ scp: scpRes.stats, tsp: tspRes.stats, otsp: otspRes.stats });
      setWater({ jjm: jjmRes.stats, tcl: tclRes.stats, supply: supplyRes.stats });
      setSocial({ sk1: sk1Res.stats, sk2: sk2Res.stats });
    } catch (error) {
      toast.error('Failed to fetch dashboard statistics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const totalAgricultureBeneficiaries = (agriculture.scp?.count || 0) + (agriculture.tsp?.count || 0) + (agriculture.otsp?.count || 0);
  const totalAgricultureApproved = (agriculture.scp?.totalApprovedSubsidy || 0) + (agriculture.tsp?.totalApprovedSubsidy || 0) + (agriculture.otsp?.totalApprovedSubsidy || 0);
  const totalAgricultureDisbursed = (agriculture.scp?.totalFundDisbursed || 0) + (agriculture.tsp?.totalFundDisbursed || 0) + (agriculture.otsp?.totalFundDisbursed || 0);
  
  const formatCurrency = (amount) => {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)}Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)}L`;
    return `₹${(amount / 1000).toFixed(0)}K`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard Overview</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Comprehensive view of all programs and schemes
        </p>
      </div>

      {/* Top Level Stats */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Agriculture Beneficiaries"
          value={totalAgricultureBeneficiaries.toLocaleString()}
          icon={Users}
          trend="Across SCP, TSP, OTSP programs"
          color="green"
          delay={0}
        />
        <StatCard
          title="Total Approved Subsidies"
          value={formatCurrency(totalAgricultureApproved)}
          icon={DollarSign}
          trend="Combined agriculture funds"
          color="blue"
          delay={0.1}
        />
        <StatCard
          title="Water Quality Tests"
          value={(water.tcl?.totalSamples || 0).toLocaleString()}
          icon={Beaker}
          trend={`${((water.tcl?.passedSamples || 0) / (water.tcl?.totalSamples || 1) * 100).toFixed(1)}% pass rate`}
          color="cyan"
          delay={0.2}
        />
        <StatCard
          title="Social Welfare Programs"
          value={(social.sk2?.count || 0).toLocaleString()}
          icon={FileText}
          trend={`${formatCurrency(social.sk2?.totalAmount || 0)} allocated`}
          color="purple"
          delay={0.3}
        />
      </div>

      {/* Category Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <CategoryCard
          title="Agriculture Subsidies"
          icon={TrendingUp}
          color="green"
          delay={0.4}
          stats={[
            { label: 'SCP Beneficiaries', value: (agriculture.scp?.count || 0).toLocaleString() },
            { label: 'TSP Beneficiaries', value: (agriculture.tsp?.count || 0).toLocaleString() },
            { label: 'OTSP Beneficiaries', value: (agriculture.otsp?.count || 0).toLocaleString() },
            { label: 'Total Disbursed', value: formatCurrency(totalAgricultureDisbursed) },
            { label: 'Disbursement Rate', value: `${(totalAgricultureDisbursed / totalAgricultureApproved * 100).toFixed(1)}%` },
          ]}
        />

        <CategoryCard
          title="Water Quality & Supply"
          icon={Droplet}
          color="blue"
          delay={0.5}
          stats={[
            { label: 'JJM Schemes', value: (water.jjm?.count || 0).toLocaleString() },
            { label: 'Total Villages', value: (water.jjm?.totalVillages || 0).toLocaleString() },
            { label: 'House Connections', value: (water.jjm?.totalConnections || 0).toLocaleString() },
            { label: 'TCL Tests Passed', value: (water.tcl?.passedSamples || 0).toLocaleString() },
            { label: 'Water Supply Points', value: (water.supply?.count || 0).toLocaleString() },
          ]}
        />

        <CategoryCard
          title="Social Welfare"
          icon={Home}
          color="purple"
          delay={0.6}
          stats={[
            { label: 'Housing Schemes', value: (social.sk1?.count || 0).toLocaleString() },
            { label: 'Welfare Programs', value: (social.sk2?.count || 0).toLocaleString() },
            { label: 'Total Beneficiaries', value: ((social.sk1?.totalBeneficiaries || 0) + (social.sk2?.totalBeneficiaries || 0)).toLocaleString() },
            { label: 'Total Amount', value: formatCurrency(social.sk2?.totalAmount || 0) },
            { label: 'Active Programs', value: (social.sk2?.count || 0).toLocaleString() },
          ]}
        />
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="SCP Subsidies"
          value={formatCurrency(agriculture.scp?.totalApprovedSubsidy || 0)}
          icon={CheckCircle}
          color="green"
          delay={0.7}
        />
        <StatCard
          title="TSP Subsidies"
          value={formatCurrency(agriculture.tsp?.totalApprovedSubsidy || 0)}
          icon={CheckCircle}
          color="purple"
          delay={0.8}
        />
        <StatCard
          title="OTSP Subsidies"
          value={formatCurrency(agriculture.otsp?.totalApprovedSubsidy || 0)}
          icon={CheckCircle}
          color="orange"
          delay={0.9}
        />
        <StatCard
          title="JJM Total Cost"
          value={formatCurrency(water.jjm?.totalEstCost || 0)}
          icon={DollarSign}
          color="cyan"
          delay={1}
        />
      </div>

      {/* Additional Insights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1 }}
        className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
      >
        <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
          System Overview
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Data Records</p>
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
              {(totalAgricultureBeneficiaries + (water.jjm?.count || 0) + (water.tcl?.totalSamples || 0) + (water.supply?.count || 0) + (social.sk1?.count || 0) + (social.sk2?.count || 0)).toLocaleString()}
            </p>
          </div>
          <div className="p-4 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Fund Allocation</p>
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(totalAgricultureApproved + (water.jjm?.totalEstCost || 0) + (social.sk2?.totalAmount || 0))}
            </p>
          </div>
          <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Active Datasets</p>
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">8</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
