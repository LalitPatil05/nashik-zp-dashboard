import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import FarmerSubsidy from '@/models/FarmerSubsidy';
import AuditLog from '@/models/AuditLog';

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const taluka = searchParams.get('taluka') || '';
    const status = searchParams.get('status') || '';
    const district = searchParams.get('district') || '';

    const skip = (page - 1) * limit;

    // Build query with category filter for OTSP (general)
    const query = { category: 'general' };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } },
        { village: { $regex: search, $options: 'i' } },
      ];
    }
    if (taluka) query.taluka = taluka;
    if (status) query.status = status;
    if (district) query.district = district;

    const [data, total] = await Promise.all([
      FarmerSubsidy.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      FarmerSubsidy.countDocuments(query),
    ]);

    // Get statistics
    const stats = await FarmerSubsidy.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalApprovedSubsidy: { $sum: '$approvedSubsidy' },
          totalFundDisbursed: { $sum: '$fundDisbursed' },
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
      stats: stats[0] || { totalApprovedSubsidy: 0, totalFundDisbursed: 0, count: 0 },
    });

  } catch (error) {
    console.error('Error fetching Krushi OTSP data:', error);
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
    const record = await FarmerSubsidy.create({ ...body, category: 'general' });

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'CREATE',
      resource: 'KRUSHI_OTSP',
      details: { recordId: record._id },
    });

    return NextResponse.json({
      success: true,
      data: record,
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating Krushi OTSP record:', error);
    return NextResponse.json(
      { error: 'Failed to create record', details: error.message },
      { status: 500 }
    );
  }
}
