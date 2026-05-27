from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import pandas as pd
import requests


@dataclass(frozen=True)
class ApiConfig:
    base_url: str
    timeout_seconds: int = 15


class StreamlitAdjustmentApiClient:
    def __init__(self, config: ApiConfig) -> None:
        self.config = config

    def _url(self, path: str) -> str:
        return f"{self.config.base_url.rstrip('/')}{path}"

    def get_context(self) -> dict[str, Any]:
        response = requests.get(self._url("/api/v1/context"), timeout=self.config.timeout_seconds)
        response.raise_for_status()
        return response.json()

    def get_base_report(self, as_of_date: str, version_name: str, business_line: str) -> pd.DataFrame:
        response = requests.get(
            self._url("/api/v1/report"),
            params={
                "as_of_date": as_of_date,
                "version_name": version_name,
                "business_line": business_line,
            },
            timeout=self.config.timeout_seconds,
        )
        response.raise_for_status()
        payload = response.json()
        return pd.DataFrame(payload["rows"])

    def search_trades(self, as_of_date: str, version_name: str, business_line: str, query: str) -> list[dict[str, Any]]:
        response = requests.get(
            self._url("/api/v1/trades/search"),
            params={
                "as_of_date": as_of_date,
                "version_name": version_name,
                "business_line": business_line,
                "query": query,
            },
            timeout=self.config.timeout_seconds,
        )
        response.raise_for_status()
        payload = response.json()
        return payload["items"]

    def preview(self, as_of_date: str, version_name: str, business_line: str, basket: list[dict[str, Any]]) -> dict[str, Any]:
        response = requests.post(
            self._url("/api/v1/preview"),
            json={
                "as_of_date": as_of_date,
                "version_name": version_name,
                "business_line": business_line,
                "basket": basket,
            },
            timeout=self.config.timeout_seconds,
        )
        response.raise_for_status()
        return response.json()

    def submit(self, as_of_date: str, version_name: str, business_line: str, basket: list[dict[str, Any]]) -> dict[str, Any]:
        response = requests.post(
            self._url("/api/v1/submit"),
            json={
                "as_of_date": as_of_date,
                "version_name": version_name,
                "business_line": business_line,
                "basket": basket,
            },
            timeout=self.config.timeout_seconds,
        )
        response.raise_for_status()
        return response.json()
