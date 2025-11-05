import mongoose from 'mongoose';

const WaterQualityTCLSchema = new mongoose.Schema({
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
  sampleDate: {
    type: Date,
    index: true,
  },
  sampleType: {
    type: String,
    trim: true,
    index: true,
  },
  phLevel: {
    type: Number,
  },
  turbidity: {
    type: Number,
  },
  fluoride: {
    type: Number,
  },
  arsenic: {
    type: Number,
  },
  iron: {
    type: Number,
  },
  chloride: {
    type: Number,
  },
  totalHardness: {
    type: Number,
  },
  totalDissolvedSolids: {
    type: Number,
  },
  nitrate: {
    type: Number,
  },
  bacteriaCount: {
    type: Number,
  },
  testResult: {
    type: String,
    trim: true,
    index: true,
  },
  remarks: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

// Indexes for common queries
WaterQualityTCLSchema.index({ district: 1, taluka: 1 });
WaterQualityTCLSchema.index({ sampleDate: -1 });
WaterQualityTCLSchema.index({ testResult: 1, sampleType: 1 });

export default mongoose.models.WaterQualityTCL || mongoose.model('WaterQualityTCL', WaterQualityTCLSchema);
