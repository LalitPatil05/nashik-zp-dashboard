import mongoose from 'mongoose';

const KrushiTSPSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  mobile: {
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
  taluka: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  district: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  status: {
    type: String,
    trim: true,
    index: true,
  },
  approvedSubsidy: {
    type: Number,
    default: 0,
  },
  fundDisbursed: {
    type: Number,
    default: 0,
  },
  rftNumber: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

// Indexes for common queries
KrushiTSPSchema.index({ taluka: 1, village: 1 });
KrushiTSPSchema.index({ status: 1, district: 1 });

export default mongoose.models.KrushiTSP || mongoose.model('KrushiTSP', KrushiTSPSchema);
