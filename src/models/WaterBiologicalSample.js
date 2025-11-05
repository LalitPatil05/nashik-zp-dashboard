import mongoose from 'mongoose';

const WaterBiologicalSampleSchema = new mongoose.Schema({
  taluka: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  mahina: {
    type: String,
    trim: true
  },
  monthLabel: {
    type: String,
    trim: true
  },
  year: {
    type: Number,
    index: true
  },
  monthIndex: {
    type: Number,
    index: true
  },
  testedSamples: {
    type: Number,
    default: 0
  },
  contaminatedSamples: {
    type: Number,
    default: 0
  },
  contaminationRate: {
    type: Number,
    default: 0
  },
  alertSent: {
    type: String,
    trim: true
  },
  remarks: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

WaterBiologicalSampleSchema.index({ year: -1, monthIndex: -1, taluka: 1 });

export default mongoose.models.WaterBiologicalSample || mongoose.model('WaterBiologicalSample', WaterBiologicalSampleSchema);
