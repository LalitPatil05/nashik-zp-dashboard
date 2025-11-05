import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import WaterQualityTCL from '@/models/WaterQualityTCL';
import AuditLog from '@/models/AuditLog';

export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = params;
    const record = await WaterQualityTCL.findById(id);

    if (!record) {
      return NextResponse.json(
        { error: 'Record not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: record,
    });

  } catch (error) {
    console.error('Error fetching Water Quality TCL record:', error);
    return NextResponse.json(
      { error: 'Failed to fetch record', details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    const { id } = params;
    const body = await request.json();

    const record = await WaterQualityTCL.findByIdAndUpdate(
      id,
      body,
      { new: true, runValidators: true }
    );

    if (!record) {
      return NextResponse.json(
        { error: 'Record not found' },
        { status: 404 }
      );
    }

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'UPDATE',
      resource: 'WATER_QUALITY_TCL',
      details: { recordId: id },
    });

    return NextResponse.json({
      success: true,
      data: record,
    });

  } catch (error) {
    console.error('Error updating Water Quality TCL record:', error);
    return NextResponse.json(
      { error: 'Failed to update record', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    const { id } = params;
    const record = await WaterQualityTCL.findByIdAndDelete(id);

    if (!record) {
      return NextResponse.json(
        { error: 'Record not found' },
        { status: 404 }
      );
    }

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'DELETE',
      resource: 'WATER_QUALITY_TCL',
      details: { recordId: id },
    });

    return NextResponse.json({
      success: true,
      message: 'Record deleted successfully',
    });

  } catch (error) {
    console.error('Error deleting Water Quality TCL record:', error);
    return NextResponse.json(
      { error: 'Failed to delete record', details: error.message },
      { status: 500 }
    );
  }
}
