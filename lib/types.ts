export interface Experiment {
  id: number;
  name: string;
  type: 'hook' | 'thumbnail' | 'caption' | 'audience' | 'custom';
  hypothesis: string;
  status: 'active' | 'completed';
  startDate: string;
  notes?: string;
  createdAt: string;
  winner?: 'A' | 'B' | null;
  improvement?: number;
  confidence?: 'high' | 'medium' | 'low';
  confidenceScore?: number;
}

export interface Variant {
  id: number;
  experimentId: number;
  name: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  variantType: 'A' | 'B';
}

export interface ExperimentWithVariants extends Experiment {
  variantA: Variant;
  variantB: Variant;
}

export interface CreateExperimentData {
  name: string;
  type: Experiment['type'];
  hypothesis: string;
  status: Experiment['status'];
  startDate: string;
  notes?: string;
  variantA: Omit<Variant, 'id' | 'experimentId' | 'variantType'>;
  variantB: Omit<Variant, 'id' | 'experimentId' | 'variantType'>;
}

export interface UpdateExperimentData {
  name?: string;
  type?: Experiment['type'];
  hypothesis?: string;
  status?: Experiment['status'];
  startDate?: string;
  notes?: string;
  winner?: 'A' | 'B' | null;
  improvement?: number;
  confidence?: 'high' | 'medium' | 'low';
}

export interface DashboardStats {
  total: number;
  active: number;
  completed: number;
  avgImprovement: number;
}