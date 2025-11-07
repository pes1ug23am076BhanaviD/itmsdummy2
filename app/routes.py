 feature/6.1-monitor-backup-logs
# app/routes.py
from flask import Blueprint, request, jsonify
from datetime import datetime
import os

# app/routes.py - COMPLETE AND FINAL CONTENT (RESOLVED CONFLICTS)

from flask import Blueprint, request, jsonify
from datetime import datetime
from sqlalchemy import func, and_, select 
from flask import current_app as app 

# Import the necessary components and ALL models
 main
from . import db
from .models import Asset, SoftwareLicense, AssetMetric, AlertThreshold, AlertHistory 

feature/6.1-monitor-backup-logs
# --- Blueprint Definition ---
asset_bp = Blueprint('assets', __name__)

# =========================================================
#                ASSET MANAGEMENT ROUTES
# =========================================================

# --- 1. BLUEPRINT DEFINITION ---
asset_bp = Blueprint('assets', __name__)

# --- HELPERS (Validation) ---
 main

def validate_asset_data(data, existing_purchase_date=None, purchase_date_required=True):
    """Handles date validation and checks business logic for Assets."""
    errors = {}
    effective_purchase_date = existing_purchase_date
    purchase_date_obj = None

    if 'purchase_date' in data:
        try:
            purchase_date_obj = datetime.strptime(data['purchase_date'], '%Y-%m-%d').date()
            effective_purchase_date = purchase_date_obj
        except ValueError:
            errors['purchase_date'] = "Invalid date format. Use YYYY-MM-DD."
    elif purchase_date_required and existing_purchase_date is None and 'purchase_date' not in data:
        errors['purchase_date'] = "Missing mandatory field: purchase_date."

    warranty_end_date_obj = None
    if 'warranty_end_date' in data and data['warranty_end_date']:
        try:
            warranty_end_date_obj = datetime.strptime(data['warranty_end_date'], '%Y-%m-%d').date()
        except ValueError:
            errors['warranty_end_date'] = "Invalid date format. Use YYYY-MM-DD."
 feature/6.1-monitor-backup-logs


    
main
    if effective_purchase_date and warranty_end_date_obj and warranty_end_date_obj < effective_purchase_date:
        errors['warranty_check'] = "Warranty end date cannot be before the purchase date."

    return errors, purchase_date_obj, warranty_end_date_obj

def validate_metric_data(data):
    """Validates metric data structure and checks value ranges (0.0 to 100.0)."""
    errors = {}
    required_fields = ['asset_id', 'cpu_percent', 'ram_percent', 'disk_percent']
    
    if not all(field in data for field in required_fields):
        return {"missing_fields": f"Missing required fields: {', '.join(required_fields)}"}, None

    try:
        validated_data = {
            'asset_id': int(data['asset_id']),
            'cpu_percent': float(data['cpu_percent']),
            'ram_percent': float(data['ram_percent']),
            'disk_percent': float(data['disk_percent'])
        }
    except ValueError:
        return {"data_type": "Metrics or Asset ID must be valid numbers."}, None

    for key in ['cpu_percent', 'ram_percent', 'disk_percent']:
        value = validated_data[key]
        if not (0.0 <= value <= 100.0):
            errors[key] = f"{key} must be between 0.0 and 100.0."

 feature/6.1-monitor-backup-logs

    if errors:
        return errors, None

    return None, validated_data

# ----------------------------------------------------------------------
# --- ASSET CRUD (Stories 2.1, 2.2, 2.4) -------------------------------
# ----------------------------------------------------------------------

# --- C: CREATE ASSET ---
 main
@asset_bp.route('/assets', methods=['POST'])
def create_asset():
    data = request.get_json()
    errors, purchase_date, warranty_expiry = validate_asset_data(data, purchase_date_required=True)
    if errors: return jsonify({"message": "Validation failed.", "errors": errors}), 400
    serial_number = data.get('serial_number')
    if serial_number and Asset.query.filter_by(serial_number=serial_number).first():
feature/6.1-monitor-backup-logs
        return jsonify({"message": f"Asset with serial number {serial_number} already exists."}), 409

    new_asset = Asset(
        name=data.get('name'),
        serial_number=serial_number,
        purchase_date=purchase_date,
        warranty_end_date=warranty_expiry,
        assigned_user=data.get('assigned_user')

         return jsonify({"message": f"Asset with serial number {serial_number} already exists."}), 409
    new_asset = Asset(
        name=data.get('name'), serial_number=serial_number, purchase_date=purchase_date,
        warranty_end_date=warranty_expiry, assigned_user=data.get('assigned_user')
 main
    )
    try:
        db.session.add(new_asset)
        db.session.commit()
        return jsonify({"message": "Asset successfully created.", "asset_id": new_asset.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Could not save asset due to a server error."}), 500

 feature/6.1-monitor-backup-logs


# --- U: UPDATE ASSET ---
 main
@asset_bp.route('/assets/<int:asset_id>', methods=['PUT'])
def update_asset(asset_id):
    asset = db.session.get(Asset, asset_id) 
    if asset is None:
        return jsonify({"message": f"Asset with ID {asset_id} not found."}), 404
 feature/6.1-monitor-backup-logs

    data = request.get_json()
    errors, purchase_date_obj, warranty_expiry_obj = validate_asset_data(
        data, existing_purchase_date=asset.purchase_date, purchase_date_required=False
    )
    if errors:
        return jsonify({"message": "Validation failed during update.", "errors": errors}), 400

    if 'name' in data:
        asset.name = data['name']
    if 'serial_number' in data:
        asset.serial_number = data['serial_number']
    if 'assigned_user' in data:
        asset.assigned_user = data['assigned_user']
    if purchase_date_obj:
        asset.purchase_date = purchase_date_obj
    if warranty_expiry_obj is not None or 'warranty_end_date' in data:
        asset.warranty_end_date = warranty_expiry_obj


    data = request.get_json()
    errors, purchase_date_obj, warranty_expiry_obj = validate_asset_data(data, existing_purchase_date=asset.purchase_date, purchase_date_required=False)
    if errors: return jsonify({"message": "Validation failed during update.", "errors": errors}), 400
    if 'name' in data: asset.name = data['name']
    if 'serial_number' in data: asset.serial_number = data['serial_number']
    if 'assigned_user' in data: asset.assigned_user = data['assigned_user']
    if purchase_date_obj: asset.purchase_date = purchase_date_obj
    if warranty_expiry_obj is not None or 'warranty_end_date' in data: asset.warranty_end_date = warranty_expiry_obj
 main
    try:
        db.session.commit()
        return jsonify({"message": f"Asset ID {asset_id} updated successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Could not update asset due to a server error."}), 500

feature/6.1-monitor-backup-logs


# --- D: DELETE ASSET ---
 main
@asset_bp.route('/assets/<int:asset_id>', methods=['DELETE'])
def delete_asset(asset_id):
    asset = db.session.get(Asset, asset_id) 
    if asset is None:
        return jsonify({"message": f"Asset with ID {asset_id} not found."}), 404
    try:
        db.session.delete(asset)
        db.session.commit()
        return jsonify({"message": f"Asset ID {asset_id} deleted successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Could not delete asset due to a server error."}), 500

feature/6.1-monitor-backup-logs

# =========================================================
#                  WARRANTY & REMINDERS
# =========================================================

@asset_bp.route('/reminders', methods=['GET'])
def get_warranty_reminders():
    from flask import current_app as app
    from .scheduler import get_expiring_warranties
    expiring_assets = get_expiring_warranties(app)
    if not expiring_assets:
        return jsonify({"message": "No warranties are currently expiring soon."}), 200

    reminders = [{
        "id": a.id,
        "name": a.name,
        "serial_number": a.serial_number,
        "warranty_expiry": a.warranty_end_date.strftime('%Y-%m-%d'),
        "status": "EXPIRING SOON"
    } for a in expiring_assets]

    return jsonify({"count": len(reminders), "reminders": reminders}), 200


# =========================================================
#                  EMPLOYEE ASSET VIEW
# =========================================================


# --- EMPLOYEE VIEW ---
main
@asset_bp.route('/employee/assets/<string:user_name>', methods=['GET'])
def get_assigned_assets(user_name):
    from sqlalchemy import func
    assigned_assets = db.session.execute(
        db.select(Asset).where(func.lower(Asset.assigned_user) == user_name.lower())
    ).scalars().all()
    if not assigned_assets:
        return jsonify({"message": f"No assets assigned to user '{user_name}'."}), 404
feature/6.1-monitor-backup-logs

    asset_list = [{
        "id": a.id,
        "name": a.name,
        "serial_number": a.serial_number,
        "purchase_date": a.purchase_date.strftime('%Y-%m-%d'),
        "assigned_user": a.assigned_user,
        "status": "In Use"
    } for a in assigned_assets]

    return jsonify({"user": user_name, "assets": asset_list}), 200


# =========================================================
#                BACKUP JOB LOG MONITORING
# =========================================================

@asset_bp.route('/api/backup/logs', methods=['GET'])
def get_backup_logs():

    asset_list = []
    for asset in assigned_assets:
        asset_list.append({
            "id": asset.id,
            "name": asset.name,
            "serial_number": asset.serial_number,
            "purchase_date": asset.purchase_date.strftime('%Y-%m-%d'),
            "assigned_user": asset.assigned_user,
            "status": "In Use"
        })
    return jsonify({"user": user_name, "assets": asset_list}), 200

# ----------------------------------------------------------------------
# --- LICENSE CRUD (Story 4.1) -----------------------------------------
# ----------------------------------------------------------------------

# --- CREATE LICENSE ---
@asset_bp.route('/licenses', methods=['POST'])
def create_license():
    def validate_license_data(data):
        errors = {}
        mandatory_fields = ['software_name', 'license_key', 'expiry_date']
        if not all(field in data for field in mandatory_fields):
            errors['missing_fields'] = f"Missing mandatory fields: {', '.join(mandatory_fields)}"
            
        expiry_date_obj = None
        if 'expiry_date' in data:
            try:
                expiry_date_obj = datetime.strptime(data['expiry_date'], '%Y-%m-%d').date()
            except ValueError:
                errors['expiry_date'] = "Invalid date format for expiry_date. Use YYYY-MM-DD."

        return errors, expiry_date_obj
    
    data = request.get_json()
    errors, expiry_date = validate_license_data(data)

    if errors: return jsonify({"message": "Validation failed.", "errors": errors}), 400

    # Check if asset_id exists if provided
    asset = None
    if data.get('asset_id') and not db.session.get(Asset, data['asset_id']):
        return jsonify({"message": f"Asset ID {data['asset_id']} not found."}), 404

    new_license = SoftwareLicense(
        software_name=data['software_name'],
        license_key=data['license_key'],
        expiry_date=expiry_date,
        purchase_date=datetime.strptime(data['purchase_date'], '%Y-%m-%d').date() if data.get('purchase_date') else None,
        asset_id=data.get('asset_id')
    )

    try:
        db.session.add(new_license)
        db.session.commit()
        return jsonify({"message": "License successfully recorded.", "license_id": new_license.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Could not save license: {e}"}), 500

# --- READ LICENSE ---
@asset_bp.route('/licenses/<int:license_id>', methods=['GET'])
def get_license(license_id):
    license = db.session.get(SoftwareLicense, license_id)
    if license is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404
        
    return jsonify({
        "id": license.id,
        "software_name": license.software_name,
        "license_key": license.license_key,
        "expiry_date": license.expiry_date.strftime('%Y-%m-%d'),
        "purchase_date": license.purchase_date.strftime('%Y-%m-%d') if license.purchase_date else None,
        "asset_id": license.asset_id
    }), 200

# --- UPDATE LICENSE ---
@asset_bp.route('/licenses/<int:license_id>', methods=['PUT'])
def update_license(license_id):
    license = db.session.get(SoftwareLicense, license_id)
    if license is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404
        
    data = request.get_json()
    
    def validate_license_data_update(data):
        errors = {}
        expiry_date_obj = None
        if 'expiry_date' in data:
            try:
                expiry_date_obj = datetime.strptime(data['expiry_date'], '%Y-%m-%d').date()
            except ValueError:
                errors['expiry_date'] = "Invalid date format for expiry_date. Use YYYY-MM-DD."
        return errors, expiry_date_obj
        
    errors, expiry_date_obj = validate_license_data_update(data)
    if errors: return jsonify({"message": "Invalid date format for expiry_date."}), 400

    if 'software_name' in data: license.software_name = data['software_name']
    if 'license_key' in data: license.license_key = data['license_key']
    if expiry_date_obj: license.expiry_date = expiry_date_obj

    if 'asset_id' in data:
        asset_id = data['asset_id']
        if asset_id is not None and not db.session.get(Asset, asset_id):
            return jsonify({"message": f"Asset ID {asset_id} not found."}), 404
        license.asset_id = asset_id

    try:
        db.session.commit()
        return jsonify({"message": f"License ID {license_id} updated successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Could not update license: {e}"}), 500

# --- DELETE LICENSE ---
@asset_bp.route('/licenses/<int:license_id>', methods=['DELETE'])
def delete_license(license_id):
    license = db.session.get(SoftwareLicense, license_id)
    if license is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404

    try:
        db.session.delete(license)
        db.session.commit()
        return jsonify({"message": f"License ID {license_id} deleted successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Could not delete license due to a server error."}), 500


# ----------------------------------------------------------------------
# --- SCHEDULER & COMPLIANCE (Stories 2.3, 4.2, 4.3) -------------------
# ----------------------------------------------------------------------

# --- REMINDER READ ---
@asset_bp.route('/reminders', methods=['GET'])
def get_warranty_reminders():
    from flask import current_app as app 
    from .scheduler import get_expiring_warranties 

    expiring_assets = get_expiring_warranties(app)

    if not expiring_assets:
        return jsonify({"message": "No warranties are currently expiring soon."}), 200

    reminder_list = []
    for asset in expiring_assets:
        reminder_list.append({
            "id": asset.id,
            "name": asset.name,
            "serial_number": asset.serial_number,
            "warranty_expiry": asset.warranty_end_date.strftime('%Y-%m-%d'),
            "status": "EXPIRING SOON"
        })
        
    return jsonify({"count": len(reminder_list), "reminders": reminder_list}), 200

# --- LICENSE REMINDER READ ---
@asset_bp.route('/licenses/reminders', methods=['GET'])
def get_license_reminders():
    from flask import current_app as app 
    from .scheduler import get_expiring_licenses 

    expiring_licenses = get_expiring_licenses(app)

    if not expiring_licenses:
        return jsonify({"message": "No software licenses are currently expiring soon."}), 200

    reminder_list = []
    for license in expiring_licenses:
        reminder_list.append({
            "id": license.id,
            "software_name": license.software_name,
            "license_key": license.license_key,
            "expiry_date": license.expiry_date.strftime('%Y-%m-%d'),
            "asset_id": license.asset_id,
            "status": "EXPIRING SOON"
        })
        
 feature/story-5.1-display-metrics
    return jsonify({"count": len(reminder_list), "reminders": reminder_list}), 200

# --- COMPLIANCE CHECK READ ---
@asset_bp.route('/compliance/unauthorized', methods=['GET'])
def get_unauthorized_software_report():

    return jsonify({
        "count": len(reminder_list),
        "reminders": reminder_list
    }), 200

# app/routes.py - New Unauthorized Software Compliance Endpoint (Add to END of file)

@asset_bp.route('/compliance/unauthorized', methods=['GET'])
def get_unauthorized_software_report():
 main
    """
    Returns metadata for all backup job log files located in /backup_logs.
    """
feature/6.1-monitor-backup-logs
    logs_dir = os.path.join(os.getcwd(), 'backup_logs')
    logs = []

    if not os.path.exists(logs_dir):
        return jsonify({"message": "No backup logs found"}), 404

    for filename in os.listdir(logs_dir):
        if filename.endswith(".log"):
            filepath = os.path.join(logs_dir, filename)
            logs.append({
                "filename": filename,
                "size": os.path.getsize(filepath),
                "last_modified": os.path.getmtime(filepath)
            })

    return jsonify({"logs": logs}), 200

 main
    from flask import current_app as app 
    from .scheduler import get_unauthorized_software 

    unauthorized_licenses = get_unauthorized_software(app)

    if not unauthorized_licenses:
        return jsonify({"message": "Compliance check passed. No unauthorized software found."}), 200

feature/story-5.1-display-metrics

    # Serialize the list of unauthorized licenses
 main
    report_list = []
    for license in unauthorized_licenses:
        report_list.append({
            "id": license.id,
            "software_name": license.software_name,
            "license_key": license.license_key,
            "asset_id": license.asset_id,
            "status": "NON-COMPLIANT"
        })
        
 feature/story-5.1-display-metrics
    return jsonify({"count": len(report_list), "report": report_list}), 200

# ----------------------------------------------------------------------
# --- METRICS CRUD (Story 5.1) -----------------------------------------
# ----------------------------------------------------------------------

# --- 1. POST METRIC DATA (POST /metrics) ---
@asset_bp.route('/metrics', methods=['POST'])
def submit_metrics():
    data = request.get_json()
    errors, validated_data = validate_metric_data(data)

    if errors: return jsonify({"message": "Validation failed.", "errors": errors}), 400

    if not db.session.get(Asset, validated_data['asset_id']):
        return jsonify({"message": f"Asset ID {validated_data['asset_id']} not found. Cannot record metrics."}), 404

    new_metric = AssetMetric(
        asset_id=validated_data['asset_id'],
        cpu_percent=validated_data['cpu_percent'],
        ram_percent=validated_data['ram_percent'],
        disk_percent=validated_data['disk_percent'],
    )

    try:
        db.session.add(new_metric)
        db.session.commit()
        return jsonify({"message": "Metrics recorded successfully.", "asset_id": new_metric.asset_id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Could not save metrics due to a server error."}), 500


# --- 2. GET METRIC HISTORY (GET /assets/<id>/metrics) ---
@asset_bp.route('/assets/<int:asset_id>/metrics', methods=['GET'])
def get_asset_metrics(asset_id):
    
    if not db.session.get(Asset, asset_id):
        return jsonify({"message": f"Asset ID {asset_id} not found."}), 404

    # FIX: Use session.execute(select(...)) for robust SQLAlchemy 2.0 ordering
    metrics = db.session.execute(
        select(AssetMetric)
        .filter_by(asset_id=asset_id)
        .order_by(AssetMetric.timestamp.desc())
    ).scalars().all()

    if not metrics:
        return jsonify({"message": f"No metric history found for Asset ID {asset_id}."}), 404

    metric_list = []
    for m in metrics:
        metric_list.append({
            "timestamp": m.timestamp.isoformat(),
            "cpu_percent": m.cpu_percent,
            "ram_percent": m.ram_percent,
            "disk_percent": m.disk_percent
        })

    return jsonify({"asset_id": asset_id, "history": metric_list}), 200

# ----------------------------------------------------------------------
# --- END OF FILE ------------------------------------------------------
# ----------------------------------------------------------------------

    return jsonify({
        "count": len(report_list),
        "report": report_list
    }), 200
 main
main
