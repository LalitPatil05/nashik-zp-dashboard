import mongoose from 'mongoose';

const WaterQualityJJMSchema = new mongoose.Schema({
  serialNo: {
    type: Number,
  },
  nodalDivision: {
    type: String,
    trim: true,
    index: true,
  },
  district: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  block: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  panchayat: {
    type: String,
    trim: true,
    index: true,
  },
  village: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  schemeId: {
    type: String,
    trim: true,
    index: true,
  },
  schemeName: {
    type: String,
    trim: true,
  },
  sanctionYear: {
    type: String,
    trim: true,
    index: true,
  },
  adminSanctionNo: {
    type: String,
    trim: true,
  },
  typeOfScheme: {
    type: String,
    trim: true,
    index: true,
  },
  totalEstCost: {
    type: Number,
    default: 0,
  },
  inVillageInfraCost: {
    type: Number,
    default: 0,
  },
  totalExpenditure: {
    type: Number,
    default: 0,
  },
  completionDate: {
    type: Date,
  },
  workOrderDate: {
    type: Date,
  },
  physicalCompletionDate: {
    type: Date,
  },
  financialCompletionDate: {
    type: Date,
  },
  fundingSources: {
    type: String,
    trim: true,
  },
  noOfVillagesCovered: {
    type: Number,
    default: 0,
  },
  houseConnectionsPlanned: {
    type: Number,
    default: 0,
  },
  houseConnectionsProvided: {
    type: Number,
    default: 0,
  },
  physicalProgress: {
    type: Number,
    default: 0,
  },
  sourceType: {
    type: String,
    trim: true,
  },
  waterDistribution: {
    type: String,
    trim: true,
  },
  exclusivelyForSchools: {
    type: String,
    trim: true,
  },
  isMVSBulkScheme: {
    type: String,
    trim: true,
  },
  helperCompletionMonth: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

// Indexes for common queries
WaterQualityJJMSchema.index({ district: 1, block: 1 });
WaterQualityJJMSchema.index({ typeOfScheme: 1, sanctionYear: 1 });
WaterQualityJJMSchema.index({ village: 1, panchayat: 1 });
WaterQualityJJMSchema.index({ schemeId: 1 });

export default mongoose.models.WaterQualityJJM || mongoose.model('WaterQualityJJM', WaterQualityJJMSchema);
