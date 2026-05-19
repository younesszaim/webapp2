from __future__ import annotations

import csv
from datetime import date
from io import BytesIO, StringIO
import time
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from schemas import (
    AdjustmentContextResponse,
    AdjustmentEntry,
    AdjustmentRequest,
    AdjustmentSimulationResponse,
    AdjustmentSimulationSummary,
    AdjustmentSubmitResponse,
    AdjustmentTradeCandidate,
    AdjustmentTradeSearchResponse,
    DealExtractionJob,
    DealExtractionJobCreateRequest,
    DealExtractionJobListResponse,
    DealExtractionJobResponse,
    DealExtractionItem,
    DealExtractionRequest,
    DealExtractionResponse,
    DashboardDimension,
    InputPreviewResponse,
    InputTable,
    LiquidityDashboardQuery,
    LiquidityDashboardResponse,
    LiquidityDashboardRow,
    SignoffAction,
    SignoffResponse,
    VersionSignatureSummary,
    VersionSignatureSummaryResponse,
    VersionStatus,
    VersionStatusResponse,
)

try:
    import pandas as pd
except ModuleNotFoundError:  # pragma: no cover - environment-dependent
    pd = None

AS_OF_DATES = [
    date(2026, 5, 11),
    date(2026, 5, 10),
    date(2026, 5, 9),
]

VERSION_RUNS: dict[tuple[str, str], dict] = {
    ("2026-05-11", "REGULATORY"): {
        "dag_name": "cacib_lcr_regulatory_daily",
        "status": "success",
        "signed_off_by": "Treasury Control",
        "signed_off_team": "Treasury",
        "signed_off_at": "2026-05-11T07:42:00Z",
        "started_at": "2026-05-11T06:00:00Z",
        "finished_at": "2026-05-11T07:15:00Z",
    },
    ("2026-05-11", "INTRADAY"): {
        "dag_name": "cacib_lcr_intraday_refresh",
        "status": "running",
        "signed_off_by": None,
        "signed_off_team": None,
        "signed_off_at": None,
        "started_at": "2026-05-11T10:00:00Z",
        "finished_at": None,
    },
    ("2026-05-11", "STRESS"): {
        "dag_name": "cacib_liquidity_stress_projection",
        "status": "failed",
        "signed_off_by": None,
        "signed_off_team": None,
        "signed_off_at": None,
        "started_at": "2026-05-11T08:00:00Z",
        "finished_at": "2026-05-11T08:24:00Z",
    },
    ("2026-05-10", "REGULATORY"): {
        "dag_name": "cacib_lcr_regulatory_daily",
        "status": "success",
        "signed_off_by": "Liquidity Risk",
        "signed_off_team": "Risk",
        "signed_off_at": "2026-05-10T07:10:00Z",
        "started_at": "2026-05-10T06:00:00Z",
        "finished_at": "2026-05-10T06:58:00Z",
    },
    ("2026-05-10", "INTRADAY"): {
        "dag_name": "cacib_lcr_intraday_refresh",
        "status": "success",
        "signed_off_by": None,
        "signed_off_team": None,
        "signed_off_at": None,
        "started_at": "2026-05-10T10:00:00Z",
        "finished_at": "2026-05-10T10:29:00Z",
    },
    ("2026-05-10", "STRESS"): {
        "dag_name": "cacib_liquidity_stress_projection",
        "status": "success",
        "signed_off_by": "Treasury Control",
        "signed_off_team": "Treasury",
        "signed_off_at": "2026-05-10T09:32:00Z",
        "started_at": "2026-05-10T08:00:00Z",
        "finished_at": "2026-05-10T08:48:00Z",
    },
    ("2026-05-09", "REGULATORY"): {
        "dag_name": "cacib_lcr_regulatory_daily",
        "status": "failed",
        "signed_off_by": None,
        "signed_off_team": None,
        "signed_off_at": None,
        "started_at": "2026-05-09T06:00:00Z",
        "finished_at": "2026-05-09T06:16:00Z",
    },
    ("2026-05-09", "INTRADAY"): {
        "dag_name": "cacib_lcr_intraday_refresh",
        "status": "success",
        "signed_off_by": "Front Office Ops",
        "signed_off_team": "Operations",
        "signed_off_at": "2026-05-09T10:41:00Z",
        "started_at": "2026-05-09T10:00:00Z",
        "finished_at": "2026-05-09T10:35:00Z",
    },
    ("2026-05-09", "STRESS"): {
        "dag_name": "cacib_liquidity_stress_projection",
        "status": "success",
        "signed_off_by": None,
        "signed_off_team": None,
        "signed_off_at": None,
        "started_at": "2026-05-09T08:00:00Z",
        "finished_at": "2026-05-09T08:52:00Z",
    },
}

INPUT_TABLES: dict[tuple[str, str], list[dict]] = {
    ("2026-05-11", "REGULATORY"): [
        {
            "name": "cashflow_contracts",
            "category": "Contractual Flows",
            "description": "Contract-level projected inflows and outflows used to compute the regulatory cash ladder.",
            "s3_path": "s3://cacib-liquidity-prod/regulatory/2026-05-11/cashflow/cashflow_contracts.csv",
            "rows": 1240,
            "updated_at": "2026-05-11T05:51:00Z",
            "columns": ["trade_id", "currency", "bucket", "contractual_flow"],
            "preview": [
                {"trade_id": "T001", "currency": "EUR", "bucket": "0-7D", "contractual_flow": 8_200_000},
                {"trade_id": "T002", "currency": "USD", "bucket": "8-30D", "contractual_flow": -3_150_000},
                {"trade_id": "T003", "currency": "GBP", "bucket": "31-90D", "contractual_flow": 1_980_000},
            ],
        },
        {
            "name": "collateral_inventory",
            "category": "Collateral",
            "description": "Eligible collateral inventory with market values and asset classes for HQLA eligibility checks.",
            "s3_path": "s3://cacib-liquidity-prod/regulatory/2026-05-11/collateral/collateral_inventory.csv",
            "rows": 315,
            "updated_at": "2026-05-11T05:47:00Z",
            "columns": ["isin", "asset_class", "currency", "market_value"],
            "preview": [
                {"isin": "FR0000120271", "asset_class": "Gov Bond", "currency": "EUR", "market_value": 14_800_000},
                {"isin": "US91282CAV37", "asset_class": "Gov Bond", "currency": "USD", "market_value": 9_100_000},
                {"isin": "XS0987654321", "asset_class": "Covered Bond", "currency": "EUR", "market_value": 6_250_000},
            ],
        },
        {
            "name": "retail_outflows",
            "category": "Behavioural Assumptions",
            "description": "Retail and client-segment outflow assumptions feeding short-term behavioural liquidity stress.",
            "s3_path": "s3://cacib-liquidity-prod/regulatory/2026-05-11/behavioural/retail_outflows.csv",
            "rows": 86,
            "updated_at": "2026-05-11T05:39:00Z",
            "columns": ["segment", "currency", "bucket", "outflow_amount"],
            "preview": [
                {"segment": "Stable Retail", "currency": "EUR", "bucket": "0-7D", "outflow_amount": 5_460_000},
                {"segment": "Less Stable", "currency": "EUR", "bucket": "8-30D", "outflow_amount": 2_940_000},
                {"segment": "Stable Retail", "currency": "USD", "bucket": "31-90D", "outflow_amount": 1_350_000},
            ],
        },
        {
            "name": "secured_funding_positions",
            "category": "Funding",
            "description": "Open secured funding positions used to monitor rollover pressure and near-term maturities.",
            "s3_path": "s3://cacib-liquidity-prod/regulatory/2026-05-11/funding/secured_funding_positions.csv",
            "rows": 204,
            "updated_at": "2026-05-11T05:42:00Z",
            "columns": ["deal_id", "counterparty", "maturity_bucket", "funding_amount"],
            "preview": [
                {"deal_id": "R001", "counterparty": "BNP", "maturity_bucket": "0-7D", "funding_amount": 11_500_000},
                {"deal_id": "R002", "counterparty": "SG", "maturity_bucket": "8-30D", "funding_amount": 7_900_000},
                {"deal_id": "R003", "counterparty": "Natixis", "maturity_bucket": "31-90D", "funding_amount": 4_250_000},
            ],
        },
    ],
    ("2026-05-11", "INTRADAY"): [
        {
            "name": "intraday_cash_positions",
            "category": "Intraday Liquidity",
            "description": "Live intraday nostro balances by currency and booking location.",
            "s3_path": "s3://cacib-liquidity-prod/intraday/2026-05-11/cash/intraday_cash_positions.csv",
            "rows": 188,
            "updated_at": "2026-05-11T10:12:00Z",
            "columns": ["account_id", "currency", "location", "current_balance"],
            "preview": [
                {"account_id": "N001", "currency": "EUR", "location": "Paris", "current_balance": 12_440_000},
                {"account_id": "N002", "currency": "USD", "location": "New York", "current_balance": 8_110_000},
                {"account_id": "N003", "currency": "GBP", "location": "London", "current_balance": 3_880_000},
            ],
        },
        {
            "name": "intraday_payments_queue",
            "category": "Intraday Liquidity",
            "description": "Pending outgoing payments queue used to monitor intraday liquidity usage.",
            "s3_path": "s3://cacib-liquidity-prod/intraday/2026-05-11/payments/intraday_payments_queue.csv",
            "rows": 74,
            "updated_at": "2026-05-11T10:14:00Z",
            "columns": ["payment_id", "currency", "priority", "queued_amount"],
            "preview": [
                {"payment_id": "P1001", "currency": "EUR", "priority": "HIGH", "queued_amount": 1_250_000},
                {"payment_id": "P1002", "currency": "USD", "priority": "NORMAL", "queued_amount": 890_000},
                {"payment_id": "P1003", "currency": "GBP", "priority": "LOW", "queued_amount": 420_000},
            ],
        },
    ],
    ("2026-05-11", "STRESS"): [
        {
            "name": "stress_run_parameters",
            "category": "Stress Configuration",
            "description": "Stress scenario assumptions and parameter overrides used for the latest projection run.",
            "s3_path": "s3://cacib-liquidity-prod/stress/2026-05-11/config/stress_run_parameters.csv",
            "rows": 26,
            "updated_at": "2026-05-11T07:44:00Z",
            "columns": ["parameter_name", "scenario", "parameter_value"],
            "preview": [
                {"parameter_name": "deposit_outflow_multiplier", "scenario": "Idiosyncratic", "parameter_value": 1.35},
                {"parameter_name": "secured_rollover_rate", "scenario": "Market", "parameter_value": 0.58},
                {"parameter_name": "fx_haircut", "scenario": "Combined", "parameter_value": 0.12},
            ],
        },
        {
            "name": "stress_counterparty_limits",
            "category": "Stress Configuration",
            "description": "Counterparty-specific stress limits and caps applied during liquidity stress aggregation.",
            "s3_path": "s3://cacib-liquidity-prod/stress/2026-05-11/limits/stress_counterparty_limits.csv",
            "rows": 58,
            "updated_at": "2026-05-11T07:48:00Z",
            "columns": ["counterparty", "limit_type", "limit_amount"],
            "preview": [
                {"counterparty": "Top 10 Funds", "limit_type": "Outflow Cap", "limit_amount": 18_500_000},
                {"counterparty": "Corporate Pool", "limit_type": "Collateral Stress", "limit_amount": 9_400_000},
                {"counterparty": "Sovereign Repo", "limit_type": "Rollover Floor", "limit_amount": 5_200_000},
            ],
        },
    ],
}

LIQUIDITY_DASHBOARD_ROWS: dict[tuple[str, str, str], list[dict]] = {
    ("2026-05-11", "REGULATORY", "Equity"): [
        {"row_id": "eq-a-1", "hierarchy": ["Actif", "Trading Assets", "Equities", "Level 1 HQLA"], "side": "Actif", "balance_0d": 82_000_000, "assets": 82_000_000, "inflows": 12_000_000, "outflows": 0, "hqla": 54_000_000, "lcr": 132.4},
        {"row_id": "eq-a-2", "hierarchy": ["Actif", "Prime Brokerage", "Margin Receivables", "Non-HQLA"], "side": "Actif", "balance_0d": 31_500_000, "assets": 31_500_000, "inflows": 8_400_000, "outflows": 0, "hqla": 0, "lcr": 0},
        {"row_id": "eq-a-3", "hierarchy": ["Actif", "Treasury Buffer", "Cash at Central Bank", "Level 1 HQLA"], "side": "Actif", "balance_0d": 46_200_000, "assets": 46_200_000, "inflows": 3_800_000, "outflows": 0, "hqla": 46_200_000, "lcr": 156.2},
        {"row_id": "eq-p-1", "hierarchy": ["Passif", "Secured Funding", "Equity Finance Repo", "0-30D"], "side": "Passif", "balance_0d": -58_400_000, "assets": 0, "inflows": 0, "outflows": 21_400_000, "hqla": 0, "lcr": 0},
        {"row_id": "eq-p-2", "hierarchy": ["Passif", "Client Funding", "Broker Deposits", "Operational"], "side": "Passif", "balance_0d": -26_100_000, "assets": 0, "inflows": 0, "outflows": 7_500_000, "hqla": 0, "lcr": 0},
        {"row_id": "eq-p-3", "hierarchy": ["Passif", "Derivatives", "Variation Margin Payables", "Intraday"], "side": "Passif", "balance_0d": -13_800_000, "assets": 0, "inflows": 0, "outflows": 4_600_000, "hqla": 0, "lcr": 0},
    ],
    ("2026-05-11", "REGULATORY", "Fixed Income"): [
        {"row_id": "fi-a-1", "hierarchy": ["Actif", "Bond Inventory", "Sovereigns", "Level 1 HQLA"], "side": "Actif", "balance_0d": 124_800_000, "assets": 124_800_000, "inflows": 18_500_000, "outflows": 0, "hqla": 118_000_000, "lcr": 148.1},
        {"row_id": "fi-a-2", "hierarchy": ["Actif", "Bond Inventory", "Covered Bonds", "Level 2A HQLA"], "side": "Actif", "balance_0d": 54_600_000, "assets": 54_600_000, "inflows": 7_400_000, "outflows": 0, "hqla": 41_800_000, "lcr": 121.7},
        {"row_id": "fi-a-3", "hierarchy": ["Actif", "Loans and Receivables", "Reverse Repo", "Non-HQLA"], "side": "Actif", "balance_0d": 38_900_000, "assets": 38_900_000, "inflows": 11_200_000, "outflows": 0, "hqla": 0, "lcr": 0},
        {"row_id": "fi-p-1", "hierarchy": ["Passif", "Wholesale Funding", "Senior Unsecured", "0-30D"], "side": "Passif", "balance_0d": -86_300_000, "assets": 0, "inflows": 0, "outflows": 29_600_000, "hqla": 0, "lcr": 0},
        {"row_id": "fi-p-2", "hierarchy": ["Passif", "Secured Funding", "Repo Funding", "0-30D"], "side": "Passif", "balance_0d": -44_700_000, "assets": 0, "inflows": 0, "outflows": 14_900_000, "hqla": 0, "lcr": 0},
        {"row_id": "fi-p-3", "hierarchy": ["Passif", "Derivatives", "Margin Calls", "Intraday"], "side": "Passif", "balance_0d": -17_500_000, "assets": 0, "inflows": 0, "outflows": 5_200_000, "hqla": 0, "lcr": 0},
    ],
    ("2026-05-10", "REGULATORY", "Equity"): [
        {"row_id": "eq10-a-1", "hierarchy": ["Actif", "Trading Assets", "Equities", "Level 1 HQLA"], "side": "Actif", "balance_0d": 79_400_000, "assets": 79_400_000, "inflows": 10_800_000, "outflows": 0, "hqla": 52_600_000, "lcr": 129.3},
        {"row_id": "eq10-p-1", "hierarchy": ["Passif", "Secured Funding", "Equity Finance Repo", "0-30D"], "side": "Passif", "balance_0d": -55_200_000, "assets": 0, "inflows": 0, "outflows": 19_600_000, "hqla": 0, "lcr": 0},
    ],
    ("2026-05-10", "REGULATORY", "Fixed Income"): [
        {"row_id": "fi10-a-1", "hierarchy": ["Actif", "Bond Inventory", "Sovereigns", "Level 1 HQLA"], "side": "Actif", "balance_0d": 118_000_000, "assets": 118_000_000, "inflows": 17_900_000, "outflows": 0, "hqla": 112_400_000, "lcr": 144.9},
        {"row_id": "fi10-p-1", "hierarchy": ["Passif", "Wholesale Funding", "Senior Unsecured", "0-30D"], "side": "Passif", "balance_0d": -81_700_000, "assets": 0, "inflows": 0, "outflows": 27_300_000, "hqla": 0, "lcr": 0},
    ],
}

DEAL_EXTRACTIONS: dict[tuple[str, str, str], list[dict]] = {
    ("2026-05-11", "REGULATORY", "Equity"): [
        {
            "extract_id": "equity_positions_full",
            "dataset_name": "Equity Positions Full",
            "category": "Positions",
            "description": "Complete Equity front-office and treasury positions enriched with desk, product, collateral, and liquidity flags.",
            "source_table": "vertica.liquidity_equity_positions",
            "row_count": 238_420,
            "column_count": 72,
            "estimated_size_mb": 186.4,
            "freshness_timestamp": "2026-05-11T07:18:00Z",
        },
    ],
    ("2026-05-11", "REGULATORY", "Fixed Income"): [
        {
            "extract_id": "fi_positions_full",
            "dataset_name": "Fixed Income Positions Full",
            "category": "Positions",
            "description": "Large-scale FI positions export including inventory, repo, and funding attributes for desk-level analysis.",
            "source_table": "vertica.liquidity_fi_positions",
            "row_count": 284_210,
            "column_count": 74,
            "estimated_size_mb": 223.1,
            "freshness_timestamp": "2026-05-11T07:19:00Z",
        },
    ],
    ("2026-05-10", "REGULATORY", "Equity"): [
        {
            "extract_id": "equity_positions_full",
            "dataset_name": "Equity Positions Full",
            "category": "Positions",
            "description": "Complete Equity front-office and treasury positions enriched with desk, product, collateral, and liquidity flags.",
            "source_table": "vertica.liquidity_equity_positions",
            "row_count": 231_902,
            "column_count": 72,
            "estimated_size_mb": 181.3,
            "freshness_timestamp": "2026-05-10T07:01:00Z",
        },
    ],
    ("2026-05-10", "REGULATORY", "Fixed Income"): [
        {
            "extract_id": "fi_positions_full",
            "dataset_name": "Fixed Income Positions Full",
            "category": "Positions",
            "description": "Large-scale FI positions export including inventory, repo, and funding attributes for desk-level analysis.",
            "source_table": "vertica.liquidity_fi_positions",
            "row_count": 276_804,
            "column_count": 74,
            "estimated_size_mb": 217.6,
            "freshness_timestamp": "2026-05-10T06:59:00Z",
        },
    ],
}

DEAL_EXTRACTION_JOBS: dict[str, dict] = {}

ADJUSTMENT_BOOKS: dict[str, list[str]] = {
    "Equity": ["Trading Assets", "Prime Brokerage", "Treasury Buffer", "Client Funding"],
    "Fixed Income": ["Bond Inventory", "Loans and Receivables", "Wholesale Funding", "Secured Funding"],
}

ADJUSTMENT_DRAFTS: dict[tuple[str, str, str], list[dict]] = {
    ("2026-05-11", "REGULATORY", "Equity"): [
        {
            "adjustment_id": "adj_eq_001",
            "adjustment_type": "update_amount",
            "trade_id": "EQ-TRD-008421",
            "book": "Trading Assets",
            "instrument_type": "Equities",
            "side": "Actif",
            "amount_delta": -2_450_000,
            "lcr_override": None,
            "hqla_level": "Level 1 HQLA",
            "comment": "Correct overstated trade amount received from front office feed.",
            "status": "draft",
        },
        {
            "adjustment_id": "adj_eq_002",
            "adjustment_type": "fictional_trade",
            "trade_id": "MANUAL-EQ-001",
            "book": "Client Funding",
            "instrument_type": "Broker Deposits",
            "side": "Passif",
            "amount_delta": -5_600_000,
            "lcr_override": 104.2,
            "hqla_level": "Operational",
            "comment": "Manual placeholder until front-desk booking is completed.",
            "status": "draft",
        },
    ],
    ("2026-05-11", "REGULATORY", "Fixed Income"): [
        {
            "adjustment_id": "adj_fi_001",
            "adjustment_type": "override_lcr",
            "trade_id": "FI-TRD-109221",
            "book": "Bond Inventory",
            "instrument_type": "Covered Bonds",
            "side": "Actif",
            "amount_delta": 0,
            "lcr_override": 116.8,
            "hqla_level": "Level 2A HQLA",
            "comment": "Apply corrected LCR weighting after treasury validation.",
            "status": "draft",
        },
        {
            "adjustment_id": "adj_fi_002",
            "adjustment_type": "fictional_trade",
            "trade_id": "MANUAL-FI-003",
            "book": "Secured Funding",
            "instrument_type": "Repo Funding",
            "side": "Passif",
            "amount_delta": -8_250_000,
            "lcr_override": None,
            "hqla_level": "0-30D",
            "comment": "Bridge trade before official booking reaches Vertica.",
            "status": "draft",
        },
    ],
}

ADJUSTMENT_TRADE_CANDIDATES: dict[tuple[str, str, str], list[dict]] = {
    ("2026-05-11", "REGULATORY", "Equity"): [
        {
            "trade_id": "EQ-TRD-008421",
            "book": "Trading Assets",
            "instrument_type": "Equities",
            "side": "Actif",
            "amount": 12_450_000,
            "lcr": 132.4,
            "hqla_level": "Level 1 HQLA",
            "counterparty": "Internal Market Making",
        },
        {
            "trade_id": "EQ-TRD-012004",
            "book": "Prime Brokerage",
            "instrument_type": "Margin Receivables",
            "side": "Actif",
            "amount": 8_150_000,
            "lcr": 88.5,
            "hqla_level": "Non-HQLA",
            "counterparty": "Prime Broker Client 01",
        },
        {
            "trade_id": "EQ-TRD-020871",
            "book": "Client Funding",
            "instrument_type": "Broker Deposits",
            "side": "Passif",
            "amount": -6_700_000,
            "lcr": 101.2,
            "hqla_level": "Operational",
            "counterparty": "Client Deposit Pool",
        },
    ],
    ("2026-05-11", "REGULATORY", "Fixed Income"): [
        {
            "trade_id": "FI-TRD-109221",
            "book": "Bond Inventory",
            "instrument_type": "Covered Bonds",
            "side": "Actif",
            "amount": 14_300_000,
            "lcr": 121.7,
            "hqla_level": "Level 2A HQLA",
            "counterparty": "Covered Bond Desk",
        },
        {
            "trade_id": "FI-TRD-112890",
            "book": "Loans and Receivables",
            "instrument_type": "Reverse Repo",
            "side": "Actif",
            "amount": 11_100_000,
            "lcr": 72.5,
            "hqla_level": "Non-HQLA",
            "counterparty": "Repo Counterparty 07",
        },
        {
            "trade_id": "FI-TRD-140774",
            "book": "Secured Funding",
            "instrument_type": "Repo Funding",
            "side": "Passif",
            "amount": -9_200_000,
            "lcr": 93.4,
            "hqla_level": "0-30D",
            "counterparty": "Secured Funding Pool",
        },
    ],
}


app = FastAPI(
    title="Limon API",
    description="Liquidity monitoring backend for pipeline status, inputs, and dashboard views.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def list_version_statuses(as_of_date: str) -> list[VersionStatus]:
    statuses: list[VersionStatus] = []
    for version_name in ["REGULATORY", "INTRADAY", "STRESS"]:
        payload = VERSION_RUNS.get((as_of_date, version_name))
        if payload is None:
            continue

        statuses.append(
            VersionStatus(
                version_name=version_name,
                as_of_date=as_of_date,
                dag_name=payload["dag_name"],
                status=payload["status"],
                signed_off=payload["signed_off_by"] is not None,
                signed_off_by=payload["signed_off_by"],
                signed_off_team=payload["signed_off_team"],
                signed_off_at=payload["signed_off_at"],
                started_at=payload["started_at"],
                finished_at=payload["finished_at"],
            )
        )
    return statuses


def list_signature_summaries(as_of_date: str) -> list[VersionSignatureSummary]:
    items: list[VersionSignatureSummary] = []
    for status in list_version_statuses(as_of_date):
        items.append(
            VersionSignatureSummary(
                version_name=status.version_name,
                as_of_date=status.as_of_date,
                dag_name=status.dag_name,
                status=status.status,
                signed_off=status.signed_off,
                signed_off_by=status.signed_off_by,
                signed_off_team=status.signed_off_team,
                signed_off_at=status.signed_off_at,
            )
        )
    return items


def require_status(as_of_date: str, version_name: str) -> dict:
    payload = VERSION_RUNS.get((as_of_date, version_name))
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No run found for {version_name} on {as_of_date}.",
        )
    return payload


def require_input_table(as_of_date: str, version_name: str, table_name: str) -> dict:
    candidates = INPUT_TABLES.get((as_of_date, version_name), [])
    for table in candidates:
        if table["name"] == table_name:
            return table
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Input table {table_name} was not found for {version_name} on {as_of_date}.",
    )


def require_deal_extract(as_of_date: str, version_name: str, business_line: str, extract_id: str) -> dict:
    candidates = DEAL_EXTRACTIONS.get((as_of_date, version_name, business_line), [])
    for extract in candidates:
        if extract["extract_id"] == extract_id:
            return extract
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Deal extract {extract_id} was not found for {business_line} / {version_name} / {as_of_date}.",
    )


def materialize_job(payload: dict) -> DealExtractionJob:
    elapsed = max(time.time() - payload["created_epoch"], 0)
    if payload["status"] != "failed":
        if elapsed < 2:
            payload["status"] = "queued"
            payload["progress_percent"] = 10
        elif elapsed < 6:
            payload["status"] = "preparing"
            payload["progress_percent"] = min(90, int(20 + ((elapsed - 2) / 4) * 60))
        else:
            payload["status"] = "ready"
            payload["progress_percent"] = 100

    payload["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    return DealExtractionJob(
        job_id=payload["job_id"],
        as_of_date=payload["as_of_date"],
        version_name=payload["version_name"],
        business_line=payload["business_line"],
        extract_id=payload["extract_id"],
        dataset_name=payload["dataset_name"],
        status=payload["status"],
        progress_percent=payload["progress_percent"],
        created_at=payload["created_at"],
        updated_at=payload["updated_at"],
        estimated_size_mb=payload["estimated_size_mb"],
        row_count=payload["row_count"],
        column_count=payload["column_count"],
    )


def map_adjustment_to_hierarchy(entry: dict) -> list[str]:
    return [
        entry["side"],
        entry["book"],
        entry["instrument_type"],
        entry["hqla_level"],
    ]


def calculate_weighted_lcr(rows: list[dict]) -> float:
    lcr_values = [row["lcr"] for row in rows if row["lcr"] > 0]
    if not lcr_values:
        return 0.0
    return round(sum(lcr_values) / len(lcr_values), 1)


def simulate_adjustments(as_of_date: str, version_name: str, business_line: str, adjustments: list[dict]) -> tuple[list[dict], dict]:
    base_rows = [
        {
            "row_id": row["row_id"],
            "hierarchy": list(row["hierarchy"]),
            "side": row["side"],
            "balance_0d": float(row["balance_0d"]),
            "assets": float(row["assets"]),
            "inflows": float(row["inflows"]),
            "outflows": float(row["outflows"]),
            "hqla": float(row["hqla"]),
            "lcr": float(row["lcr"]),
        }
        for row in LIQUIDITY_DASHBOARD_ROWS.get((as_of_date, version_name, business_line), [])
    ]

    row_by_key = {tuple(row["hierarchy"]): row for row in base_rows}
    base_balance = round(sum(row["balance_0d"] for row in base_rows), 2)
    base_hqla = round(sum(row["hqla"] for row in base_rows), 2)
    base_lcr = calculate_weighted_lcr(base_rows)

    for entry in adjustments:
        hierarchy = map_adjustment_to_hierarchy(entry)
        key = tuple(hierarchy)
        amount_delta = float(entry["amount_delta"])
        target_row = row_by_key.get(key)

        if target_row is None:
            target_row = {
                "row_id": entry["adjustment_id"],
                "hierarchy": hierarchy,
                "side": entry["side"],
                "balance_0d": 0.0,
                "assets": 0.0,
                "inflows": 0.0,
                "outflows": 0.0,
                "hqla": 0.0,
                "lcr": 0.0,
            }
            base_rows.append(target_row)
            row_by_key[key] = target_row

        target_row["balance_0d"] += amount_delta
        if entry["side"] == "Actif":
            target_row["assets"] += max(amount_delta, 0)
            target_row["inflows"] += max(amount_delta * 0.15, 0)
            if "HQLA" in entry["hqla_level"]:
                target_row["hqla"] += max(amount_delta, 0)
        else:
            target_row["outflows"] += abs(min(amount_delta, 0)) if amount_delta < 0 else amount_delta

        if entry["lcr_override"] is not None:
            target_row["lcr"] = float(entry["lcr_override"])

    simulated_rows = sorted(base_rows, key=lambda row: tuple(row["hierarchy"]))
    adjusted_balance = round(sum(row["balance_0d"] for row in simulated_rows), 2)
    adjusted_hqla = round(sum(row["hqla"] for row in simulated_rows), 2)
    adjusted_lcr = calculate_weighted_lcr(simulated_rows)

    summary = {
        "base_balance_0d": base_balance,
        "adjusted_balance_0d": adjusted_balance,
        "base_hqla": base_hqla,
        "adjusted_hqla": adjusted_hqla,
        "base_lcr": base_lcr,
        "adjusted_lcr": adjusted_lcr,
    }
    return simulated_rows, summary


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/asof-dates", response_model=list[str])
def get_asof_dates() -> list[str]:
    return [value.isoformat() for value in AS_OF_DATES]


@app.get("/api/versionings", response_model=VersionStatusResponse)
def get_versionings(as_of_date: str = Query(..., description="Business date in YYYY-MM-DD format")) -> VersionStatusResponse:
    return VersionStatusResponse(as_of_date=as_of_date, items=list_version_statuses(as_of_date))


@app.post("/api/versionings/{version_name}/signoff", response_model=SignoffResponse)
def update_signoff(version_name: str, action: SignoffAction) -> SignoffResponse:
    payload = require_status(action.as_of_date, version_name)

    if action.action == "sign_on":
        payload["signed_off_by"] = action.username
        payload["signed_off_team"] = action.team_group
        payload["signed_off_at"] = "2026-05-11T11:15:00Z"
    else:
        payload["signed_off_by"] = None
        payload["signed_off_team"] = None
        payload["signed_off_at"] = None

    return SignoffResponse(
        version_name=version_name,
        as_of_date=action.as_of_date,
        signed_off=payload["signed_off_by"] is not None,
        signed_off_by=payload["signed_off_by"],
        signed_off_team=payload["signed_off_team"],
        signed_off_at=payload["signed_off_at"],
    )


@app.get("/api/versionings/signatures", response_model=VersionSignatureSummaryResponse)
def get_versioning_signatures(as_of_date: str = Query(..., description="Business date in YYYY-MM-DD format")) -> VersionSignatureSummaryResponse:
    return VersionSignatureSummaryResponse(as_of_date=as_of_date, items=list_signature_summaries(as_of_date))


@app.get("/api/inputs", response_model=InputPreviewResponse)
def get_inputs(as_of_date: str, version_name: str) -> InputPreviewResponse:
    tables = INPUT_TABLES.get((as_of_date, version_name), [])
    response_tables = [
        InputTable(
            name=table["name"],
            category=table["category"],
            description=table["description"],
            s3_path=table["s3_path"],
            row_count=table["rows"],
            updated_at=table["updated_at"],
            columns=table["columns"],
            preview_rows=table["preview"],
        )
        for table in tables
    ]
    return InputPreviewResponse(as_of_date=as_of_date, version_name=version_name, tables=response_tables)


@app.get("/api/inputs/{table_name}/download")
def download_input_table(as_of_date: str, version_name: str, table_name: str) -> StreamingResponse:
    table = require_input_table(as_of_date, version_name, table_name)
    buffer = StringIO()
    writer = csv.DictWriter(buffer, fieldnames=table["columns"])
    writer.writeheader()
    writer.writerows(table["preview"])

    file_name = f"{table_name}_{as_of_date}_{version_name}.csv"
    headers = {"Content-Disposition": f'attachment; filename="{file_name}"'}

    return StreamingResponse(iter([buffer.getvalue()]), media_type="text/csv", headers=headers)


@app.get("/api/deal-extractor", response_model=DealExtractionResponse)
def get_deal_extractor(as_of_date: str, version_name: str, business_line: str) -> DealExtractionResponse:
    items = [
        DealExtractionItem(
            extract_id=extract["extract_id"],
            dataset_name=extract["dataset_name"],
            category=extract["category"],
            description=extract["description"],
            source_table=extract["source_table"],
            row_count=extract["row_count"],
            column_count=extract["column_count"],
            estimated_size_mb=extract["estimated_size_mb"],
            freshness_timestamp=extract["freshness_timestamp"],
        )
        for extract in DEAL_EXTRACTIONS.get((as_of_date, version_name, business_line), [])
    ]
    return DealExtractionResponse(
        request=DealExtractionRequest(
            as_of_date=as_of_date,
            version_name=version_name,
            business_line=business_line,
        ),
        items=items,
    )


@app.post("/api/deal-extractor/jobs", response_model=DealExtractionJobResponse)
def create_deal_extraction_job(request: DealExtractionJobCreateRequest) -> DealExtractionJobResponse:
    extract = require_deal_extract(request.as_of_date, request.version_name, request.business_line, request.extract_id)
    created_at = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    payload = {
        "job_id": f"job_{uuid4().hex[:10]}",
        "as_of_date": request.as_of_date,
        "version_name": request.version_name,
        "business_line": request.business_line,
        "extract_id": request.extract_id,
        "dataset_name": extract["dataset_name"],
        "status": "queued",
        "progress_percent": 10,
        "created_at": created_at,
        "updated_at": created_at,
        "created_epoch": time.time(),
        "estimated_size_mb": extract["estimated_size_mb"],
        "row_count": extract["row_count"],
        "column_count": extract["column_count"],
    }
    DEAL_EXTRACTION_JOBS[payload["job_id"]] = payload
    return DealExtractionJobResponse(job=materialize_job(payload))


@app.get("/api/deal-extractor/jobs", response_model=DealExtractionJobListResponse)
def list_deal_extraction_jobs(
    as_of_date: str | None = None,
    version_name: str | None = None,
    business_line: str | None = None,
) -> DealExtractionJobListResponse:
    items: list[DealExtractionJob] = []
    for payload in DEAL_EXTRACTION_JOBS.values():
        if as_of_date and payload["as_of_date"] != as_of_date:
            continue
        if version_name and payload["version_name"] != version_name:
            continue
        if business_line and payload["business_line"] != business_line:
            continue
        items.append(materialize_job(payload))
    items.sort(key=lambda item: item.created_at, reverse=True)
    return DealExtractionJobListResponse(items=items)


@app.get("/api/deal-extractor/jobs/{job_id}", response_model=DealExtractionJobResponse)
def get_deal_extraction_job(job_id: str) -> DealExtractionJobResponse:
    payload = DEAL_EXTRACTION_JOBS.get(job_id)
    if payload is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Export job {job_id} was not found.")
    return DealExtractionJobResponse(job=materialize_job(payload))


@app.get("/api/deal-extractor/{extract_id}/download")
def download_deal_extract(as_of_date: str, version_name: str, business_line: str, extract_id: str) -> StreamingResponse:
    extract = require_deal_extract(as_of_date, version_name, business_line, extract_id)
    column_count = extract["column_count"]
    columns = [
        "deal_id",
        "as_of_date",
        "version_name",
        "business_line",
        "desk",
        "book",
        "counterparty",
        "instrument_type",
        "currency",
        "notional_amount",
    ] + [f"attribute_{index:02d}" for index in range(1, column_count - 9)]

    def iter_csv() -> str:
        buffer = StringIO()
        writer = csv.writer(buffer)
        writer.writerow(columns)
        yield buffer.getvalue()
        buffer.seek(0)
        buffer.truncate(0)

        for row_number in range(1, extract["row_count"] + 1):
            row = [
                f"{extract_id.upper()}-{row_number:07d}",
                as_of_date,
                version_name,
                business_line,
                f"Desk-{(row_number % 12) + 1:02d}",
                f"BOOK-{(row_number % 24) + 1:03d}",
                f"Counterparty-{(row_number % 40) + 1:03d}",
                extract["category"],
                ["EUR", "USD", "GBP"][row_number % 3],
                1_000_000 + ((row_number * 17) % 850_000),
            ] + [f"value_{attribute}_{row_number % 97}" for attribute in range(1, column_count - 9)]
            writer.writerow(row)
            yield buffer.getvalue()
            buffer.seek(0)
            buffer.truncate(0)

    file_name = f"{extract_id}_{business_line.replace(' ', '_')}_{as_of_date}_{version_name}.csv"
    headers = {"Content-Disposition": f'attachment; filename="{file_name}"'}
    return StreamingResponse(iter_csv(), media_type="text/csv", headers=headers)


@app.get("/api/deal-extractor/jobs/{job_id}/download")
def download_deal_extract_job(job_id: str) -> StreamingResponse:
    payload = DEAL_EXTRACTION_JOBS.get(job_id)
    if payload is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Export job {job_id} was not found.")

    job = materialize_job(payload)
    if job.status != "ready":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="The export job is not ready for download yet.")

    return download_deal_extract(
        as_of_date=job.as_of_date,
        version_name=job.version_name,
        business_line=job.business_line,
        extract_id=job.extract_id,
    )


@app.get("/api/adjustments", response_model=AdjustmentContextResponse)
def get_adjustments(as_of_date: str, version_name: str, business_line: str) -> AdjustmentContextResponse:
    base_rows = [
        LiquidityDashboardRow(
            row_id=row["row_id"],
            hierarchy=row["hierarchy"],
            side=row["side"],
            level_1=row["hierarchy"][1] if len(row["hierarchy"]) > 1 else "",
            level_2=row["hierarchy"][2] if len(row["hierarchy"]) > 2 else "",
            level_3=row["hierarchy"][3] if len(row["hierarchy"]) > 3 else "",
            depth=len(row["hierarchy"]) - 1,
            balance_0d=row["balance_0d"],
            assets=row["assets"],
            inflows=row["inflows"],
            outflows=row["outflows"],
            hqla=row["hqla"],
            lcr=row["lcr"],
        )
        for row in LIQUIDITY_DASHBOARD_ROWS.get((as_of_date, version_name, business_line), [])
    ]

    drafts = [
        AdjustmentEntry(
            adjustment_id=item["adjustment_id"],
            adjustment_type=item["adjustment_type"],
            trade_id=item["trade_id"],
            book=item["book"],
            instrument_type=item["instrument_type"],
            side=item["side"],
            amount_delta=item["amount_delta"],
            lcr_override=item["lcr_override"],
            hqla_level=item["hqla_level"],
            comment=item["comment"],
            status=item["status"],
        )
        for item in ADJUSTMENT_DRAFTS.get((as_of_date, version_name, business_line), [])
    ]

    return AdjustmentContextResponse(
        request=AdjustmentRequest(
            as_of_date=as_of_date,
            version_name=version_name,
            business_line=business_line,
        ),
        available_books=ADJUSTMENT_BOOKS.get(business_line, []),
        draft_adjustments=drafts,
        base_balance_sheet=base_rows,
    )


@app.get("/api/adjustments/trades", response_model=AdjustmentTradeSearchResponse)
def search_adjustment_trades(
    as_of_date: str,
    version_name: str,
    business_line: str,
    query: str = "",
) -> AdjustmentTradeSearchResponse:
    normalized_query = query.strip().lower()
    candidates = ADJUSTMENT_TRADE_CANDIDATES.get((as_of_date, version_name, business_line), [])
    if normalized_query:
        candidates = [
            item
            for item in candidates
            if normalized_query in item["trade_id"].lower()
            or normalized_query in item["book"].lower()
            or normalized_query in item["instrument_type"].lower()
            or normalized_query in item["counterparty"].lower()
        ]

    return AdjustmentTradeSearchResponse(
        request=AdjustmentRequest(
            as_of_date=as_of_date,
            version_name=version_name,
            business_line=business_line,
        ),
        query=query,
        items=[
            AdjustmentTradeCandidate(
                trade_id=item["trade_id"],
                book=item["book"],
                instrument_type=item["instrument_type"],
                side=item["side"],
                amount=item["amount"],
                lcr=item["lcr"],
                hqla_level=item["hqla_level"],
                counterparty=item["counterparty"],
            )
            for item in candidates
        ],
    )


@app.post("/api/adjustments/simulate", response_model=AdjustmentSimulationResponse)
def simulate_adjustments_endpoint(request: AdjustmentContextResponse) -> AdjustmentSimulationResponse:
    adjustments = [entry.model_dump() for entry in request.draft_adjustments]
    simulated_rows, summary = simulate_adjustments(
        request.request.as_of_date,
        request.request.version_name,
        request.request.business_line,
        adjustments,
    )
    return AdjustmentSimulationResponse(
        request=request.request,
        adjustments=request.draft_adjustments,
        summary=AdjustmentSimulationSummary(**summary),
        simulated_balance_sheet=[
            LiquidityDashboardRow(
                row_id=row["row_id"],
                hierarchy=row["hierarchy"],
                side=row["side"],
                level_1=row["hierarchy"][1] if len(row["hierarchy"]) > 1 else "",
                level_2=row["hierarchy"][2] if len(row["hierarchy"]) > 2 else "",
                level_3=row["hierarchy"][3] if len(row["hierarchy"]) > 3 else "",
                depth=len(row["hierarchy"]) - 1,
                balance_0d=row["balance_0d"],
                assets=row["assets"],
                inflows=row["inflows"],
                outflows=row["outflows"],
                hqla=row["hqla"],
                lcr=row["lcr"],
            )
            for row in simulated_rows
        ],
    )


@app.post("/api/adjustments/submit", response_model=AdjustmentSubmitResponse)
def submit_adjustments(request: AdjustmentContextResponse) -> AdjustmentSubmitResponse:
    stored = []
    for entry in request.draft_adjustments:
        payload = entry.model_dump()
        payload["status"] = "submitted"
        stored.append(payload)

    ADJUSTMENT_DRAFTS[(request.request.as_of_date, request.request.version_name, request.request.business_line)] = stored
    submitted_at = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    return AdjustmentSubmitResponse(
        submission_id=f"adj_{uuid4().hex[:10]}",
        submitted_at=submitted_at,
        adjustment_count=len(stored),
        status="submitted",
    )


@app.get("/api/dashboard/dimensions", response_model=list[DashboardDimension])
def get_dashboard_dimensions() -> list[DashboardDimension]:
    return [
        DashboardDimension(key="instrument", label="Instrument"),
        DashboardDimension(key="entity", label="Entity"),
        DashboardDimension(key="bucket", label="Bucket"),
        DashboardDimension(key="currency", label="Currency"),
    ]

@app.get("/api/dashboard", response_model=LiquidityDashboardResponse)
def get_dashboard(
    as_of_date: str,
    version_name: str,
    business_line: str = "Fixed Income",
) -> LiquidityDashboardResponse:
    data = LIQUIDITY_DASHBOARD_ROWS.get((as_of_date, version_name, business_line), [])
    business_lines = sorted(
        {
            line
            for run_as_of_date, run_version_name, line in LIQUIDITY_DASHBOARD_ROWS
            if run_as_of_date == as_of_date and run_version_name == version_name
        }
    )

    rows = [
        LiquidityDashboardRow(
            row_id=row["row_id"],
            hierarchy=row["hierarchy"],
            side=row["side"],
            level_1=row["hierarchy"][1] if len(row["hierarchy"]) > 1 else "",
            level_2=row["hierarchy"][2] if len(row["hierarchy"]) > 2 else "",
            level_3=row["hierarchy"][3] if len(row["hierarchy"]) > 3 else "",
            depth=len(row["hierarchy"]) - 1,
            balance_0d=row["balance_0d"],
            assets=row["assets"],
            inflows=row["inflows"],
            outflows=row["outflows"],
            hqla=row["hqla"],
            lcr=row["lcr"],
        )
        for row in data
    ]

    return LiquidityDashboardResponse(
        query=LiquidityDashboardQuery(
            as_of_date=as_of_date,
            version_name=version_name,
            business_line=business_line,
        ),
        business_lines=business_lines,
        rows=rows,
    )
