from flask import Blueprint, request, jsonify
from datetime import datetime

from . import db
from .models import Asset

asset_bp = Blueprint('assets', __name__)

def validate_asset_data(data, purchase_date_required=True):
    errors = {}
    if purchase_date_required and 'purchase_date' not in data:
        errors['purchase_date'] = "Missing mandatory field: purchase_date."
        
    purchase_date_obj = None
    if 'purchase_date' in data:
        try:
            purchase_date_obj = datetime.strptime(data['purchase_date'], '%Y-%m-%d').date()
        except ValueError:
            errors['purchase_date'] = "Invalid date format. Use YYYY-MM-DD."

    warranty_end_date_obj = None
    if 'warranty_end_date' in data and data['warranty_end_date']:
        try:
            warranty_end_date_obj = datetime.strptime(data['warranty_end_date'], '%Y-%m-%d').date()
        except ValueError:
            errors['warranty_end_date'] = "Invalid date format. Use YYYY-MM-DD."

    if purchase_date_obj and warranty_end_date_obj and warranty_end_date_obj < purchase_date_obj:
        errors['warranty_check'] = "Warranty end date cannot be before the purchase date."
        
    return errors, purchase_date_obj, warranty_end_date_obj

@asset_bp.route('/assets', methods=['POST'])
def create_asset():
    data = request.get_json()
    errors, purchase_date, warranty_expiry = validate_asset_data(data)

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
        return jsonify({"message": "Asset successfully created.", "asset_id": new_asset.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Could not save asset due to a server error."}), 500
