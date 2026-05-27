from __future__ import annotations

from dataclasses import dataclass

import pandas as pd


@dataclass(frozen=True)
class TradeOption:
    trade_id: str
    desk: str
    instrument_type: str
    side: str
    hqla_level: str
    amount: float
    lcr: float


@dataclass(frozen=True)
class DashboardContext:
    available_dates: list[str]
    versions_by_date: dict[str, list[str]]
    business_lines: list[str]


@dataclass(frozen=True)
class PreviewResult:
    original_rows: pd.DataFrame
    adjusted_rows: pd.DataFrame
