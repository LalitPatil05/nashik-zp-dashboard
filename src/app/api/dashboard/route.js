import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import FarmerSubsidy from '@/models/FarmerSubsidy';
import WaterQualityJJM from '@/models/WaterQualityJJM';
import SocialWelfare from '@/models/SocialWelfare';

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'overview';

    if (type === 'overview') {
      const [
        totalFarmers,
        totalSubsidyApproved,
        totalFundDisbursed,
        totalJJMSchemes,
        completedJJMSchemes,
        totalHouseConnections,
        farmersByCategory,
        farmersByTaluka,
        jjmByDistrict,
        recentFarmers,
      ] = await Promise.all([
        FarmerSubsidy.countDocuments(),
        FarmerSubsidy.aggregate([
          { $group: { _id: null, total: { $sum: '$approvedSubsidy' } } },
        ]),
        FarmerSubsidy.aggregate([
          { $group: { _id: null, total: { $sum: '$fundDisbursed' } } },
        ]),
        WaterQualityJJM.countDocuments(),
        WaterQualityJJM.countDocuments({ physicalProgress: 100 }),
        WaterQualityJJM.aggregate([
          { $group: { _id: null, total: { $sum: '$houseConnectionsProvided' } } },
        ]),
        FarmerSubsidy.aggregate([
          { $group: { _id: '$category', count: { $sum: 1 } } },
        ]),
        FarmerSubsidy.aggregate([
          { $group: { _id: '$taluka', count: { $sum: 1 }, totalAmount: { $sum: '$fundDisbursed' } } },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ]),
        WaterQualityJJM.aggregate([
          { $group: { _id: '$district', count: { $sum: 1 }, totalCost: { $sum: '$totalExpenditure' } } },
          { $sort: { count: -1 } },
        ]),
        FarmerSubsidy.find()
          .sort({ createdAt: -1 })
          .limit(10)
          .select('name village taluka fundDisbursed createdAt')
          .lean(),
      ]);

      return NextResponse.json({
        success: true,
        data: {
          farmers: {
            total: totalFarmers,
            subsidyApproved: totalSubsidyApproved[0]?.total || 0,
            fundDisbursed: totalFundDisbursed[0]?.total || 0,
            byCategory: farmersByCategory,
            byTaluka: farmersByTaluka,
            recent: recentFarmers,
          },
          jjm: {
            total: totalJJMSchemes,
            completed: completedJJMSchemes,
            houseConnections: totalHouseConnections[0]?.total || 0,
            byDistrict: jjmByDistrict,
          },
        },
      });
    }

    if (type === 'farmer-trends') {
      const monthlyData = await FarmerSubsidy.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
            totalDisbursed: { $sum: '$fundDisbursed' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]);

      return NextResponse.json({
        success: true,
        data: monthlyData,
      });
    }

    if (type === 'jjm-progress') {
      const progressData = await WaterQualityJJM.aggregate([
        {
          $group: {
            _id: '$block',
            totalSchemes: { $sum: 1 },
            completedSchemes: {
              $sum: { $cond: [{ $eq: ['$physicalProgress', 100] }, 1, 0] },
            },
            avgProgress: { $avg: '$physicalProgress' },
            totalExpenditure: { $sum: '$totalExpenditure' },
          },
        },
        { $sort: { totalSchemes: -1 } },
        { $limit: 10 },
      ]);

      return NextResponse.json({
        success: true,
        data: progressData,
      });
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid type parameter',
    }, { status: 400 });

  } catch (error) {
    console.error('Dashboard GET error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
