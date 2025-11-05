import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import SocialWelfare from '@/models/SocialWelfare';
import AuditLog from '@/models/AuditLog';

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const taluka = searchParams.get('taluka') || '';
    const schemeName = searchParams.get('schemeName') || '';
    const status = searchParams.get('status') || '';

    const skip = (page - 1) * limit;

    // Build query with settlement category filter
    const query = { category: 'sc-neoBuddhist-settlement' };
    if (search) {
      query.$or = [
        { taluka: { $regex: search, $options: 'i' } },
        { schemeName: { $regex: search, $options: 'i' } },
        { categoryType: { $regex: search, $options: 'i' } },
      ];
    }
    if (taluka) query.taluka = taluka;
    if (schemeName) query.schemeName = schemeName;
    if (status) query.status = status;

    const [data, total] = await Promise.all([
      SocialWelfare.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SocialWelfare.countDocuments(query),
    ]);

    // Get statistics based on available fields
    const stats = await SocialWelfare.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$grantAmount' },
          totalProjects: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] }
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] }
          },
          final10Pending: {
            $sum: { $cond: [{ $eq: ['$status', 'Final 10% Pending'] }, 1, 0] }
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
      stats: stats[0] || {
        totalAmount: 0,
        totalProjects: 0,
        completed: 0,
        inProgress: 0,
        final10Pending: 0,
      },
    });

  } catch (error) {
    console.error('Error fetching Samaj Kalyan 2 data:', error);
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
    const record = await SocialWelfare.create({ ...body, category: 'sc-neoBuddhist-settlement' });

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'CREATE',
      resource: 'SAMAJ_KALYAN_2',
      details: { recordId: record._id },
    });

    return NextResponse.json({
      success: true,
      data: record,
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating Samaj Kalyan 2 record:', error);
    return NextResponse.json(
      { error: 'Failed to create record', details: error.message },
      { status: 500 }
    );
  }
}
