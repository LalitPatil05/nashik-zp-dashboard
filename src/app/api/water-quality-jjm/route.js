import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import WaterQualityJJM from '@/models/WaterQualityJJM';
import AuditLog from '@/models/AuditLog';

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const district = searchParams.get('district') || '';
    const block = searchParams.get('block') || '';
    const typeOfScheme = searchParams.get('typeOfScheme') || '';
    const sanctionYear = searchParams.get('sanctionYear') || '';

    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { village: { $regex: search, $options: 'i' } },
        { schemeName: { $regex: search, $options: 'i' } },
        { schemeId: { $regex: search, $options: 'i' } },
      ];
    }
    if (district) query.district = district;
    if (block) query.block = block;
    if (typeOfScheme) query.typeOfScheme = typeOfScheme;
    if (sanctionYear) query.sanctionYear = sanctionYear;

    const [data, total] = await Promise.all([
      WaterQualityJJM.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WaterQualityJJM.countDocuments(query),
    ]);

    // Get statistics
    const stats = await WaterQualityJJM.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalEstCost: { $sum: '$totalEstCost' },
          totalExpenditure: { $sum: '$totalExpenditure' },
          totalVillages: { $sum: '$noOfVillagesCovered' },
          totalPlannedConnections: { $sum: '$houseConnectionsPlanned' },
          totalProvidedConnections: { $sum: '$houseConnectionsProvided' },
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
      stats: stats[0] || {
        totalEstCost: 0,
        totalExpenditure: 0,
        totalVillages: 0,
        totalPlannedConnections: 0,
        totalProvidedConnections: 0,
        count: 0
      },
    });

  } catch (error) {
    console.error('Error fetching Water Quality JJM data:', error);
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
    const record = await WaterQualityJJM.create(body);

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'CREATE',
      resource: 'WATER_QUALITY_JJM',
      details: { recordId: record._id },
    });

    return NextResponse.json({
      success: true,
      data: record,
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating Water Quality JJM record:', error);
    return NextResponse.json(
      { error: 'Failed to create record', details: error.message },
      { status: 500 }
    );
  }
}
