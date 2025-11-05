import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import KrushiSCP from '@/models/KrushiSCP';
import KrushiTSP from '@/models/KrushiTSP';
import KrushiOTSP from '@/models/KrushiOTSP';
import WaterQualityJJM from '@/models/WaterQualityJJM';
import WaterQualityTCL from '@/models/WaterQualityTCL';
import WaterSupply from '@/models/WaterSupply';
import WaterBiologicalSample from '@/models/WaterBiologicalSample';
import SamajKalyan1 from '@/models/SamajKalyan1';
import SamajKalyan2 from '@/models/SamajKalyan2';
import AuditLog from '@/models/AuditLog';
import fs from 'fs';
import path from 'path';
import { parseMahinaField } from '@/lib/dataProcessing';

// Helper function to parse numbers with commas
const parseNumber = (value) => {
  if (!value || value === '' || value === '-') return 0;
  if (typeof value === 'number') return value;
  const cleaned = String(value).replace(/,/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Helper function to parse dates
const parseDate = (value) => {
  if (!value || value === '' || value === '-') return null;
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

// Transformer functions for each dataset
const transformers = {
  krushiSCP: (record) => ({
    name: record['Name'] || '',
    mobile: record['Mobile'] || '',
    village: record['Village'] || '',
    taluka: record['Taluka'] || '',
    district: record['District'] || '',
    status: record['Status'] || '',
    approvedSubsidy: parseNumber(record['Approved Subsidy']),
    fundDisbursed: parseNumber(record['Fund Disbursed']),
    rftNumber: record['RFT Number'] || '',
  }),

  krushiTSP: (record) => ({
    name: record['Name'] || '',
    mobile: record['Mobile'] || '',
    village: record['Village'] || '',
    taluka: record['Taluka'] || '',
    district: record['District'] || '',
    status: record['Status'] || '',
    approvedSubsidy: parseNumber(record['Approved Subsidy']),
    fundDisbursed: parseNumber(record['Fund Disbursed']),
    rftNumber: record['RFT Number'] || '',
  }),

  krushiOTSP: (record) => ({
    name: record['Name'] || '',
    mobile: record['Mobile'] || '',
    village: record['Village'] || '',
    taluka: record['Taluka'] || '',
    district: record['District'] || '',
    status: record['Status'] || '',
    approvedSubsidy: parseNumber(record['Approved Subsidy']),
    fundDisbursed: parseNumber(record['Fund Disbursed']),
    rftNumber: record['RFT Number'] || '',
  }),

  waterQualityJJM: (record) => ({
    serialNo: parseNumber(record['S. No.']),
    nodalDivision: record['Nodal division of scheme'] || record['Nodal division'] || '',
    district: record['District'] || '',
    block: record['Block'] || '',
    panchayat: record['Panchayat'] || '',
    village: record['Village'] || '',
    schemeId: String(record['Scheme Id'] || ''),
    schemeName: record['Scheme Name'] || '',
    sanctionYear: record['Sanction Year'] || '',
    adminSanctionNo: String(record['Admin Sanction No.'] || record['Admin Sanction No'] || ''),
    typeOfScheme: record['Type of schemes'] || record['Type of Scheme'] || '',
    totalEstCost: parseNumber(record['Total Est. Cost']),
    inVillageInfraCost: parseNumber(record['In-village infrastructure cost'] || record['In Village Infra Cost']),
    totalExpenditure: parseNumber(record['Total expenditure'] || record['Total Expenditure']),
    completionDate: parseDate(record['Completion date'] || record['Completion Date']),
    workOrderDate: parseDate(record['Work order date'] || record['Work Order Date']),
    physicalCompletionDate: parseDate(record['Physical completion date'] || record['Physical Completion Date']),
    financialCompletionDate: parseDate(record['Finacial completion date'] || record['Financial Completion Date']),
    fundingSources: record['Funding sources'] || record['Funding Sources'] || '',
    noOfVillagesCovered: parseNumber(record['No of villages covered'] || record['No. of Villages Covered']),
    houseConnectionsPlanned: parseNumber(record['House connections planned'] || record['House Connections Planned']),
    houseConnectionsProvided: parseNumber(record['House connections provided'] || record['House Connections Provided']),
    physicalProgress: parseNumber(record['Physical progress'] || record['Physical Progress %']),
    sourceType: record['Source Type'] || '',
    waterDistribution: record['Water distribution'] || record['Water Distribution'] || '',
    exclusivelyForSchools: record['Exclusively for Schools']?.[' Anganwadis scheme'] || record['Exclusively for Schools'] || 'No',
    isMVSBulkScheme: record['Is MVS Bulk water supply scheme ?'] || record['Is MVS Bulk Scheme'] || 'No',
    helperCompletionMonth: record['Helper_Completion_Month'] || record['Helper Completion Month'] || '',
  }),

  waterQualityTCL: (record) => ({
    serialNumber: String(record['Value'] || record['Serial Number'] || ''),
    district: 'Nashik',
    taluka: record['taluka'] || record['Taluka'] || '',
    village: record['Village'] || (record['taluka'] || record['Taluka'] || 'Multiple'),
    sampleDate: new Date(),
    sampleType: record['mahina'] || record['Mahina'] || '',
    phLevel: parseNumber(record['Ayogya takkevari']),
    turbidity: 0,
    fluoride: 0,
    arsenic: 0,
    iron: 0,
    chloride: parseNumber(record['mlorin matr 20 % peksa kami alele TCL namune']),
    totalHardness: 0,
    totalDissolvedSolids: 0,
    nitrate: 0,
    bacteriaCount: parseNumber(record['ekun prapt TCL namune']),
    testResult: parseNumber(record['Ayogya takkevari']) > 0 ? 'Failed' : 'Passed',
    remarks: record['Alert Sent'] || '',
  }),

  waterBiological: (record) => {
    const monthMeta = parseMahinaField(record['Mahina'] || record['mahina'] || '');
    const tested = parseNumber(record['Tapaslele Namune']);
    const contaminated = parseNumber(record['Dooshit namoone']);
    const rateFromSource = parseFloat(record['Dooshit pratishat']);
    const computedRate = tested > 0 ? (contaminated / tested) * 100 : 0;
    const normalizedRate = !Number.isNaN(rateFromSource) ? rateFromSource : computedRate;
    const sourceAlert = (record['Alert Sent'] || record['alertSent'] || '').toString().trim();
    const alertSent = sourceAlert
      ? sourceAlert
      : normalizedRate > 5
        ? 'Yes'
        : '';

    return {
      taluka: record['Taluka'] || record['taluka'] || '',
      mahina: record['Mahina'] || record['mahina'] || monthMeta.displayLabel,
      monthLabel: monthMeta.displayLabel,
      year: parseInt(monthMeta.year, 10) || new Date().getFullYear(),
      monthIndex: monthMeta.monthIndex,
      testedSamples: tested,
      contaminatedSamples: contaminated,
      contaminationRate: Number(normalizedRate.toFixed(2)),
      alertSent,
      remarks: sourceAlert || (alertSent ? 'Alert auto-generated' : '')
    };
  },

  waterSupply: (record) => ({
    serialNumber: String(record['Value'] || record['Serial Number'] || ''),
    district: 'Nashik',
    taluka: record['Taluka'] || '',
    village: record['Village'] || (record['Taluka'] || 'Multiple'),
    population: parseNumber(record['Tapaslele Namune']),
    households: parseNumber(record['Dooshit namoone']),
    waterSourceType: record['Mahina'] || '',
    supplyStatus: parseNumber(record['Dooshit pratishat']) > 5 ? 'Poor' : parseNumber(record['Dooshit pratishat']) > 2 ? 'Average' : 'Good',
    hoursOfSupply: 24 - Math.floor(parseNumber(record['Dooshit pratishat'])),
    qualityStatus: parseNumber(record['Dooshit pratishat']) > 5 ? 'Poor' : parseNumber(record['Dooshit pratishat']) > 2 ? 'Average' : 'Good',
    connectionType: 'Piped',
    pipelineLength: 0,
    storageCapacity: 0,
    treatmentPlant: true,
    lastMaintenanceDate: new Date(),
    remarks: record['Alert Sent'] || '',
  }),

  samajKalyan1: (record) => ({
    serialNumber: parseNumber(record['No']),
    taluka: record['taluka'] || '',
    manjurLabharthiSankhya: parseNumber(record['Manjur labharti sankhya']),
    adaLabharthiGharkulApurna: parseNumber(record['Ada labharti Gharkul Apurna']),
    adaLabharthiGharkulPurna: parseNumber(record['Ada labharti Gharkul Purna']),
    adaLabharthiGharkulEkun: parseNumber(record['Ada labharthi Ekun']),
    gharkulApurna: parseNumber(record['Gharakul Apurna']),
  }),

  samajKalyan2: (record) => ({
    serialNumber: parseNumber(record['No']),
    taluka: record['talukacya naw'] || record['Taluka'] || '',
    schemeName: (record['Manjur kamache naw'] || record['Scheme Name'] || '') + ' - ' + (record['Gavache naw'] || ''),
    categoryType: record['Wastiche naw'] || record['Category'] || '',
    beneficiaryCount: 1,
    approvedAmount: parseNumber(record['Prasasakiya manyata manjur rakkam']),
    disbursedAmount: record['shera'] === 'प्राप्त' ? parseNumber(record['Prasasakiya manyata manjur rakkam']) : 0,
    pendingAmount: record['shera'] === 'अप्राप्त' ? parseNumber(record['Prasasakiya manyata manjur rakkam']) : 0,
    status: record['shera'] === 'प्राप्त' ? 'Completed' : 'Pending',
    remarks: record['varsh'] || '',
  }),
};

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Only admins can import data.' },
        { status: 401 }
      );
    }

    await dbConnect();

    const { dataset } = await request.json();

    if (!dataset) {
      return NextResponse.json(
        { error: 'Dataset name is required' },
        { status: 400 }
      );
    }

    const jsonPath = path.join(process.cwd(), 'json', `${dataset}.json`);

    if (!fs.existsSync(jsonPath)) {
      return NextResponse.json(
        { error: `Dataset file not found: ${dataset}.json` },
        { status: 404 }
      );
    }

    let fileContent, jsonData;
    
    try {
      fileContent = fs.readFileSync(jsonPath, 'utf-8');
      jsonData = JSON.parse(fileContent);
    } catch (parseError) {
      return NextResponse.json(
        { 
          error: 'Invalid JSON format',
          details: parseError.message,
          line: parseError.lineNumber || 0
        },
        { status: 400 }
      );
    }

    let model, transformer, importedCount = 0;
    const errors = [];

    switch (dataset) {
      case 'Krushi - ZP Nashik - SCP':
        model = KrushiSCP;
        transformer = transformers.krushiSCP;
        break;
      case 'Krushi - ZP Nashik - TSPs':
        model = KrushiTSP;
        transformer = transformers.krushiTSP;
        break;
      case 'Krushi - ZP Nashik - OTSP':
        model = KrushiOTSP;
        transformer = transformers.krushiOTSP;
        break;
      case 'Pani Gunvatta - Nashik Zilla Parishad - JJM':
        model = WaterQualityJJM;
        transformer = transformers.waterQualityJJM;
        break;
      case 'Pani Gunvatta - Nashik Zilla Parishad - TCL':
        model = WaterQualityTCL;
        transformer = transformers.waterQualityTCL;
        break;
      case 'Pani Gunvatta - Nashik Zilla Parishad - water supply': {
        const sampleRecord = jsonData[0] || {};
        const isBiologicalDataset = Object.prototype.hasOwnProperty.call(sampleRecord, 'Tapaslele Namune');

        if (isBiologicalDataset) {
          model = WaterBiologicalSample;
          transformer = transformers.waterBiological;
        } else {
          model = WaterSupply;
          transformer = transformers.waterSupply;
        }
        break;
      }
      case 'Samaj Kalyan Department  - Nashik Zilla Parishad - 1':
        model = SamajKalyan1;
        transformer = transformers.samajKalyan1;
        break;
      case 'Samaj Kalyan Department  - Nashik Zilla Parishad - 2':
        model = SamajKalyan2;
        transformer = transformers.samajKalyan2;
        break;
      default:
        return NextResponse.json(
          { error: `Unknown dataset: ${dataset}` },
          { status: 400 }
        );
    }

    // Clear existing data
    await model.deleteMany({});

    // Transform data with error tracking
    const transformedData = [];
    for (let i = 0; i < jsonData.length; i++) {
      try {
        const transformed = transformer(jsonData[i]);
        transformedData.push(transformed);
      } catch (transformError) {
        errors.push({
          line: i + 1,
          record: i + 1,
          message: `Transformation error: ${transformError.message}`,
          data: jsonData[i]
        });
      }
    }

    // Insert in batches with error handling
    const batchSize = 500;
    for (let i = 0; i < transformedData.length; i += batchSize) {
      const batch = transformedData.slice(i, i + batchSize);
      try {
        await model.insertMany(batch, { ordered: false });
        importedCount += batch.length;
      } catch (insertError) {
        // Handle duplicate key or validation errors
        if (insertError.writeErrors) {
          insertError.writeErrors.forEach((err) => {
            errors.push({
              line: i + err.index + 1,
              record: i + err.index + 1,
              message: err.errmsg || 'Database insertion error',
            });
          });
          // Count successful inserts
          importedCount += batch.length - insertError.writeErrors.length;
        } else {
          errors.push({
            line: i + 1,
            message: `Batch insertion error: ${insertError.message}`,
          });
        }
      }
    }

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'IMPORT',
      resource: `JSON_${dataset}`,
      details: { 
        dataset, 
        count: importedCount,
        totalRecords: jsonData.length,
        errorCount: errors.length,
        errors: errors.slice(0, 10) // Only store first 10 errors
      },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${importedCount} of ${jsonData.length} records`,
      count: importedCount,
      totalRecords: jsonData.length,
      errorCount: errors.length,
      errors: errors.slice(0, 50), // Return first 50 errors to frontend
    });

  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to import data', 
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const jsonDir = path.join(process.cwd(), 'json');
    const files = fs.readdirSync(jsonDir).filter(file => file.endsWith('.json'));

    const datasets = files.map(file => file.replace('.json', ''));

    return NextResponse.json({
      success: true,
      datasets,
    });

  } catch (error) {
    console.error('Error listing datasets:', error);
    return NextResponse.json(
      { error: 'Failed to list datasets', details: error.message },
      { status: 500 }
    );
  }
}
