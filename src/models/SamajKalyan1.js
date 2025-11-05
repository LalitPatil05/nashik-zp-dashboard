import mongoose from 'mongoose';

const SamajKalyan1Schema = new mongoose.Schema({
  serialNumber: {
    type: Number,
  },
  taluka: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  manjurLabharthiSankhya: {
    type: Number,
    default: 0,
  },
  adaLabharthiGharkulApurna: {
    type: Number,
    default: 0,
  },
  adaLabharthiGharkulPurna: {
    type: Number,
    default: 0,
  },
  adaLabharthiGharkulEkun: {
    type: Number,
    default: 0,
  },
  gharkulApurna: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Indexes for common queries
SamajKalyan1Schema.index({ taluka: 1 });

export default mongoose.models.SamajKalyan1 || mongoose.model('SamajKalyan1', SamajKalyan1Schema);
