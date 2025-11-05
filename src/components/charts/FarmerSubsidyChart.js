'use client';

import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function FarmerSubsidyChart({ data }) {
  const chartData = {
    labels: data.map(item => item._id.toUpperCase()),
    datasets: [
      {
        label: 'Farmers',
        data: data.map(item => item.count),
        backgroundColor: [
          'rgba(25, 118, 210, 0.8)',
          'rgba(220, 0, 78, 0.8)',
          'rgba(76, 175, 80, 0.8)',
        ],
        borderColor: [
          'rgba(25, 118, 210, 1)',
          'rgba(220, 0, 78, 1)',
          'rgba(76, 175, 80, 1)',
        ],
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.label}: ${context.parsed} farmers`;
          }
        }
      }
    },
  };

  return (
    <div style={{ height: '300px' }}>
      <Pie data={chartData} options={options} />
    </div>
  );
}
