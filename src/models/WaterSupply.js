import mongoose from 'mongoose';

const WaterSupplySchema = new mongoose.Schema({
  serialNumber: {
    type: String,
    trim: true,
  },
  district: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  taluka: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  village: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  population: {
    type: Number,
    default: 0,
  },
  households: {
    type: Number,
    default: 0,
  },
  waterSourceType: {
    type: String,
    trim: true,
    index: true,
  },
  supplyStatus: {
    type: String,
    trim: true,
    index: true,
  },
  hoursOfSupply: {
    type: Number,
  },
  qualityStatus: {
    type: String,
    trim: true,
    index: true,
  },
  connectionType: {
    type: String,
    trim: true,
  },
  pipelineLength: {
    type: Number,
  },
  storageCapacity: {
    type: Number,
  },
  treatmentPlant: {
    type: Boolean,
    default: false,
  },
  lastMaintenanceDate: {
    type: Date,
  },
  remarks: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

// Indexes for common queries
WaterSupplySchema.index({ district: 1, taluka: 1 });
WaterSupplySchema.index({ supplyStatus: 1, qualityStatus: 1 });
WaterSupplySchema.index({ village: 1 });

export default mongoose.models.WaterSupply || mongoose.model('WaterSupply', WaterSupplySchema);
