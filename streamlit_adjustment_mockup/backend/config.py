from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import os
import tomllib


@dataclass(frozen=True)
class VerticaConfig:
    host: str = "localhost"
    port: int = 5433
    user: str = "dbadmin"
    password: str = ""
    database: str = "limon"
    read_timeout: int = 30


@dataclass(frozen=True)
class DefaultsConfig:
    as_of_date: str = "2026-05-11"
    version_name: str = "REGULATORY"
    business_line: str = "Fixed Income"


@dataclass(frozen=True)
class QueryConfig:
    context_sql: str = ""
    base_report_sql: str = ""
    trade_search_sql: str = ""


@dataclass(frozen=True)
class AppConfig:
    mode: str = "mock"
    api_base_url: str = "http://127.0.0.1:8001"
    api_timeout_seconds: int = 15
    vertica: VerticaConfig = VerticaConfig()
    defaults: DefaultsConfig = DefaultsConfig()
    queries: QueryConfig = QueryConfig()


def _read_toml(path: Path) -> dict:
    if not path.exists():
        return {}
    with path.open("rb") as handle:
        return tomllib.load(handle)


def load_config() -> AppConfig:
    config_path = Path(
        os.environ.get(
            "LIMON_STREAMLIT_CONFIG",
            Path(__file__).resolve().parents[1] / "config.toml",
        )
    )
    raw = _read_toml(config_path)

    vertica_raw = raw.get("vertica", {})
    defaults_raw = raw.get("defaults", {})
    queries_raw = raw.get("queries", {})
    api_raw = raw.get("api", {})

    mode = os.environ.get("LIMON_BACKEND_MODE", raw.get("mode", "mock")).lower()

    return AppConfig(
        mode=mode,
        api_base_url=os.environ.get("LIMON_API_BASE_URL", api_raw.get("base_url", "http://127.0.0.1:8001")),
        api_timeout_seconds=int(os.environ.get("LIMON_API_TIMEOUT", api_raw.get("timeout_seconds", 15))),
        vertica=VerticaConfig(
            host=os.environ.get("VERTICA_HOST", vertica_raw.get("host", "localhost")),
            port=int(os.environ.get("VERTICA_PORT", vertica_raw.get("port", 5433))),
            user=os.environ.get("VERTICA_USER", vertica_raw.get("user", "dbadmin")),
            password=os.environ.get("VERTICA_PASSWORD", vertica_raw.get("password", "")),
            database=os.environ.get("VERTICA_DATABASE", vertica_raw.get("database", "limon")),
            read_timeout=int(os.environ.get("VERTICA_READ_TIMEOUT", vertica_raw.get("read_timeout", 30))),
        ),
        defaults=DefaultsConfig(
            as_of_date=defaults_raw.get("as_of_date", "2026-05-11"),
            version_name=defaults_raw.get("version_name", "REGULATORY"),
            business_line=defaults_raw.get("business_line", "Fixed Income"),
        ),
        queries=QueryConfig(
            context_sql=queries_raw.get("context_sql", ""),
            base_report_sql=queries_raw.get("base_report_sql", ""),
            trade_search_sql=queries_raw.get("trade_search_sql", ""),
        ),
    )
