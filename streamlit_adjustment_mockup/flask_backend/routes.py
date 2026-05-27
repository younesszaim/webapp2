from __future__ import annotations

from dataclasses import asdict

from flask import Blueprint, jsonify, request

from backend.service import AdjustmentService


def create_blueprint(service: AdjustmentService) -> Blueprint:
    blueprint = Blueprint("streamlit_adjustment_mockup_api", __name__)

    @blueprint.get("/health")
    def health():
        return jsonify({"status": "ok"})

    @blueprint.get("/context")
    def context():
        payload = service.get_context()
        return jsonify(
            {
                "available_dates": payload.available_dates,
                "versions_by_date": payload.versions_by_date,
                "business_lines": payload.business_lines,
            }
        )

    @blueprint.get("/report")
    def report():
        as_of_date = request.args.get("as_of_date", "")
        version_name = request.args.get("version_name", "")
        business_line = request.args.get("business_line", "")
        rows = service.get_base_report(as_of_date, version_name, business_line)
        return jsonify(
            {
                "rows": rows.to_dict(orient="records"),
                "summary": service.summarize(rows),
            }
        )

    @blueprint.get("/trades/search")
    def trade_search():
        as_of_date = request.args.get("as_of_date", "")
        version_name = request.args.get("version_name", "")
        business_line = request.args.get("business_line", "")
        query = request.args.get("query", "")
        trades = service.search_trades(as_of_date, version_name, business_line, query)
        return jsonify({"items": [asdict(item) for item in trades]})

    @blueprint.post("/preview")
    def preview():
        payload = request.get_json(silent=True) or {}
        result = service.preview(
            payload.get("as_of_date", ""),
            payload.get("version_name", ""),
            payload.get("business_line", ""),
            payload.get("basket", []),
        )
        return jsonify(
            {
                "original_rows": result.original_rows.to_dict(orient="records"),
                "adjusted_rows": result.adjusted_rows.to_dict(orient="records"),
                "original_summary": service.summarize(result.original_rows),
                "adjusted_summary": service.summarize(result.adjusted_rows),
            }
        )

    @blueprint.post("/submit")
    def submit():
        payload = request.get_json(silent=True) or {}
        as_of_date = payload.get("as_of_date", "")
        version_name = payload.get("version_name", "")
        business_line = payload.get("business_line", "")
        basket = payload.get("basket", [])
        preview_result = service.preview(as_of_date, version_name, business_line, basket)
        submission = service.submit(as_of_date, version_name, business_line, basket)
        return jsonify(
            {
                **submission,
                "adjusted_rows": preview_result.adjusted_rows.to_dict(orient="records"),
                "adjusted_summary": service.summarize(preview_result.adjusted_rows),
            }
        )

    return blueprint
