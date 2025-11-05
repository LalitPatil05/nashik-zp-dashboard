/**
 * Export Utilities for CSV, Excel, and PDF
 * Provides functions to export dashboard data in various formats
 */

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { formatCurrency, formatNumber } from './dataProcessing';

/**
 * Export data to CSV
 */
export const exportToCSV = (data, filename = 'export.csv') => {
  if (!data || data.length === 0) {
    console.error('No data to export');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escape commas and quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Export data to Excel
 */
export const exportToExcel = (data, filename = 'export.xlsx', sheetName = 'Data') => {
  if (!data || data.length === 0) {
    console.error('No data to export');
    return;
  }

  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);

  // Auto-size columns
  const colWidths = Object.keys(data[0]).map(key => ({
    wch: Math.max(
      key.length,
      ...data.map(row => (row[key] || '').toString().length)
    ) + 2
  }));
  ws['!cols'] = colWidths;

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Generate and download file
  XLSX.writeFile(wb, filename);
};

/**
 * Export multiple sheets to Excel
 */
export const exportMultipleToExcel = (sheetsData, filename = 'export.xlsx') => {
  if (!sheetsData || Object.keys(sheetsData).length === 0) {
    console.error('No data to export');
    return;
  }

  const wb = XLSX.utils.book_new();

  Object.entries(sheetsData).forEach(([sheetName, data]) => {
    if (data && data.length > 0) {
      const ws = XLSX.utils.json_to_sheet(data);
      
      // Auto-size columns
      const colWidths = Object.keys(data[0]).map(key => ({
        wch: Math.max(
          key.length,
          ...data.map(row => (row[key] || '').toString().length)
        ) + 2
      }));
      ws['!cols'] = colWidths;
      
      XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31)); // Excel sheet name limit
    }
  });

  XLSX.writeFile(wb, filename);
};

/**
 * Export data to PDF
 */
export const exportToPDF = (
  data, 
  filename = 'export.pdf', 
  title = 'Report',
  options = {}
) => {
  if (!data || data.length === 0) {
    console.error('No data to export');
    return;
  }

  const doc = new jsPDF(options.orientation || 'landscape');
  
  // Add title
  doc.setFontSize(16);
  doc.text(title, 14, 20);
  
  // Add date
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 28);

  // Prepare table data
  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(header => row[header]));

  // Generate table
  doc.autoTable({
    head: [headers],
    body: rows,
    startY: 35,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    margin: { top: 35 },
    ...options.tableOptions
  });

  // Save PDF
  doc.save(filename);
};

/**
 * Export dashboard with KPIs and charts to PDF
 */
export const exportDashboardToPDF = (
  title,
  kpis,
  tableData,
  filename = 'dashboard.pdf'
) => {
  const doc = new jsPDF('landscape');
  
  // Title
  doc.setFontSize(18);
  doc.setTextColor(41, 128, 185);
  doc.text(title, 14, 20);
  
  // Date and time
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 14, 28);
  
  let yPosition = 40;
  
  // KPIs Section
  if (kpis && kpis.length > 0) {
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Key Performance Indicators', 14, yPosition);
    yPosition += 10;
    
    doc.autoTable({
      head: [['Metric', 'Value']],
      body: kpis.map(kpi => [kpi.label, kpi.value]),
      startY: yPosition,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [52, 152, 219], textColor: 255 },
      theme: 'grid',
      margin: { left: 14, right: 14 }
    });
    
    yPosition = doc.lastAutoTable.finalY + 15;
  }
  
  // Data Table Section
  if (tableData && tableData.length > 0) {
    doc.setFontSize(14);
    doc.setTextColor(0);
    
    if (yPosition > 150) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.text('Detailed Data', 14, yPosition);
    yPosition += 10;
    
    const headers = Object.keys(tableData[0]);
    const rows = tableData.map(row => headers.map(header => {
      const value = row[header];
      if (typeof value === 'number') {
        return value.toLocaleString('en-IN');
      }
      return value || '';
    }));
    
    doc.autoTable({
      head: [headers],
      body: rows,
      startY: yPosition,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255 },
      alternateRowStyles: { fillColor: [240, 240, 240] },
      margin: { left: 14, right: 14 }
    });
  }
  
  // Footer with page numbers
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
  }
  
  doc.save(filename);
};

/**
 * Prepare agriculture data for export
 */
export const prepareAgricultureExport = (data) => {
  return data.map(item => ({
    'Name': item.Name,
    'Mobile': item.Mobile,
    'Village': item.Village,
    'Taluka': item.Taluka,
    'Status': item.Status,
    'Approved Subsidy': item['Approved Subsidy (In Rs.)'],
    'Fund Disbursed': item['Fund Disbursed (In Rs.)'],
    'Pending Amount': (
      parseFloat(item['Approved Subsidy (In Rs.)']?.replace(/,/g, '') || 0) -
      parseFloat(item['Fund Disbursed (In Rs.)']?.replace(/,/g, '') || 0)
    ).toLocaleString('en-IN')
  }));
};

/**
 * Prepare JJM data for export
 */
export const prepareJJMExport = (data) => {
  return data.map(item => ({
    'Scheme ID': item['Scheme Id'],
    'Scheme Name': item['Scheme Name'],
    'Block': item.Block,
    'Village': item.Village,
    'Type': item['Type of schemes'],
    'Estimated Cost (Lakhs)': item['Total Est. Cost'],
    'Total Expenditure (Lakhs)': item['Total expenditure'],
    'House Connections Planned': item['House connections planned'],
    'House Connections Provided': item['House connections provided'],
    'Physical Progress (%)': item['Physical progress'],
    'Source Type': item['Source Type'],
    'Water Distribution': item['Water distribution']
  }));
};

/**
 * Prepare water quality data for export
 */
export const prepareWaterQualityExport = (data, type = 'biological') => {
  if (type === 'biological') {
    return data.map(item => ({
      'Taluka': item.Taluka,
      'Month': item.Mahina,
      'Tested Samples': item['Tapaslele Namune'],
      'Contaminated Samples': item['Dooshit namoone'],
      'Contamination %': item['Dooshit pratishat']?.toFixed(2)
    }));
  } else {
    return data.map(item => ({
      'Taluka': item.taluka,
      'Month': item.mahina,
      'Total TCL Samples': item['ekun prapt TCL namune'],
      'Chlorine < 20% Samples': item['mlorin matr 20 % peksa kami alele TCL namune'],
      'Abnormal %': item['Ayogya takkevari']?.toFixed(2)
    }));
  }
};

/**
 * Prepare social welfare data for export
 */
export const prepareSocialWelfareExport = (data, type = 'disability') => {
  if (type === 'disability') {
    return data.map(item => ({
      'Taluka': item.taluka,
      'Approved Beneficiaries': item['Manjur labharti sankhya'],
      'First Installment Paid': item['Ada labharthi pahila hapta'],
      'Second Installment Paid': item['Ada labharthi dusara hapta'],
      'Third Installment Paid': item['Ada labharthi tisara hapta'],
      'Incomplete': item['Gharakul Apurna -  radr']
    }));
  } else {
    return data.map(item => ({
      'Year': item.varsh,
      'Taluka': item['talukacya naw'],
      'Village': item['Gavache naw'],
      'Settlement': item['Wastiche naw'],
      'Work Type': item['Manjur kamache naw'],
      'Sanctioned Amount': item['Prasasakiya manyata manjur rakkam'],
      'Status': item.shera
    }));
  }
};
