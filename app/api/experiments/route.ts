import { NextRequest, NextResponse } from 'next/server';
import { getExperiments, createExperiment } from '@/lib/queries';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || undefined;
    const type = searchParams.get('type') || undefined;

    const experiments = getExperiments({ search, status: status === 'all' ? undefined : status, type: type === 'all' ? undefined : type });

    return NextResponse.json({
      success: true,
      data: experiments
    });
  } catch (error) {
    console.error('Error fetching experiments:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch experiments' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, type, hypothesis, status, startDate, notes, variantA, variantB } = body;

    if (!name || !type || !hypothesis || !status || !startDate || !variantA || !variantB) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const experiment = createExperiment({
      name,
      type,
      hypothesis,
      status,
      startDate,
      notes,
      variantA: {
        name: variantA.name || 'Variant A',
        impressions: Number(variantA.impressions) || 0,
        clicks: Number(variantA.clicks) || 0,
        conversions: Number(variantA.conversions) || 0,
        spend: Number(variantA.spend) || 0
      },
      variantB: {
        name: variantB.name || 'Variant B',
        impressions: Number(variantB.impressions) || 0,
        clicks: Number(variantB.clicks) || 0,
        conversions: Number(variantB.conversions) || 0,
        spend: Number(variantB.spend) || 0
      }
    });

    return NextResponse.json(
      { success: true, data: experiment },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating experiment:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create experiment' },
      { status: 500 }
    );
  }
}