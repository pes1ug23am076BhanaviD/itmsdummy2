from datetime import datetime
from . import db

class Asset(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    serial_number = db.Column(db.String(100), unique=True, nullable=True) 
    purchase_date = db.Column(db.Date, nullable=False)
    warranty_end_date = db.Column(db.Date)
    assigned_user = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f'<Asset {self.name}>'
