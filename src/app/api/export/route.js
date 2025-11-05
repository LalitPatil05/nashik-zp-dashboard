import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import FarmerSubsidy from '@/models/FarmerSubsidy';
import WaterQualityJJM from '@/models/WaterQualityJJM';
import AuditLog from '@/models/AuditLog';

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    const body = await request.json();
    const { type, ids, format = 'csv' } = body;

    let data = [];
    let Model;

    if (type === 'farmer-subsidy') {
      Model = FarmerSubsidy;
    } else if (type === 'water-quality-jjm') {
      Model = WaterQualityJJM;
    } else {
      return NextResponse.json(
        { success: false, error: 'Invalid export type' },
        { status: 400 }
      );
    }

    if (ids && ids.length > 0) {
      data = await Model.find({ _id: { $in: ids } }).lean();
    } else {
      data = await Model.find().limit(1000).lean();
    }

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'EXPORT',
      resource: type,
      details: { count: data.length, format, ids: ids ? ids.length : 'all' },
    });

    return NextResponse.json({
      success: true,
      data,
      count: data.length,
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
