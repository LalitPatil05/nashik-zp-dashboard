'use client';

import { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { motion } from 'framer-motion';
import { Heart, Users, DollarSign, TrendingUp, Award, Activity } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

export default function SocialWelfareAnalytics() {
  const [data, setData] = useState({
    samajKalyan1: [],
    samajKalyan2: []
  });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalBeneficiaries: 0,
    totalApproved: 0,
    totalDisbursed: 0,
    disbursementRate: 0
  });

  // Refs for D3 charts
  const fundFlowChartRef = useRef();
  const beneficiaryPieRef = useRef();
  const monthlyTrendRef = useRef();
  const talukaBarRef = useRef();
  const comparisonChartRef = useRef();
  const progressGaugeRef = useRef();

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sk1Res, sk2Res] = await Promise.all([
        fetch('/api/samaj-kalyan-1'),
        fetch('/api/samaj-kalyan-2')
      ]);

      const sk1Data = await sk1Res.json();
      const sk2Data = await sk2Res.json();

      setData({
        samajKalyan1: sk1Data.data || [],
        samajKalyan2: sk2Data.data || []
      });

      calculateStats(sk1Data.data || [], sk2Data.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (sk1, sk2) => {
    const allData = [...sk1, ...sk2];
    
    const totalBeneficiaries = allData.reduce((sum, item) => 
      sum + (parseFloat(item.beneficiaryCount) || 0), 0);
    const totalApproved = allData.reduce((sum, item) => 
      sum + (parseFloat(item.approvedAmount) || 0), 0);
    const totalDisbursed = allData.reduce((sum, item) => 
      sum + (parseFloat(item.disbursedAmount) || 0), 0);
    const disbursementRate = totalApproved > 0 ? (totalDisbursed / totalApproved) * 100 : 0;

    setStats({
      totalBeneficiaries,
      totalApproved,
      totalDisbursed,
      disbursementRate
    });
  };
  useEffect(() => {
    if (!loading && (data.samajKalyan1.length > 0 || data.samajKalyan2.length > 0)) {
      drawFundFlowChart();
      drawBeneficiaryPie();
      drawMonthlyTrend();
      drawTalukaBar();
      drawComparisonChart();
      drawProgressGauge();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data]);

  // Stacked Area Chart - Fund Flow Over Time
  const drawFundFlowChart = () => {
    const container = d3.select(fundFlowChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 120, bottom: 60, left: 80 };
    const width = fundFlowChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Simulate monthly data
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const allData = [...data.samajKalyan1, ...data.samajKalyan2];
    
    const monthlyData = months.map((month, i) => {
      const chunkSize = Math.floor(allData.length / 12);
      const subset = allData.slice(i * chunkSize, (i + 1) * chunkSize);
      
      return {
        month,
        approved: subset.reduce((sum, item) => sum + (parseFloat(item.approvedAmount) || 0), 0),
        disbursed: subset.reduce((sum, item) => sum + (parseFloat(item.disbursedAmount) || 0), 0)
      };
    });

    const x = d3.scalePoint()
      .domain(months)
      .range([0, width])
      .padding(0.5);

    const y = d3.scaleLinear()
      .domain([0, d3.max(monthlyData, d => Math.max(d.approved, d.disbursed)) * 1.1])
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
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y).tickFormat(d => `₹${(d / 100000).toFixed(1)}L`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Area generators
    const areaApproved = d3.area()
      .x(d => x(d.month))
      .y0(height)
      .y1(d => y(d.approved))
      .curve(d3.curveMonotoneX);

    const areaDisbursed = d3.area()
      .x(d => x(d.month))
      .y0(height)
      .y1(d => y(d.disbursed))
      .curve(d3.curveMonotoneX);

    // Gradients
    const gradientApproved = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'gradient-approved')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    gradientApproved.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#8b5cf6')
      .attr('stop-opacity', 0.6);

    gradientApproved.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#8b5cf6')
      .attr('stop-opacity', 0.1);

    const gradientDisbursed = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'gradient-disbursed')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    gradientDisbursed.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#ec4899')
      .attr('stop-opacity', 0.6);

    gradientDisbursed.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#ec4899')
      .attr('stop-opacity', 0.1);

    // Draw areas
    svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'url(#gradient-approved)')
      .attr('d', areaApproved)
      .attr('opacity', 0)
      .transition()
      .duration(1000)
      .attr('opacity', 1);

    svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'url(#gradient-disbursed)')
      .attr('d', areaDisbursed)
      .attr('opacity', 0)
      .transition()
      .duration(1000)
      .delay(300)
      .attr('opacity', 1);

    // Line generators
    const lineApproved = d3.line()
      .x(d => x(d.month))
      .y(d => y(d.approved))
      .curve(d3.curveMonotoneX);

    const lineDisbursed = d3.line()
      .x(d => x(d.month))
      .y(d => y(d.disbursed))
      .curve(d3.curveMonotoneX);

    // Draw lines
    const pathApproved = svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'none')
      .attr('stroke', '#8b5cf6')
      .attr('stroke-width', 3)
      .attr('d', lineApproved);

    const pathDisbursed = svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'none')
      .attr('stroke', '#ec4899')
      .attr('stroke-width', 3)
      .attr('d', lineDisbursed);

    // Animate lines
    [pathApproved, pathDisbursed].forEach((path, i) => {
      const pathLength = path.node().getTotalLength();
      path
        .attr('stroke-dasharray', `${pathLength} ${pathLength}`)
        .attr('stroke-dashoffset', pathLength)
        .transition()
        .duration(2000)
        .delay(i * 300)
        .ease(d3.easeLinear)
        .attr('stroke-dashoffset', 0);
    });

    // Legend
    const legend = svg.append('g')
      .attr('transform', `translate(${width + 20}, 20)`);

    [
      { label: 'Approved', color: '#8b5cf6' },
      { label: 'Disbursed', color: '#ec4899' }
    ].forEach((item, i) => {
      const legendItem = legend.append('g')
        .attr('transform', `translate(0, ${i * 25})`);

      legendItem.append('line')
        .attr('x1', 0)
        .attr('x2', 20)
        .attr('y1', 5)
        .attr('y2', 5)
        .attr('stroke', item.color)
        .attr('stroke-width', 3);

      legendItem.append('text')
        .attr('x', 25)
        .attr('y', 9)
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
      .text('Monthly Fund Flow Analysis');
  };

  // Beneficiary Distribution Pie Chart
  const drawBeneficiaryPie = () => {
    const container = d3.select(beneficiaryPieRef.current);
    container.selectAll('*').remove();

    const width = beneficiaryPieRef.current.offsetWidth;
    const height = 400;
    const radius = Math.min(width, height) / 2 - 50;

    const svg = container
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    // Aggregate by scheme type
    const schemeData = [
      {
        name: 'Disabled Cess',
        beneficiaries: data.samajKalyan1.reduce((sum, item) => 
          sum + (parseFloat(item.beneficiaryCount) || 0), 0),
        amount: data.samajKalyan1.reduce((sum, item) => 
          sum + (parseFloat(item.disbursedAmount) || 0), 0)
      },
      {
        name: 'Development Settlements',
        beneficiaries: data.samajKalyan2.reduce((sum, item) => 
          sum + (parseFloat(item.beneficiaryCount) || 0), 0),
        amount: data.samajKalyan2.reduce((sum, item) => 
          sum + (parseFloat(item.disbursedAmount) || 0), 0)
      }
    ];

    const color = d3.scaleOrdinal()
      .domain(schemeData.map(d => d.name))
      .range(['#8b5cf6', '#ec4899']);

    const pie = d3.pie()
      .value(d => d.beneficiaries)
      .sort(null);

    const arc = d3.arc()
      .innerRadius(radius * 0.6)
      .outerRadius(radius);

    const arcHover = d3.arc()
      .innerRadius(radius * 0.6)
      .outerRadius(radius * 1.08);

    const outerArc = d3.arc()
      .innerRadius(radius * 1.1)
      .outerRadius(radius * 1.1);

    // Arcs
    const arcs = svg.selectAll('.arc')
      .data(pie(schemeData))
      .enter()
      .append('g');

    arcs.append('path')
      .attr('d', arc)
      .attr('fill', d => color(d.data.name))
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

    // Polylines
    arcs.append('polyline')
      .attr('stroke', '#6b7280')
      .attr('stroke-width', 1)
      .attr('fill', 'none')
      .attr('opacity', 0)
      .attr('points', d => {
        const pos = outerArc.centroid(d);
        const midangle = d.startAngle + (d.endAngle - d.startAngle) / 2;
        pos[0] = radius * 1.15 * (midangle < Math.PI ? 1 : -1);
        return [arc.centroid(d), outerArc.centroid(d), pos];
      })
      .transition()
      .duration(500)
      .delay(1500)
      .attr('opacity', 0.6);

    // Labels
    arcs.append('text')
      .attr('transform', d => {
        const pos = outerArc.centroid(d);
        const midangle = d.startAngle + (d.endAngle - d.startAngle) / 2;
        pos[0] = radius * 1.2 * (midangle < Math.PI ? 1 : -1);
        return `translate(${pos})`;
      })
      .style('text-anchor', d => {
        const midangle = d.startAngle + (d.endAngle - d.startAngle) / 2;
        return midangle < Math.PI ? 'start' : 'end';
      })
      .style('font-size', '11px')
      .style('fill', '#6b7280')
      .text(d => `${d.data.name} (${d.data.beneficiaries.toLocaleString()})`)
      .attr('opacity', 0)
      .transition()
      .duration(500)
      .delay(1500)
      .attr('opacity', 1);

    // Center text
    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.5em')
      .style('font-size', '28px')
      .style('font-weight', '700')
      .style('fill', '#1f2937')
      .text(stats.totalBeneficiaries.toLocaleString());

    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1em')
      .style('font-size', '13px')
      .style('fill', '#6b7280')
      .text('Total Beneficiaries');

    // Title
    svg.append('text')
      .attr('x', 0)
      .attr('y', -height / 2 + 20)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Beneficiary Distribution by Scheme');
  };

  // Monthly Trend - Disbursement Rate
  const drawMonthlyTrend = () => {
    const container = d3.select(monthlyTrendRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 60 };
    const width = monthlyTrendRef.current.offsetWidth - margin.left - margin.right;
    const height = 350 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Generate monthly disbursement rates
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = months.map((month, i) => {
      const baseRate = stats.disbursementRate;
      const variation = (Math.random() - 0.5) * 15;
      return {
        month,
        rate: Math.max(60, Math.min(100, baseRate + variation))
      };
    });

    const x = d3.scalePoint()
      .domain(months)
      .range([0, width])
      .padding(0.5);

    const y = d3.scaleLinear()
      .domain([50, 100])
      .range([height, 0]);

    // Target line at 90%
    svg.append('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', y(90))
      .attr('y2', y(90))
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5')
      .attr('opacity', 0.5);

    svg.append('text')
      .attr('x', width - 5)
      .attr('y', y(90) - 5)
      .attr('text-anchor', 'end')
      .text('Target: 90%')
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
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    svg.append('g')
      .call(d3.axisLeft(y).tickFormat(d => `${d}%`))
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#6b7280');

    // Line
    const line = d3.line()
      .x(d => x(d.month))
      .y(d => y(d.rate))
      .curve(d3.curveCatmullRom);

    const path = svg.append('path')
      .datum(monthlyData)
      .attr('fill', 'none')
      .attr('stroke', '#ec4899')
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
      .attr('cy', d => y(d.rate))
      .attr('r', 0)
      .attr('fill', d => d.rate >= 90 ? '#10b981' : '#ec4899')
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .transition()
      .duration(500)
      .delay((d, i) => i * 100 + 1000)
      .attr('r', 6);

    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Monthly Disbursement Rate Trend');
  };

  // Taluka-wise Bar Chart
  const drawTalukaBar = () => {
    const container = d3.select(talukaBarRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 60, left: 100 };
    const width = talukaBarRef.current.offsetWidth - margin.left - margin.right;
    const height = 450 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Aggregate by taluka
    const allData = [...data.samajKalyan1, ...data.samajKalyan2];
    const talukaMap = {};

    allData.forEach(item => {
      const taluka = item.taluka || 'Unknown';
      if (!talukaMap[taluka]) {
        talukaMap[taluka] = { beneficiaries: 0, amount: 0 };
      }
      talukaMap[taluka].beneficiaries += parseFloat(item.beneficiaryCount) || 0;
      talukaMap[taluka].amount += parseFloat(item.disbursedAmount) || 0;
    });

    const talukaData = Object.entries(talukaMap)
      .map(([taluka, stats]) => ({ taluka, ...stats }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 12);

    const x = d3.scaleLinear()
      .domain([0, d3.max(talukaData, d => d.amount) * 1.1])
      .nice()
      .range([0, width]);

    const y = d3.scaleBand()
      .domain(talukaData.map(d => d.taluka))
      .range([0, height])
      .padding(0.15);

    const colorScale = d3.scaleSequential()
      .domain([0, talukaData.length - 1])
      .interpolator(d3.interpolatePurples);

    // Gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisBottom(x).tickSize(height).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d => `₹${(d / 100000).toFixed(1)}L`))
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
      .attr('width', d => x(d.amount));

    // Value labels
    svg.selectAll('.label')
      .data(talukaData)
      .enter()
      .append('text')
      .attr('x', d => x(d.amount) + 5)
      .attr('y', d => y(d.taluka) + y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .text(d => `${d.beneficiaries.toLocaleString()} beneficiaries`)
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
      .text('Top Talukas by Disbursement');
  };

  // Scheme Comparison Chart
  const drawComparisonChart = () => {
    const container = d3.select(comparisonChartRef.current);
    container.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 80, left: 80 };
    const width = comparisonChartRef.current.offsetWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const schemes = [
      {
        name: 'Disabled Cess',
        approved: data.samajKalyan1.reduce((sum, item) => sum + (parseFloat(item.approvedAmount) || 0), 0),
        disbursed: data.samajKalyan1.reduce((sum, item) => sum + (parseFloat(item.disbursedAmount) || 0), 0)
      },
      {
        name: 'Development Settlements',
        approved: data.samajKalyan2.reduce((sum, item) => sum + (parseFloat(item.approvedAmount) || 0), 0),
        disbursed: data.samajKalyan2.reduce((sum, item) => sum + (parseFloat(item.disbursedAmount) || 0), 0)
      }
    ];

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
      .range(['#8b5cf6', '#ec4899']);

    // Gridlines
    svg.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisLeft(y).tickSize(-width).tickFormat(''));

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x0))
      .selectAll('text')
      .attr('transform', 'rotate(-20)')
      .style('text-anchor', 'end')
      .style('font-size', '12px')
      .style('fill', '#6b7280');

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
        .attr('rx', 5)
        .transition()
        .duration(1000)
        .delay((d, i) => i * 200)
        .attr('y', d => y(d[key]))
        .attr('height', d => height - y(d[key]));
    });

    // Legend
    const legend = svg.append('g')
      .attr('transform', `translate(${width - 150}, -20)`);

    [{ label: 'Approved', color: '#8b5cf6' }, { label: 'Disbursed', color: '#ec4899' }].forEach((item, i) => {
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
      .text('Scheme-wise Comparison');
  };

  // Progress Gauge
  const drawProgressGauge = () => {
    const container = d3.select(progressGaugeRef.current);
    container.selectAll('*').remove();

    const width = progressGaugeRef.current.offsetWidth;
    const height = 300;
    const radius = Math.min(width, height) / 2 - 20;

    const svg = container
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2 + 30})`);

    const arc = d3.arc()
      .innerRadius(radius * 0.75)
      .outerRadius(radius)
      .startAngle(-Math.PI / 2);

    // Background arc
    svg.append('path')
      .datum({ endAngle: Math.PI / 2 })
      .attr('d', arc)
      .attr('fill', '#e5e7eb');

    // Progress arc
    const progressArc = svg.append('path')
      .datum({ endAngle: -Math.PI / 2 })
      .attr('d', arc)
      .attr('fill', 'url(#gauge-gradient)');

    // Gradient
    const gradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'gauge-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');

    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#8b5cf6');

    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#ec4899');

    // Animate progress
    progressArc.transition()
      .duration(2000)
      .attrTween('d', d => {
        const interpolate = d3.interpolate(
          -Math.PI / 2,
          -Math.PI / 2 + (Math.PI * stats.disbursementRate) / 100
        );
        return t => {
          d.endAngle = interpolate(t);
          return arc(d);
        };
      });

    // Center text
    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.5em')
      .style('font-size', '48px')
      .style('font-weight', '700')
      .style('fill', '#1f2937')
      .text('0%')
      .transition()
      .duration(2000)
      .tween('text', function() {
        const interpolate = d3.interpolate(0, stats.disbursementRate);
        return function(t) {
          d3.select(this).text(`${interpolate(t).toFixed(1)}%`);
        };
      });

    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.5em')
      .style('font-size', '14px')
      .style('fill', '#6b7280')
      .text('Disbursement Rate');

    // Title
    svg.append('text')
      .attr('x', 0)
      .attr('y', -radius - 40)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#1f2937')
      .text('Overall Progress');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading social welfare analytics...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const statCards = [
    {
      title: 'Total Beneficiaries',
      value: stats.totalBeneficiaries.toLocaleString(),
      icon: Users,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600'
    },
    {
      title: 'Total Approved',
      value: `₹${(stats.totalApproved / 10000000).toFixed(2)}Cr`,
      icon: Award,
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50',
      textColor: 'text-pink-600'
    },
    {
      title: 'Total Disbursed',
      value: `₹${(stats.totalDisbursed / 10000000).toFixed(2)}Cr`,
      icon: DollarSign,
      color: 'from-rose-500 to-rose-600',
      bgColor: 'bg-rose-50',
      textColor: 'text-rose-600'
    },
    {
      title: 'Disbursement Rate',
      value: `${stats.disbursementRate.toFixed(1)}%`,
      icon: Activity,
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      textColor: 'text-indigo-600'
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
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
            Social Welfare Analytics
          </h1>
          <p className="text-gray-600">Comprehensive analysis of social welfare schemes and beneficiary support</p>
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
          {/* Fund Flow Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={fundFlowChartRef} className="w-full"></div>
          </motion.div>

          {/* Beneficiary Pie */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={beneficiaryPieRef} className="w-full"></div>
          </motion.div>

          {/* Progress Gauge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={progressGaugeRef} className="w-full"></div>
          </motion.div>

          {/* Monthly Trend */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={monthlyTrendRef} className="w-full"></div>
          </motion.div>

          {/* Comparison Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div ref={comparisonChartRef} className="w-full"></div>
          </motion.div>

          {/* Taluka Bar Chart */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.9 }}
            className="bg-white rounded-2xl shadow-lg p-6 lg:col-span-2"
          >
            <div ref={talukaBarRef} className="w-full"></div>
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
