import mongoose from 'mongoose';

const FarmerSubsidySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  mobile: {
    type: String,
    required: true,
  },
  village: {
    type: String,
    required: true,
  },
  taluka: {
    type: String,
    required: true,
  },
  district: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    required: true,
  },
  approvedSubsidy: {
    type: Number,
    required: true,
  },
  fundDisbursed: {
    type: Number,
    required: true,
  },
  desk: {
    type: String,
    default: null,
  },
  rftNumber: {
    type: String,
    default: null,
  },
  category: {
    type: String,
    enum: ['general', 'scp', 'tsp'],
    default: 'general',
  },
  createdAt: {
    type: Date,
    default: () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })),
  },
  updatedAt: {
    type: Date,
    default: () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })),
  },
}, {
  timestamps: true,
});

FarmerSubsidySchema.index({ mobile: 1 });
FarmerSubsidySchema.index({ village: 1, taluka: 1 });
FarmerSubsidySchema.index({ category: 1 });

export default mongoose.models.FarmerSubsidy || mongoose.model('FarmerSubsidy', FarmerSubsidySchema);
