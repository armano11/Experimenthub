import { db } from './db';
import { Experiment, Variant, ExperimentWithVariants, CreateExperimentData, UpdateExperimentData, DashboardStats } from './types';

interface ExperimentRow {
  id: number;
  name: string;
  type: string;
  hypothesis: string;
  status: string;
  startDate: string;
  notes: string | null;
  createdAt: string;
  winner: string | null;
  improvement: number | null;
  confidence: string | null;
}

interface VariantRow {
  id: number;
  experimentId: number;
  name: string;
  impressions: number;
  clicks: number;
  conversions: number;
  variantType: string;
}

function rowToExperiment(row: ExperimentRow): Experiment {
  return {
    id: row.id,
    name: row.name,
    type: row.type as Experiment['type'],
    hypothesis: row.hypothesis,
    status: row.status as Experiment['status'],
    startDate: row.startDate,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt,
    winner: row.winner as 'A' | 'B' | null,
    improvement: row.improvement ?? undefined,
    confidence: row.confidence as 'high' | 'medium' | 'low' | undefined
  };
}

function rowToVariant(row: VariantRow): Variant {
  return {
    id: row.id,
    experimentId: row.experimentId,
    name: row.name,
    impressions: row.impressions,
    clicks: row.clicks,
    conversions: row.conversions,
    variantType: row.variantType as 'A' | 'B'
  };
}

function getVariantsForExperiment(experimentId: number): { variantA: Variant; variantB: Variant } {
  const rows = db.prepare('SELECT * FROM variants WHERE experimentId = ?').all(experimentId) as unknown as VariantRow[];
  const variants = rows.map(rowToVariant);
  return {
    variantA: variants.find(v => v.variantType === 'A')!,
    variantB: variants.find(v => v.variantType === 'B')!
  };
}

function toExperimentWithVariants(row: ExperimentRow): ExperimentWithVariants {
  const variants = getVariantsForExperiment(row.id);
  return {
    ...rowToExperiment(row),
    ...variants
  };
}

// Calculate metrics automatically based on variants
export function calculateMetrics(
  variantA: { impressions: number; clicks: number; conversions: number },
  variantB: { impressions: number; clicks: number; conversions: number }
): { winner: 'A' | 'B' | null; improvement: number; confidence: 'high' | 'medium' | 'low' } {
  const ctrA = variantA.impressions > 0 ? (variantA.clicks / variantA.impressions) * 100 : 0;
  const ctrB = variantB.impressions > 0 ? (variantB.clicks / variantB.impressions) * 100 : 0;

  // Conversion rate = conversions / clicks * 100. Fallback to conversions / impressions * 100 if clicks === 0
  const crA = variantA.clicks > 0
    ? (variantA.conversions / variantA.clicks) * 100
    : (variantA.impressions > 0 ? (variantA.conversions / variantA.impressions) * 100 : 0);

  const crB = variantB.clicks > 0
    ? (variantB.conversions / variantB.clicks) * 100
    : (variantB.impressions > 0 ? (variantB.conversions / variantB.impressions) * 100 : 0);

  let winner: 'A' | 'B' | null = null;
  let improvement = 0;
  let confidence: 'high' | 'medium' | 'low' = 'low';

  if (crB > crA) {
    winner = 'B';
    improvement = crA > 0 ? ((crB - crA) / crA) * 100 : 0;
  } else if (crA > crB) {
    winner = 'A';
    improvement = crB > 0 ? ((crA - crB) / crB) * 100 : 0;
  }

  const diff = Math.abs(crA - crB);
  if (diff > 15) {
    confidence = 'high';
  } else if (diff >= 5) {
    confidence = 'medium';
  } else {
    confidence = 'low';
  }

  return {
    winner,
    improvement: Math.round(improvement * 100) / 100,
    confidence
  };
}

export function getExperiments(filter?: { search?: string; status?: string; type?: string }): ExperimentWithVariants[] {
  let sql = 'SELECT * FROM experiments WHERE 1=1';
  const params: any[] = [];

  if (filter?.search) {
    sql += ' AND (name LIKE ? OR hypothesis LIKE ?)';
    params.push(`%${filter.search}%`, `%${filter.search}%`);
  }
  if (filter?.status) {
    sql += ' AND status = ?';
    params.push(filter.status);
  }
  if (filter?.type) {
    sql += ' AND type = ?';
    params.push(filter.type);
  }

  sql += ' ORDER BY createdAt DESC';
  const rows = db.prepare(sql).all(...params) as unknown as ExperimentRow[];
  return rows.map(toExperimentWithVariants);
}

export function getExperimentById(id: number | string): ExperimentWithVariants | undefined {
  const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
  const row = db.prepare('SELECT * FROM experiments WHERE id = ?').get(numericId) as unknown as ExperimentRow | undefined;
  if (!row) return undefined;
  return toExperimentWithVariants(row);
}

export function createExperiment(data: CreateExperimentData): ExperimentWithVariants {
  const metrics = calculateMetrics(data.variantA, data.variantB);

  const insertExperiment = db.prepare(`
    INSERT INTO experiments (name, type, hypothesis, status, startDate, notes, winner, improvement, confidence)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertVariant = db.prepare(`
    INSERT INTO variants (experimentId, name, impressions, clicks, conversions, variantType)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN TRANSACTION');
  try {
    const expResult = insertExperiment.run(
      data.name,
      data.type,
      data.hypothesis,
      data.status,
      data.startDate,
      data.notes ?? null,
      metrics.winner,
      metrics.improvement,
      metrics.confidence
    );

    const experimentId = Number(expResult.lastInsertRowid);

    insertVariant.run(
      experimentId,
      data.variantA.name,
      data.variantA.impressions,
      data.variantA.clicks,
      data.variantA.conversions,
      'A'
    );

    insertVariant.run(
      experimentId,
      data.variantB.name,
      data.variantB.impressions,
      data.variantB.clicks,
      data.variantB.conversions,
      'B'
    );

    db.exec('COMMIT');
    return getExperimentById(experimentId)!;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function updateExperiment(
  id: number | string,
  data: UpdateExperimentData & {
    variantA?: Partial<Omit<Variant, 'id' | 'experimentId' | 'variantType'>>;
    variantB?: Partial<Omit<Variant, 'id' | 'experimentId' | 'variantType'>>;
  }
): ExperimentWithVariants {
  const numericId = typeof id === 'string' ? parseInt(id, 10) : id;

  db.exec('BEGIN TRANSACTION');
  try {
    // 1. Update variant data if provided
    if (data.variantA) {
      const currentA = db.prepare("SELECT * FROM variants WHERE experimentId = ? AND variantType = 'A'").get(numericId) as unknown as VariantRow | undefined;
      if (currentA) {
        db.prepare(`
          UPDATE variants 
          SET name = ?, impressions = ?, clicks = ?, conversions = ?
          WHERE id = ?
        `).run(
          data.variantA.name ?? currentA.name,
          data.variantA.impressions !== undefined ? data.variantA.impressions : currentA.impressions,
          data.variantA.clicks !== undefined ? data.variantA.clicks : currentA.clicks,
          data.variantA.conversions !== undefined ? data.variantA.conversions : currentA.conversions,
          currentA.id
        );
      }
    }

    if (data.variantB) {
      const currentB = db.prepare("SELECT * FROM variants WHERE experimentId = ? AND variantType = 'B'").get(numericId) as unknown as VariantRow | undefined;
      if (currentB) {
        db.prepare(`
          UPDATE variants 
          SET name = ?, impressions = ?, clicks = ?, conversions = ?
          WHERE id = ?
        `).run(
          data.variantB.name ?? currentB.name,
          data.variantB.impressions !== undefined ? data.variantB.impressions : currentB.impressions,
          data.variantB.clicks !== undefined ? data.variantB.clicks : currentB.clicks,
          data.variantB.conversions !== undefined ? data.variantB.conversions : currentB.conversions,
          currentB.id
        );
      }
    }

    // Get current variants to recalculate metrics
    const variants = getVariantsForExperiment(numericId);
    const metrics = calculateMetrics(variants.variantA, variants.variantB);

    // 2. Build and run experiments update query
    const fields: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
    if (data.type !== undefined) { fields.push('type = ?'); values.push(data.type); }
    if (data.hypothesis !== undefined) { fields.push('hypothesis = ?'); values.push(data.hypothesis); }
    if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status); }
    if (data.startDate !== undefined) { fields.push('startDate = ?'); values.push(data.startDate); }
    if (data.notes !== undefined) { fields.push('notes = ?'); values.push(data.notes ?? null); }

    // Always update recalculated metrics
    fields.push('winner = ?'); values.push(metrics.winner);
    fields.push('improvement = ?'); values.push(metrics.improvement);
    fields.push('confidence = ?'); values.push(metrics.confidence);

    values.push(numericId);

    if (fields.length > 0) {
      db.prepare(`UPDATE experiments SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return getExperimentById(numericId)!;
}

export function deleteExperiment(id: number | string): void {
  const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('DELETE FROM variants WHERE experimentId = ?').run(numericId);
    db.prepare('DELETE FROM experiments WHERE id = ?').run(numericId);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function getDashboardStats(): DashboardStats {
  const total = (db.prepare('SELECT COUNT(*) as count FROM experiments').get() as { count: number | bigint }).count;
  const active = (db.prepare("SELECT COUNT(*) as count FROM experiments WHERE status = 'active'").get() as { count: number | bigint }).count;
  const completed = (db.prepare("SELECT COUNT(*) as count FROM experiments WHERE status = 'completed'").get() as { count: number | bigint }).count;

  const avgRow = db.prepare("SELECT AVG(improvement) as avg FROM experiments WHERE improvement IS NOT NULL AND status = 'completed'").get() as { avg: number | null };
  const avgImprovement = avgRow.avg ?? 0;

  return {
    total: Number(total),
    active: Number(active),
    completed: Number(completed),
    avgImprovement: Math.round(Number(avgImprovement) * 100) / 100
  };
}

// Auto-seed function if table is empty
export function autoSeedIfEmpty(): void {
  const count = (db.prepare('SELECT COUNT(*) as count FROM experiments').get() as { count: number | bigint }).count;
  if (Number(count) === 0) {
    console.log('Database is empty. Seeding database...');
    const seedData = [
      {
        name: 'Episode 1 Hook Test',
        type: 'hook' as const,
        hypothesis: 'Starting with a dramatic question hook will increase retention through the first 30 seconds',
        status: 'completed' as const,
        startDate: '2026-05-01',
        notes: 'Tested against generic intro',
        variantA: { name: 'Control - Generic Intro', impressions: 15000, clicks: 4200, conversions: 180 },
        variantB: { name: 'Test - Dramatic Question', impressions: 15500, clicks: 5100, conversions: 310 }
      },
      {
        name: 'Creator Thumbnail Test',
        type: 'thumbnail' as const,
        hypothesis: 'Showing the creator in the thumbnail will build trust and increase CTR',
        status: 'completed' as const,
        startDate: '2026-05-10',
        notes: 'Split test across all video categories',
        variantA: { name: 'Control - Product Only', impressions: 45000, clicks: 1350, conversions: 85 },
        variantB: { name: 'Test - Creator + Product', impressions: 45000, clicks: 1890, conversions: 142 }
      },
      {
        name: 'Drama Caption Test',
        type: 'caption' as const,
        hypothesis: 'Using dramatic, emotion-triggering captions will increase watch time',
        status: 'completed' as const,
        startDate: '2026-05-15',
        notes: 'Tested on reaction content',
        variantA: { name: 'Control - Descriptive', impressions: 22000, clicks: 2200, conversions: 140 },
        variantB: { name: 'Test - Drama Captions', impressions: 22000, clicks: 2400, conversions: 280 }
      },
      {
        name: 'Audience Segment Test',
        type: 'audience' as const,
        hypothesis: 'Targeting warm audiences will improve conversion rates compared to cold audiences',
        status: 'completed' as const,
        startDate: '2026-05-20',
        notes: 'Retargeting vs lookalike vs cold',
        variantA: { name: 'Control - Cold Audience', impressions: 35000, clicks: 700, conversions: 42 },
        variantB: { name: 'Test - Warm Audience', impressions: 18000, clicks: 1080, conversions: 108 }
      },
      {
        name: 'Tutorial Hook Test',
        type: 'hook' as const,
        hypothesis: 'Problem-first hook will establish pain points and increase retention',
        status: 'active' as const,
        startDate: '2026-06-01',
        notes: 'In progress - gathering data',
        variantA: { name: 'Control - Feature Overview', impressions: 8500, clicks: 2100, conversions: 95 },
        variantB: { name: 'Test - Problem First', impressions: 8200, clicks: 2460, conversions: 130 }
      },
      {
        name: 'Product Thumbnail A/B',
        type: 'thumbnail' as const,
        hypothesis: 'Before/after comparison thumbnail will drive higher engagement',
        status: 'active' as const,
        startDate: '2026-06-05',
        notes: 'E-commerce vertical test',
        variantA: { name: 'Control - Single Product', impressions: 12000, clicks: 600, conversions: 48 },
        variantB: { name: 'Test - Before/After', impressions: 11800, clicks: 830, conversions: 72 }
      },
      {
        name: 'Bio Caption Test',
        type: 'caption' as const,
        hypothesis: 'Personal story captions will increase engagement and bio clicks',
        status: 'completed' as const,
        startDate: '2026-05-25',
        notes: 'Lifestyle creator test',
        variantA: { name: 'Control - Informational', impressions: 28000, clicks: 2800, conversions: 190 },
        variantB: { name: 'Test - Personal Story', impressions: 28000, clicks: 3100, conversions: 350 }
      },
      {
        name: 'Cold Audience Test',
        type: 'audience' as const,
        hypothesis: 'Interest targeting will outperform broad targeting for lead gen',
        status: 'active' as const,
        startDate: '2026-06-10',
        notes: 'B2B campaign test',
        variantA: { name: 'Control - Broad Targeting', impressions: 20000, clicks: 400, conversions: 24 },
        variantB: { name: 'Test - Interest Targeted', impressions: 19500, clicks: 585, conversions: 47 }
      },
      {
        name: 'Series Hook Test',
        type: 'hook' as const,
        hypothesis: 'Teasing the series payoff in the hook will increase binge retention',
        status: 'completed' as const,
        startDate: '2026-05-05',
        notes: 'Part of 3-video series',
        variantA: { name: 'Control - Direct Start', impressions: 11000, clicks: 3300, conversions: 165 },
        variantB: { name: 'Test - Series Tease', impressions: 11000, clicks: 3850, conversions: 220 }
      },
      {
        name: 'Lifestyle Thumbnail',
        type: 'thumbnail' as const,
        hypothesis: 'Lifestyle context thumbnails will increase appeal to target demographic',
        status: 'active' as const,
        startDate: '2026-06-12',
        notes: 'Home decor niche',
        variantA: { name: 'Control - Product Focus', impressions: 7500, clicks: 375, conversions: 22 },
        variantB: { name: 'Test - Lifestyle Context', impressions: 7200, clicks: 504, conversions: 43 }
      }
    ];

    for (const exp of seedData) {
      createExperiment(exp);
    }
    console.log('Seeded 10 demo experiments successfully.');
  }
}

autoSeedIfEmpty();