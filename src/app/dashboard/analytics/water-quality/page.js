'use client';

import { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { motion } from 'framer-motion';
import { Droplet, TrendingUp, Home, CheckCircle, Activity, AlertCircle } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

export default function WaterQualityAnalytics() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSchemes: 0,
    totalCost: 0,
    avgProgress: 0,
    totalConnections: 0
  });

  // Refs for D3 charts
  const progressChartRef = useRef();
  const costChartRef = useRef();
  const connectionChartRef = useRef();
  const statusDonutRef = useRef();
  const geographicChartRef = useRef();

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/water-quality-jjm');
      const result = await response.json();
      
      const schemes = result.data || [];
      setData(schemes);
      calculateStats(schemes);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (schemes) => {
    const totalSchemes = schemes.length;
    const totalCost = schemes.reduce((sum, item) => sum + (parseFloat(item.totalEstCost) || 0), 0);
    const avgProgress = schemes.reduce((sum, item) => sum + (parseFloat(item.physicalProgress) || 0), 0) / totalSchemes;
    const totalConnections = schemes.reduce((sum, item) => sum + (parseFloat(item.houseConnectionsPlanned) || 0), 0);

    setStats({
      totalSchemes,
      totalCost,
      avgProgress: avgProgress || 0,
      totalConnections
    });
  };

  useEffect(() => {
    if (!loading && data.length > 0) {
      drawProgressChart();
      drawCostChart();
      drawConnectionChart();
      drawStatusDonut();
      drawGeographicChart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data]);

  // Progress Bar Chart
  const drawProgressChart = () => {
    const container = d3.select(progressChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 80, left: 80 };
    const width = progressChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Group by progress ranges
    const progressRanges = [
      { range: '0-25%', min: 0, max: 25, count: 0 },
      { range: '26-50%', min: 26, max: 50, count: 0 },
      { range: '51-75%', min: 51, max: 75, count: 0 },
      { range: '76-100%', min: 76, max: 100, count: 0 }
    ];

    data.forEach(item => {
      const progress = parseFloat(item.physicalProgress) || 0;
      progressRanges.forEach(range => {
        if (progress >= range.min && progress <= range.max) {
          range.count++;
        }
      });
    });

    const x = d3.scaleBand()
      .domain(progressRanges.map(d => d.range))
      .range([0, width])
      .padding(0.3);

    const y = d3.scaleLinear()
      .domain([0, d3.max(progressRanges, d => d.count) * 1.1])
      .nice()
      .range([height, 0]);

    const colorScale = d3.scaleOrdinal()
      .domain(progressRanges.map(d => d.range))
      .range(['#ef4444', '#f59e0b', '#3b82f6', '#10b981']);

    // Gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisLeft(y).tickSize(-width).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x))
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Bars
    svg.selectAll('.bar')
      .data(progressRanges)
      .enter()
      .append('rect')
      .attr('x', d => x(d.range))
      .attr('y', height)
      .attr('width', x.bandwidth())
      .attr('height', 0)
      .attr('fill', d => colorScale(d.range))
      .attr('rx', 6)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 150)
      .attr('y', d => y(d.count))
      .attr('height', d => height - y(d.count));

    // Value labels
    svg.selectAll('.label')
      .data(progressRanges)
      .enter()
      .append('text')
      .attr('x', d => x(d.range) + x.bandwidth() / 2)
      .attr('y', d => y(d.count) - 5)
      .attr('text-anchor', 'middle')
      .text(d => d.count)
      .style('font-size', '12px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .attr('opacity', 0)
      .transition()
      .duration(500)
      .delay((d, i) => i * 150 + 1000)
      .attr('opacity', 1);

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Physical Progress Distribution');
  };

  // Cost Analysis Chart
  const drawCostChart = () => {
    const container = d3.select(costChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 80 };
    const width = costChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Sort and get top 15 schemes by cost
    const topSchemes = [...data]
      .sort((a, b) => (parseFloat(b.totalEstCost) || 0) - (parseFloat(a.totalEstCost) || 0))
      .slice(0, 15);

    const x = d3.scaleBand()
      .domain(topSchemes.map((d, i) => `Scheme ${i + 1}`))
      .range([0, width])
      .padding(0.2);

    const y = d3.scaleLinear()
      .domain([0, d3.max(topSchemes, d => parseFloat(d.totalEstCost) || 0) * 1.1])
      .nice()
      .range([height, 0]);

    // Gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisLeft(y).tickSize(-width).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x))
      .selectAll('text')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end')
      .style('font-size', '10px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y).tickFormat(d => `₹${(d / 10000000).toFixed(1)}Cr`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Gradient
    const gradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'bar-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#06b6d4')
      .attr('stop-opacity', 1);

    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', 1);

    // Bars
    svg.selectAll('.bar')
      .data(topSchemes)
      .enter()
      .append('rect')
      .attr('x', (d, i) => x(`Scheme ${i + 1}`))
      .attr('y', height)
      .attr('width', x.bandwidth())
      .attr('height', 0)
      .attr('fill', 'url(#bar-gradient)')
      .attr('rx', 4)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 50)
      .attr('y', d => y(parseFloat(d.totalEstCost) || 0))
      .attr('height', d => height - y(parseFloat(d.totalEstCost) || 0));

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Top 15 Schemes by Estimated Cost');
  };

  // House Connections Chart
  const drawConnectionChart = () => {
    const container = d3.select(connectionChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 80 };
    const width = connectionChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Create scatter plot data
    const scatterData = data.map(item => ({
      cost: parseFloat(item.totalEstCost) || 0,
      connections: parseFloat(item.houseConnectionsPlanned) || 0,
      progress: parseFloat(item.physicalProgress) || 0
    })).filter(d => d.cost > 0 && d.connections > 0);

    const x = d3.scaleLinear()
      .domain([0, d3.max(scatterData, d => d.cost) * 1.1])
      .nice()
      .range([0, width]);

    const y = d3.scaleLinear()
      .domain([0, d3.max(scatterData, d => d.connections) * 1.1])
      .nice()
      .range([height, 0]);

    const colorScale = d3.scaleSequential()
      .domain([0, 100])
      .interpolator(d3.interpolateViridis);

    // Gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisLeft(y).tickSize(-width).tickFormat(''));

    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x).tickSize(-height).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d => `₹${(d / 10000000).toFixed(0)}Cr`))
      .selectAll('text')
      .style('font-size', '10px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Axis labels
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height + 45)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .style('fill', '#6b7280')
      .text('Estimated Cost');

    svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -60)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .style('fill', '#6b7280')
      .text('Planned House Connections');

    // Circles
    svg.selectAll('.dot')
      .data(scatterData)
      .enter()
      .append('circle')
      .attr('cx', d => x(d.cost))
      .attr('cy', d => y(d.connections))
      .attr('r', 0)
      .attr('fill', d => colorScale(d.progress))
      .attr('opacity', 0.7)
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 20)
      .attr('r', 6);

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Cost vs House Connections Analysis');
  };

  // Status Donut Chart
  const drawStatusDonut = () => {
    const container = d3.select(statusDonutRef.current);
    container.selectAll('*').remove();

    const width = statusDonutRef.current.offsetWidth;
    const height = 350;
    const radius = Math.min(width, height) / 2 - 40;

    const svg = container
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    // Categorize by progress
    const categories = [
      { name: 'Completed (100%)', count: 0, color: '#10b981' },
      { name: 'Near Complete (76-99%)', count: 0, color: '#3b82f6' },
      { name: 'In Progress (26-75%)', count: 0, color: '#f59e0b' },
      { name: 'Started (1-25%)', count: 0, color: '#ef4444' },
      { name: 'Not Started (0%)', count: 0, color: '#9ca3af' }
    ];

    data.forEach(item => {
      const progress = parseFloat(item.physicalProgress) || 0;
      if (progress === 100) categories[0].count++;
      else if (progress >= 76) categories[1].count++;
      else if (progress >= 26) categories[2].count++;
      else if (progress >= 1) categories[3].count++;
      else categories[4].count++;
    });

    const filteredCategories = categories.filter(d => d.count > 0);

    const pie = d3.pie()
      .value(d => d.count)
      .sort(null);

    const arc = d3.arc()
      .innerRadius(radius * 0.6)
      .outerRadius(radius);

    const arcHover = d3.arc()
      .innerRadius(radius * 0.6)
      .outerRadius(radius * 1.08);

    // Arcs
    const arcs = svg.selectAll('.arc')
      .data(pie(filteredCategories))
      .enter()
      .append('g');

    arcs.append('path')
      .attr('d', arc)
      .attr('fill', d => d.data.color)
      .attr('opacity', 0)
      .on('mouseover', function(event, d) {
        d3.select(this).transition().duration(200).attr('d', arcHover);
      })
      .on('mouseout', function(event, d) {
        d3.select(this).transition().duration(200).attr('d', arc);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 200)
      .attr('opacity', 1)
      .attrTween('d', function(d) {
        const interpolate = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
        return t => arc(interpolate(t));
      });

    // Center text
    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.5em')
      .style('font-size', '32px')
      .style('font-weight', '700')
      .style('fill', '#1f2937')
      .text(data.length);

    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.2em')
      .style('font-size', '14px')
      .style('fill', '#6b7280')
      .text('Total Schemes');

    // Legend
    const legend = svg.append('g')
      .attr('transform', `translate(${radius + 30}, ${-radius + 30})`);

    filteredCategories.forEach((item, i) => {
      const legendItem = legend.append('g')
        .attr('transform', `translate(0, ${i * 28})`);

      legendItem.append('rect')
        .attr('width', 14)
        .attr('height', 14)
        .attr('fill', item.color)
        .attr('rx', 3);

      legendItem.append('text')
        .attr('x', 20)
        .attr('y', 11)
        .text(`${item.name} (${item.count})`)
        .style('font-size', '10px')
        .style('fill', '#6b7280');
    });
  };

  // Geographic/Taluka-wise Chart
  const drawGeographicChart = () => {
    const container = d3.select(geographicChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 100 };
    const width = geographicChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 500 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Aggregate by taluka
    const talukaMap = {};
    data.forEach(item => {
      const taluka = item.taluka || 'Unknown';
      if (!talukaMap[taluka]) {
        talukaMap[taluka] = { count: 0, totalCost: 0, totalConnections: 0 };
      }
      talukaMap[taluka].count++;
      talukaMap[taluka].totalCost += parseFloat(item.totalEstCost) || 0;
      talukaMap[taluka].totalConnections += parseFloat(item.houseConnectionsPlanned) || 0;
    });

    const talukaData = Object.entries(talukaMap)
      .map(([taluka, stats]) => ({ taluka, ...stats }))
      .sort((a, b) => b.totalCost - a.totalCost)
      .slice(0, 12);

    const x = d3.scaleLinear()
      .domain([0, d3.max(talukaData, d => d.totalCost) * 1.1])
      .nice()
      .range([0, width]);

    const y = d3.scaleBand()
      .domain(talukaData.map(d => d.taluka))
      .range([0, height])
      .padding(0.15);

    const colorScale = d3.scaleSequential()
      .domain([0, talukaData.length - 1])
      .interpolator(d3.interpolateCool);

    // Gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisBottom(x).tickSize(height).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d => `₹${(d / 10000000).toFixed(1)}Cr`))
      .selectAll('text')
      .style('font-size', '10px')
      .style('fill', '#6b7280');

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
      .attr('rx', 5)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 80)
      .attr('width', d => x(d.totalCost));

    // Value labels
    svg.selectAll('.label')
      .data(talukaData)
      .enter()
      .append('text')
      .attr('x', d => x(d.totalCost) + 5)
      .attr('y', d => y(d.taluka) + y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .text(d => `${d.count} schemes`)
      .style('font-size', '10px')
      .style('fill', '#6b7280')
      .attr('opacity', 0)
      .transition()
      .duration(500)
      .delay((d, i) => i * 80 + 1000)
      .attr('opacity', 1);

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Taluka-wise Total Investment');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-cyan-600 mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading water quality analytics...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const statCards = [
    {
      title: 'Total Schemes',
      value: stats.totalSchemes.toLocaleString(),
      icon: Droplet,
      color: 'from-cyan-500 to-cyan-600',
      bgColor: 'bg-cyan-50',
      textColor: 'text-cyan-600'
    },
    {
      title: 'Total Investment',
      value: `₹${(stats.totalCost / 10000000).toFixed(2)}Cr`,
      icon: TrendingUp,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600'
    },
    {
      title: 'House Connections',
      value: stats.totalConnections.toLocaleString(),
      icon: Home,
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      textColor: 'text-indigo-600'
    },
    {
      title: 'Avg Progress',
      value: `${stats.avgProgress.toFixed(1)}%`,
      icon: Activity,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600'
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
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent mb-2">
            Water Quality Analytics (JJM)
          </h1>
          <p className="text-gray-600">Jal Jeevan Mission - Comprehensive water supply scheme analysis</p>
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
          {/* Progress Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={progressChartRef} className="w-full"></div>
          </motion.div>

          {/* Status Donut */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={statusDonutRef} className="w-full"></div>
          </motion.div>

          {/* Cost Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={costChartRef} className="w-full"></div>
          </motion.div>

          {/* Connection Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={connectionChartRef} className="w-full"></div>
          </motion.div>

          {/* Geographic Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={geographicChartRef} className="w-full"></div>
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
