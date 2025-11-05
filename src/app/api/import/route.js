import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import dbConnect from '@/lib/mongodb';
import { importAllCSVFiles } from '@/utils/csvImporter';
import AuditLog from '@/models/AuditLog';

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Only admins can import data.' },
        { status: 401 }
      );
    }

    await dbConnect();

    const results = await importAllCSVFiles();

    await AuditLog.create({
      userId: session.user.id,
      userEmail: session.user.email,
      action: 'IMPORT',
      resource: 'CSV_FILES',
      details: results,
    });

    return NextResponse.json({
      success: true,
      message: 'CSV files imported successfully',
      data: results,
    });
  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
