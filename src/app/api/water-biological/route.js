import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import WaterBiologicalSample from '@/models/WaterBiologicalSample';

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page'), 10) || 1;
    const limit = Math.min(parseInt(searchParams.get('limit'), 10) || 50, 5000);
    const taluka = searchParams.get('taluka') || '';
    const yearParam = searchParams.get('year');

    const filters = {};
    if (taluka) {
      filters.taluka = taluka;
    }
    if (yearParam) {
      const numericYear = parseInt(yearParam, 10);
      if (!Number.isNaN(numericYear)) {
        filters.year = numericYear;
      }
    }

    const skip = (page - 1) * limit;

    const [records, total, totalsAgg, distinctYears, distinctTalukas] = await Promise.all([
      WaterBiologicalSample.find(filters)
        .sort({ year: -1, monthIndex: -1, taluka: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WaterBiologicalSample.countDocuments(filters),
      WaterBiologicalSample.aggregate([
        { $match: filters },
        {
          $group: {
            _id: null,
            totalTested: { $sum: '$testedSamples' },
            totalContaminated: { $sum: '$contaminatedSamples' },
            alertCount: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      {
                        $toLower: {
                          $ifNull: ['$alertSent', '']
                        }
                      },
                      ['yes', 'true', '1']
                    ]
                  },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]),
      WaterBiologicalSample.distinct('year'),
      WaterBiologicalSample.distinct('taluka')
    ]);

    const totals = totalsAgg[0] || {
      totalTested: 0,
      totalContaminated: 0,
      alertCount: 0
    };

    const avgContaminationRate = totals.totalTested > 0
      ? (totals.totalContaminated / totals.totalTested) * 100
      : 0;

    return NextResponse.json({
      success: true,
      data: records,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1
      },
      stats: {
        totalTested: totals.totalTested,
        totalContaminated: totals.totalContaminated,
        avgContaminationRate,
        alertCount: totals.alertCount
      },
      filters: {
        years: distinctYears
          .filter(year => typeof year === 'number' && !Number.isNaN(year))
          .sort((a, b) => a - b),
        talukas: distinctTalukas
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      }
    });
  } catch (error) {
    console.error('Error fetching water biological samples:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch water biological data', details: error.message },
      { status: 500 }
    );
  }
}
