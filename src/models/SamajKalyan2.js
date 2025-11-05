import mongoose from 'mongoose';

const SamajKalyan2Schema = new mongoose.Schema({
  serialNumber: {
    type: Number,
  },
  taluka: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  schemeName: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  categoryType: {
    type: String,
    trim: true,
    index: true,
  },
  beneficiaryCount: {
    type: Number,
    default: 0,
  },
  approvedAmount: {
    type: Number,
    default: 0,
  },
  disbursedAmount: {
    type: Number,
    default: 0,
  },
  pendingAmount: {
    type: Number,
    default: 0,
  },
  status: {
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
SamajKalyan2Schema.index({ taluka: 1, schemeName: 1 });
SamajKalyan2Schema.index({ status: 1, categoryType: 1 });

export default mongoose.models.SamajKalyan2 || mongoose.model('SamajKalyan2', SamajKalyan2Schema);
