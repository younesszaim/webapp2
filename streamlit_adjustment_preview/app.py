from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import pandas as pd
import streamlit as st


@dataclass(frozen=True)
class TradeCandidate:
    trade_id: str
    book: str
    instrument_type: str
    side: str
    hqla_level: str
    amount: float
    lcr: float
    counterparty: str


BALANCE_SHEET_DATA: dict[tuple[str, str], list[dict[str, Any]]] = {
    ("2026-05-11", "Fixed Income"): [
        {"row_id": "fi-a-1", "side": "Actif", "book": "Bond Inventory", "instrument_type": "Sovereigns", "hqla_level": "Level 1 HQLA", "balance_0d": 124_800_000.0, "assets": 124_800_000.0, "inflows": 18_500_000.0, "outflows": 0.0, "hqla": 118_000_000.0, "lcr": 148.1},
        {"row_id": "fi-a-2", "side": "Actif", "book": "Bond Inventory", "instrument_type": "Covered Bonds", "hqla_level": "Level 2A HQLA", "balance_0d": 54_600_000.0, "assets": 54_600_000.0, "inflows": 7_400_000.0, "outflows": 0.0, "hqla": 41_800_000.0, "lcr": 121.7},
        {"row_id": "fi-a-3", "side": "Actif", "book": "Loans and Receivables", "instrument_type": "Reverse Repo", "hqla_level": "Non-HQLA", "balance_0d": 38_900_000.0, "assets": 38_900_000.0, "inflows": 11_200_000.0, "outflows": 0.0, "hqla": 0.0, "lcr": 0.0},
        {"row_id": "fi-p-1", "side": "Passif", "book": "Wholesale Funding", "instrument_type": "Senior Unsecured", "hqla_level": "0-30D", "balance_0d": -86_300_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 29_600_000.0, "hqla": 0.0, "lcr": 0.0},
        {"row_id": "fi-p-2", "side": "Passif", "book": "Secured Funding", "instrument_type": "Repo Funding", "hqla_level": "0-30D", "balance_0d": -44_700_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 14_900_000.0, "hqla": 0.0, "lcr": 0.0},
    ],
    ("2026-05-11", "Equity"): [
        {"row_id": "eq-a-1", "side": "Actif", "book": "Trading Assets", "instrument_type": "Equities", "hqla_level": "Level 1 HQLA", "balance_0d": 82_000_000.0, "assets": 82_000_000.0, "inflows": 12_000_000.0, "outflows": 0.0, "hqla": 54_000_000.0, "lcr": 132.4},
        {"row_id": "eq-a-2", "side": "Actif", "book": "Prime Brokerage", "instrument_type": "Margin Receivables", "hqla_level": "Non-HQLA", "balance_0d": 31_500_000.0, "assets": 31_500_000.0, "inflows": 8_400_000.0, "outflows": 0.0, "hqla": 0.0, "lcr": 0.0},
        {"row_id": "eq-a-3", "side": "Actif", "book": "Treasury Buffer", "instrument_type": "Cash at Central Bank", "hqla_level": "Level 1 HQLA", "balance_0d": 46_200_000.0, "assets": 46_200_000.0, "inflows": 3_800_000.0, "outflows": 0.0, "hqla": 46_200_000.0, "lcr": 156.2},
        {"row_id": "eq-p-1", "side": "Passif", "book": "Secured Funding", "instrument_type": "Equity Finance Repo", "hqla_level": "0-30D", "balance_0d": -58_400_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 21_400_000.0, "hqla": 0.0, "lcr": 0.0},
        {"row_id": "eq-p-2", "side": "Passif", "book": "Client Funding", "instrument_type": "Broker Deposits", "hqla_level": "Operational", "balance_0d": -26_100_000.0, "assets": 0.0, "inflows": 0.0, "outflows": 7_500_000.0, "hqla": 0.0, "lcr": 0.0},
    ],
}

TRADE_CANDIDATES: dict[str, list[TradeCandidate]] = {
    "Fixed Income": [
        TradeCandidate("FI-TRD-1042", "Bond Inventory", "Sovereigns", "Actif", "Level 1 HQLA", 14_500_000.0, 148.1, "French Republic"),
        TradeCandidate("FI-TRD-2288", "Secured Funding", "Repo Funding", "Passif", "0-30D", -9_800_000.0, 0.0, "Street Counterparty"),
        TradeCandidate("FI-TRD-3011", "Loans and Receivables", "Reverse Repo", "Actif", "Non-HQLA", 5_600_000.0, 0.0, "Clearing Broker"),
    ],
    "Equity": [
        TradeCandidate("EQ-TRD-1009", "Trading Assets", "Equities", "Actif", "Level 1 HQLA", 8_200_000.0, 132.4, "Blue Chip Basket"),
        TradeCandidate("EQ-TRD-4110", "Secured Funding", "Equity Finance Repo", "Passif", "0-30D", -6_700_000.0, 0.0, "Prime Broker"),
        TradeCandidate("EQ-TRD-5220", "Prime Brokerage", "Margin Receivables", "Actif", "Non-HQLA", 3_200_000.0, 0.0, "Hedge Fund Client"),
    ],
}

VERSIONS_BY_DATE = {
    "2026-05-11": ["11:00:03", "14:27:18", "18:42:55"],
    "2026-05-10": ["10:15:40", "16:02:11"],
    "2026-05-09": ["09:00:00"],
}


def fmt_amount(value: float) -> str:
    return f"{value:,.0f}".replace(",", " ")


def fmt_percent(value: float) -> str:
    return f"{value:,.1f}%"


def ensure_state() -> None:
    defaults = {
        "basket": [],
        "workspace_open": False,
        "workspace_step": "edit",
        "preview_ready": False,
        "published": False,
        "preview_df": None,
        "adjusted_df": None,
        "selected_date": "2026-05-11",
        "selected_version": "14:27:18",
        "selected_business_line": "Fixed Income",
        "current_view": "original",
    }
    for key, value in defaults.items():
        st.session_state.setdefault(key, value)


def get_balance_sheet(as_of_date: str, business_line: str) -> pd.DataFrame:
    return pd.DataFrame(BALANCE_SHEET_DATA[(as_of_date, business_line)])


def get_trade_candidates(business_line: str) -> list[TradeCandidate]:
    return TRADE_CANDIDATES[business_line]


def build_candidate_frame(candidates: list[TradeCandidate], query: str) -> pd.DataFrame:
    query_value = query.strip().lower()
    rows = []
    for item in candidates:
        haystack = " ".join([item.trade_id, item.book, item.instrument_type, item.counterparty, item.side, item.hqla_level]).lower()
        if not query_value or query_value in haystack:
            rows.append(
                {
                    "trade_id": item.trade_id,
                    "book": item.book,
                    "instrument_type": item.instrument_type,
                    "side": item.side,
                    "hqla_level": item.hqla_level,
                    "amount": item.amount,
                    "lcr": item.lcr,
                    "counterparty": item.counterparty,
                }
            )
    return pd.DataFrame(rows)


def add_existing_trade(trade: TradeCandidate) -> None:
    st.session_state.basket.append(
        {
            "adjustment_id": f"adj-{trade.trade_id}-{len(st.session_state.basket) + 1}",
            "source": "Booked trade adjustment",
            "trade_id": trade.trade_id,
            "side": trade.side,
            "book": trade.book,
            "instrument_type": trade.instrument_type,
            "hqla_level": trade.hqla_level,
            "amount_delta": trade.amount,
            "lcr_override": trade.lcr,
            "comment": f"Adjustment created from {trade.trade_id}.",
        }
    )


def add_manual_trade(side: str, book: str, instrument_type: str, hqla_level: str, amount: float, lcr: float, comment: str) -> None:
    st.session_state.basket.append(
        {
            "adjustment_id": f"manual-{len(st.session_state.basket) + 1}",
            "source": "Manual trade",
            "trade_id": "MANUAL",
            "side": side,
            "book": book,
            "instrument_type": instrument_type,
            "hqla_level": hqla_level,
            "amount_delta": amount,
            "lcr_override": lcr,
            "comment": comment or "Manual trade entered from the adjustment workspace.",
        }
    )


def summarize(df: pd.DataFrame) -> dict[str, float]:
    total_outflows = float(df["outflows"].sum())
    total_hqla = float(df["hqla"].sum())
    weighted_lcr = (total_hqla / total_outflows * 100) if total_outflows else 0.0
    return {
        "balance_0d": float(df["balance_0d"].sum()),
        "assets": float(df["assets"].sum()),
        "hqla": total_hqla,
        "lcr": weighted_lcr,
    }


def apply_adjustments(base_df: pd.DataFrame, basket_df: pd.DataFrame) -> pd.DataFrame:
    adjusted = base_df.copy(deep=True)

    for _, adjustment in basket_df.iterrows():
        mask = (
            (adjusted["side"] == adjustment["side"])
            & (adjusted["book"] == adjustment["book"])
            & (adjusted["instrument_type"] == adjustment["instrument_type"])
            & (adjusted["hqla_level"] == adjustment["hqla_level"])
        )
        amount_delta = float(adjustment["amount_delta"] or 0.0)
        lcr_override = adjustment["lcr_override"]

        if mask.any():
            idx = adjusted[mask].index[0]
            adjusted.loc[idx, "balance_0d"] += amount_delta
            if adjustment["side"] == "Actif":
                adjusted.loc[idx, "assets"] += max(amount_delta, 0.0)
                adjusted.loc[idx, "inflows"] += max(amount_delta * 0.12, 0.0)
                if "HQLA" in adjustment["hqla_level"]:
                    adjusted.loc[idx, "hqla"] += max(amount_delta * 0.85, 0.0)
            else:
                adjusted.loc[idx, "outflows"] += abs(amount_delta) * 0.34
            if pd.notna(lcr_override):
                adjusted.loc[idx, "lcr"] = float(lcr_override)
        else:
            is_asset = adjustment["side"] == "Actif"
            adjusted.loc[len(adjusted)] = {
                "row_id": adjustment["adjustment_id"],
                "side": adjustment["side"],
                "book": adjustment["book"],
                "instrument_type": adjustment["instrument_type"],
                "hqla_level": adjustment["hqla_level"],
                "balance_0d": amount_delta,
                "assets": amount_delta if is_asset else 0.0,
                "inflows": max(amount_delta * 0.12, 0.0) if is_asset else 0.0,
                "outflows": abs(amount_delta) * 0.34 if not is_asset else 0.0,
                "hqla": max(amount_delta * 0.85, 0.0) if is_asset and "HQLA" in adjustment["hqla_level"] else 0.0,
                "lcr": float(lcr_override or 0.0),
            }

    return adjusted


def open_workspace() -> None:
    st.session_state.workspace_open = True


def close_workspace() -> None:
    st.session_state.workspace_open = False
    st.session_state.workspace_step = "edit"


def reset_workspace() -> None:
    st.session_state.basket = []
    st.session_state.preview_ready = False
    st.session_state.preview_df = None
    st.session_state.workspace_step = "edit"


def preview_adjustments() -> None:
    basket_df = pd.DataFrame(st.session_state.basket)
    if basket_df.empty:
        return
    base_df = get_balance_sheet(st.session_state.selected_date, st.session_state.selected_business_line)
    st.session_state.preview_df = apply_adjustments(base_df, basket_df)
    st.session_state.preview_ready = True
    st.session_state.workspace_step = "simulation"


def submit_adjusted_report() -> None:
    if st.session_state.preview_df is None:
        return
    st.session_state.adjusted_df = st.session_state.preview_df.copy(deep=True)
    st.session_state.published = True
    st.session_state.current_view = "adjusted"
    st.session_state.preview_ready = False
    st.session_state.preview_df = None
    close_workspace()


def render_metric_card(label: str, value: str, helper: str | None = None) -> None:
    with st.container(border=True):
        st.caption(label)
        st.markdown(f"### {value}")
        if helper:
            st.write(helper)


def render_balance_sheet(df: pd.DataFrame, title: str) -> None:
    st.markdown(f"#### {title}")
    display = df[["side", "book", "instrument_type", "hqla_level", "balance_0d", "assets", "inflows", "outflows", "hqla", "lcr"]].copy()
    st.dataframe(
        display,
        use_container_width=True,
        hide_index=True,
        column_config={
            "balance_0d": st.column_config.NumberColumn("0D", format="%.0f"),
            "assets": st.column_config.NumberColumn("Assets", format="%.0f"),
            "inflows": st.column_config.NumberColumn("Inflows", format="%.0f"),
            "outflows": st.column_config.NumberColumn("Outflows", format="%.0f"),
            "hqla": st.column_config.NumberColumn("HQLA", format="%.0f"),
            "lcr": st.column_config.NumberColumn("LCR", format="%.1f"),
        },
    )


@st.dialog("Adjust liquidity dashboard", width="large")
def adjustment_workspace() -> None:
    st.write("Build an adjustment basket, preview the result side by side, then publish only if the new balance sheet looks right.")
    step_cols = st.columns(2)
    with step_cols[0]:
        st.caption("Current step")
        st.markdown("**1. Edit adjustments**" if st.session_state.workspace_step == "edit" else "1. Edit adjustments")
    with step_cols[1]:
        st.caption("Next step")
        st.markdown("**2. Simulation result**" if st.session_state.workspace_step == "simulation" else "2. Simulation result")

    if st.session_state.workspace_step == "edit":
        st.markdown("### 1. Edit adjustments")
        left, right = st.columns([0.58, 0.42], gap="large")

        with left:
            st.markdown("##### Adjust a booked trade")
            query = st.text_input("Search trades", placeholder="Trade id, book, instrument, counterparty...", key="workspace_trade_query")
            candidate_frame = build_candidate_frame(get_trade_candidates(st.session_state.selected_business_line), query)
            if candidate_frame.empty:
                st.caption("No trade matches the current search.")
            else:
                st.dataframe(
                    candidate_frame,
                    use_container_width=True,
                    hide_index=True,
                    column_config={
                        "amount": st.column_config.NumberColumn("Amount", format="%.0f"),
                        "lcr": st.column_config.NumberColumn("LCR", format="%.1f"),
                    },
                )
                selected_trade_id = st.selectbox("Choose a trade to add", candidate_frame["trade_id"].tolist(), key="workspace_trade_to_add")
                if st.button("Add booked trade", type="primary", use_container_width=True, key="workspace_add_booked"):
                    trade = next(item for item in get_trade_candidates(st.session_state.selected_business_line) if item.trade_id == selected_trade_id)
                    add_existing_trade(trade)
                    st.rerun()

        with right:
            st.markdown("##### Add a fictional trade")
            manual_side = st.selectbox("Side", ["Actif", "Passif"], key="manual_side")
            manual_book = st.text_input("Book", value="Treasury Buffer", key="manual_book")
            manual_instrument = st.text_input("Instrument type", value="Manual Liquidity Buffer", key="manual_instrument")
            manual_hqla = st.selectbox("HQLA level", ["Level 1 HQLA", "Level 2A HQLA", "Non-HQLA", "0-30D", "Operational"], key="manual_hqla")
            manual_amount = st.number_input("Amount delta", value=5_000_000.0, step=500_000.0, format="%.0f", key="manual_amount")
            manual_lcr = st.number_input("LCR override", value=125.0, step=1.0, format="%.1f", key="manual_lcr")
            manual_comment = st.text_area("Comment", value="Manual trade entered from the adjustment workspace.", height=90, key="manual_comment")
            if st.button("Add manual trade", use_container_width=True, key="workspace_add_manual"):
                add_manual_trade(manual_side, manual_book, manual_instrument, manual_hqla, manual_amount, manual_lcr, manual_comment)
                st.rerun()

        st.markdown("##### Adjustment basket")
        if st.session_state.basket:
            edited = st.data_editor(
                pd.DataFrame(st.session_state.basket),
                use_container_width=True,
                hide_index=True,
                num_rows="fixed",
                column_config={
                    "adjustment_id": st.column_config.TextColumn("Id", disabled=True),
                    "source": st.column_config.TextColumn("Source", disabled=True),
                    "trade_id": st.column_config.TextColumn("Trade id", disabled=True),
                    "amount_delta": st.column_config.NumberColumn("Amount delta", format="%.0f"),
                    "lcr_override": st.column_config.NumberColumn("LCR override", format="%.1f"),
                    "comment": st.column_config.TextColumn("Comment"),
                },
                disabled=["adjustment_id", "source", "trade_id"],
                key="workspace_editor",
            )
            st.session_state.basket = edited.to_dict("records")

            actions = st.columns([0.24, 0.18, 0.18, 0.40])
            with actions[0]:
                if st.button("Next: Preview simulation", type="primary", use_container_width=True, key="workspace_preview"):
                    preview_adjustments()
                    st.rerun()
            with actions[1]:
                if st.button("Reset", use_container_width=True, key="workspace_reset"):
                    reset_workspace()
                    st.rerun()
            with actions[2]:
                if st.button("Close", use_container_width=True, key="workspace_close_edit"):
                    close_workspace()
                    st.rerun()
            with actions[3]:
                st.caption("Preview keeps you inside this workspace and moves the review to the simulation tab.")
        else:
            st.info("No adjustment is in the basket yet.")
            if st.button("Close", use_container_width=True, key="workspace_close_empty"):
                close_workspace()
                st.rerun()
    else:
        st.markdown("### 2. Simulation result")
        if not st.session_state.preview_ready or st.session_state.preview_df is None:
            st.info("Preview the impact from step 1 to unlock the side-by-side comparison.")
            if st.button("Back to adjustments", use_container_width=True, key="workspace_back_idle"):
                st.session_state.workspace_step = "edit"
                st.rerun()
        else:
            base_df = get_balance_sheet(st.session_state.selected_date, st.session_state.selected_business_line)
            preview_df = st.session_state.preview_df
            base_summary = summarize(base_df)
            adjusted_summary = summarize(preview_df)

            metric_cols = st.columns(4)
            with metric_cols[0]:
                render_metric_card("Original 0D", fmt_amount(base_summary["balance_0d"]))
            with metric_cols[1]:
                render_metric_card("Adjusted 0D", fmt_amount(adjusted_summary["balance_0d"]))
            with metric_cols[2]:
                render_metric_card("0D Delta", fmt_amount(adjusted_summary["balance_0d"] - base_summary["balance_0d"]))
            with metric_cols[3]:
                render_metric_card("LCR Delta", fmt_percent(adjusted_summary["lcr"] - base_summary["lcr"]))

            left, right = st.columns(2, gap="large")
            with left:
                render_balance_sheet(base_df, "Original report")
            with right:
                render_balance_sheet(preview_df, "Adjusted report")

            actions = st.columns([0.22, 0.26, 0.18, 0.34])
            with actions[0]:
                if st.button("Back to adjustments", use_container_width=True, key="workspace_back"):
                    st.session_state.workspace_step = "edit"
                    st.rerun()
            with actions[1]:
                if st.button("Submit adjusted report", type="primary", use_container_width=True, key="workspace_submit"):
                    submit_adjusted_report()
                    st.rerun()
            with actions[2]:
                if st.button("Close", use_container_width=True, key="workspace_close_sim"):
                    close_workspace()
                    st.rerun()
            with actions[3]:
                st.caption("Submitting closes the workspace and refreshes the page into the adjusted report view.")


def main() -> None:
    st.set_page_config(page_title="Limon Adjustment Preview", layout="wide")
    ensure_state()

    st.title("Limon Adjustment Preview")
    st.caption("Standalone Streamlit prototype of the Angular adjustment flow.")

    with st.sidebar:
        st.subheader("Context")
        selected_date = st.selectbox("As-of date", list(VERSIONS_BY_DATE.keys()), index=list(VERSIONS_BY_DATE.keys()).index(st.session_state.selected_date))
        version_choices = VERSIONS_BY_DATE[selected_date]
        default_index = version_choices.index(st.session_state.selected_version) if st.session_state.selected_version in version_choices else 0
        selected_version = st.selectbox("Versioning timestamp", version_choices, index=default_index)
        selected_business_line = st.segmented_control("Business line", ["Fixed Income", "Equity"], selection_mode="single", default=st.session_state.selected_business_line)
        st.session_state.selected_date = selected_date
        st.session_state.selected_version = selected_version
        st.session_state.selected_business_line = selected_business_line or "Fixed Income"

        if st.button("Reset preview", use_container_width=True):
            reset_workspace()
            st.session_state.published = False
            st.session_state.current_view = "original"
            st.session_state.adjusted_df = None
            st.rerun()

    base_df = get_balance_sheet(st.session_state.selected_date, st.session_state.selected_business_line)
    active_df = st.session_state.adjusted_df if st.session_state.current_view == "adjusted" and st.session_state.adjusted_df is not None else base_df
    active_summary = summarize(active_df)

    header_left, header_right = st.columns([0.72, 0.28])
    with header_left:
        st.markdown(
            f"""
            **As-of date:** `{st.session_state.selected_date}`  
            **Versioning:** `{st.session_state.selected_version}`  
            **Business line:** `{st.session_state.selected_business_line}`
            """
        )
    with header_right:
        st.info("Adjusted report" if st.session_state.current_view == "adjusted" else "Original report")

    actions = st.columns([0.18, 0.18, 0.18, 0.46])
    with actions[0]:
        if st.button("Adjust", type="primary", use_container_width=True):
            open_workspace()
    with actions[1]:
        can_show_original = st.session_state.adjusted_df is not None and st.session_state.current_view == "adjusted"
        if st.button("Show original", use_container_width=True, disabled=not can_show_original):
            st.session_state.current_view = "original"
    with actions[2]:
        can_show_adjusted = st.session_state.adjusted_df is not None and st.session_state.current_view == "original"
        if st.button("Show adjusted", use_container_width=True, disabled=not can_show_adjusted):
            st.session_state.current_view = "adjusted"
    with actions[3]:
        st.caption("Click Adjust to open the modal workspace, simulate inside it, and close it automatically on submit.")

    metric_cols = st.columns(4)
    with metric_cols[0]:
        render_metric_card("0D Balance", fmt_amount(active_summary["balance_0d"]))
    with metric_cols[1]:
        render_metric_card("Assets", fmt_amount(active_summary["assets"]))
    with metric_cols[2]:
        render_metric_card("HQLA Buffer", fmt_amount(active_summary["hqla"]))
    with metric_cols[3]:
        render_metric_card("Weighted LCR", fmt_percent(active_summary["lcr"]))

    if st.session_state.published and st.session_state.adjusted_df is not None:
        base_summary = summarize(base_df)
        adjusted_summary = summarize(st.session_state.adjusted_df)
        delta_cols = st.columns(3)
        with delta_cols[0]:
            render_metric_card("0D Delta", fmt_amount(adjusted_summary["balance_0d"] - base_summary["balance_0d"]))
        with delta_cols[1]:
            render_metric_card("HQLA Delta", fmt_amount(adjusted_summary["hqla"] - base_summary["hqla"]))
        with delta_cols[2]:
            render_metric_card("LCR Delta", fmt_percent(adjusted_summary["lcr"] - base_summary["lcr"]))

    if st.session_state.current_view == "adjusted" and st.session_state.adjusted_df is not None:
        render_balance_sheet(st.session_state.adjusted_df, "Adjusted report")
    else:
        render_balance_sheet(base_df, "Original report")

    if st.session_state.workspace_open:
        adjustment_workspace()


if __name__ == "__main__":
    main()
