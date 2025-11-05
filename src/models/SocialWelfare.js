import mongoose from 'mongoose';

const SocialWelfareSchema = new mongoose.Schema({
  year: {
    type: String,
  },
  talukaName: {
    type: String,
    index: true,
  },
  institutionName: {
    type: String,
  },
  district: {
    type: String,
  },
  typeOfWork: {
    type: String,
  },
  grantAmount: {
    type: Number,
  },
  status: {
    type: String,
    index: true,
  },
  dataType: {
    type: String,
    enum: ['type1', 'type2'],
    default: 'type1',
  },
  category: {
    type: String,
    enum: ['5-percent-disabled-cess', 'sc-neoBuddhist-settlement'],
    required: true,
    index: true,
  },
  serialNo: {
    type: Number,
  },
  totalSchools: {
    type: Number,
    default: 0,
  },
  totalStudents: {
    type: Number,
    default: 0,
  },
  maleStudents: {
    type: Number,
    default: 0,
  },
  femaleStudents: {
    type: Number,
    default: 0,
  },
  hostels: {
    type: Number,
    default: 0,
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

SocialWelfareSchema.index({ district: 1 });
SocialWelfareSchema.index({ year: 1 });
SocialWelfareSchema.index({ category: 1, talukaName: 1 });

export default mongoose.models.SocialWelfare || mongoose.model('SocialWelfare', SocialWelfareSchema);
