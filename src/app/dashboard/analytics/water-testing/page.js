'use client';

import { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { motion } from 'framer-motion';
import { Beaker, CheckCircle, XCircle, AlertTriangle, Activity, TrendingUp } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

export default function WaterTestingAnalytics() {
  const [data, setData] = useState({
    tcl: [],
    biological: []
  });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTests: 0,
    passedTests: 0,
    failedTests: 0,
    passRate: 0
  });

  // Refs for D3 charts
  const testResultChartRef = useRef();
  const phDistributionRef = useRef();
  const chemicalParamsRef = useRef();
  const talukaComparisonRef = useRef();
  const trendLineRef = useRef();
  const bacteriaChartRef = useRef();

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tclRes, bioRes] = await Promise.all([
        fetch('/api/water-quality-tcl'),
        fetch('/api/water-biological')
      ]);

      const tclData = await tclRes.json();
      const bioData = await bioRes.json();

      setData({
        tcl: tclData.data || [],
        biological: bioData.data || []
      });

      calculateStats(tclData.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (tclTests) => {
    const totalTests = tclTests.length;
    const passedTests = tclTests.filter(t => 
      t.testResult?.toLowerCase().includes('pass') || 
      t.testResult?.toLowerCase().includes('accept')
    ).length;
    const failedTests = totalTests - passedTests;
    const passRate = totalTests > 0 ? (passedTests / totalTests) * 100 : 0;

    setStats({
      totalTests,
      passedTests,
      failedTests,
      passRate
    });
  };
  useEffect(() => {
    if (!loading && data.tcl.length > 0) {
      drawTestResultChart();
      drawPhDistribution();
      drawChemicalParams();
      drawTalukaComparison();
      drawTrendLine();
      drawBacteriaChart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data]);


  // Test Result Pie Chart
  const drawTestResultChart = () => {
    const container = d3.select(testResultChartRef.current);
    container.selectAll('*').remove();

    const width = testResultChartRef.current.offsetWidth;
    const height = 350;
    const radius = Math.min(width, height) / 2 - 40;

    const svg = container
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    const chartData = [
      { name: 'Passed', value: stats.passedTests, color: '#10b981' },
      { name: 'Failed', value: stats.failedTests, color: '#ef4444' }
    ];

    const pie = d3.pie()
      .value(d => d.value)
      .sort(null);

    const arc = d3.arc()
      .innerRadius(0)
      .outerRadius(radius);

    const arcHover = d3.arc()
      .innerRadius(0)
      .outerRadius(radius * 1.05);

    // Pie slices
    const arcs = svg.selectAll('.arc')
      .data(pie(chartData))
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
      .delay((d, i) => i * 300)
      .attr('opacity', 1)
      .attrTween('d', function(d) {
        const interpolate = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
        return t => arc(interpolate(t));
      });

    // Percentage labels
    arcs.append('text')
      .attr('transform', d => `translate(${arc.centroid(d)})`)
      .attr('text-anchor', 'middle')
      .style('font-size', '16px')
      .style('font-weight', '700')
      .style('fill', '#fff')
      .text(d => `${((d.data.value / stats.totalTests) * 100).toFixed(1)}%`)
      .attr('opacity', 0)
      .transition()
      .duration(500)
      .delay(1500)
      .attr('opacity', 1);

    // Legend
    const legend = svg.append('g')
      .attr('transform', `translate(${radius + 30}, -30)`);

    chartData.forEach((item, i) => {
      const legendItem = legend.append('g')
        .attr('transform', `translate(0, ${i * 30})`);

      legendItem.append('rect')
        .attr('width', 14)
        .attr('height', 14)
        .attr('fill', item.color)
        .attr('rx', 3);

      legendItem.append('text')
        .attr('x', 20)
        .attr('y', 11)
        .text(`${item.name} (${item.value})`)
        .style('font-size', '11px')
        .style('fill', '#6b7280');
    });

    // Title
    svg.append('text')
      .attr('x', 0)
      .attr('y', -radius - 15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Overall Test Results');
  };

  // pH Distribution Histogram
  const drawPhDistribution = () => {
    const container = d3.select(phDistributionRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 60 };
    const width = phDistributionRef.current.offsetWidth - margin.left - margin.right;
    const height = 350 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Get pH values
    const phValues = data.tcl
      .map(d => parseFloat(d.phLevel))
      .filter(d => !isNaN(d) && d > 0);

    // Create bins
    const bins = d3.bin()
      .domain([6, 9])
      .thresholds(12)(phValues);

    const x = d3.scaleLinear()
      .domain([6, 9])
      .range([0, width]);

    const y = d3.scaleLinear()
      .domain([0, d3.max(bins, d => d.length) * 1.1])
      .nice()
      .range([height, 0]);

    // Safe zone (6.5-8.5)
    svg.append('rect')
      .attr('x', x(6.5))
      .attr('y', 0)
      .attr('width', x(8.5) - x(6.5))
      .attr('height', height)
      .attr('fill', '#10b981')
      .attr('opacity', 0.1);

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
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Bars
    svg.selectAll('.bar')
      .data(bins)
      .enter()
      .append('rect')
      .attr('x', d => x(d.x0) + 1)
      .attr('y', height)
      .attr('width', d => Math.max(0, x(d.x1) - x(d.x0) - 2))
      .attr('height', 0)
      .attr('fill', d => {
        const midpoint = (d.x0 + d.x1) / 2;
        return midpoint >= 6.5 && midpoint <= 8.5 ? '#10b981' : '#ef4444';
      })
      .attr('rx', 4)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 50)
      .attr('y', d => y(d.length))
      .attr('height', d => height - y(d.length));

    // Axis labels
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height + 45)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .style('fill', '#6b7280')
      .text('pH Level');

    svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -45)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .style('fill', '#6b7280')
      .text('Number of Samples');

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('pH Level Distribution');
  };

  // Chemical Parameters Radar/Multi-axis Chart
  const drawChemicalParams = () => {
    const container = d3.select(chemicalParamsRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 80, left: 80 };
    const width = chemicalParamsRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Calculate average values
    const params = [
      { name: 'pH', value: 0, count: 0, ideal: 7.5, unit: '' },
      { name: 'Chloride', value: 0, count: 0, ideal: 250, unit: 'mg/L' },
      { name: 'Turbidity', value: 0, count: 0, ideal: 1, unit: 'NTU' },
      { name: 'TDS', value: 0, count: 0, ideal: 500, unit: 'mg/L' }
    ];

    data.tcl.forEach(item => {
      const ph = parseFloat(item.phLevel);
      if (!isNaN(ph) && ph > 0) {
        params[0].value += ph;
        params[0].count++;
      }

      const chloride = parseFloat(item.chloride);
      if (!isNaN(chloride) && chloride > 0) {
        params[1].value += chloride;
        params[1].count++;
      }

      const turbidity = parseFloat(item.turbidity);
      if (!isNaN(turbidity) && turbidity >= 0) {
        params[2].value += turbidity;
        params[2].count++;
      }

      const tds = parseFloat(item.tds);
      if (!isNaN(tds) && tds > 0) {
        params[3].value += tds;
        params[3].count++;
      }
    });

    params.forEach(p => {
      p.average = p.count > 0 ? p.value / p.count : 0;
      p.percentage = p.ideal > 0 ? Math.min((p.average / p.ideal) * 100, 150) : 0;
    });

    const x = d3.scaleBand()
      .domain(params.map(d => d.name))
      .range([0, width])
      .padding(0.3);

    const y = d3.scaleLinear()
      .domain([0, 150])
      .range([height, 0]);

    // Reference line at 100%
    svg.append('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', y(100))
      .attr('y2', y(100))
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5')
      .attr('opacity', 0.6);

    svg.append('text')
      .attr('x', width - 5)
      .attr('y', y(100) - 5)
      .attr('text-anchor', 'end')
      .text('Ideal Level')
      .style('font-size', '10px')
      .style('fill', '#10b981')
      .style('font-weight', '600');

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
      .call(d3.axisLeft(y).tickFormat(d => `${d}%`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Bars
    svg.selectAll('.bar')
      .data(params)
      .enter()
      .append('rect')
      .attr('x', d => x(d.name))
      .attr('y', height)
      .attr('width', x.bandwidth())
      .attr('height', 0)
      .attr('fill', d => {
        if (d.percentage <= 110 && d.percentage >= 90) return '#10b981';
        if (d.percentage <= 120 && d.percentage >= 80) return '#f59e0b';
        return '#ef4444';
      })
      .attr('rx', 6)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 150)
      .attr('y', d => y(d.percentage))
      .attr('height', d => height - y(d.percentage));

    // Value labels
    svg.selectAll('.label')
      .data(params)
      .enter()
      .append('text')
      .attr('x', d => x(d.name) + x.bandwidth() / 2)
      .attr('y', d => y(d.percentage) - 5)
      .attr('text-anchor', 'middle')
      .text(d => `${d.average.toFixed(1)}${d.unit}`)
      .style('font-size', '10px')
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
      .text('Chemical Parameters (% of Ideal Values)');
  };

  // Taluka Comparison
  const drawTalukaComparison = () => {
    const container = d3.select(talukaComparisonRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 100 };
    const width = talukaComparisonRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Aggregate by taluka
    const talukaMap = {};
    data.tcl.forEach(item => {
      const taluka = item.taluka || 'Unknown';
      if (!talukaMap[taluka]) {
        talukaMap[taluka] = { total: 0, passed: 0 };
      }
      talukaMap[taluka].total++;
      if (item.testResult?.toLowerCase().includes('pass') || 
          item.testResult?.toLowerCase().includes('accept')) {
        talukaMap[taluka].passed++;
      }
    });

    const talukaData = Object.entries(talukaMap)
      .map(([taluka, stats]) => ({
        taluka,
        passRate: (stats.passed / stats.total) * 100,
        total: stats.total
      }))
      .sort((a, b) => b.passRate - a.passRate)
      .slice(0, 10);

    const x = d3.scaleLinear()
      .domain([0, 100])
      .range([0, width]);

    const y = d3.scaleBand()
      .domain(talukaData.map(d => d.taluka))
      .range([0, height])
      .padding(0.2);

    // Gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisBottom(x).tickSize(height).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d => `${d}%`))
      .selectAll('text')
      .style('font-size', '11px')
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
      .attr('fill', d => {
        if (d.passRate >= 90) return '#10b981';
        if (d.passRate >= 75) return '#3b82f6';
        if (d.passRate >= 60) return '#f59e0b';
        return '#ef4444';
      })
      .attr('rx', 5)
      .transition()
      .duration(1000)
      .delay((d, i) => i * 100)
      .attr('width', d => x(d.passRate));

    // Value labels
    svg.selectAll('.label')
      .data(talukaData)
      .enter()
      .append('text')
      .attr('x', d => x(d.passRate) + 5)
      .attr('y', d => y(d.taluka) + y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .text(d => `${d.passRate.toFixed(1)}% (${d.total} tests)`)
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
      .text('Taluka-wise Pass Rate');
  };

  // Monthly Trend Line
  const drawTrendLine = () => {
    const container = d3.select(trendLineRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 60 };
    const width = trendLineRef.current.offsetWidth - margin.left - margin.right;
    const height = 350 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Simulate monthly data
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = months.map((month, i) => {
      const testCount = Math.floor(data.tcl.length / 12);
      const subset = data.tcl.slice(i * testCount, (i + 1) * testCount);
      const passed = subset.filter(t => 
        t.testResult?.toLowerCase().includes('pass') || 
        t.testResult?.toLowerCase().includes('accept')
      ).length;
      const passRate = subset.length > 0 ? (passed / subset.length) * 100 : 0;

      return { month, passRate, total: subset.length };
    });

    const x = d3.scalePoint()
      .domain(months)
      .range([0, width])
      .padding(0.5);

    const y = d3.scaleLinear()
      .domain([0, 100])
      .range([height, 0]);

    // Reference line at 90%
    svg.append('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', y(90))
      .attr('y2', y(90))
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5')
      .attr('opacity', 0.4);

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
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y).tickFormat(d => `${d}%`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Line generator
    const line = d3.line()
      .x(d => x(d.month))
      .y(d => y(d.passRate))
      .curve(d3.curveMonotoneX);

    // Area generator
    const area = d3.area()
      .x(d => x(d.month))
      .y0(height)
      .y1(d => y(d.passRate))
      .curve(d3.curveMonotoneX);

    // Gradient
    const gradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'area-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', 0.4);

    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', 0);

    // Draw area
    svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'url(#area-gradient)')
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

    // Dots
    svg.selectAll('.dot')
      .data(monthlyData)
      .enter()
      .append('circle')
      .attr('cx', d => x(d.month))
      .attr('cy', d => y(d.passRate))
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
      .text('Monthly Pass Rate Trend');
  };

  // Bacteria Count Distribution
  const drawBacteriaChart = () => {
    const container = d3.select(bacteriaChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 80 };
    const width = bacteriaChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 350 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Categorize bacteria counts
    const categories = [
      { range: '0 (Safe)', min: 0, max: 0, count: 0 },
      { range: '1-10', min: 1, max: 10, count: 0 },
      { range: '11-50', min: 11, max: 50, count: 0 },
      { range: '50+', min: 51, max: Infinity, count: 0 }
    ];

    data.tcl.forEach(item => {
      const bacteria = parseFloat(item.bacteriaCount) || 0;
      categories.forEach(cat => {
        if (bacteria >= cat.min && bacteria <= cat.max) {
          cat.count++;
        }
      });
    });

    const x = d3.scaleBand()
      .domain(categories.map(d => d.range))
      .range([0, width])
      .padding(0.3);

    const y = d3.scaleLinear()
      .domain([0, d3.max(categories, d => d.count) * 1.1])
      .nice()
      .range([height, 0]);

    const colorScale = d3.scaleOrdinal()
      .domain(categories.map(d => d.range))
      .range(['#10b981', '#3b82f6', '#f59e0b', '#ef4444']);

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
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Bars
    svg.selectAll('.bar')
      .data(categories)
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
      .data(categories)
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

    // Axis labels
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height + 45)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .style('fill', '#6b7280')
      .text('Bacteria Count (CFU/100ml)');

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Bacterial Contamination Distribution');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-teal-600 mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading water testing analytics...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const statCards = [
    {
      title: 'Total Tests',
      value: stats.totalTests.toLocaleString(),
      icon: Beaker,
      color: 'from-teal-500 to-teal-600',
      bgColor: 'bg-teal-50',
      textColor: 'text-teal-600'
    },
    {
      title: 'Passed',
      value: stats.passedTests.toLocaleString(),
      icon: CheckCircle,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600'
    },
    {
      title: 'Failed',
      value: stats.failedTests.toLocaleString(),
      icon: XCircle,
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-50',
      textColor: 'text-red-600'
    },
    {
      title: 'Pass Rate',
      value: `${stats.passRate.toFixed(1)}%`,
      icon: Activity,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600'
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
          <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-2">
            Water Testing Analytics
          </h1>
          <p className="text-gray-600">TCL & Biological Sample Analysis Dashboard</p>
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
          {/* Test Result Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={testResultChartRef} className="w-full"></div>
          </motion.div>

          {/* pH Distribution */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={phDistributionRef} className="w-full"></div>
          </motion.div>

          {/* Chemical Parameters */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={chemicalParamsRef} className="w-full"></div>
          </motion.div>

          {/* Bacteria Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={bacteriaChartRef} className="w-full"></div>
          </motion.div>

          {/* Trend Line */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={trendLineRef} className="w-full"></div>
          </motion.div>

          {/* Taluka Comparison */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.9 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={talukaComparisonRef} className="w-full"></div>
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
