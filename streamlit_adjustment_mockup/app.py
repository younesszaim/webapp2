from __future__ import annotations

import pandas as pd
import streamlit as st

from api_client import ApiConfig, StreamlitAdjustmentApiClient
from backend import load_config


CONFIG = load_config()
API = StreamlitAdjustmentApiClient(
    ApiConfig(base_url=CONFIG.api_base_url, timeout_seconds=CONFIG.api_timeout_seconds)
)


def fmt_amount(value: float) -> str:
    return f"{value:,.0f}".replace(",", " ")


def fmt_percent(value: float) -> str:
    return f"{value:,.1f}%"


def ensure_state() -> None:
    defaults = {
        "workspace_open": False,
        "step": "edit",
        "basket": [],
        "preview_rows": None,
        "view": "original",
        "last_submission": None,
        "selected_date": CONFIG.defaults.as_of_date,
        "selected_version": CONFIG.defaults.version_name,
        "selected_business_line": CONFIG.defaults.business_line,
    }
    for key, value in defaults.items():
        st.session_state.setdefault(key, value)


def reset_workspace() -> None:
    st.session_state.workspace_open = False
    st.session_state.step = "edit"
    st.session_state.basket = []
    st.session_state.preview_rows = None
    st.session_state.view = "original"
    st.session_state.last_submission = None


def base_df() -> pd.DataFrame:
    return API.get_base_report(
        st.session_state.selected_date,
        st.session_state.selected_version,
        st.session_state.selected_business_line,
    )


def add_trade_from_selection(trade_id: str, query: str) -> None:
    trades = API.search_trades(
        st.session_state.selected_date,
        st.session_state.selected_version,
        st.session_state.selected_business_line,
        query,
    )
    selected = next(item for item in trades if item["trade_id"] == trade_id)
    st.session_state.basket.append(
        {
            "trade_id": selected["trade_id"],
            "source": "Booked trade",
            "side": selected["side"],
            "desk": selected["desk"],
            "instrument_type": selected["instrument_type"],
            "hqla_level": selected["hqla_level"],
            "amount_delta": selected["amount"],
            "lcr_override": selected["lcr"],
            "comment": f'Adjustment created from {selected["trade_id"]}.',
        }
    )


def add_manual_trade(
    side: str,
    desk: str,
    instrument_type: str,
    hqla_level: str,
    amount_delta: float,
    lcr_override: float,
    comment: str,
) -> None:
    st.session_state.basket.append(
        {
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
    )


def run_preview() -> None:
    preview_result = API.preview(
        st.session_state.selected_date,
        st.session_state.selected_version,
        st.session_state.selected_business_line,
        st.session_state.basket,
    )
    st.session_state.preview_rows = pd.DataFrame(preview_result["adjusted_rows"])
    st.session_state.step = "simulation"


def submit_preview() -> None:
    response = API.submit(
        st.session_state.selected_date,
        st.session_state.selected_version,
        st.session_state.selected_business_line,
        st.session_state.basket,
    )
    st.session_state.preview_rows = pd.DataFrame(response["adjusted_rows"])
    st.session_state.last_submission = response
    st.session_state.view = "adjusted"
    st.session_state.workspace_open = False
    st.session_state.step = "edit"


def balance_table(df: pd.DataFrame, title: str) -> None:
    st.markdown(f"#### {title}")
    st.dataframe(
        df,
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
def adjustment_dialog() -> None:
    st.write("Backend-driven adjustment workspace. Switch the backend mode in `config.toml` to move from mock to Vertica.")

    if st.session_state.step == "edit":
        st.markdown("### 1. Edit adjustments")
        cols = st.columns([0.56, 0.44], gap="large")

        with cols[0]:
            st.markdown("##### Adjust a booked trade")
            trade_query = st.text_input("Search a trade", placeholder="trade id, desk, instrument...", key="mockup_trade_query")
            trades = API.search_trades(
                st.session_state.selected_date,
                st.session_state.selected_version,
                st.session_state.selected_business_line,
                trade_query,
            )
            if trades:
                trade_frame = pd.DataFrame(
                    [
                        {
                            "trade_id": item["trade_id"],
                            "desk": item["desk"],
                            "instrument_type": item["instrument_type"],
                            "side": item["side"],
                            "hqla_level": item["hqla_level"],
                            "amount": item["amount"],
                            "lcr": item["lcr"],
                        }
                        for item in trades
                    ]
                )
                st.dataframe(
                    trade_frame,
                    use_container_width=True,
                    hide_index=True,
                    column_config={
                        "amount": st.column_config.NumberColumn("Amount", format="%.0f"),
                        "lcr": st.column_config.NumberColumn("LCR", format="%.1f"),
                    },
                )
                trade_id = st.selectbox("Select a trade", [item["trade_id"] for item in trades], key="mockup_trade_id")
                if st.button("Add booked trade", type="primary", use_container_width=True):
                    add_trade_from_selection(trade_id, trade_query)
                    st.rerun()
            else:
                st.info("No trade found for the current search.")

        with cols[1]:
            st.markdown("##### Add a fictional trade")
            side = st.selectbox("Side", ["Actif", "Passif"], key="mock_side")
            desk = st.text_input("Desk", value="Treasury Buffer", key="mock_desk")
            instrument = st.text_input("Instrument type", value="Manual Liquidity Buffer", key="mock_instr")
            hqla = st.selectbox("HQLA level", ["Level 1 HQLA", "Level 2A HQLA", "Non-HQLA", "0-30D"], key="mock_hqla")
            amount = st.number_input("Amount delta", value=5_000_000.0, step=500_000.0, format="%.0f", key="mock_amt")
            lcr = st.number_input("LCR override", value=125.0, step=1.0, format="%.1f", key="mock_lcr")
            comment = st.text_area("Comment", value="Manual trade entered from mockup.", key="mock_comment")
            if st.button("Add manual trade", use_container_width=True):
                add_manual_trade(side, desk, instrument, hqla, amount, lcr, comment)
                st.rerun()

        st.markdown("##### Adjustment basket")
        if st.session_state.basket:
            edited = st.data_editor(
                pd.DataFrame(st.session_state.basket),
                use_container_width=True,
                hide_index=True,
                key="mockup_basket_editor",
            )
            st.session_state.basket = edited.to_dict("records")
            action_cols = st.columns([0.26, 0.18, 0.18, 0.38])
            with action_cols[0]:
                if st.button("Next: Preview simulation", type="primary", use_container_width=True):
                    run_preview()
                    st.rerun()
            with action_cols[1]:
                if st.button("Reset", use_container_width=True):
                    st.session_state.basket = []
                    st.session_state.preview_rows = None
                    st.rerun()
            with action_cols[2]:
                if st.button("Close", use_container_width=True):
                    st.session_state.workspace_open = False
                    st.rerun()
            with action_cols[3]:
                st.caption("This mockup now delegates the preview logic to the backend service.")
        else:
            st.info("No adjustment in the basket yet.")

    else:
        st.markdown("### 2. Simulation result")
        original = base_df()
        preview = st.session_state.preview_rows if st.session_state.preview_rows is not None else original
        orig_summary = {
            "balance_0d": float(original["balance_0d"].sum()),
            "assets": float(original["assets"].sum()),
            "hqla": float(original["hqla"].sum()),
            "lcr": (float(original["hqla"].sum()) / float(original["outflows"].sum()) * 100) if float(original["outflows"].sum()) else 0.0,
        }
        prev_summary = {
            "balance_0d": float(preview["balance_0d"].sum()),
            "assets": float(preview["assets"].sum()),
            "hqla": float(preview["hqla"].sum()),
            "lcr": (float(preview["hqla"].sum()) / float(preview["outflows"].sum()) * 100) if float(preview["outflows"].sum()) else 0.0,
        }

        metric_cols = st.columns(4)
        with metric_cols[0]:
            st.metric("Original 0D", fmt_amount(orig_summary["balance_0d"]))
        with metric_cols[1]:
            st.metric("Adjusted 0D", fmt_amount(prev_summary["balance_0d"]))
        with metric_cols[2]:
            st.metric("0D Delta", fmt_amount(prev_summary["balance_0d"] - orig_summary["balance_0d"]))
        with metric_cols[3]:
            st.metric("LCR Delta", fmt_percent(prev_summary["lcr"] - orig_summary["lcr"]))

        left, right = st.columns(2, gap="large")
        with left:
            balance_table(original, "Original report")
        with right:
            balance_table(preview, "Adjusted report")

        action_cols = st.columns([0.22, 0.25, 0.16, 0.37])
        with action_cols[0]:
            if st.button("Back to adjustments", use_container_width=True):
                st.session_state.step = "edit"
                st.rerun()
        with action_cols[1]:
            if st.button("Submit adjusted report", type="primary", use_container_width=True):
                submit_preview()
                st.rerun()
        with action_cols[2]:
            if st.button("Close", use_container_width=True):
                st.session_state.workspace_open = False
                st.rerun()
        with action_cols[3]:
            st.caption("Only the backend mode changes later. The front-end flow can stay the same.")


def main() -> None:
    st.set_page_config(page_title="Limon Streamlit Mockup", layout="wide")
    ensure_state()
    context = API.get_context()

    available_dates = context["available_dates"]
    versions_by_date = context["versions_by_date"]
    business_lines = context["business_lines"]

    if st.session_state.selected_date not in available_dates:
        st.session_state.selected_date = available_dates[0]
    if st.session_state.selected_version not in versions_by_date.get(st.session_state.selected_date, []):
        st.session_state.selected_version = versions_by_date[st.session_state.selected_date][0]
    if st.session_state.selected_business_line not in business_lines:
        st.session_state.selected_business_line = business_lines[0]

    st.title("Limon Streamlit Mockup")
    st.caption(f"Flask API: `{CONFIG.api_base_url}`. Server data mode: `{CONFIG.mode}`.")

    with st.sidebar:
        st.subheader("Context")
        new_date = st.selectbox("As-of date", available_dates, index=available_dates.index(st.session_state.selected_date))
        if new_date != st.session_state.selected_date:
            st.session_state.selected_date = new_date
            st.session_state.selected_version = versions_by_date[new_date][0]
            reset_workspace()
            st.rerun()

        versions = versions_by_date[st.session_state.selected_date]
        new_version = st.selectbox("Version", versions, index=versions.index(st.session_state.selected_version))
        if new_version != st.session_state.selected_version:
            st.session_state.selected_version = new_version
            reset_workspace()
            st.rerun()

        new_business_line = st.selectbox("Business line", business_lines, index=business_lines.index(st.session_state.selected_business_line))
        if new_business_line != st.session_state.selected_business_line:
            st.session_state.selected_business_line = new_business_line
            reset_workspace()
            st.rerun()

    top = st.columns([0.18, 0.16, 0.16, 0.16, 0.34])
    with top[0]:
        if st.button("Adjust", type="primary", use_container_width=True):
            st.session_state.workspace_open = True
    with top[1]:
        if st.button("Original", use_container_width=True):
            st.session_state.view = "original"
    with top[2]:
        if st.button("Adjusted", use_container_width=True, disabled=st.session_state.preview_rows is None):
            st.session_state.view = "adjusted"
    with top[3]:
        if st.button("Reset mockup", use_container_width=True):
            reset_workspace()
            st.rerun()
    with top[4]:
        st.caption("The app now reads from a Flask API instead of direct in-process data services.")

    if st.session_state.last_submission:
        st.success(
            f"Adjusted report submitted: {st.session_state.last_submission['submission_id']} "
            f"at {st.session_state.last_submission['submitted_at']}"
        )

    current_base = base_df()
    active_df = current_base if st.session_state.view == "original" or st.session_state.preview_rows is None else st.session_state.preview_rows
    active_summary = {
        "balance_0d": float(active_df["balance_0d"].sum()),
        "assets": float(active_df["assets"].sum()),
        "hqla": float(active_df["hqla"].sum()),
        "lcr": (float(active_df["hqla"].sum()) / float(active_df["outflows"].sum()) * 100) if float(active_df["outflows"].sum()) else 0.0,
    }

    metric_cols = st.columns(4)
    with metric_cols[0]:
        st.metric("0D Balance", fmt_amount(active_summary["balance_0d"]))
    with metric_cols[1]:
        st.metric("Assets", fmt_amount(active_summary["assets"]))
    with metric_cols[2]:
        st.metric("HQLA Buffer", fmt_amount(active_summary["hqla"]))
    with metric_cols[3]:
        st.metric("Weighted LCR", fmt_percent(active_summary["lcr"]))

    title = "Original report" if st.session_state.view == "original" or st.session_state.preview_rows is None else "Adjusted report"
    balance_table(active_df, title)

    if st.session_state.workspace_open:
        adjustment_dialog()


if __name__ == "__main__":
    main()
