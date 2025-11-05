import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import WaterSupply from '@/models/WaterSupply';
import AuditLog from '@/models/AuditLog';

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const district = searchParams.get('district') || '';
    const taluka = searchParams.get('taluka') || '';
    const supplyStatus = searchParams.get('supplyStatus') || '';
    const qualityStatus = searchParams.get('qualityStatus') || '';

    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    if (search) {
      query.$or = [
        { district: { $regex: search, $options: 'i' } },
        { taluka: { $regex: search, $options: 'i' } },
        { village: { $regex: search, $options: 'i' } },
      ];
    }
    if (district) query.district = district;
    if (taluka) query.taluka = taluka;
    if (supplyStatus) query.supplyStatus = supplyStatus;
    if (qualityStatus) query.qualityStatus = qualityStatus;

    const [data, total] = await Promise.all([
      WaterSupply.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WaterSupply.countDocuments(query),
    ]);

    // Get statistics
    const stats = await WaterSupply.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalPopulation: { $sum: '$population' },
          totalHouseholds: { $sum: '$households' },
          averageSupplyHours: { $avg: '$hoursOfSupply' },
          count: { $sum: 1 },
        },
      },
    ]);

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      stats: stats[0] || { totalPopulation: 0, totalHouseholds: 0, averageSupplyHours: 0, count: 0 },
    });

  } catch (error) {
    console.error('Error fetching Water Supply data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch data', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    const body = await request.json();
    const record = await WaterSupply.create(body);

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'CREATE',
      resource: 'WATER_SUPPLY',
      details: { recordId: record._id },
    });

    return NextResponse.json({
      success: true,
      data: record,
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating Water Supply record:', error);
    return NextResponse.json(
      { error: 'Failed to create record', details: error.message },
      { status: 500 }
    );
  }
}
