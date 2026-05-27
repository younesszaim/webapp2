from __future__ import annotations

from dataclasses import asdict
from typing import Protocol

import pandas as pd

from .config import AppConfig
from .models import DashboardContext, TradeOption


class AdjustmentRepository(Protocol):
    def get_context(self) -> DashboardContext: ...

    def get_base_report(self, as_of_date: str, version_name: str, business_line: str) -> pd.DataFrame: ...

    def search_trades(self, as_of_date: str, version_name: str, business_line: str, query: str) -> list[TradeOption]: ...

    def submit_adjustments(self, as_of_date: str, version_name: str, business_line: str, basket: list[dict]) -> dict: ...


MOCK_CONTEXT = DashboardContext(
    available_dates=["2026-05-11", "2026-05-10", "2026-05-09"],
    versions_by_date={
        "2026-05-11": ["REGULATORY", "INTRADAY", "STRESS"],
        "2026-05-10": ["REGULATORY", "INTRADAY"],
        "2026-05-09": ["REGULATORY"],
    },
    business_lines=["Fixed Income", "Equity"],
)

MOCK_BASE_ROWS: dict[tuple[str, str, str], list[dict]] = {
    ("2026-05-11", "REGULATORY", "Fixed Income"): [
        {"side": "Actif", "desk": "Bond Inventory", "instrument_type": "Sovereigns", "hqla_level": "Level 1 HQLA", "balance_0d": 124_800_000.0, "assets": 124_800_000.0, "inflows": 18_500_000.0, "outflows": 0.0, "hqla": 118_000_000.0, "lcr": 148.1},
        {"side": "Actif", "desk": "Bond Inventory", "instrument_type": "Covered Bonds", "hqla_level": "Level 2A HQLA", "balance_0d": 54_600_000.0, "assets": 54_600_000.0, "inflows": 7_400_000.0, "outflows": 0.0, "hqla": 41_800_000.0, "lcr": 121.7},
        {"side": "Actif", "desk": "Loans and Receivables", "instrument_type": "Reverse Repo", "hqla_level": "Non-HQLA", "balance_0d": 38_900_000.0, "assets": 38_900_000.0, "inflows": 11_200_000.0, "outflows": 0.0, "hqla": 0.0, "lcr": 0.0},
        {"side": "Passif", "desk": "Wholesale Funding", "instrument_type": "Senior Unsecured", "hqla_level": "0-30D", "balance_0d": -86_300_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 29_600_000.0, "hqla": 0.0, "lcr": 0.0},
        {"side": "Passif", "desk": "Secured Funding", "instrument_type": "Repo Funding", "hqla_level": "0-30D", "balance_0d": -44_700_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 14_900_000.0, "hqla": 0.0, "lcr": 0.0},
    ],
    ("2026-05-11", "REGULATORY", "Equity"): [
        {"side": "Actif", "desk": "Trading Assets", "instrument_type": "Equities", "hqla_level": "Level 1 HQLA", "balance_0d": 82_000_000.0, "assets": 82_000_000.0, "inflows": 12_000_000.0, "outflows": 0.0, "hqla": 54_000_000.0, "lcr": 132.4},
        {"side": "Actif", "desk": "Prime Brokerage", "instrument_type": "Margin Receivables", "hqla_level": "Non-HQLA", "balance_0d": 31_500_000.0, "assets": 31_500_000.0, "inflows": 8_400_000.0, "outflows": 0.0, "hqla": 0.0, "lcr": 0.0},
        {"side": "Actif", "desk": "Treasury Buffer", "instrument_type": "Cash at Central Bank", "hqla_level": "Level 1 HQLA", "balance_0d": 46_200_000.0, "assets": 46_200_000.0, "inflows": 3_800_000.0, "outflows": 0.0, "hqla": 46_200_000.0, "lcr": 156.2},
        {"side": "Passif", "desk": "Secured Funding", "instrument_type": "Equity Finance Repo", "hqla_level": "0-30D", "balance_0d": -58_400_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 21_400_000.0, "hqla": 0.0, "lcr": 0.0},
        {"side": "Passif", "desk": "Client Funding", "instrument_type": "Broker Deposits", "hqla_level": "Operational", "balance_0d": -26_100_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 7_500_000.0, "hqla": 0.0, "lcr": 0.0},
    ],
}

MOCK_TRADES: dict[str, list[TradeOption]] = {
    "Fixed Income": [
        TradeOption("FI-TRD-1042", "Bond Inventory", "Sovereigns", "Actif", "Level 1 HQLA", 14_500_000.0, 148.1),
        TradeOption("FI-TRD-2288", "Secured Funding", "Repo Funding", "Passif", "0-30D", -9_800_000.0, 0.0),
        TradeOption("FI-TRD-3011", "Loans and Receivables", "Reverse Repo", "Actif", "Non-HQLA", 5_600_000.0, 0.0),
    ],
    "Equity": [
        TradeOption("EQ-TRD-1009", "Trading Assets", "Equities", "Actif", "Level 1 HQLA", 8_200_000.0, 132.4),
        TradeOption("EQ-TRD-4110", "Secured Funding", "Equity Finance Repo", "Passif", "0-30D", -6_700_000.0, 0.0),
        TradeOption("EQ-TRD-5220", "Prime Brokerage", "Margin Receivables", "Actif", "Non-HQLA", 3_200_000.0, 0.0),
    ],
}

MOCK_SUBMISSIONS: list[dict] = []


class MockAdjustmentRepository:
    def get_context(self) -> DashboardContext:
        return MOCK_CONTEXT

    def get_base_report(self, as_of_date: str, version_name: str, business_line: str) -> pd.DataFrame:
        rows = MOCK_BASE_ROWS.get((as_of_date, version_name, business_line))
        if rows is None:
            rows = MOCK_BASE_ROWS[("2026-05-11", "REGULATORY", business_line)]
        return pd.DataFrame(rows)

    def search_trades(self, as_of_date: str, version_name: str, business_line: str, query: str) -> list[TradeOption]:
        items = MOCK_TRADES.get(business_line, [])
        query_value = query.strip().lower()
        if not query_value:
            return items
        filtered: list[TradeOption] = []
        for item in items:
            haystack = " ".join(str(value) for value in asdict(item).values()).lower()
            if query_value in haystack:
                filtered.append(item)
        return filtered

    def submit_adjustments(self, as_of_date: str, version_name: str, business_line: str, basket: list[dict]) -> dict:
        from datetime import datetime, timezone
        from uuid import uuid4

        submission = {
            "submission_id": f"subm_{uuid4().hex[:10]}",
            "as_of_date": as_of_date,
            "version_name": version_name,
            "business_line": business_line,
            "submitted_at": datetime.now(timezone.utc).isoformat(),
            "adjustment_count": len(basket),
            "status": "submitted",
        }
        MOCK_SUBMISSIONS.append({**submission, "basket": basket})
        return submission


class VerticaAdjustmentRepository:
    def __init__(self, config: AppConfig) -> None:
        self.config = config

    def _connect(self):
        try:
            import vertica_python  # type: ignore
        except ModuleNotFoundError as exc:  # pragma: no cover
            raise RuntimeError("Install `vertica-python` to use backend mode `vertica`.") from exc

        return vertica_python.connect(
            host=self.config.vertica.host,
            port=self.config.vertica.port,
            user=self.config.vertica.user,
            password=self.config.vertica.password,
            database=self.config.vertica.database,
            read_timeout=self.config.vertica.read_timeout,
        )

    def get_context(self) -> DashboardContext:
        if not self.config.queries.context_sql:
            raise RuntimeError("Set `queries.context_sql` in config.toml for Vertica mode.")

        with self._connect() as connection, connection.cursor() as cursor:
            cursor.execute(self.config.queries.context_sql)
            rows = cursor.fetchall()

        dates: list[str] = []
        versions_by_date: dict[str, list[str]] = {}
        business_lines: set[str] = set()
        for as_of_date, version_name, business_line in rows:
            date_str = str(as_of_date)
            if date_str not in dates:
                dates.append(date_str)
            versions_by_date.setdefault(date_str, [])
            if version_name not in versions_by_date[date_str]:
                versions_by_date[date_str].append(version_name)
            business_lines.add(business_line)

        return DashboardContext(
            available_dates=dates,
            versions_by_date=versions_by_date,
            business_lines=sorted(business_lines),
        )

    def get_base_report(self, as_of_date: str, version_name: str, business_line: str) -> pd.DataFrame:
        if not self.config.queries.base_report_sql:
            raise RuntimeError("Set `queries.base_report_sql` in config.toml for Vertica mode.")

        with self._connect() as connection, connection.cursor() as cursor:
            cursor.execute(
                self.config.queries.base_report_sql,
                {
                    "as_of_date": as_of_date,
                    "version_name": version_name,
                    "business_line": business_line,
                },
            )
            rows = cursor.fetchall()
            columns = [column[0] for column in cursor.description]

        return pd.DataFrame(rows, columns=columns)

    def search_trades(self, as_of_date: str, version_name: str, business_line: str, query: str) -> list[TradeOption]:
        if not self.config.queries.trade_search_sql:
            raise RuntimeError("Set `queries.trade_search_sql` in config.toml for Vertica mode.")

        with self._connect() as connection, connection.cursor() as cursor:
            cursor.execute(
                self.config.queries.trade_search_sql,
                {
                    "as_of_date": as_of_date,
                    "version_name": version_name,
                    "business_line": business_line,
                    "query": query,
                },
            )
            rows = cursor.fetchall()

        return [
            TradeOption(
                trade_id=row[0],
                desk=row[1],
                instrument_type=row[2],
                side=row[3],
                hqla_level=row[4],
                amount=float(row[5]),
                lcr=float(row[6]),
            )
            for row in rows
        ]

    def submit_adjustments(self, as_of_date: str, version_name: str, business_line: str, basket: list[dict]) -> dict:
        raise NotImplementedError(
            "Vertica submission persistence is not implemented yet. "
            "Add your insert/update logic for adjustment batches here."
        )


def create_repository(config: AppConfig) -> AdjustmentRepository:
    if config.mode == "vertica":
        return VerticaAdjustmentRepository(config)
    return MockAdjustmentRepository()
