export interface VersionStatus {
  version_name: string;
  as_of_date: string;
  dag_name: string;
  status: 'success' | 'failed' | 'running';
  signed_off: boolean;
  signed_off_by: string | null;
  signed_off_team: string | null;
  signed_off_at: string | null;
  started_at: string | null;
  finished_at: string | null;
}

export interface VersionStatusResponse {
  as_of_date: string;
  items: VersionStatus[];
}

export interface SignoffResponse {
  version_name: string;
  as_of_date: string;
  signed_off: boolean;
  signed_off_by: string | null;
  signed_off_team: string | null;
  signed_off_at: string | null;
}

export interface VersionSignatureSummary {
  version_name: string;
  as_of_date: string;
  dag_name: string;
  status: 'success' | 'failed' | 'running';
  signed_off: boolean;
  signed_off_by: string | null;
  signed_off_team: string | null;
  signed_off_at: string | null;
}

export interface VersionSignatureSummaryResponse {
  as_of_date: string;
  items: VersionSignatureSummary[];
}

export interface InputTable {
  name: string;
  category: string;
  description: string;
  s3_path: string;
  row_count: number;
  updated_at: string;
  columns: string[];
  preview_rows: Record<string, string | number>[];
}

export interface InputPreviewResponse {
  as_of_date: string;
  version_name: string;
  tables: InputTable[];
}

export interface DashboardDimension {
  key: string;
  label: string;
}

export interface LiquidityDashboardQuery {
  as_of_date: string;
  version_name: string;
  business_line: string;
}

export interface LiquidityDashboardRow {
  row_id: string;
  hierarchy: string[];
  side: 'Actif' | 'Passif';
  level_1: string;
  level_2: string;
  level_3: string;
  depth: number;
  balance_0d: number;
  assets: number;
  inflows: number;
  outflows: number;
  hqla: number;
  lcr: number;
}

export interface LiquidityDashboardResponse {
  query: LiquidityDashboardQuery;
  business_lines: string[];
  rows: LiquidityDashboardRow[];
}

export interface DealExtractionRequest {
  as_of_date: string;
  version_name: string;
  business_line: string;
}

export interface DealExtractionItem {
  extract_id: string;
  dataset_name: string;
  category: string;
  description: string;
  source_table: string;
  row_count: number;
  column_count: number;
  estimated_size_mb: number;
  freshness_timestamp: string;
}

export interface DealExtractionResponse {
  request: DealExtractionRequest;
  items: DealExtractionItem[];
}

export interface DealExtractionJobCreateRequest {
  as_of_date: string;
  version_name: string;
  business_line: string;
  extract_id: string;
}

export interface DealExtractionJob {
  job_id: string;
  as_of_date: string;
  version_name: string;
  business_line: string;
  extract_id: string;
  dataset_name: string;
  status: 'queued' | 'preparing' | 'ready' | 'failed';
  progress_percent: number;
  created_at: string;
  updated_at: string;
  estimated_size_mb: number;
  row_count: number;
  column_count: number;
}

export interface DealExtractionJobResponse {
  job: DealExtractionJob;
}

export interface DealExtractionJobListResponse {
  items: DealExtractionJob[];
}

export interface AdjustmentRequest {
  as_of_date: string;
  version_name: string;
  business_line: string;
}

export interface AdjustmentEntry {
  adjustment_id: string;
  adjustment_type: 'update_amount' | 'override_lcr' | 'fictional_trade';
  trade_id: string;
  book: string;
  instrument_type: string;
  side: 'Actif' | 'Passif';
  amount_delta: number;
  lcr_override: number | null;
  hqla_level: string;
  comment: string;
  status: 'draft' | 'submitted';
}

export interface AdjustmentContextResponse {
  request: AdjustmentRequest;
  available_books: string[];
  draft_adjustments: AdjustmentEntry[];
  base_balance_sheet: LiquidityDashboardRow[];
}

export interface AdjustmentTradeCandidate {
  trade_id: string;
  book: string;
  instrument_type: string;
  side: 'Actif' | 'Passif';
  amount: number;
  lcr: number;
  hqla_level: string;
  counterparty: string;
}

export interface AdjustmentTradeSearchResponse {
  request: AdjustmentRequest;
  query: string;
  items: AdjustmentTradeCandidate[];
}

export interface AdjustmentSimulationSummary {
  base_balance_0d: number;
  adjusted_balance_0d: number;
  base_hqla: number;
  adjusted_hqla: number;
  base_lcr: number;
  adjusted_lcr: number;
}

export interface AdjustmentSimulationResponse {
  request: AdjustmentRequest;
  adjustments: AdjustmentEntry[];
  summary: AdjustmentSimulationSummary;
  simulated_balance_sheet: LiquidityDashboardRow[];
}

export interface AdjustmentSubmitResponse {
  submission_id: string;
  submitted_at: string;
  adjustment_count: number;
  status: 'submitted';
}

export interface AnalyticsRecord {
  businessUnit: string;
  region: string;
  country: string;
  segment: string;
  product: string;
  channel: string;
  month: string;
  units: number;
  revenue: number;
  cost: number;
  discount: number;
}

export interface CalculatedColumnDefinition {
  key: string;
  label: string;
  format: 'number' | 'currency' | 'percent';
  compute: (row: AnalyticsRecord) => number;
}
