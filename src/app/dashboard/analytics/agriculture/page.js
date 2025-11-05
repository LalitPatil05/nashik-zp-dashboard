'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import { motion } from 'framer-motion';
import { TrendingUp, Users, DollarSign, CheckCircle, BarChart3, PieChart, TrendingDown, AlertCircle } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

export default function AgricultureAnalytics() {
  const [data, setData] = useState({
    tsp: [],
    otsp: [],
    scp: []
  });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalApproved: 0,
    totalDisbursed: 0,
    totalBeneficiaries: 0,
    completionRate: 0
  });

  // Refs for D3 charts
  const barChartRef = useRef();
  const donutChartRef = useRef();
  const lineChartRef = useRef();
  const horizontalBarRef = useRef();

  const calculateStats = useCallback((tsp, otsp, scp) => {
    const allData = [...tsp, ...otsp, ...scp];
    
    const totalApproved = allData.reduce((sum, item) => sum + (parseFloat(item.approvedSubsidy) || 0), 0);
    const totalDisbursed = allData.reduce((sum, item) => sum + (parseFloat(item.fundDisbursed) || 0), 0);
    const totalBeneficiaries = allData.length;
    const completionRate = totalApproved > 0 ? (totalDisbursed / totalApproved) * 100 : 0;

    setStats({
      totalApproved,
      totalDisbursed,
      totalBeneficiaries,
      completionRate
    });
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [tspRes, otspRes, scpRes] = await Promise.all([
        fetch('/api/krushi-tsp'),
        fetch('/api/krushi-otsp'),
        fetch('/api/krushi-scp')
      ]);

      const tspData = await tspRes.json();
      const otspData = await otspRes.json();
      const scpData = await scpRes.json();

      setData({
        tsp: tspData.data || [],
        otsp: otspData.data || [],
        scp: scpData.data || []
      });

      calculateStats(tspData.data || [], otspData.data || [], scpData.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [calculateStats]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!loading && data.tsp.length > 0) {
      drawBarChart();
      drawDonutChart();
      drawLineChart();
      drawHorizontalBarChart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data]);

  // Grouped Bar Chart - Approved vs Disbursed by Scheme
  const drawBarChart = () => {
    const container = d3.select(barChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 80, left: 80 };
    const width = barChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Prepare data
    const schemes = [
      { name: 'Birsa Munda (TSP)', approved: 0, disbursed: 0 },
      { name: 'Birsa Munda (Outside)', approved: 0, disbursed: 0 },
      { name: 'Dr. Babasaheb Ambedkar', approved: 0, disbursed: 0 }
    ];

    data.tsp.forEach(item => {
      schemes[0].approved += parseFloat(item.approvedSubsidy) || 0;
      schemes[0].disbursed += parseFloat(item.fundDisbursed) || 0;
    });

    data.otsp.forEach(item => {
      schemes[1].approved += parseFloat(item.approvedSubsidy) || 0;
      schemes[1].disbursed += parseFloat(item.fundDisbursed) || 0;
    });

    data.scp.forEach(item => {
      schemes[2].approved += parseFloat(item.approvedSubsidy) || 0;
      schemes[2].disbursed += parseFloat(item.fundDisbursed) || 0;
    });

    // Scales
    const x0 = d3.scaleBand()
      .domain(schemes.map(d => d.name))
      .rangeRound([0, width])
      .paddingInner(0.1);

    const x1 = d3.scaleBand()
      .domain(['approved', 'disbursed'])
      .rangeRound([0, x0.bandwidth()])
      .padding(0.05);

    const y = d3.scaleLinear()
      .domain([0, d3.max(schemes, d => Math.max(d.approved, d.disbursed)) * 1.1])
      .nice()
      .range([height, 0]);

    const colors = d3.scaleOrdinal()
      .domain(['approved', 'disbursed'])
      .range(['#3b82f6', '#10b981']);

    // Add gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisLeft(y)
        .tickSize(-width)
        .tickFormat('')
      );

    // X axis
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x0))
      .selectAll('text')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Y axis
    svg.append('g')
      .call(d3.axisLeft(y).tickFormat(d => `₹${(d / 100000).toFixed(1)}L`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Bars
    const schemeGroups = svg.selectAll('.scheme-group')
      .data(schemes)
      .enter()
      .append('g')
      .attr('transform', d => `translate(${x0(d.name)},0)`);

    ['approved', 'disbursed'].forEach(key => {
      schemeGroups.selectAll(`.bar-${key}`)
        .data(d => [d])
        .enter()
        .append('rect')
        .attr('x', x1(key))
        .attr('y', height)
        .attr('width', x1.bandwidth())
        .attr('height', 0)
        .attr('fill', colors(key))
        .attr('rx', 4)
        .transition()
        .duration(1000)
        .delay((d, i) => i * 100)
        .attr('y', d => y(d[key]))
        .attr('height', d => height - y(d[key]));
    });

    // Legend
    const legend = svg.append('g')
      .attr('transform', `translate(${width - 150}, -20)`);

    [{ label: 'Approved', color: '#3b82f6' }, { label: 'Disbursed', color: '#10b981' }].forEach((item, i) => {
      const legendItem = legend.append('g')
        .attr('transform', `translate(${i * 80}, 0)`);

      legendItem.append('rect')
        .attr('width', 12)
        .attr('height', 12)
        .attr('fill', item.color)
        .attr('rx', 2);

      legendItem.append('text')
        .attr('x', 18)
        .attr('y', 10)
        .text(item.label)
        .style('font-size', '11px')
        .style('fill', '#6b7280');
    });

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Scheme-wise Fund Analysis');
  };

  // Donut Chart - Beneficiary Distribution
  const drawDonutChart = () => {
    const container = d3.select(donutChartRef.current);
    container.selectAll('*').remove();

    const width = donutChartRef.current.offsetWidth;
    const height = 400;
    const radius = Math.min(width, height) / 2 - 40;

    const svg = container
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    const chartData = [
      { name: 'Birsa Munda (TSP)', value: data.tsp.length },
      { name: 'Birsa Munda (Outside)', value: data.otsp.length },
      { name: 'Dr. Babasaheb Ambedkar', value: data.scp.length }
    ];

    const color = d3.scaleOrdinal()
      .domain(chartData.map(d => d.name))
      .range(['#3b82f6', '#8b5cf6', '#ec4899']);

    const pie = d3.pie()
      .value(d => d.value)
      .sort(null);

    const arc = d3.arc()
      .innerRadius(radius * 0.6)
      .outerRadius(radius);

    const arcHover = d3.arc()
      .innerRadius(radius * 0.6)
      .outerRadius(radius * 1.05);

    // Donut slices
    const arcs = svg.selectAll('.arc')
      .data(pie(chartData))
      .enter()
      .append('g')
      .attr('class', 'arc');

    arcs.append('path')
      .attr('d', arc)
      .attr('fill', d => color(d.data.name))
      .attr('opacity', 0)
      .on('mouseover', function(event, d) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('d', arcHover);
      })
      .on('mouseout', function(event, d) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('d', arc);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 200)
      .attr('opacity', 1)
      .attrTween('d', function(d) {
        const interpolate = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
        return function(t) {
          return arc(interpolate(t));
        };
      });

    // Center text
    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.5em')
      .style('font-size', '32px')
      .style('font-weight', '700')
      .style('fill', '#1f2937')
      .text(stats.totalBeneficiaries);

    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.2em')
      .style('font-size', '14px')
      .style('fill', '#6b7280')
      .text('Total Beneficiaries');

    // Legend
    const legend = svg.append('g')
      .attr('transform', `translate(${radius + 20}, ${-radius + 40})`);

    chartData.forEach((item, i) => {
      const legendItem = legend.append('g')
        .attr('transform', `translate(0, ${i * 30})`);

      legendItem.append('rect')
        .attr('width', 14)
        .attr('height', 14)
        .attr('fill', color(item.name))
        .attr('rx', 3);

      legendItem.append('text')
        .attr('x', 20)
        .attr('y', 11)
        .text(`${item.name} (${item.value})`)
        .style('font-size', '11px')
        .style('fill', '#6b7280');
    });
  };

  // Line Chart - Monthly Subsidy Trends
  const drawLineChart = () => {
    const container = d3.select(lineChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 80 };
    const width = lineChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Generate monthly data (simplified for demo)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = months.map((month, i) => {
      const allData = [...data.tsp, ...data.otsp, ...data.scp];
      const amount = allData.slice(i * Math.floor(allData.length / 12), (i + 1) * Math.floor(allData.length / 12))
        .reduce((sum, item) => sum + (parseFloat(item.fundDisbursed) || 0), 0);
      
      return { month, amount };
    });

    // Scales
    const x = d3.scalePoint()
      .domain(months)
      .range([0, width])
      .padding(0.5);

    const y = d3.scaleLinear()
      .domain([0, d3.max(monthlyData, d => d.amount) * 1.2])
      .nice()
      .range([height, 0]);

    // Add gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisLeft(y)
        .tickSize(-width)
        .tickFormat('')
      );

    // X axis
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Y axis
    svg.append('g')
      .call(d3.axisLeft(y).tickFormat(d => `₹${(d / 100000).toFixed(1)}L`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Line generator
    const line = d3.line()
      .x(d => x(d.month))
      .y(d => y(d.amount))
      .curve(d3.curveMonotoneX);

    // Area generator
    const area = d3.area()
      .x(d => x(d.month))
      .y0(height)
      .y1(d => y(d.amount))
      .curve(d3.curveMonotoneX);

    // Draw area with gradient
    const gradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'line-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', 0.3);

    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', 0);

    svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'url(#line-gradient)')
      .attr('d', area)
      .attr('opacity', 0)
      .transition()
      .duration(1000)
      .attr('opacity', 1);

    // Draw line
    const path = svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'none')
      .attr('stroke', '#3b82f6')
      .attr('stroke-width', 3)
      .attr('d', line);

    const pathLength = path.node().getTotalLength();

    path
      .attr('stroke-dasharray', `${pathLength} ${pathLength}`)
      .attr('stroke-dashoffset', pathLength)
      .transition()
      .duration(2000)
      .ease(d3.easeLinear)
      .attr('stroke-dashoffset', 0);

    // Add dots
    svg.selectAll('.dot')
      .data(monthlyData)
      .enter()
      .append('circle')
      .attr('cx', d => x(d.month))
      .attr('cy', d => y(d.amount))
      .attr('r', 0)
      .attr('fill', '#3b82f6')
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .transition()
      .duration(500)
      .delay((d, i) => i * 100 + 1000)
      .attr('r', 5);

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Monthly Disbursement Trends');
  };

  // Horizontal Bar Chart - Top 10 Talukas
  const drawHorizontalBarChart = () => {
    const container = d3.select(horizontalBarRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 40, left: 120 };
    const width = horizontalBarRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Aggregate data by taluka
    const talukaMap = {};
    const allData = [...data.tsp, ...data.otsp, ...data.scp];
    
    allData.forEach(item => {
      const taluka = item.taluka || 'Unknown';
      if (!talukaMap[taluka]) {
        talukaMap[taluka] = 0;
      }
      talukaMap[taluka] += parseFloat(item.fundDisbursed) || 0;
    });

    const talukaData = Object.entries(talukaMap)
      .map(([taluka, amount]) => ({ taluka, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // Scales
    const x = d3.scaleLinear()
      .domain([0, d3.max(talukaData, d => d.amount) * 1.1])
      .nice()
      .range([0, width]);

    const y = d3.scaleBand()
      .domain(talukaData.map(d => d.taluka))
      .range([0, height])
      .padding(0.2);

    const colorScale = d3.scaleSequential()
      .domain([0, talukaData.length - 1])
      .interpolator(d3.interpolateBlues);

    // Add gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisBottom(x)
        .tickSize(height)
        .tickFormat('')
      );

    // X axis
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d => `₹${(d / 100000).toFixed(1)}L`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Y axis
    svg.append('g')
      .call(d3.axisLeft(y))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Bars
    svg.selectAll('.bar')
      .data(talukaData)
      .enter()
      .append('rect')
      .attr('x', 0)
      .attr('y', d => y(d.taluka))
      .attr('width', 0)
      .attr('height', y.bandwidth())
      .attr('fill', (d, i) => colorScale(i))
      .attr('rx', 4)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 100)
      .attr('width', d => x(d.amount));

    // Value labels
    svg.selectAll('.label')
      .data(talukaData)
      .enter()
      .append('text')
      .attr('x', d => x(d.amount) + 5)
      .attr('y', d => y(d.taluka) + y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .text(d => `₹${(d.amount / 100000).toFixed(2)}L`)
      .style('font-size', '10px')
      .style('fill', '#6b7280')
      .attr('opacity', 0)
      .transition()
      .duration(500)
      .delay((d, i) => i * 100 + 1000)
      .attr('opacity', 1);

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Top 10 Talukas by Disbursement');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading analytics...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const statCards = [
    {
      title: 'Total Approved',
      value: `₹${(stats.totalApproved / 10000000).toFixed(2)}Cr`,
      icon: DollarSign,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600'
    },
    {
      title: 'Total Disbursed',
      value: `₹${(stats.totalDisbursed / 10000000).toFixed(2)}Cr`,
      icon: TrendingUp,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600'
    },
    {
      title: 'Total Beneficiaries',
      value: stats.totalBeneficiaries.toLocaleString(),
      icon: Users,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600'
    },
    {
      title: 'Completion Rate',
      value: `${stats.completionRate.toFixed(1)}%`,
      icon: CheckCircle,
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50',
      textColor: 'text-pink-600'
    }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Agriculture Analytics Dashboard
          </h1>
          <p className="text-gray-600">Comprehensive analysis of farmer subsidy schemes</p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card, index) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
            >
              <div className={`h-2 bg-gradient-to-r ${card.color}`}></div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-xl ${card.bgColor}`}>
                    <card.icon className={`w-6 h-6 ${card.textColor}`} />
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-1">{card.title}</p>
                <p className={`text-3xl font-bold ${card.textColor}`}>{card.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={barChartRef} className="w-full"></div>
          </motion.div>

          {/* Donut Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={donutChartRef} className="w-full"></div>
          </motion.div>

          {/* Line Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={lineChartRef} className="w-full"></div>
          </motion.div>

          {/* Horizontal Bar Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={horizontalBarRef} className="w-full"></div>
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
