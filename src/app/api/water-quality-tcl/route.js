import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import WaterQualityTCL from '@/models/WaterQualityTCL';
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
    const testResult = searchParams.get('testResult') || '';
    const sampleType = searchParams.get('sampleType') || '';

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
    if (testResult) query.testResult = testResult;
    if (sampleType) query.sampleType = sampleType;

    const [data, total] = await Promise.all([
      WaterQualityTCL.find(query)
        .sort({ sampleDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WaterQualityTCL.countDocuments(query),
    ]);

    // Get statistics
    const stats = await WaterQualityTCL.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalSamples: { $sum: 1 },
          passedSamples: {
            $sum: { $cond: [{ $eq: ['$testResult', 'Passed'] }, 1, 0] }
          },
          failedSamples: {
            $sum: { $cond: [{ $eq: ['$testResult', 'Failed'] }, 1, 0] }
          },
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
      stats: stats[0] || { totalSamples: 0, passedSamples: 0, failedSamples: 0 },
    });

  } catch (error) {
    console.error('Error fetching Water Quality TCL data:', error);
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
    const record = await WaterQualityTCL.create(body);

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'CREATE',
      resource: 'WATER_QUALITY_TCL',
      details: { recordId: record._id },
    });

    return NextResponse.json({
      success: true,
      data: record,
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating Water Quality TCL record:', error);
    return NextResponse.json(
      { error: 'Failed to create record', details: error.message },
      { status: 500 }
    );
  }
}
