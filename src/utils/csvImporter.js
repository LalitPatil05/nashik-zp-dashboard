import Papa from 'papaparse';
import fs from 'fs';
import path from 'path';
import FarmerSubsidy from '@/models/FarmerSubsidy';
import WaterQualityJJM from '@/models/WaterQualityJJM';
import SocialWelfare from '@/models/SocialWelfare';
import { parseCSVNumber } from './helpers';

export const importFarmerSubsidyCSV = async (filePath, category = 'general') => {
  return new Promise((resolve, reject) => {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    
    Papa.parse(fileContent, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const records = results.data.map(row => ({
            name: row.Name || row.name,
            mobile: row.Mobile || row.mobile,
            village: row.Village || row.village,
            taluka: row.Taluka || row.taluka,
            district: row.District || row.district,
            status: row.Status || row.status,
            approvedSubsidy: parseCSVNumber(row['Approved Subsidy (In Rs.)'] || row.approvedSubsidy || 0),
            fundDisbursed: parseCSVNumber(row['Fund Disbursed (In Rs.)'] || row.fundDisbursed || 0),
            desk: row.Desk || row.desk || null,
            rftNumber: row['RFT Number / File name'] || row.rftNumber || null,
            category: category,
          }));

          await FarmerSubsidy.insertMany(records);
          resolve({ success: true, count: records.length });
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(error);
      },
    });
  });
};

export const importWaterQualityJJMCSV = async (filePath) => {
  return new Promise((resolve, reject) => {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    
    Papa.parse(fileContent, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const records = results.data.map(row => {
            const parseDate = (dateStr) => {
              if (!dateStr || dateStr === '0') return null;
              try {
                return new Date(dateStr);
              } catch {
                return null;
              }
            };

            return {
              serialNo: parseInt(row['S. No.'] || 0),
              nodalDivision: row['Nodal division of scheme'],
              district: row.District,
              block: row.Block,
              panchayat: row.Panchayat,
              village: row.Village,
              schemeId: row['Scheme Id'],
              schemeName: row['Scheme Name'],
              sanctionYear: row['Sanction Year'],
              adminSanctionNo: row['Admin Sanction No.'],
              typeOfScheme: row['Type of schemes'],
              totalEstCost: parseCSVNumber(row['Total Est. Cost']),
              inVillageInfraCost: parseCSVNumber(row['In-village infrastructure cost']),
              totalExpenditure: parseCSVNumber(row['Total expenditure']),
              completionDate: parseDate(row['Completion date']),
              workOrderDate: parseDate(row['Work order date']),
              physicalCompletionDate: parseDate(row['Physical completion date']),
              financialCompletionDate: parseDate(row['Finacial completion date']),
              fundingSources: row['Funding sources'],
              noOfVillagesCovered: parseInt(row['No of villages covered'] || 0),
              houseConnectionsPlanned: parseInt(row['House connections planned'] || 0),
              houseConnectionsProvided: parseInt(row['House connections provided'] || 0),
              physicalProgress: parseCSVNumber(row['Physical progress']),
              sourceType: row['Source Type'],
              waterDistribution: row['Water distribution'],
              exclusivelyForSchools: row['Exclusively for Schools/ Anganwadis scheme'],
              isMVSBulkScheme: row['Is MVS Bulk water supply scheme ?'],
              helperCompletionMonth: row['Helper_Completion_Month'],
            };
          });

          await WaterQualityJJM.insertMany(records);
          resolve({ success: true, count: records.length });
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(error);
      },
    });
  });
};

export const importAllCSVFiles = async () => {
  const csvDir = path.join(process.cwd(), 'csv');
  const results = {
    farmerSubsidy: 0,
    waterQualityJJM: 0,
    socialWelfare: 0,
    errors: [],
  };

  try {
    const files = fs.readdirSync(csvDir);

    for (const file of files) {
      if (!file.endsWith('.csv')) continue;

      const filePath = path.join(csvDir, file);
      console.log(`Processing: ${file}`);

      try {
        if (file.includes('Krushi - ZP Nashik - TSPs')) {
          const result = await importFarmerSubsidyCSV(filePath, 'tsp');
          results.farmerSubsidy += result.count;
        } else if (file.includes('Krushi - ZP Nashik - scp')) {
          const result = await importFarmerSubsidyCSV(filePath, 'scp');
          results.farmerSubsidy += result.count;
        } else if (file.includes('Krushi - ZP Nashik')) {
          const result = await importFarmerSubsidyCSV(filePath, 'general');
          results.farmerSubsidy += result.count;
        } else if (file.includes('JJM')) {
          const result = await importWaterQualityJJMCSV(filePath);
          results.waterQualityJJM += result.count;
        }

        // Remove CSV file after successful import
        fs.unlinkSync(filePath);
        console.log(`Removed: ${file}`);
      } catch (error) {
        console.error(`Error processing ${file}:`, error);
        results.errors.push({ file, error: error.message });
      }
    }

    return results;
  } catch (error) {
    console.error('Error importing CSV files:', error);
    throw error;
  }
};
