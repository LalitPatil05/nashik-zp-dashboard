const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

// Import models
const FarmerSubsidy = require('../src/models/FarmerSubsidy').default;
const WaterQualityJJM = require('../src/models/WaterQualityJJM').default;
const WaterQualityTCL = require('../src/models/WaterQualityTCL').default;
const WaterBiologicalSample = require('../src/models/WaterBiologicalSample').default;
const WaterSupply = require('../src/models/WaterSupply').default;
const SocialWelfare = require('../src/models/SocialWelfare').default;

// Nashik district talukas
const talukas = [
  'Nashik', 'Igatpuri', 'Dindori', 'Peth', 'Trimbakeshwar',
  'Kalwan', 'Deola', 'Surgana', 'Baglan', 'Malegaon',
  'Nandgaon', 'Chandwad', 'Niphad', 'Sinnar', 'Yeola'
];

const villages = [
  'Somthane', 'Pimpalgaon', 'Lakhalgaon', 'Vadala', 'Konambe',
  'Satana', 'Dhule', 'Manmad', 'Ojhar', 'Ghoti',
  'Lasalgaon', 'Saikheda', 'Vani', 'Nandur', 'Devlali'
];

const statuses = [
  'Approved',
  'Pending Disbursement',
  'Partially Disbursed',
  'Fully Disbursed',
  'Under Review',
  'Rejected'
];

const names = [
  'Ramesh Kumar', 'Suresh Patil', 'Ganesh More', 'Dinesh Shinde', 'Mahesh Jadhav',
  'Rajesh Pawar', 'Prakash Gaikwad', 'Santosh Kamble', 'Vikas Bhosale', 'Amit Deshmukh',
  'Sanjay Navale', 'Deepak Sawant', 'Anil Raut', 'Nilesh Kale', 'Sachin Mhatre'
];

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomAmount(min, max) {
  return Math.floor(Math.random() * (max - min + 1) / 1000) * 1000 + min;
}

async function seedFarmerSubsidy() {
  console.log('Seeding Farmer Subsidy data...');
  
  const categories = ['scp', 'tsp', 'general'];
  const records = [];

  for (let category of categories) {
    const count = category === 'general' ? 150 : 100; // More general records
    
    for (let i = 0; i < count; i++) {
      const approvedSubsidy = randomAmount(50000, 500000);
      const status = randomElement(statuses);
      let fundDisbursed = 0;
      
      if (status === 'Fully Disbursed') {
        fundDisbursed = approvedSubsidy;
      } else if (status === 'Partially Disbursed') {
        fundDisbursed = Math.floor(approvedSubsidy * (0.3 + Math.random() * 0.5));
      }

      records.push({
        name: randomElement(names),
        mobile: `${randomNumber(7000000000, 9999999999)}`,
        village: randomElement(villages),
        taluka: randomElement(talukas),
        district: 'Nashik',
        status,
        approvedSubsidy,
        fundDisbursed,
        desk: `DESK-${randomNumber(1, 10)}`,
        rftNumber: `RFT/${new Date().getFullYear()}/${randomNumber(1000, 9999)}`,
        category
      });
    }
  }

  await FarmerSubsidy.deleteMany({});
  await FarmerSubsidy.insertMany(records);
  console.log(`✓ Inserted ${records.length} farmer subsidy records`);
}

async function seedWaterQualityJJM() {
  console.log('Seeding Water Quality JJM data...');
  
  const records = [];
  const schemeTypes = ['New Scheme', 'Retrofit', 'Augmentation'];
  const sourcesTypes = ['Ground Water', 'Surface Water', 'Mixed Source'];
  const distributionTypes = ['Piped Water Supply', 'Tank Supply', 'Bore Well'];
  
  for (let i = 0; i < 80; i++) {
    const taluka = randomElement(talukas);
    const totalEstCost = randomAmount(5000000, 50000000);
    const totalExpenditure = Math.floor(totalEstCost * (0.5 + Math.random() * 0.5));
    const houseConnectionsPlanned = randomNumber(500, 5000);
    const houseConnectionsProvided = Math.floor(houseConnectionsPlanned * (0.6 + Math.random() * 0.4));
    
    records.push({
      serialNo: i + 1,
      nodalDivision: `Division ${randomNumber(1, 5)}`,
      district: 'Nashik',
      block: taluka,
      panchayat: `GP ${randomElement(villages)}`,
      village: randomElement(villages),
      schemeId: `JJM-NSK-${new Date().getFullYear()}-${String(i + 1).padStart(4, '0')}`,
      schemeName: `${taluka} Water Supply Scheme ${i + 1}`,
      sanctionYear: `${2020 + randomNumber(0, 4)}-${2021 + randomNumber(0, 4)}`,
      adminSanctionNo: `ADM/${new Date().getFullYear()}/${randomNumber(100, 999)}`,
      typeOfScheme: randomElement(schemeTypes),
      totalEstCost,
      inVillageInfraCost: Math.floor(totalEstCost * 0.7),
      totalExpenditure,
      completionDate: new Date(2023, randomNumber(0, 11), randomNumber(1, 28)),
      workOrderDate: new Date(2022, randomNumber(0, 11), randomNumber(1, 28)),
      physicalCompletionDate: new Date(2023, randomNumber(0, 11), randomNumber(1, 28)),
      financialCompletionDate: new Date(2023, randomNumber(0, 11), randomNumber(1, 28)),
      fundingSources: 'Central + State + Local',
      noOfVillagesCovered: randomNumber(1, 5),
      houseConnectionsPlanned,
      houseConnectionsProvided,
      physicalProgress: Math.floor((houseConnectionsProvided / houseConnectionsPlanned) * 100),
      sourceType: randomElement(sourcesTypes),
      waterDistribution: randomElement(distributionTypes),
      exclusivelyForSchools: Math.random() > 0.8 ? 'Yes' : 'No',
      isMVSBulkScheme: Math.random() > 0.9 ? 'Yes' : 'No',
      helperCompletionMonth: `${randomNumber(1, 12)}/${2023}`
    });
  }

  await WaterQualityJJM.deleteMany({});
  await WaterQualityJJM.insertMany(records);
  console.log(`✓ Inserted ${records.length} water quality JJM records`);
}

async function seedWaterQualityTCL() {
  console.log('Seeding Water Quality TCL data...');
  
  const records = [];
  const testResults = ['Passed', 'Failed'];
  const sampleTypes = ['Routine', 'Special', 'Surveillance'];
  
  for (let i = 0; i < 120; i++) {
    const testResult = Math.random() > 0.3 ? 'Passed' : 'Failed';
    
    records.push({
      serialNumber: `TCL-${String(i + 1).padStart(5, '0')}`,
      district: 'Nashik',
      taluka: randomElement(talukas),
      village: randomElement(villages),
      sampleDate: new Date(2024, randomNumber(0, 11), randomNumber(1, 28)),
      sampleType: randomElement(sampleTypes),
      phLevel: 6.5 + Math.random() * 2,
      turbidity: Math.random() * 5,
      fluoride: Math.random() * 1.5,
      arsenic: Math.random() * 0.05,
      iron: Math.random() * 0.3,
      chloride: 100 + Math.random() * 200,
      totalHardness: 200 + Math.random() * 400,
      totalDissolvedSolids: 300 + Math.random() * 500,
      nitrate: Math.random() * 50,
      bacteriaCount: testResult === 'Failed' ? randomNumber(10, 100) : 0,
      testResult,
      remarks: testResult === 'Failed' ? 'Requires treatment' : 'Within limits'
    });
  }

  await WaterQualityTCL.deleteMany({});
  await WaterQualityTCL.insertMany(records);
  console.log(`✓ Inserted ${records.length} water quality TCL records`);
}

async function seedWaterBiologicalSamples() {
  console.log('Seeding Water Biological sample data...');

  const months = [
    { name: 'April', index: 3, year: 2024 },
    { name: 'May', index: 4, year: 2024 },
    { name: 'June', index: 5, year: 2024 },
    { name: 'July', index: 6, year: 2024 },
    { name: 'August', index: 7, year: 2024 },
    { name: 'September', index: 8, year: 2024 },
    { name: 'October', index: 9, year: 2024 },
    { name: 'November', index: 10, year: 2024 },
    { name: 'December', index: 11, year: 2024 },
    { name: 'January', index: 0, year: 2025 },
    { name: 'February', index: 1, year: 2025 },
    { name: 'March', index: 2, year: 2025 }
  ];

  const records = [];

  talukas.forEach(taluka => {
    months.forEach(month => {
      const testedSamples = randomNumber(90, 220);
      const contaminatedSamples = Math.floor(
        testedSamples * (0.01 + Math.random() * 0.07)
      );
      const contaminationRate = testedSamples > 0
        ? Number(((contaminatedSamples / testedSamples) * 100).toFixed(2))
        : 0;
      const alertSent = contaminationRate > 5 ? 'Yes' : '';

      records.push({
        taluka,
        mahina: `${month.name} ${month.year}`,
        monthLabel: `${month.name} ${month.year}`,
        year: month.year,
        monthIndex: month.index,
        testedSamples,
        contaminatedSamples,
        contaminationRate,
        alertSent,
        remarks: alertSent ? 'Immediate remediation required' : 'Within acceptable limits'
      });
    });
  });

  await WaterBiologicalSample.deleteMany({});
  await WaterBiologicalSample.insertMany(records);
  console.log(`✓ Inserted ${records.length} water biological sample records`);
}

async function seedWaterSupply() {
  console.log('Seeding Water Supply data...');
  
  const records = [];
  const supplyStatuses = ['Regular', 'Irregular', 'No Supply'];
  const qualityStatuses = ['Good', 'Fair', 'Poor'];
  const sourceTypes = ['Bore Well', 'Open Well', 'Pipeline', 'Tanker'];
  
  for (let i = 0; i < 100; i++) {
    records.push({
      serialNumber: `WS-${String(i + 1).padStart(5, '0')}`,
      district: 'Nashik',
      taluka: randomElement(talukas),
      village: randomElement(villages),
      population: randomNumber(1000, 10000),
      households: randomNumber(200, 2000),
      waterSourceType: randomElement(sourceTypes),
      supplyStatus: randomElement(supplyStatuses),
      hoursOfSupply: randomNumber(2, 24),
      qualityStatus: randomElement(qualityStatuses),
      connectionType: Math.random() > 0.5 ? 'Individual' : 'Community',
      pipelineLength: randomNumber(1000, 50000),
      storageCapacity: randomNumber(10000, 500000),
      treatmentPlant: Math.random() > 0.7,
      lastMaintenanceDate: new Date(2024, randomNumber(0, 11), randomNumber(1, 28)),
      remarks: 'Regular monitoring'
    });
  }

  await WaterSupply.deleteMany({});
  await WaterSupply.insertMany(records);
  console.log(`✓ Inserted ${records.length} water supply records`);
}

async function seedSocialWelfare() {
  console.log('Seeding Social Welfare data...');
  
  const records = [];
  const workTypes = [
    'School Building Construction',
    'Hostel Construction',
    'Community Hall',
    'Road Construction',
    'Water Supply',
    'Drainage System'
  ];
  const statusTypes = ['Completed', 'In Progress', 'Pending', 'Final 10% Pending'];
  
  // Category 1: 5% Disabled Cess (Housing Scheme)
  for (let i = 0; i < 60; i++) {
    records.push({
      year: `${2020 + randomNumber(0, 4)}-${2021 + randomNumber(0, 4)}`,
      talukaName: randomElement(talukas),
      institutionName: `${randomElement(talukas)} Disabled Welfare Center ${i + 1}`,
      district: 'Nashik',
      typeOfWork: randomElement(workTypes),
      grantAmount: randomAmount(500000, 5000000),
      status: randomElement(statusTypes),
      dataType: 'type1',
      category: '5-percent-disabled-cess',
      serialNo: i + 1,
      totalSchools: randomNumber(1, 10),
      totalStudents: randomNumber(50, 500),
      maleStudents: randomNumber(20, 250),
      femaleStudents: randomNumber(20, 250),
      hostels: randomNumber(0, 5)
    });
  }
  
  // Category 2: SC & Neo-Buddhist Settlement Development
  for (let i = 0; i < 60; i++) {
    records.push({
      year: `${2020 + randomNumber(0, 4)}-${2021 + randomNumber(0, 4)}`,
      talukaName: randomElement(talukas),
      institutionName: `${randomElement(villages)} Settlement ${i + 1}`,
      district: 'Nashik',
      typeOfWork: randomElement(workTypes),
      grantAmount: randomAmount(1000000, 10000000),
      status: randomElement(statusTypes),
      dataType: 'type2',
      category: 'sc-neoBuddhist-settlement',
      serialNo: i + 1,
      totalSchools: 0,
      totalStudents: 0,
      maleStudents: 0,
      femaleStudents: 0,
      hostels: 0
    });
  }

  await SocialWelfare.deleteMany({});
  await SocialWelfare.insertMany(records);
  console.log(`✓ Inserted ${records.length} social welfare records`);
}

async function main() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✓ Connected to MongoDB\n');

    await seedFarmerSubsidy();
    await seedWaterQualityJJM();
    await seedWaterQualityTCL();
    await seedWaterBiologicalSamples();
    await seedWaterSupply();
    await seedSocialWelfare();

    console.log('\n✓ All seed data inserted successfully!');
    console.log('\nSummary:');
    console.log('- Farmer Subsidy: 350 records (100 SCP, 100 TSP, 150 OTSP)');
    console.log('- Water Quality JJM: 80 records');
    console.log('- Water Quality TCL: 120 records');
    console.log('- Water Biological Samples: 180 records');
    console.log('- Water Supply: 100 records');
    console.log('- Social Welfare: 120 records (60 disabled cess, 60 settlement)');
    
  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n✓ MongoDB connection closed');
  }
}

main();
