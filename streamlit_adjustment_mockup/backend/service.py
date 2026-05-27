from __future__ import annotations

from dataclasses import asdict

import pandas as pd

from .models import DashboardContext, PreviewResult, TradeOption
from .repository import AdjustmentRepository


class AdjustmentService:
    def __init__(self, repository: AdjustmentRepository) -> None:
        self.repository = repository

    def get_context(self) -> DashboardContext:
        return self.repository.get_context()

    def get_base_report(self, as_of_date: str, version_name: str, business_line: str) -> pd.DataFrame:
        return self.repository.get_base_report(as_of_date, version_name, business_line)

    def search_trades(self, as_of_date: str, version_name: str, business_line: str, query: str) -> list[TradeOption]:
        return self.repository.search_trades(as_of_date, version_name, business_line, query)

    def make_trade_entry(self, trade: TradeOption) -> dict:
        return {
            "trade_id": trade.trade_id,
            "source": "Booked trade",
            "side": trade.side,
            "desk": trade.desk,
            "instrument_type": trade.instrument_type,
            "hqla_level": trade.hqla_level,
            "amount_delta": trade.amount,
            "lcr_override": trade.lcr,
            "comment": f"Adjustment created from {trade.trade_id}.",
        }

    def make_manual_entry(
        self,
        side: str,
        desk: str,
        instrument_type: str,
        hqla_level: str,
        amount_delta: float,
        lcr_override: float,
        comment: str,
    ) -> dict:
        return {
            "trade_id": "MANUAL",
            "source": "Manual trade",
            "side": side,
            "desk": desk,
            "instrument_type": instrument_type,
            "hqla_level": hqla_level,
            "amount_delta": amount_delta,
            "lcr_override": lcr_override,
            "comment": comment or "Manual trade entered from mockup.",
        }

    def summarize(self, df: pd.DataFrame) -> dict[str, float]:
        outflows = float(df["outflows"].sum())
        hqla = float(df["hqla"].sum())
        return {
            "balance_0d": float(df["balance_0d"].sum()),
            "assets": float(df["assets"].sum()),
            "hqla": hqla,
            "lcr": (hqla / outflows * 100) if outflows else 0.0,
        }

    def preview(self, as_of_date: str, version_name: str, business_line: str, basket: list[dict]) -> PreviewResult:
        original = self.get_base_report(as_of_date, version_name, business_line).copy(deep=True)
        adjusted = original.copy(deep=True)
        basket_df = pd.DataFrame(basket)
        if basket_df.empty:
            return PreviewResult(original_rows=original, adjusted_rows=adjusted)

        for _, adj in basket_df.iterrows():
            mask = (
                (adjusted["side"] == adj["side"])
                & (adjusted["desk"] == adj["desk"])
                & (adjusted["instrument_type"] == adj["instrument_type"])
                & (adjusted["hqla_level"] == adj["hqla_level"])
            )
            amount_delta = float(adj["amount_delta"] or 0.0)
            if mask.any():
                idx = adjusted[mask].index[0]
                adjusted.loc[idx, "balance_0d"] += amount_delta
                if adj["side"] == "Actif":
                    adjusted.loc[idx, "assets"] += max(amount_delta, 0.0)
                    adjusted.loc[idx, "inflows"] += max(amount_delta * 0.12, 0.0)
                    if "HQLA" in adj["hqla_level"]:
                        adjusted.loc[idx, "hqla"] += max(amount_delta * 0.85, 0.0)
                else:
                    adjusted.loc[idx, "outflows"] += abs(amount_delta) * 0.34
                if pd.notna(adj["lcr_override"]):
                    adjusted.loc[idx, "lcr"] = float(adj["lcr_override"])
            else:
                is_asset = adj["side"] == "Actif"
                adjusted.loc[len(adjusted)] = {
                    "side": adj["side"],
                    "desk": adj["desk"],
                    "instrument_type": adj["instrument_type"],
                    "hqla_level": adj["hqla_level"],
                    "balance_0d": amount_delta,
                    "assets": amount_delta if is_asset else 0.0,
                    "inflows": max(amount_delta * 0.12, 0.0) if is_asset else 0.0,
                    "outflows": abs(amount_delta) * 0.34 if not is_asset else 0.0,
                    "hqla": max(amount_delta * 0.85, 0.0) if is_asset and "HQLA" in adj["hqla_level"] else 0.0,
                    "lcr": float(adj["lcr_override"] or 0.0),
                }
        return PreviewResult(original_rows=original, adjusted_rows=adjusted)

    def submit(self, as_of_date: str, version_name: str, business_line: str, basket: list[dict]) -> dict:
        return self.repository.submit_adjustments(as_of_date, version_name, business_line, basket)
