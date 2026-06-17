import { NextRequest, NextResponse } from 'next/server';
import { getExperimentById, updateExperiment, deleteExperiment } from '@/lib/queries';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const experiment = getExperimentById(id);

    if (!experiment) {
      return NextResponse.json(
        { success: false, error: 'Experiment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: experiment
    });
  } catch (error) {
    console.error('Error fetching experiment:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch experiment' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, type, hypothesis, status, startDate, notes, variantA, variantB } = body;

    const existing = getExperimentById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Experiment not found' },
        { status: 404 }
      );
    }

    const updated = updateExperiment(id, {
      name,
      type,
      hypothesis,
      status,
      startDate,
      notes,
      variantA: variantA ? {
        name: variantA.name,
        impressions: variantA.impressions !== undefined ? Number(variantA.impressions) : undefined,
        clicks: variantA.clicks !== undefined ? Number(variantA.clicks) : undefined,
        conversions: variantA.conversions !== undefined ? Number(variantA.conversions) : undefined,
        spend: variantA.spend !== undefined ? Number(variantA.spend) : undefined
      } : undefined,
      variantB: variantB ? {
        name: variantB.name,
        impressions: variantB.impressions !== undefined ? Number(variantB.impressions) : undefined,
        clicks: variantB.clicks !== undefined ? Number(variantB.clicks) : undefined,
        conversions: variantB.conversions !== undefined ? Number(variantB.conversions) : undefined,
        spend: variantB.spend !== undefined ? Number(variantB.spend) : undefined
      } : undefined
    });

    return NextResponse.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Error updating experiment:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update experiment' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = getExperimentById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Experiment not found' },
        { status: 404 }
      );
    }

    deleteExperiment(id);

    return NextResponse.json({
      success: true,
      message: 'Experiment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting experiment:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete experiment' },
      { status: 500 }
    );
  }
}