from datetime import datetime
from . import db

# --- 1. ASSET MODEL (Stories 2.1, 2.2, 2.3, 2.4) ---
class Asset(db.Model):
    """
    Database model for an IT Infrastructure Asset.
    """
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    serial_number = db.Column(db.String(100), unique=True, nullable=True) 
    purchase_date = db.Column(db.Date, nullable=False)
    warranty_end_date = db.Column(db.Date)
    assigned_user = db.Column(db.String(100)) # Used for employee view (Story 2.4)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationship defined via backref in SoftwareLicense below
    
    def __repr__(self):
        return f'<Asset {self.name} - SN: {self.serial_number}>'

# --- 2. SOFTWARE LICENSE MODEL (Story 4.1) ---
class SoftwareLicense(db.Model):
    """
    Database model for tracking software licenses and their expiry.
    """
    id = db.Column(db.Integer, primary_key=True)
    software_name = db.Column(db.String(100), nullable=False)
    license_key = db.Column(db.String(255), unique=True, nullable=False)
    expiry_date = db.Column(db.Date, nullable=False)
    purchase_date = db.Column(db.Date)
    
    # Optional foreign key linking this license to an Asset (e.g., the PC it's installed on)
    asset_id = db.Column(db.Integer, db.ForeignKey('asset.id'), nullable=True) 
    
    # Define relationship back to Asset
    asset = db.relationship('Asset', backref=db.backref('licenses', lazy=True))

    def __repr__(self):
        return f'<License {self.software_name} expires {self.expiry_date}>'