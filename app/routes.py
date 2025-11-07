# app/routes.py — CLEAN & FINAL (no conflicts)

from flask import Blueprint, request, jsonify
from datetime import datetime
from sqlalchemy import func, select

from . import db
from .models import Asset, SoftwareLicense
# If you have AssetMetric in models.py (Story 5.1), import it. If not, comment this out.
try:
    from .models import AssetMetric
except Exception:
    AssetMetric = None

# -----------------------------------------
# Blueprint
# -----------------------------------------
asset_bp = Blueprint("assets", __name__)

# -----------------------------------------
# Helpers
# -----------------------------------------
def validate_asset_data(data, existing_purchase_date=None, purchase_date_required=True):
    """Validate asset create/update payload and date logic."""
    errors = {}
    effective_purchase_date = existing_purchase_date
    purchase_date_obj = None

    if "purchase_date" in data:
        try:
            purchase_date_obj = datetime.strptime(data["purchase_date"], "%Y-%m-%d").date()
            effective_purchase_date = purchase_date_obj
        except ValueError:
            errors["purchase_date"] = "Invalid date format. Use YYYY-MM-DD."
    elif purchase_date_required and existing_purchase_date is None and "purchase_date" not in data:
        errors["purchase_date"] = "Missing mandatory field: purchase_date."

    warranty_end_date_obj = None
    if data.get("warranty_end_date"):
        try:
            warranty_end_date_obj = datetime.strptime(data["warranty_end_date"], "%Y-%m-%d").date()
        except ValueError:
            errors["warranty_end_date"] = "Invalid date format. Use YYYY-MM-DD."

    if effective_purchase_date and warranty_end_date_obj and warranty_end_date_obj < effective_purchase_date:
        errors["warranty_check"] = "Warranty end date cannot be before the purchase date."

    return errors, purchase_date_obj, warranty_end_date_obj


def _validate_license_data_create(data):
    errors = {}
    mandatory = ["software_name", "license_key", "expiry_date"]
    if not all(f in data for f in mandatory):
        errors["missing_fields"] = f"Missing mandatory fields: {', '.join(mandatory)}"

    expiry_date_obj = None
    if "expiry_date" in data:
        try:
            expiry_date_obj = datetime.strptime(data["expiry_date"], "%Y-%m-%d").date()
        except ValueError:
            errors["expiry_date"] = "Invalid date format for expiry_date. Use YYYY-MM-DD."

    return errors, expiry_date_obj


def _validate_license_data_update(data):
    errors = {}
    expiry_date_obj = None
    if "expiry_date" in data:
        try:
            expiry_date_obj = datetime.strptime(data["expiry_date"], "%Y-%m-%d").date()
        except ValueError:
            errors["expiry_date"] = "Invalid date format for expiry_date. Use YYYY-MM-DD."
    return errors, expiry_date_obj


def validate_metric_data(data):
    """Validate metric payload 0..100 floats."""
    errors = {}
    required = ["asset_id", "cpu_percent", "ram_percent", "disk_percent"]
    if not all(f in data for f in required):
        return {"missing_fields": f"Missing required fields: {', '.join(required)}"}, None

    try:
        validated = {
            "asset_id": int(data["asset_id"]),
            "cpu_percent": float(data["cpu_percent"]),
            "ram_percent": float(data["ram_percent"]),
            "disk_percent": float(data["disk_percent"]),
        }
    except ValueError:
        return {"data_type": "Metrics or Asset ID must be valid numbers."}, None

    for key in ["cpu_percent", "ram_percent", "disk_percent"]:
        val = validated[key]
        if not (0.0 <= val <= 100.0):
            errors[key] = f"{key} must be between 0.0 and 100.0."

    if errors:
        return errors, None
    return None, validated


# -----------------------------------------
# ASSET CRUD (Stories 2.1, 2.2)
# -----------------------------------------
@asset_bp.route("/assets", methods=["POST"])
def create_asset():
    data = request.get_json() or {}
    errors, purchase_date, warranty_expiry = validate_asset_data(data, purchase_date_required=True)
    if errors:
        return jsonify({"message": "Validation failed.", "errors": errors}), 400

    serial_number = data.get("serial_number")
    if serial_number and Asset.query.filter_by(serial_number=serial_number).first():
        return jsonify({"message": f"Asset with serial number {serial_number} already exists."}), 409

    new_asset = Asset(
        name=data.get("name"),
        serial_number=serial_number,
        purchase_date=purchase_date,
        warranty_end_date=warranty_expiry,
        assigned_user=data.get("assigned_user"),
    )

    try:
        db.session.add(new_asset)
        db.session.commit()
        return jsonify({"message": "Asset successfully created.", "asset_id": new_asset.id}), 201
    except Exception:
        db.session.rollback()
        return jsonify({"message": "Could not save asset due to a server error."}), 500


@asset_bp.route("/assets/<int:asset_id>", methods=["PUT"])
def update_asset(asset_id):
    asset = db.session.get(Asset, asset_id)
    if asset is None:
        return jsonify({"message": f"Asset with ID {asset_id} not found."}), 404

    data = request.get_json() or {}
    errors, purchase_date_obj, warranty_expiry_obj = validate_asset_data(
        data, existing_purchase_date=asset.purchase_date, purchase_date_required=False
    )
    if errors:
        return jsonify({"message": "Validation failed during update.", "errors": errors}), 400

    if "name" in data:
        asset.name = data["name"]
    if "serial_number" in data:
        asset.serial_number = data["serial_number"]
    if "assigned_user" in data:
        asset.assigned_user = data["assigned_user"]
    if purchase_date_obj:
        asset.purchase_date = purchase_date_obj
    if warranty_expiry_obj is not None or "warranty_end_date" in data:
        asset.warranty_end_date = warranty_expiry_obj

    try:
        db.session.commit()
        return jsonify({"message": f"Asset ID {asset_id} updated successfully."}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"message": "Could not update asset due to a server error."}), 500


@asset_bp.route("/assets/<int:asset_id>", methods=["DELETE"])
def delete_asset(asset_id):
    asset = db.session.get(Asset, asset_id)
    if asset is None:
        return jsonify({"message": f"Asset with ID {asset_id} not found."}), 404

    try:
        db.session.delete(asset)
        db.session.commit()
        return jsonify({"message": f"Asset ID {asset_id} deleted successfully."}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"message": "Could not delete asset due to a server error."}), 500


# -----------------------------------------
# EMPLOYEE VIEW
# -----------------------------------------
@asset_bp.route("/employee/assets/<string:user_name>", methods=["GET"])
def get_assigned_assets(user_name):
    assigned = db.session.execute(
        select(Asset).where(func.lower(Asset.assigned_user) == user_name.lower())
    ).scalars().all()

    if not assigned:
        return jsonify({"message": f"No assets assigned to user '{user_name}'."}), 404

    asset_list = [
        {
            "id": a.id,
            "name": a.name,
            "serial_number": a.serial_number,
            "purchase_date": a.purchase_date.strftime("%Y-%m-%d") if a.purchase_date else None,
            "assigned_user": a.assigned_user,
            "status": "In Use",
        }
        for a in assigned
    ]
    return jsonify({"user": user_name, "assets": asset_list}), 200


# -----------------------------------------
# LICENSE CRUD (Story 4.1)
# -----------------------------------------
@asset_bp.route("/licenses", methods=["POST"])
def create_license():
    data = request.get_json() or {}
    errors, expiry_date = _validate_license_data_create(data)
    if errors:
        return jsonify({"message": "Validation failed.", "errors": errors}), 400

    asset_id = data.get("asset_id")
    if asset_id is not None and not db.session.get(Asset, asset_id):
        return jsonify({"message": f"Asset ID {asset_id} not found."}), 404

    new_license = SoftwareLicense(
        software_name=data["software_name"],
        license_key=data["license_key"],
        expiry_date=expiry_date,
        purchase_date=datetime.strptime(data["purchase_date"], "%Y-%m-%d").date()
        if data.get("purchase_date")
        else None,
        asset_id=asset_id,
    )
    try:
        db.session.add(new_license)
        db.session.commit()
        return jsonify({"message": "License successfully recorded.", "license_id": new_license.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Could not save license: {e}"}), 500


@asset_bp.route("/licenses/<int:license_id>", methods=["GET"])
def get_license(license_id):
    lic = db.session.get(SoftwareLicense, license_id)
    if lic is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404

    return jsonify(
        {
            "id": lic.id,
            "software_name": lic.software_name,
            "license_key": lic.license_key,
            "expiry_date": lic.expiry_date.strftime("%Y-%m-%d") if lic.expiry_date else None,
            "purchase_date": lic.purchase_date.strftime("%Y-%m-%d") if lic.purchase_date else None,
            "asset_id": lic.asset_id,
        }
    ), 200


@asset_bp.route("/licenses/<int:license_id>", methods=["PUT"])
def update_license(license_id):
    lic = db.session.get(SoftwareLicense, license_id)
    if lic is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404

    data = request.get_json() or {}
    errors, expiry_date_obj = _validate_license_data_update(data)
    if errors:
        return jsonify({"message": "Invalid date format for expiry_date."}), 400

    if "software_name" in data:
        lic.software_name = data["software_name"]
    if "license_key" in data:
        lic.license_key = data["license_key"]
    if expiry_date_obj:
        lic.expiry_date = expiry_date_obj

    if "asset_id" in data:
        asset_id = data["asset_id"]
        if asset_id is not None and not db.session.get(Asset, asset_id):
            return jsonify({"message": f"Asset ID {asset_id} not found."}), 404
        lic.asset_id = asset_id

    try:
        db.session.commit()
        return jsonify({"message": f"License ID {license_id} updated successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Could not update license: {e}"}), 500


@asset_bp.route("/licenses/<int:license_id>", methods=["DELETE"])
def delete_license(license_id):
    lic = db.session.get(SoftwareLicense, license_id)
    if lic is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404
    try:
        db.session.delete(lic)
        db.session.commit()
        return jsonify({"message": f"License ID {license_id} deleted successfully."}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"message": "Could not delete license due to a server error."}), 500


# -----------------------------------------
# REMINDERS (Story 2.3) — uses your scheduler helpers
# -----------------------------------------
@asset_bp.route("/reminders", methods=["GET"])
def get_warranty_reminders():
    # Lazy import to avoid circulars
    from .scheduler import get_expiring_warranties

    expiring_assets = get_expiring_warranties()
    if not expiring_assets:
        return jsonify({"message": "No warranties are currently expiring soon."}), 200

    reminder_list = [
        {
            "id": a.id,
            "name": a.name,
            "serial_number": a.serial_number,
            "warranty_expiry": a.warranty_end_date.strftime("%Y-%m-%d") if a.warranty_end_date else None,
            "status": "EXPIRING SOON",
        }
        for a in expiring_assets
    ]
    return jsonify({"count": len(reminder_list), "reminders": reminder_list}), 200


@asset_bp.route("/licenses/reminders", methods=["GET"])
def get_license_reminders():
    from .scheduler import get_expiring_licenses

    expiring_licenses = get_expiring_licenses()
    if not expiring_licenses:
        return jsonify({"message": "No software licenses are currently expiring soon."}), 200

    reminder_list = [
        {
            "id": l.id,
            "software_name": l.software_name,
            "license_key": l.license_key,
            "expiry_date": l.expiry_date.strftime("%Y-%m-%d") if l.expiry_date else None,
            "asset_id": l.asset_id,
            "status": "EXPIRING SOON",
        }
        for l in expiring_licenses
    ]
    return jsonify({"count": len(reminder_list), "reminders": reminder_list}), 200


@asset_bp.route("/compliance/unauthorized", methods=["GET"])
def get_unauthorized_software_report():
    """Returns list of non-compliant/unauthorized software (from scheduler helper)."""
    from .scheduler import get_unauthorized_software

    unauthorized_licenses = get_unauthorized_software()
    if not unauthorized_licenses:
        return jsonify({"message": "Compliance check passed. No unauthorized software found."}), 200

    report_list = [
        {
            "id": l.id,
            "software_name": l.software_name,
            "license_key": l.license_key,
            "asset_id": l.asset_id,
            "status": "NON-COMPLIANT",
        }
        for l in unauthorized_licenses
    ]
    return jsonify({"count": len(report_list), "report": report_list}), 200


# -----------------------------------------
# METRICS (Story 5.1) — only if AssetMetric is available
# -----------------------------------------
@asset_bp.route("/metrics", methods=["POST"])
def submit_metrics():
    if AssetMetric is None:
        return jsonify({"message": "Metrics model not available."}), 501

    data = request.get_json() or {}
    errors, validated = validate_metric_data(data)
    if errors:
        return jsonify({"message": "Validation failed.", "errors": errors}), 400

    if not db.session.get(Asset, validated["asset_id"]):
        return jsonify({"message": f"Asset ID {validated['asset_id']} not found. Cannot record metrics."}), 404

    new_metric = AssetMetric(
        asset_id=validated["asset_id"],
        cpu_percent=validated["cpu_percent"],
        ram_percent=validated["ram_percent"],
        disk_percent=validated["disk_percent"],
    )
    try:
        db.session.add(new_metric)
        db.session.commit()
        return jsonify({"message": "Metrics recorded successfully.", "asset_id": new_metric.asset_id}), 201
    except Exception:
        db.session.rollback()
        return jsonify({"message": "Could not save metrics due to a server error."}), 500


@asset_bp.route("/assets/<int:asset_id>/metrics", methods=["GET"])
def get_asset_metrics(asset_id):
    if AssetMetric is None:
        return jsonify({"message": "Metrics model not available."}), 501

    if not db.session.get(Asset, asset_id):
        return jsonify({"message": f"Asset ID {asset_id} not found."}), 404

    metrics = db.session.execute(
        select(AssetMetric).filter_by(asset_id=asset_id).order_by(AssetMetric.timestamp.desc())
    ).scalars().all()

    if not metrics:
        return jsonify({"message": f"No metric history found for Asset ID {asset_id}."}), 404

    metric_list = [
        {
            "timestamp": m.timestamp.isoformat() if getattr(m, "timestamp", None) else None,
            "cpu_percent": m.cpu_percent,
            "ram_percent": m.ram_percent,
            "disk_percent": m.disk_percent,
        }
        for m in metrics
    ]
    return jsonify({"asset_id": asset_id, "history": metric_list}), 200


# -----------------------------------------
# BACKUP — Story 6.1 (logs) + Story 6.2 (health)
# -----------------------------------------
@asset_bp.route("/api/backup/logs", methods=["GET"])
def get_backup_logs():
    """List .log files in ./backup_logs with size and last_modified."""
    import os

    logs_dir = os.path.join(os.getcwd(), "backup_logs")
    if not os.path.exists(logs_dir):
        return jsonify({"message": "No backup logs found"}), 404

    logs = []
    for filename in os.listdir(logs_dir):
        if filename.endswith(".log"):
            filepath = os.path.join(logs_dir, filename)
            logs.append(
                {
                    "filename": filename,
                    "size": os.path.getsize(filepath),
                    "last_modified": os.path.getmtime(filepath),
                }
            )
    return jsonify({"logs": logs}), 200


@asset_bp.route("/api/backup/health", methods=["GET"])
def get_backup_health():
    """
    Returns consolidated backup health (OK | MISSED | FAILED) from Story 6.2.
    This will work once app/utils/backup_monitor.py exists.
    """
    try:
        from app.utils.backup_monitor import evaluate_backup_health
    except Exception:
        # If not implemented yet, return a neutral payload to avoid 500s while developing.
        return jsonify({"status": "UNKNOWN", "reason": "Health monitor not yet implemented"}), 200

    result = evaluate_backup_health(window_hours=24)
    return jsonify(result), 200
