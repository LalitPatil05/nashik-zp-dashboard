/**
 * Data Processing Utilities for Analytics Dashboards
 * Handles aggregation, formatting, and transformation of data
 */

/**
 * Format currency in Indian Rupees with Lakhs/Crores
 */
export const formatCurrency = (amount, format = 'full') => {
  const num = parseFloat(amount) || 0;
  
  if (format === 'lakhs') {
    const lakhs = num / 100000;
    return `₹${lakhs.toFixed(2)}L`;
  }
  
  if (format === 'crores') {
    const crores = num / 10000000;
    return `₹${crores.toFixed(2)}Cr`;
  }
  
  if (format === 'auto') {
    if (num >= 10000000) {
      return `₹${(num / 10000000).toFixed(2)}Cr`;
    } else if (num >= 100000) {
      return `₹${(num / 100000).toFixed(2)}L`;
    }
  }
  
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(num);
};

/**
 * Format number with Indian locale
 */
export const formatNumber = (num) => {
  return new Intl.NumberFormat('en-IN').format(num || 0);
};

/**
 * Format percentage with fixed decimal precision
 */
export const formatPercentage = (value, decimals = 1) => {
  const numeric = typeof value === 'number' ? value : parseFloat(value) || 0;
  return `${numeric.toFixed(decimals)}%`;
};

/**
 * Parse currency string to number
 */
export const parseCurrency = (str) => {
  if (typeof str === 'number') return str;
  if (!str) return 0;
  return parseFloat(str.toString().replace(/[^0-9.-]/g, '')) || 0;
};

/**
 * Group data by taluka and aggregate amounts
 */
export const groupByTaluka = (data, amountField = 'Approved Subsidy (In Rs.)') => {
  const grouped = {};
  
  data.forEach(item => {
    const taluka = item.Taluka || item.taluka || item.talukaName || item.Block || item.block || 'Unknown';
    if (!grouped[taluka]) {
      grouped[taluka] = {
        taluka,
        count: 0,
        approved: 0,
        disbursed: 0,
        pending: 0
      };
    }
    
    grouped[taluka].count++;
    const approved = parseCurrency(item['Approved Subsidy (In Rs.)'] || item.approvedSubsidy || item.approved || 0);
    const disbursed = parseCurrency(item['Fund Disbursed (In Rs.)'] || item.fundDisbursed || item.disbursed || 0);
    
    grouped[taluka].approved += approved;
    grouped[taluka].disbursed += disbursed;
    grouped[taluka].pending += (approved - disbursed);
  });
  
  return Object.values(grouped);
};

/**
 * Group data by status
 */
export const groupByStatus = (data) => {
  const grouped = {};
  
  data.forEach(item => {
    const status = item.Status || item.status || 'Unknown';
    if (!grouped[status]) {
      grouped[status] = {
        status,
        count: 0,
        approved: 0,
        disbursed: 0
      };
    }
    
    grouped[status].count++;
    grouped[status].approved += parseCurrency(item['Approved Subsidy (In Rs.)'] || item.approvedSubsidy || 0);
    grouped[status].disbursed += parseCurrency(item['Fund Disbursed (In Rs.)'] || item.fundDisbursed || 0);
  });
  
  return Object.values(grouped);
};

/**
 * Group data by taluka and status (for stacked charts)
 */
export const groupByTalukaAndStatus = (data) => {
  const grouped = {};
  
  data.forEach(item => {
    const taluka = item.Taluka || item.taluka || item.talukaName || item.Block || item.block || 'Unknown';
    const status = item.Status || item.status || 'Unknown';
    
    if (!grouped[taluka]) {
      grouped[taluka] = {
        taluka,
        statuses: {}
      };
    }
    
    if (!grouped[taluka].statuses[status]) {
      grouped[taluka].statuses[status] = 0;
    }
    
    grouped[taluka].statuses[status]++;
  });
  
  return grouped;
};

/**
 * Calculate KPIs for agriculture schemes
 */
export const calculateAgricultureKPIs = (data) => {
  let totalBeneficiaries = data.length;
  let totalApproved = 0;
  let totalDisbursed = 0;
  let totalPending = 0;
  
  data.forEach(item => {
    const approved = parseCurrency(item['Approved Subsidy (In Rs.)'] || item.approvedSubsidy || 0);
    const disbursed = parseCurrency(item['Fund Disbursed (In Rs.)'] || item.fundDisbursed || 0);
    
    totalApproved += approved;
    totalDisbursed += disbursed;
    totalPending += (approved - disbursed);
  });
  
  return {
    totalBeneficiaries,
    totalApproved,
    totalDisbursed,
    totalPending,
    completionRate: totalApproved > 0 ? (totalDisbursed / totalApproved * 100) : 0
  };
};

const AGRICULTURE_STAGE_ORDER = [
  'Disbursed',
  'Processing',
  'Approval Pending',
  'Applicant Action',
  'Rejected'
];

const AGRICULTURE_STAGE_PATTERNS = [
  { stage: 'Disbursed', patterns: [/disbursed/i, /completed/i, /payment/i, /paid/i] },
  { stage: 'Approval Pending', patterns: [/approval/i, /sanction/i, /scrutiny/i, /verification/i] },
  { stage: 'Applicant Action', patterns: [/upload/i, /sent back/i, /applicant/i, /document/i, /invoice/i] },
  { stage: 'Rejected', patterns: [/reject/i, /cancel/i, /denied/i] },
  { stage: 'Processing', patterns: [/process/i, /review/i, /pending/i, /desk/i] }
];

export const normalizeAgricultureStatus = (status = '') => {
  const trimmed = status ? status.toString().trim() : '';
  if (!trimmed) {
    return 'Processing';
  }

  for (const { stage, patterns } of AGRICULTURE_STAGE_PATTERNS) {
    if (patterns.some(pattern => pattern.test(trimmed))) {
      return stage;
    }
  }

  return 'Processing';
};

const ensureStageEntry = (container, stage) => {
  if (!container[stage]) {
    container[stage] = {
      stage,
      beneficiaries: 0,
      approved: 0,
      disbursed: 0,
      pending: 0
    };
  }
  return container[stage];
};

export const prepareAgricultureAnalytics = (records = []) => {
  if (!records || records.length === 0) {
    return {
      kpis: {
        totalBeneficiaries: 0,
        totalApproved: 0,
        totalDisbursed: 0,
        totalPending: 0,
        completionRate: 0,
        avgTicketSize: 0,
        followUpCases: 0,
        sentBackCases: 0
      },
      stageOrder: AGRICULTURE_STAGE_ORDER,
      stageSummary: [],
      stageDistribution: {
        labels: [],
        beneficiaries: []
      },
      stageAmountSeries: {
        categories: [],
        series: []
      },
      talukaSummary: [],
      talukaStackedSeries: {
        categories: [],
        series: []
      },
      attentionList: []
    };
  }

  const stageSummaryMap = {};
  const talukaMap = new Map();
  const villageMap = new Map();

  let totalBeneficiaries = 0;
  let totalApproved = 0;
  let totalDisbursed = 0;
  let followUpCases = 0;
  let sentBackCases = 0;

  records.forEach(item => {
    totalBeneficiaries += 1;

    const taluka = item.Taluka || item.taluka || item.talukaName || item.Block || item.block || 'Unknown';
    const village = item.Village || item.village || '—';
    const status = item.Status || item.status || '';

    const approved = parseCurrency(item['Approved Subsidy (In Rs.)'] || item.approvedSubsidy || 0);
    const disbursed = parseCurrency(item['Fund Disbursed (In Rs.)'] || item.fundDisbursed || 0);
    const pending = Math.max(approved - disbursed, 0);

    totalApproved += approved;
    totalDisbursed += disbursed;

    const stage = normalizeAgricultureStatus(status);
    const statusLower = status.toString().toLowerCase();

    if (/upload|document|invoice|sent back|physical verification/i.test(statusLower)) {
      followUpCases += 1;
    }

    if (statusLower.includes('sent back')) {
      sentBackCases += 1;
    }

    const stageEntry = ensureStageEntry(stageSummaryMap, stage);
    stageEntry.beneficiaries += 1;
    stageEntry.approved += approved;
    stageEntry.disbursed += disbursed;
    stageEntry.pending += pending;

    if (!talukaMap.has(taluka)) {
      talukaMap.set(taluka, {
        taluka,
        beneficiaries: 0,
        approved: 0,
        disbursed: 0,
        pending: 0,
        stageCounts: {},
        stagePending: {}
      });
    }

    const talukaEntry = talukaMap.get(taluka);
    talukaEntry.beneficiaries += 1;
    talukaEntry.approved += approved;
    talukaEntry.disbursed += disbursed;
    talukaEntry.pending += pending;
    talukaEntry.stageCounts[stage] = (talukaEntry.stageCounts[stage] || 0) + 1;
    talukaEntry.stagePending[stage] = (talukaEntry.stagePending[stage] || 0) + pending;

    const villageKey = `${taluka}::${village}`;
    if (!villageMap.has(villageKey)) {
      villageMap.set(villageKey, {
        taluka,
        village,
        beneficiaries: 0,
        approved: 0,
        disbursed: 0,
        pending: 0,
        stageCounts: {},
        statuses: new Set()
      });
    }

    const villageEntry = villageMap.get(villageKey);
    villageEntry.beneficiaries += 1;
    villageEntry.approved += approved;
    villageEntry.disbursed += disbursed;
    villageEntry.pending += pending;
    villageEntry.stageCounts[stage] = (villageEntry.stageCounts[stage] || 0) + 1;
    if (status) {
      villageEntry.statuses.add(status.trim());
    }
  });

  const totalPending = Math.max(totalApproved - totalDisbursed, 0);
  const completionRate = totalApproved > 0 ? (totalDisbursed / totalApproved) * 100 : 0;
  const avgTicketSize = totalBeneficiaries > 0 ? totalApproved / totalBeneficiaries : 0;

  const stageSummary = AGRICULTURE_STAGE_ORDER.map(stage => {
    const entry = stageSummaryMap[stage];
    return entry || {
      stage,
      beneficiaries: 0,
      approved: 0,
      disbursed: 0,
      pending: 0
    };
  }).filter(entry => entry.beneficiaries > 0 || records.length === 0)
    .map(entry => ({
      ...entry,
      approved: Number(entry.approved),
      disbursed: Number(entry.disbursed),
      pending: Number(entry.pending)
    }));

  const stageDistribution = {
    labels: stageSummary.map(entry => entry.stage),
    beneficiaries: stageSummary.map(entry => entry.beneficiaries)
  };

  const stageAmountSeries = {
    categories: stageSummary.map(entry => entry.stage),
    series: [
      {
        name: 'Disbursed Amount',
        data: stageSummary.map(entry => Number(entry.disbursed))
      },
      {
        name: 'Pending Amount',
        data: stageSummary.map(entry => Number(entry.pending))
      }
    ]
  };

  const talukaSummary = Array.from(talukaMap.values()).map(entry => ({
    ...entry,
    completionRate: entry.approved > 0 ? (entry.disbursed / entry.approved) * 100 : 0
  })).sort((a, b) => b.pending - a.pending);

  const topTalukas = talukaSummary.slice(0, 8);

  const talukaStackedSeries = {
    categories: topTalukas.map(entry => entry.taluka),
    series: AGRICULTURE_STAGE_ORDER.map(stage => ({
      name: stage,
      data: topTalukas.map(entry => {
        const total = entry.beneficiaries || 0;
        const stageCount = entry.stageCounts[stage] || 0;
        if (!total) return 0;
        return Number(((stageCount / total) * 100).toFixed(2));
      })
    }))
  };

  const attentionList = Array.from(villageMap.values()).map(entry => {
    const dominantStage = AGRICULTURE_STAGE_ORDER.find(stage => entry.stageCounts[stage]) || 'Processing';
    const statusSamples = Array.from(entry.statuses).slice(0, 3).join(', ');
    return {
      taluka: entry.taluka,
      village: entry.village,
      beneficiaries: entry.beneficiaries,
      approved: entry.approved,
      disbursed: entry.disbursed,
      pending: entry.pending,
      dominantStage,
      statusSamples
    };
  }).filter(entry => entry.pending > 0 || entry.dominantStage !== 'Disbursed')
    .sort((a, b) => b.pending - a.pending)
    .slice(0, 40);

  return {
    kpis: {
      totalBeneficiaries,
      totalApproved,
      totalDisbursed,
      totalPending,
      completionRate,
      avgTicketSize,
      followUpCases,
      sentBackCases
    },
    stageOrder: AGRICULTURE_STAGE_ORDER,
    stageSummary,
    stageDistribution,
    stageAmountSeries,
    talukaSummary,
    talukaStackedSeries,
    attentionList
  };
};

/**
 * Calculate KPIs for JJM schemes
 */
export const calculateJJMKPIs = (data) => {
  let villagesCovered = new Set();
  let houseConnectionsProvided = 0;
  let houseConnectionsPlanned = 0;
  let totalExpenditure = 0;
  
  data.forEach(item => {
    const village = item.Village || item.village;
    if (village) villagesCovered.add(village);
    
    houseConnectionsProvided += parseInt(item['House connections provided'] || item.houseConnectionsProvided || 0);
    houseConnectionsPlanned += parseInt(item['House connections planned'] || item.houseConnectionsPlanned || 0);
    
    // Handle both lakhs format and direct number
    const expenditure = item['Total expenditure'] || item.totalExpenditure || 0;
    totalExpenditure += parseFloat(expenditure);
  });
  
  const capexPerConnection = houseConnectionsProvided > 0 
    ? totalExpenditure / houseConnectionsProvided 
    : 0;
  
  return {
    villagesCovered: villagesCovered.size,
    houseConnectionsProvided,
    houseConnectionsPlanned,
    totalExpenditure,
    capexPerConnection
  };
};

/**
 * Calculate KPIs for water quality testing
 */
export const calculateWaterQualityKPIs = (data, type = 'biological') => {
  let totalTested = 0;
  let totalContaminated = 0;
  
  data.forEach(item => {
    if (type === 'biological') {
      // For database: count records as tested, contaminated based on quality status
      if (item.qualityStatus !== undefined) {
        totalTested++;
        if (item.qualityStatus === 'Poor' || item.qualityStatus === 'Contaminated') {
          totalContaminated++;
        }
      } else {
        // For CSV data
        totalTested += parseInt(item['Tapaslele Namune'] || item['Tested Samples'] || 0);
        totalContaminated += parseInt(item['Dooshit namoone'] || item['Contaminated'] || 0);
      }
    } else if (type === 'tcl') {
      // For database: count records as samples
      if (item.testResult !== undefined) {
        totalTested++;
        if (item.testResult === 'Failed' || (item.chloride && item.chloride < 20)) {
          totalContaminated++;
        }
      } else {
        // For CSV data
        totalTested += parseInt(item['ekun prapt TCL namune'] || item['Total TCL Samples'] || 0);
        totalContaminated += parseInt(item['mlorin matr 20 % peksa kami alele TCL namune'] || 0);
      }
    }
  });
  
  const avgContaminationRate = totalTested > 0 ? (totalContaminated / totalTested * 100) : 0;
  
  return {
    totalTested,
    totalContaminated,
    avgContaminationRate
  };
};

/**
 * Calculate KPIs for social welfare schemes
 */
export const calculateSocialWelfareKPIs = (data, type = 'disability') => {
  if (type === 'disability') {
    let totalApproved = 0;
    let paidAtLeastOnce = 0;
    let fullyCompleted = 0;
    let notStarted = 0;
    
    data.forEach(item => {
      totalApproved += parseInt(item['Manjur labharti sankhya'] || 0);
      paidAtLeastOnce += parseInt(item['Ada labharthi pahila hapta'] || 0);
      fullyCompleted += parseInt(item['Ada labharthi tisara hapta'] || 0);
      const incomplete = parseInt(item['Gharakul Apurna -  radr'] || 0);
      notStarted += incomplete;
    });
    
    const startedRate = totalApproved > 0 ? (paidAtLeastOnce / totalApproved * 100) : 0;
    const completionRate = totalApproved > 0 ? (fullyCompleted / totalApproved * 100) : 0;
    
    return {
      totalApproved,
      paidAtLeastOnce,
      startedRate,
      fullyCompleted,
      notStarted,
      completionRate
    };
  } else if (type === 'settlement') {
    let totalSanctioned = 0;
    let projectCount = 0;
    let final10Pending = 0;
    
    data.forEach(item => {
      const sanctioned = parseCurrency(item['Prasasakiya manyata manjur rakkam'] || item.grantAmount || 0);
      totalSanctioned += sanctioned;
      projectCount++;
      
      const status = item.shera || item.status || '';
      if (status.includes('अप्राप्त') || status.includes('pending') || status.includes('Final 10% Pending')) {
        final10Pending++;
      }
    });
    
    const avgSanctionedPerWork = projectCount > 0 ? totalSanctioned / projectCount : 0;
    const final10PendingPct = projectCount > 0 ? (final10Pending / projectCount * 100) : 0;
    
    return {
      totalSanctioned,
      avgSanctionedPerWork,
      final10Pending,
      final10PendingPct
    };
  }
};

/**
 * Group JJM data by water source
 */
export const groupByWaterSource = (data) => {
  const grouped = {};
  
  data.forEach(item => {
    const source = item['Source Type'] || item.sourceType || 'Unknown';
    if (!grouped[source]) {
      grouped[source] = {
        source,
        count: 0,
        expenditure: 0
      };
    }
    
    grouped[source].count++;
    const expenditure = item['Total expenditure'] || item.totalExpenditure || 0;
    grouped[source].expenditure += parseFloat(expenditure);
  });
  
  return Object.values(grouped);
};

/**
 * Group JJM data by water distribution type
 */
export const groupByDistributionType = (data) => {
  const grouped = {};
  
  data.forEach(item => {
    const distribution = item['Water distribution'] || item.waterDistribution || 'Unknown';
    if (!grouped[distribution]) {
      grouped[distribution] = {
        distribution,
        count: 0,
        expenditure: 0
      };
    }
    
    grouped[distribution].count++;
    const expenditure = item['Total expenditure'] || item.totalExpenditure || 0;
    grouped[distribution].expenditure += parseFloat(expenditure);
  });
  
  return Object.values(grouped);
};

/**
 * Translate Marathi month to English
 */
export const translateMonth = (marathiMonth) => {
  const monthMap = {
    'एप्रिल': 'April',
    'मे': 'May',
    'जुन': 'June',
    'जुलै': 'July',
    'ऑगस्ट': 'August',
    'सप्टेंबर': 'September',
    'ऑक्टोबर': 'October',
    'नोव्हेंबर': 'November',
    'डिसेंबर': 'December',
    'जानेवारी': 'January',
    'फेब्रुवारी': 'February',
    'मार्च': 'March'
  };
  
  for (const [marathi, english] of Object.entries(monthMap)) {
    if (marathiMonth.includes(marathi)) {
      return english;
    }
  }
  
  return marathiMonth;
};

/**
 * Extract year from Marathi date string
 */
export const extractYear = (dateStr) => {
  const match = dateStr.match(/\d{4}/);
  return match ? match[0] : new Date().getFullYear().toString();
};

const ENGLISH_MONTH_ORDER = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

/**
 * Parse Marathi/English "Mahina" field into structured month metadata
 */
export const parseMahinaField = (mahinaInput = '') => {
  const raw = mahinaInput || '';
  if (!raw.trim()) {
    return {
      month: 'Unknown',
      year: '—',
      monthIndex: -1,
      shortLabel: 'Unknown',
      displayLabel: 'Unknown',
      sortKey: '0000-00'
    };
  }

  const englishMonth = translateMonth(raw) || raw;
  const baseMonth = englishMonth.split(' ')[0];
  const normalizedMonth = ENGLISH_MONTH_ORDER.includes(baseMonth)
    ? baseMonth
    : baseMonth.charAt(0).toUpperCase() + baseMonth.slice(1);
  const year = extractYear(raw);
  const monthIndex = ENGLISH_MONTH_ORDER.indexOf(normalizedMonth);
  const paddedMonth = monthIndex >= 0 ? String(monthIndex + 1).padStart(2, '0') : '01';
  const shortLabel = monthIndex >= 0
    ? `${normalizedMonth.slice(0, 3)} '${year.slice(-2)}`
    : `${normalizedMonth} ${year}`;

  return {
    month: normalizedMonth,
    year,
    monthIndex,
    shortLabel,
    displayLabel: `${normalizedMonth} ${year}`,
    sortKey: `${year}-${paddedMonth}`
  };
};

/**
 * Prepare data for 100% stacked bar chart
 */
export const prepareStackedData = (data, categoryField, stackField) => {
  const grouped = {};
  
  data.forEach(item => {
    const category = item[categoryField] || 'Unknown';
    const stack = item[stackField] || 'Unknown';
    
    if (!grouped[category]) {
      grouped[category] = {
        category,
        total: 0,
        stacks: {}
      };
    }
    
    if (!grouped[category].stacks[stack]) {
      grouped[category].stacks[stack] = 0;
    }
    
    grouped[category].stacks[stack]++;
    grouped[category].total++;
  });
  
  // Convert to percentages
  Object.values(grouped).forEach(cat => {
    Object.keys(cat.stacks).forEach(stack => {
      cat.stacks[stack] = (cat.stacks[stack] / cat.total * 100).toFixed(2);
    });
  });
  
  return grouped;
};

/**
 * Sort data by value descending
 */
export const sortByValue = (data, field, order = 'desc') => {
  return [...data].sort((a, b) => {
    const aVal = typeof a[field] === 'number' ? a[field] : parseCurrency(a[field]);
    const bVal = typeof b[field] === 'number' ? b[field] : parseCurrency(b[field]);
    
    return order === 'desc' ? bVal - aVal : aVal - bVal;
  });
};

/**
 * Extract distinct years present in water quality records
 */
export const extractYearsFromMahina = (data = []) => {
  const years = new Set();
  data.forEach(item => {
    let meta = parseMahinaField(
      item?.Mahina ||
      item?.mahina ||
      item?.monthLabel ||
      item?.month ||
      item?.waterSourceType ||
      item?.sampleType ||
      ''
    );
    if ((!meta?.year || !/\d{4}/.test(meta.year)) && item?.sampleDate) {
      const sampleDate = new Date(item.sampleDate);
      if (!Number.isNaN(sampleDate.getTime())) {
        meta = {
          ...meta,
          year: sampleDate.getFullYear().toString()
        };
      }
    }
    if (meta?.year) {
      years.add(meta.year);
    }
  });
  return Array.from(years)
    .filter(year => /\d{4}/.test(year))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
};

/**
 * Extract distinct taluka names from dataset
 */
export const extractTalukas = (data = []) => {
  const talukas = new Set();
  data.forEach(item => {
    const taluka = item?.Taluka || item?.taluka || item?.talukaName || item?.block || item?.Block;
    if (taluka) {
      talukas.add(taluka.trim());
    }
  });
  return Array.from(talukas).sort((a, b) => a.localeCompare(b));
};

export const classifyResidualChlorineStage = (failureRate = 0) => {
  const value = Number.isFinite(failureRate) ? failureRate : 0;
  if (value >= 20) return 'Critical';
  if (value >= 10) return 'Watch';
  if (value >= 5) return 'Caution';
  return 'Compliant';
};

export const prepareWaterTclAnalytics = (data = []) => {
  if (!Array.isArray(data) || data.length === 0) {
    return {
      kpis: {
        totalSamples: 0,
        totalBelowThreshold: 0,
        complianceRate: 0,
        failureRate: 0,
        alertCount: 0
      },
      stageSummary: [],
      monthlyCategories: [],
      monthlySeries: [],
      complianceTrendSeries: [],
      talukaBarCategories: [],
      talukaBarSeries: [],
      heatmapSeries: [],
      alertsList: [],
      talukaSummary: [],
      bestTaluka: null,
      worstTaluka: null,
      monthlyKeys: []
    };
  }

  let totalSamples = 0;
  let totalBelowThreshold = 0;
  let alertCount = 0;

  const monthlyMap = new Map();
  const talukaAggregate = new Map();
  const talukaMonthlyBreakdown = new Map();
  const stageBuckets = {
    Compliant: 0,
    Caution: 0,
    Watch: 0,
    Critical: 0
  };

  data.forEach(item => {
    const taluka = item?.Taluka || item?.taluka || item?.talukaName || item?.block || item?.Block || 'Unknown';
    let monthMeta = parseMahinaField(
      item?.Mahina ||
      item?.mahina ||
      item?.monthLabel ||
      item?.month ||
      item?.waterSourceType ||
      item?.sampleType ||
      ''
    );

    if ((monthMeta.monthIndex === -1 || monthMeta.sortKey === '0000-00') && item?.sampleDate) {
      const sampleDate = new Date(item.sampleDate);
      if (!Number.isNaN(sampleDate.getTime())) {
        const monthName = sampleDate.toLocaleString('en-US', { month: 'long' });
        const yearStr = sampleDate.getFullYear().toString();
        const monthIndex = sampleDate.getMonth();
        const paddedMonth = String(monthIndex + 1).padStart(2, '0');
        monthMeta = {
          month: monthName,
          year: yearStr,
          monthIndex,
          shortLabel: `${monthName.slice(0, 3)} '${yearStr.slice(-2)}`,
          displayLabel: `${monthName} ${yearStr}`,
          sortKey: `${yearStr}-${paddedMonth}`
        };
      }
    }

    const total = parseInt(
      item?.['ekun prapt TCL namune'] ??
      item?.totalTclSamples ??
      item?.totalSamples ??
      item?.samplesTested ??
      item?.testedSamples ??
      0,
      10
    ) || 0;

    const belowThreshold = parseInt(
      item?.['mlorin matr 20 % peksa kami alele TCL namune'] ??
      item?.belowThresholdSamples ??
      item?.failedSamples ??
      0,
      10
    ) || 0;

    const isSampleRecord = total === 0 && belowThreshold === 0 && (item?.testResult || item?.sampleDate);

    let computedTotal = total;
    let computedBelow = belowThreshold;

    if (isSampleRecord) {
      computedTotal = 1;
      const failed = (item?.testResult || '').toString().toLowerCase() === 'failed';
      const chlorineLow = typeof item?.chloride === 'number' && item.chloride < 0.2;
      computedBelow = (failed || chlorineLow) ? 1 : 0;
    }

    let failureRate = item?.['Ayogya takkevari'];
    if (failureRate === undefined || failureRate === null || Number.isNaN(Number(failureRate))) {
      failureRate = computedTotal > 0 ? (computedBelow / computedTotal) * 100 : 0;
    }
    failureRate = Number(Number(failureRate).toFixed(2));

    const adequate = Math.max(computedTotal - computedBelow, 0);

    totalSamples += computedTotal;
    totalBelowThreshold += computedBelow;

    const alertRaw = (
      item?.['Alert Sent'] ??
      item?.alertSent ??
      item?.remarks ??
      ''
    ).toString().trim().toLowerCase();
    const isAlert = ['yes', 'true', '1', 'होय', 'हो'].includes(alertRaw);
    if (isAlert) {
      alertCount += 1;
    }

    if (!monthlyMap.has(monthMeta.sortKey)) {
      monthlyMap.set(monthMeta.sortKey, {
        key: monthMeta.sortKey,
        label: monthMeta.shortLabel,
        fullLabel: monthMeta.displayLabel,
        tested: 0,
        belowThreshold: 0,
        adequate: 0
      });
    }

    const monthlyEntry = monthlyMap.get(monthMeta.sortKey);
    monthlyEntry.tested += computedTotal;
    monthlyEntry.belowThreshold += computedBelow;
    monthlyEntry.adequate += adequate;

    if (!talukaAggregate.has(taluka)) {
      talukaAggregate.set(taluka, {
        taluka,
        tested: 0,
        belowThreshold: 0,
        alerts: 0
      });
    }

    const talukaEntry = talukaAggregate.get(taluka);
    talukaEntry.tested += computedTotal;
    talukaEntry.belowThreshold += computedBelow;
    if (isAlert) {
      talukaEntry.alerts += 1;
    }

    if (!talukaMonthlyBreakdown.has(taluka)) {
      talukaMonthlyBreakdown.set(taluka, new Map());
    }

    const talukaMonthly = talukaMonthlyBreakdown.get(taluka);
    if (!talukaMonthly.has(monthMeta.sortKey)) {
      talukaMonthly.set(monthMeta.sortKey, {
        key: monthMeta.sortKey,
        label: monthMeta.shortLabel,
        fullLabel: monthMeta.displayLabel,
        tested: 0,
        belowThreshold: 0
      });
    }

    const talukaMonthEntry = talukaMonthly.get(monthMeta.sortKey);
    talukaMonthEntry.tested += computedTotal;
    talukaMonthEntry.belowThreshold += computedBelow;

    const stage = classifyResidualChlorineStage(failureRate);
    stageBuckets[stage] += computedTotal;
  });

  const monthlySorted = Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key));
  monthlySorted.forEach(entry => {
    entry.adequate = Math.max(entry.adequate, 0);
    entry.complianceRate = entry.tested > 0 ? ((entry.adequate) / entry.tested) * 100 : 0;
    entry.failureRate = 100 - entry.complianceRate;
  });

  const monthlyCategories = monthlySorted.map(entry => entry.label);
  const monthlyKeys = monthlySorted.map(entry => entry.key);

  const monthlySeries = [
    {
      name: 'Adequate Residual Chlorine',
      type: 'column',
      data: monthlySorted.map(entry => Number(entry.adequate.toFixed(0)))
    },
    {
      name: 'Below Threshold (<0.2 mg/L)',
      type: 'column',
      data: monthlySorted.map(entry => Number(entry.belowThreshold.toFixed(0)))
    }
  ];

  const complianceTrendSeries = [
    {
      name: 'Compliance Rate',
      type: 'line',
      data: monthlySorted.map(entry => Number(entry.complianceRate.toFixed(2)))
    }
  ];

  const talukaSummary = Array.from(talukaAggregate.values()).map(entry => {
    const tested = entry.tested;
    const below = entry.belowThreshold;
    const complianceRate = tested > 0 ? ((tested - below) / tested) * 100 : 0;
    const failureRate = tested > 0 ? (below / tested) * 100 : 0;
    return {
      taluka: entry.taluka,
      tested,
      belowThreshold: below,
      complianceRate: Number(complianceRate.toFixed(2)),
      failureRate: Number(failureRate.toFixed(2)),
      alerts: entry.alerts,
      stage: classifyResidualChlorineStage(failureRate)
    };
  }).sort((a, b) => b.failureRate - a.failureRate);

  const bestTaluka = talukaSummary.reduce((acc, item) => {
    if (!item.tested) return acc;
    if (!acc) return item;
    return item.complianceRate > acc.complianceRate ? item : acc;
  }, null);

  const worstTaluka = talukaSummary.reduce((acc, item) => {
    if (!item.tested) return acc;
    if (!acc) return item;
    return item.failureRate > acc.failureRate ? item : acc;
  }, null);

  const talukaBarBase = talukaSummary.slice(0, 8);
  const talukaBarCategories = talukaBarBase.map(item => item.taluka);
  const talukaBarSeries = [
    {
      name: 'Below Threshold %',
      data: talukaBarBase.map(item => item.failureRate)
    }
  ];

  const heatmapSeries = talukaBarBase.map(item => {
    const monthMap = talukaMonthlyBreakdown.get(item.taluka) || new Map();
    return {
      name: item.taluka,
      data: monthlyKeys.map((key, index) => {
        const entry = monthMap.get(key);
        const failureRate = entry && entry.tested > 0 ? (entry.belowThreshold / entry.tested) * 100 : 0;
        return {
          x: monthlyCategories[index],
          y: Number(failureRate.toFixed(2))
        };
      })
    };
  });

  const alertsPool = [];
  talukaMonthlyBreakdown.forEach((monthMap, taluka) => {
    monthMap.forEach(entry => {
      if (!entry.tested) return;
      const failureRate = (entry.belowThreshold / entry.tested) * 100;
      alertsPool.push({
        taluka,
        month: entry.fullLabel,
        tested: entry.tested,
        belowThreshold: entry.belowThreshold,
        failureRate: Number(failureRate.toFixed(2)),
        complianceRate: Number((100 - failureRate).toFixed(2))
      });
    });
  });

  const alertsList = alertsPool
    .sort((a, b) => b.failureRate - a.failureRate)
    .slice(0, 12);

  const stageSummary = ['Compliant', 'Caution', 'Watch', 'Critical']
    .map(stage => {
      const samples = stageBuckets[stage] || 0;
      return {
        stage,
        samples,
        percent: totalSamples > 0 ? Number(((samples / totalSamples) * 100).toFixed(2)) : 0
      };
    })
    .filter(entry => entry.samples > 0);

  const complianceRate = totalSamples > 0
    ? ((totalSamples - totalBelowThreshold) / totalSamples) * 100
    : 0;

  return {
    kpis: {
      totalSamples,
      totalBelowThreshold,
      complianceRate: Number(complianceRate.toFixed(2)),
      failureRate: Number((100 - complianceRate).toFixed(2)),
      alertCount
    },
    stageSummary,
    monthlyCategories,
    monthlySeries,
    complianceTrendSeries,
    talukaBarCategories,
    talukaBarSeries,
    heatmapSeries,
    alertsList,
    talukaSummary,
    bestTaluka,
    worstTaluka,
    monthlyKeys
  };
};

/**
 * Prepare advanced analytics for water biological dashboard
 */
export const prepareWaterBiologicalAnalytics = (data = []) => {
  if (!data || data.length === 0) {
    return {
      kpis: {
        totalTested: 0,
        totalContaminated: 0,
        avgContaminationRate: 0,
        alertCount: 0
      },
      talukaMetrics: [],
      monthlyCategories: [],
      monthlySeries: [],
      contaminationTrendSeries: [],
      talukaBarCategories: [],
      talukaBarSeries: [],
      heatmapSeries: [],
      alertsList: [],
      bestTaluka: null,
      worstTaluka: null
    };
  }

  let totalTested = 0;
  let totalContaminated = 0;
  let alertCount = 0;

  const monthMap = new Map();
  const talukaAggregate = new Map();
  const talukaMonthlyBreakdown = new Map();

  data.forEach(item => {
    const taluka = item?.Taluka || item?.taluka || item?.talukaName || item?.block || item?.Block || 'Unknown';
    const tested = parseInt(
      item?.['Tapaslele Namune'] ??
      item?.testedSamples ??
      item?.totalTested ??
      item?.population ??
      item?.totalSamples ??
      0,
      10
    ) || 0;
    const contaminated = parseInt(
      item?.['Dooshit namoone'] ??
      item?.contaminatedSamples ??
      item?.totalContaminated ??
      item?.households ??
      item?.contaminated ??
      0,
      10
    ) || 0;
    const alertRaw = (
      item?.['Alert Sent'] ??
      item?.alertSent ??
      item?.remarks ??
      item?.alert ??
      ''
    ).toString().trim().toLowerCase();
    const isAlert = ['yes', 'true', '1', 'होय', 'हो'].includes(alertRaw);

    const monthMeta = parseMahinaField(
      item?.Mahina ||
      item?.mahina ||
      item?.monthLabel ||
      item?.monthLabel ||
      item?.month ||
      item?.waterSourceType ||
      item?.sampleType ||
      ''
    );

    totalTested += tested;
    totalContaminated += contaminated;
    if (isAlert) {
      alertCount += 1;
    }

    if (!monthMap.has(monthMeta.sortKey)) {
      monthMap.set(monthMeta.sortKey, {
        key: monthMeta.sortKey,
        label: monthMeta.shortLabel,
        fullLabel: monthMeta.displayLabel,
        tested: 0,
        contaminated: 0
      });
    }

    const monthEntry = monthMap.get(monthMeta.sortKey);
    monthEntry.tested += tested;
    monthEntry.contaminated += contaminated;

    if (!talukaAggregate.has(taluka)) {
      talukaAggregate.set(taluka, {
        taluka,
        tested: 0,
        contaminated: 0,
        alerts: 0
      });
    }

    const talukaEntry = talukaAggregate.get(taluka);
    talukaEntry.tested += tested;
    talukaEntry.contaminated += contaminated;
    if (isAlert) {
      talukaEntry.alerts += 1;
    }

    if (!talukaMonthlyBreakdown.has(taluka)) {
      talukaMonthlyBreakdown.set(taluka, new Map());
    }

    const talukaMonthly = talukaMonthlyBreakdown.get(taluka);
    if (!talukaMonthly.has(monthMeta.sortKey)) {
      talukaMonthly.set(monthMeta.sortKey, {
        tested: 0,
        contaminated: 0
      });
    }

    const monthlyEntry = talukaMonthly.get(monthMeta.sortKey);
    monthlyEntry.tested += tested;
    monthlyEntry.contaminated += contaminated;
  });

  const avgContaminationRate = totalTested > 0 ? (totalContaminated / totalTested) * 100 : 0;

  const talukaMetrics = Array.from(talukaAggregate.values())
    .map(entry => ({
      ...entry,
      contaminationRate: entry.tested > 0 ? (entry.contaminated / entry.tested) * 100 : 0
    }))
    .sort((a, b) => b.contaminationRate - a.contaminationRate);

  const months = Array.from(monthMap.values()).sort((a, b) => a.key.localeCompare(b.key));

  const monthlyCategories = months.map(m => m.label);
  const monthlySeries = [
    {
      name: 'Tested Samples',
      data: months.map(m => m.tested)
    },
    {
      name: 'Contaminated Samples',
      data: months.map(m => m.contaminated)
    }
  ];

  const contaminationTrendSeries = [
    {
      name: 'Contamination Rate (%)',
      data: months.map(m => {
        const rate = m.tested > 0 ? (m.contaminated / m.tested) * 100 : 0;
        return Number(rate.toFixed(2));
      })
    }
  ];

  const talukaBarSource = talukaMetrics.slice(0, 8);
  const talukaBarCategories = talukaBarSource.map(item => item.taluka);
  const talukaBarSeries = [
    {
      name: 'Avg Contamination Rate',
      data: talukaBarSource.map(item => Number(item.contaminationRate.toFixed(2)))
    }
  ];

  const heatmapTalukas = talukaMetrics.slice(0, 6);
  const heatmapSeries = heatmapTalukas.map(item => {
    const monthly = talukaMonthlyBreakdown.get(item.taluka) || new Map();
    return {
      name: item.taluka,
      data: months.map(m => {
        const breakdown = monthly.get(m.key) || { tested: 0, contaminated: 0 };
        const rate = breakdown.tested > 0 ? (breakdown.contaminated / breakdown.tested) * 100 : 0;
        return {
          x: m.label,
          y: Number(rate.toFixed(2))
        };
      })
    };
  });

  const alertsList = talukaMetrics
    .filter(item => item.alerts > 0)
    .map(item => ({
      taluka: item.taluka,
      alerts: item.alerts,
      contaminationRate: Number(item.contaminationRate.toFixed(2))
    }))
    .sort((a, b) => {
      if (b.alerts === a.alerts) {
        return b.contaminationRate - a.contaminationRate;
      }
      return b.alerts - a.alerts;
    });

  const bestTaluka = talukaMetrics.reduce((best, current) => {
    if (!best) return current;
    return current.contaminationRate < best.contaminationRate ? current : best;
  }, null);

  const worstTaluka = talukaMetrics.length > 0 ? talukaMetrics[0] : null;

  return {
    kpis: {
      totalTested,
      totalContaminated,
      avgContaminationRate,
      alertCount
    },
    talukaMetrics,
    monthlyCategories,
    monthlySeries,
    contaminationTrendSeries,
    talukaBarCategories,
    talukaBarSeries,
    heatmapSeries,
    alertsList,
    bestTaluka,
    worstTaluka
  };
};
