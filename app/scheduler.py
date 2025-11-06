from datetime import datetime, timedelta
import logging
from sqlalchemy import select, func, and_
from apscheduler.schedulers.background import BackgroundScheduler
from flask import Flask # Only used for type hinting

# Set up logging for the scheduler job
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

def get_expiring_warranties(app: Flask, days=30):
    """
    Queries the database for assets whose warranty is expiring within the next 'days'.
    
    :param app: The Flask application instance.
    :param days: The threshold in days for warranty expiry.
    :return: A list of expiring Asset objects.
    """
    from . import db
    from .models import Asset
    
    expiry_threshold = datetime.utcnow().date() + timedelta(days=days)
    app.logger.info(f"Scheduler checking for asset warranties expiring before {expiry_threshold}")
    
    with app.app_context():
        assets = db.session.execute(
            select(Asset)
            .where(
                and_(
                    Asset.warranty_end_date != None,
                    Asset.warranty_end_date <= expiry_threshold
                )
            )
        ).scalars().all()
        
        return assets

def get_expiring_licenses(app: Flask, days=30):
    """
    Queries the database for licenses expiring within the next 'days' (Story 4.2).
    
    :param app: The Flask application instance.
    :param days: The threshold in days for license expiry.
    :return: A list of expiring SoftwareLicense objects.
    """
    from . import db
    from .models import SoftwareLicense
    
    expiry_threshold = datetime.utcnow().date() + timedelta(days=days)
    app.logger.info(f"Scheduler checking for software licenses expiring before {expiry_threshold}")
    
    with app.app_context():
        licenses = db.session.execute(
            select(SoftwareLicense)
            .where(
                and_(
                    SoftwareLicense.expiry_date != None,
                    SoftwareLicense.expiry_date <= expiry_threshold
                )
            )
        ).scalars().all()
        
        return licenses

def warranty_reminder_job(app: Flask):
    """
    The scheduled job function that runs the checks and generates notifications.
    """
    # Check 1: Asset Warranties (Story 2.3)
    expiring_assets = get_expiring_warranties(app)
    
    if expiring_assets:
        app.logger.warning(f"--- ASSET ALERT: {len(expiring_assets)} ASSETS HAVE EXPIRING WARRANTIES ---")
        for asset in expiring_assets:
            notification_message = (
                f"REMINDER: Asset '{asset.name}' (SN: {asset.serial_number}) "
                f"Warranty expires on {asset.warranty_end_date}. Action required."
            )
            app.logger.warning(notification_message)
    else:
        app.logger.info("Asset Warranty check complete. No warranties expiring soon.")
        
    # Check 2: Software Licenses (Story 4.2)
    expiring_licenses = get_expiring_licenses(app)

    if expiring_licenses:
        app.logger.critical(f"--- LICENSE ALERT: {len(expiring_licenses)} SOFTWARE LICENSES ARE EXPIRING ---")
        for license in expiring_licenses:
            notification_message = (
                f"LICENSE RENEWAL DUE: Software '{license.software_name}' (Key: {license.license_key}) "
                f"Expires on {license.expiry_date}. Asset ID: {license.asset_id}."
            )
            app.logger.critical(notification_message)
    else:
        app.logger.info("Software License check complete. No licenses expiring soon.")


def start_scheduler(app: Flask):
    """
    Initializes and starts the APScheduler process.
    """
    scheduler = BackgroundScheduler()
    
    # Add the job: Run the combined warranty_reminder_job daily
    scheduler.add_job(
        func=warranty_reminder_job, 
        trigger="interval", 
        days=1, 
        args=[app],
        id="combined_expiry_check_daily",
        name="Combined Expiry Check"
    )
    
    # Start the scheduler
    scheduler.start()
    app.logger.info("Background Scheduler initialized and started.")