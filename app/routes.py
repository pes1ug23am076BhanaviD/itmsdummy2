# app/routes.py
from flask import Blueprint, request, jsonify
from datetime import datetime
import os

from . import db
from .models import Asset

# --- Blueprint Definition ---
asset_bp = Blueprint('assets', __name__)

# =========================================================
#                ASSET MANAGEMENT ROUTES
# =========================================================

def validate_asset_data(data, existing_purchase_date=None, purchase_date_required=True):
    """Handles date validation and checks business logic."""
    errors = {}
    effective_purchase_date = existing_purchase_date
    purchase_date_obj = None

    if 'purchase_date' in data:
        try:
            purchase_date_obj = datetime.strptime(data['purchase_date'], '%Y-%m-%d').date()
            effective_purchase_date = purchase_date_obj
        except ValueError:
            errors['purchase_date'] = "Invalid date format. Use YYYY-MM-DD."
    elif purchase_date_required and existing_purchase_date is None:
        errors['purchase_date'] = "Missing mandatory field: purchase_date."

    warranty_end_date_obj = None
    if 'warranty_end_date' in data and data['warranty_end_date']:
        try:
            warranty_end_date_obj = datetime.strptime(data['warranty_end_date'], '%Y-%m-%d').date()
        except ValueError:
            errors['warranty_end_date'] = "Invalid date format. Use YYYY-MM-DD."

    if effective_purchase_date and warranty_end_date_obj and warranty_end_date_obj < effective_purchase_date:
        errors['warranty_check'] = "Warranty end date cannot be before the purchase date."

    return errors, purchase_date_obj, warranty_end_date_obj


@asset_bp.route('/assets', methods=['POST'])
def create_asset():
    data = request.get_json()
    errors, purchase_date, warranty_expiry = validate_asset_data(data, purchase_date_required=True)
    if errors:
        return jsonify({"message": "Validation failed.", "errors": errors}), 400

    serial_number = data.get('serial_number')
    if serial_number and Asset.query.filter_by(serial_number=serial_number).first():
        return jsonify({"message": f"Asset with serial number {serial_number} already exists."}), 409

    new_asset = Asset(
        name=data.get('name'),
        serial_number=serial_number,
        purchase_date=purchase_date,
        warranty_end_date=warranty_expiry,
        assigned_user=data.get('assigned_user')
    )

    try:
        db.session.add(new_asset)
        db.session.commit()
        return jsonify({
            "message": "Asset successfully created.",
            "asset_id": new_asset.id,
            "asset_name": new_asset.name,
        }), 201
    except Exception as e:
        db.session.rollback()
        print(f"Database error during asset creation: {e}")
        return jsonify({"message": "Could not save asset due to a server error."}), 500


@asset_bp.route('/assets/<int:asset_id>', methods=['PUT'])
def update_asset(asset_id):
    asset = Asset.query.get(asset_id)
    if asset is None:
        return jsonify({"message": f"Asset with ID {asset_id} not found."}), 404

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

    try:
        db.session.commit()
        return jsonify({
            "message": f"Asset ID {asset_id} updated successfully.",
            "asset_name": asset.name,
        }), 200
    except Exception as e:
        db.session.rollback()
        print(f"Database error during asset update: {e}")
        return jsonify({"message": "Could not update asset due to a server error."}), 500


@asset_bp.route('/assets/<int:asset_id>', methods=['DELETE'])
def delete_asset(asset_id):
    asset = Asset.query.get(asset_id)
    if asset is None:
        return jsonify({"message": f"Asset with ID {asset_id} not found."}), 404

    try:
        db.session.delete(asset)
        db.session.commit()
        return jsonify({"message": f"Asset ID {asset_id} deleted successfully."}), 200
    except Exception as e:
        db.session.rollback()
        print(f"Database error during asset deletion: {e}")
        return jsonify({"message": "Could not delete asset due to a server error."}), 500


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

@asset_bp.route('/employee/assets/<string:user_name>', methods=['GET'])
def get_assigned_assets(user_name):
    from sqlalchemy import func
    assigned_assets = db.session.execute(
        db.select(Asset).where(func.lower(Asset.assigned_user) == user_name.lower())
    ).scalars().all()

    if not assigned_assets:
        return jsonify({"message": f"No assets assigned to user '{user_name}'."}), 404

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
    """
    Returns metadata for all backup job log files located in /backup_logs.
    """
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
