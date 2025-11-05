// Localization utilities for bilingual labels (English + Marathi)
// Provides helpers to format chart labels and tooltips with regional context

const talukaTranslations = {
  Nashik: 'नाशिक',
  Igatpuri: 'इगतपुरी',
  Dindori: 'दिंडोरी',
  Peth: 'पेठ',
  Trimbakeshwar: 'त्र्यंबकेश्वर',
  Kalwan: 'कलवन',
  Deola: 'देवळा',
  Surgana: 'सुरगाणा',
  Baglan: 'बागलाण',
  Malegaon: 'मालेगाव',
  Nandgaon: 'नंदगाव',
  Chandwad: 'चांदवड',
  Niphad: 'निफाड',
  Sinnar: 'सिन्नर',
  Yeola: 'येवला'
};

const waterSourceTranslations = {
  'Ground Water': 'भूजल',
  'Surface Water': 'पृष्ठीय जल',
  'Mixed Source': 'मिश्रित स्रोत',
  'Bulk water supply': 'बल्क पाणीपुरवठा',
  'Ground water & Surface': 'भूजल व पृष्ठीय',
  'Ground water & Surf…': 'भूजल व पृष्ठीय'
};

const distributionTranslations = {
  Electric: 'विद्युत आधारित',
  Gravity: 'गुरुत्व',
  Solar: 'सौर',
  'Electric Solar': 'विद्युत + सौर',
  'Electric Gravity': 'विद्युत + गुरुत्व',
  'Electric Gravity and Solar': 'विद्युत + गुरुत्व + सौर',
  'Not Updated': 'माहिती उपलब्ध नाही'
};

export const getBilingualTaluka = (taluka = 'Unknown') => {
  const english = taluka;
  const marathi = talukaTranslations[english] || english;
  return { english, marathi };
};

export const getBilingualWaterSource = (label = 'Unknown') => {
  const english = label;
  const marathi = waterSourceTranslations[english] || english;
  return { english, marathi };
};

export const getBilingualDistribution = (label = 'Unknown') => {
  const english = label;
  const marathi = distributionTranslations[english] || english;
  return { english, marathi };
};

export const formatAxisLabel = (englishLabel = 'Unknown', marathiLabel = '') => {
  if (!marathiLabel || marathiLabel === englishLabel) {
    return englishLabel;
  }
  return `${englishLabel}\n(${marathiLabel})`;
};

export const formatLegendLabel = (englishLabel = 'Unknown', marathiLabel = '') => {
  if (!marathiLabel || marathiLabel === englishLabel) {
    return englishLabel;
  }
  return `${englishLabel} • ${marathiLabel}`;
};
