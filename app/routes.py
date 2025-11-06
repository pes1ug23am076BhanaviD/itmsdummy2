from flask import Blueprint, request, jsonify
from datetime import datetime

# Import the necessary components
from . import db
from .models import Asset

# --- 1. BLUEPRINT DEFINITION (MUST BE FIRST) ---
asset_bp = Blueprint('assets', __name__)

# --- Helper Function for Date Validation (Used by Create and Update) ---
def validate_asset_data(data, existing_purchase_date=None, purchase_date_required=True):
    """Handles date validation and checks business logic."""
    errors = {}
    
    # 1. Determine the effective Purchase Date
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


    # 2. Handle Warranty Date Validation
    warranty_end_date_obj = None
    if 'warranty_end_date' in data and data['warranty_end_date']:
        try:
            warranty_end_date_obj = datetime.strptime(data['warranty_end_date'], '%Y-%m-%d').date()
        except ValueError:
            errors['warranty_end_date'] = "Invalid date format. Use YYYY-MM-DD."
    
    # 3. Business Logic Check: Warranty cannot expire before effective purchase date
    if effective_purchase_date and warranty_end_date_obj and warranty_end_date_obj < effective_purchase_date:
        errors['warranty_check'] = "Warranty end date cannot be before the purchase date."
        
    return errors, purchase_date_obj, warranty_end_date_obj


# --- 2. CREATE (POST) - Story 2.1 ---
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


# --- 3. UPDATE (PUT) - Story 2.2 ---
@asset_bp.route('/assets/<int:asset_id>', methods=['PUT'])
def update_asset(asset_id):
    asset = Asset.query.get(asset_id)
    if asset is None:
        return jsonify({"message": f"Asset with ID {asset_id} not found."}), 404
        
    data = request.get_json()
    
    # Validation: Pass the asset's current purchase date for the comparison check
    errors, purchase_date_obj, warranty_expiry_obj = validate_asset_data(
        data, 
        existing_purchase_date=asset.purchase_date, 
        purchase_date_required=False
    )
    if errors:
        return jsonify({"message": "Validation failed during update.", "errors": errors}), 400

    # Apply updates for fields present in the payload
    if 'name' in data:
        asset.name = data['name']
    if 'serial_number' in data:
        asset.serial_number = data['serial_number']
    if 'assigned_user' in data:
        asset.assigned_user = data['assigned_user']
    
    # Update date fields only if valid objects were returned from validation
    if purchase_date_obj:
        asset.purchase_date = purchase_date_obj
    
    # Handle warranty expiry update (including setting it to NULL if provided as such)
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


# --- 4. DELETE (DELETE) - Story 2.2 ---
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


# --- 5. REMINDER READ (GET) - Story 2.3 ---
@asset_bp.route('/reminders', methods=['GET'])
def get_warranty_reminders():
    """
    Endpoint for admins to view the result of the warranty check.
    """
    # Import inside the function to avoid circular dependency on Flask app context
    from flask import current_app as app 
    from .scheduler import get_expiring_warranties 

    # We use app.app_context() inside get_expiring_warranties
    expiring_assets = get_expiring_warranties(app)

    if not expiring_assets:
        return jsonify({"message": "No warranties are currently expiring soon."}), 200

    # Serialize the list of assets
    reminder_list = []
    for asset in expiring_assets:
        reminder_list.append({
            "id": asset.id,
            "name": asset.name,
            "serial_number": asset.serial_number,
            "warranty_expiry": asset.warranty_end_date.strftime('%Y-%m-%d'),
            "status": "EXPIRING SOON"
        })
        
    return jsonify({
        "count": len(reminder_list),
        "reminders": reminder_list
    }), 200

# app/routes.py - New Employee View Endpoint (Add to END of file)

@asset_bp.route('/employee/assets/<string:user_name>', methods=['GET'])
def get_assigned_assets(user_name):
    """
    Endpoint for an employee to view all assets assigned to them.
    Filters assets by the provided user_name, performing a case-insensitive search.
    """
    from . import db
    from .models import Asset
    from sqlalchemy import func

    # We use func.lower() and .ilike() for case-insensitive matching in SQLAlchemy
    # We look for assets where 'assigned_user' matches the provided user_name.
    assigned_assets = db.session.execute(
        db.select(Asset).where(
            func.lower(Asset.assigned_user) == user_name.lower()
        )
    ).scalars().all()

    if not assigned_assets:
        return jsonify({"message": f"No assets assigned to user '{user_name}'."}), 404

    # Serialize the results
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
        
    return jsonify({
        "user": user_name,
        "assets": asset_list
    }), 200

# app/routes.py - New License CRUD Endpoints (Add to end)

# --- LICENSE HELPER FUNCTION ---
def validate_license_data(data):
    """Handles date validation and checks mandatory license fields."""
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

# --- 1. CREATE LICENSE (POST /licenses) ---
@asset_bp.route('/licenses', methods=['POST'])
def create_license():
    from .models import SoftwareLicense, Asset # Import models needed for this function
    
    data = request.get_json()
    errors, expiry_date = validate_license_data(data)

    if errors:
        return jsonify({"message": "Validation failed.", "errors": errors}), 400

    # Optional: Check if asset_id exists if provided
    asset = None
    if data.get('asset_id'):
        asset = Asset.query.get(data['asset_id'])
        if not asset:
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
        return jsonify({
            "message": "License successfully recorded.",
            "license_id": new_license.id,
            "software": new_license.software_name
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Could not save license: {e}"}), 500

# --- 2. READ LICENSE (GET /licenses/<id>) ---
@asset_bp.route('/licenses/<int:license_id>', methods=['GET'])
def get_license(license_id):
    from .models import SoftwareLicense # Import model needed
    
    license = SoftwareLicense.query.get(license_id)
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

# --- 3. UPDATE LICENSE (PUT /licenses/<id>) ---
@asset_bp.route('/licenses/<int:license_id>', methods=['PUT'])
def update_license(license_id):
    from .models import SoftwareLicense, Asset # Import models needed
    
    license = SoftwareLicense.query.get(license_id)
    if license is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404
        
    data = request.get_json()
    
    # Simple data validation (just date format check for new data)
    errors, expiry_date_obj = validate_license_data(data)
    
    # If the user sends a partial PUT request, we only validate the fields that are present
    if 'expiry_date' in data and expiry_date_obj is None: # Check if validation failed specifically on a present expiry_date
         return jsonify({"message": "Invalid date format for expiry_date."}), 400

    # Apply updates
    if 'software_name' in data:
        license.software_name = data['software_name']
    if 'license_key' in data:
        license.license_key = data['license_key']
    
    if expiry_date_obj:
        license.expiry_date = expiry_date_obj

    if 'asset_id' in data:
        asset_id = data['asset_id']
        if asset_id is not None:
            if not Asset.query.get(asset_id):
                return jsonify({"message": f"Asset ID {asset_id} not found."}), 404
        license.asset_id = asset_id # Allows setting to NULL

    try:
        db.session.commit()
        return jsonify({"message": f"License ID {license_id} updated successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Could not update license: {e}"}), 500

# --- 4. DELETE LICENSE (DELETE /licenses/<id>) ---
@asset_bp.route('/licenses/<int:license_id>', methods=['DELETE'])
def delete_license(license_id):
    from .models import SoftwareLicense # Import model needed
    
    license = SoftwareLicense.query.get(license_id)
    if license is None:
        return jsonify({"message": f"License ID {license_id} not found."}), 404

    try:
        db.session.delete(license)
        db.session.commit()
        return jsonify({"message": f"License ID {license_id} deleted successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Could not delete license due to a server error."}), 500
    
    # app/routes.py - New License Reminders Read Endpoint (Add to END of file)

@asset_bp.route('/licenses/reminders', methods=['GET'])
def get_license_reminders():
    """
    Endpoint for admins to view the result of the license expiry check.
    """
    # Import inside the function to avoid circular dependency
    from flask import current_app as app 
    from .scheduler import get_expiring_licenses 

    expiring_licenses = get_expiring_licenses(app)

    if not expiring_licenses:
        return jsonify({"message": "No software licenses are currently expiring soon."}), 200

    # Serialize the list of licenses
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
        
    return jsonify({
        "count": len(reminder_list),
        "reminders": reminder_list
    }), 200

# app/routes.py - New Unauthorized Software Compliance Endpoint (Add to END of file)

@asset_bp.route('/compliance/unauthorized', methods=['GET'])
def get_unauthorized_software_report():
    """
    Endpoint for admins/developers to view the unauthorized software report.
    """
    from flask import current_app as app 
    from .scheduler import get_unauthorized_software 

    unauthorized_licenses = get_unauthorized_software(app)

    if not unauthorized_licenses:
        return jsonify({"message": "Compliance check passed. No unauthorized software found."}), 200

    # Serialize the list of unauthorized licenses
    report_list = []
    for license in unauthorized_licenses:
        report_list.append({
            "id": license.id,
            "software_name": license.software_name,
            "license_key": license.license_key,
            "asset_id": license.asset_id,
            "status": "NON-COMPLIANT"
        })
        
    return jsonify({
        "count": len(report_list),
        "report": report_list
    }), 200