from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


RunState = Literal["success", "failed", "running"]
SignoffChoice = Literal["sign_on", "sign_off"]


class VersionStatus(BaseModel):
    version_name: str
    as_of_date: str
    dag_name: str
    status: RunState
    signed_off: bool
    signed_off_by: str | None = None
    signed_off_team: str | None = None
    signed_off_at: str | None = None
    started_at: str | None = None
    finished_at: str | None = None


class VersionStatusResponse(BaseModel):
    as_of_date: str
    items: list[VersionStatus]


class SignoffAction(BaseModel):
    as_of_date: str = Field(description="Business date in YYYY-MM-DD format")
    username: str = Field(min_length=1, max_length=80)
    team_group: str = Field(min_length=1, max_length=80)
    action: SignoffChoice


class SignoffResponse(BaseModel):
    version_name: str
    as_of_date: str
    signed_off: bool
    signed_off_by: str | None = None
    signed_off_team: str | None = None
    signed_off_at: str | None = None


class VersionSignatureSummary(BaseModel):
    version_name: str
    as_of_date: str
    dag_name: str
    status: RunState
    signed_off: bool
    signed_off_by: str | None = None
    signed_off_team: str | None = None
    signed_off_at: str | None = None


class VersionSignatureSummaryResponse(BaseModel):
    as_of_date: str
    items: list[VersionSignatureSummary]


class InputTable(BaseModel):
    name: str
    category: str
    description: str
    s3_path: str
    row_count: int
    updated_at: str
    columns: list[str]
    preview_rows: list[dict[str, str | int | float]]


class InputPreviewResponse(BaseModel):
    as_of_date: str
    version_name: str
    tables: list[InputTable]


class DashboardDimension(BaseModel):
    key: str
    label: str


class LiquidityDashboardQuery(BaseModel):
    as_of_date: str
    version_name: str
    business_line: str


class LiquidityDashboardRow(BaseModel):
    row_id: str
    hierarchy: list[str]
    side: Literal["Actif", "Passif"]
    level_1: str
    level_2: str
    level_3: str
    depth: int
    balance_0d: float
    assets: float
    inflows: float
    outflows: float
    hqla: float
    lcr: float


class LiquidityDashboardResponse(BaseModel):
    query: LiquidityDashboardQuery
    business_lines: list[str]
    rows: list[LiquidityDashboardRow]


class DealExtractionRequest(BaseModel):
    as_of_date: str
    version_name: str
    business_line: str


class DealExtractionItem(BaseModel):
    extract_id: str
    dataset_name: str
    category: str
    description: str
    source_table: str
    row_count: int
    column_count: int
    estimated_size_mb: float
    freshness_timestamp: str


class DealExtractionResponse(BaseModel):
    request: DealExtractionRequest
    items: list[DealExtractionItem]


class DealExtractionJobCreateRequest(BaseModel):
    as_of_date: str
    version_name: str
    business_line: str
    extract_id: str


class DealExtractionJob(BaseModel):
    job_id: str
    as_of_date: str
    version_name: str
    business_line: str
    extract_id: str
    dataset_name: str
    status: Literal["queued", "preparing", "ready", "failed"]
    progress_percent: int
    created_at: str
    updated_at: str
    estimated_size_mb: float
    row_count: int
    column_count: int


class DealExtractionJobResponse(BaseModel):
    job: DealExtractionJob


class DealExtractionJobListResponse(BaseModel):
    items: list[DealExtractionJob]


class AdjustmentRequest(BaseModel):
    as_of_date: str
    version_name: str
    business_line: str


class AdjustmentEntry(BaseModel):
    adjustment_id: str
    adjustment_type: Literal["update_amount", "override_lcr", "fictional_trade"]
    trade_id: str
    book: str
    instrument_type: str
    side: Literal["Actif", "Passif"]
    amount_delta: float
    lcr_override: float | None = None
    hqla_level: str
    comment: str
    status: Literal["draft", "submitted"]


class AdjustmentContextResponse(BaseModel):
    request: AdjustmentRequest
    available_books: list[str]
    draft_adjustments: list[AdjustmentEntry]
    base_balance_sheet: list[LiquidityDashboardRow]


class AdjustmentTradeCandidate(BaseModel):
    trade_id: str
    book: str
    instrument_type: str
    side: Literal["Actif", "Passif"]
    amount: float
    lcr: float
    hqla_level: str
    counterparty: str


class AdjustmentTradeSearchResponse(BaseModel):
    request: AdjustmentRequest
    query: str
    items: list[AdjustmentTradeCandidate]


class AdjustmentSimulationSummary(BaseModel):
    base_balance_0d: float
    adjusted_balance_0d: float
    base_hqla: float
    adjusted_hqla: float
    base_lcr: float
    adjusted_lcr: float


class AdjustmentSimulationResponse(BaseModel):
    request: AdjustmentRequest
    adjustments: list[AdjustmentEntry]
    summary: AdjustmentSimulationSummary
    simulated_balance_sheet: list[LiquidityDashboardRow]


class AdjustmentSubmitResponse(BaseModel):
    submission_id: str
    submitted_at: str
    adjustment_count: int
    status: Literal["submitted"]
