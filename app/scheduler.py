from datetime import datetime, timedelta
import logging
from sqlalchemy import select, func, and_
from apscheduler.schedulers.background import BackgroundScheduler
from flask_sqlalchemy import SQLAlchemy
from flask import Flask # Only used for type hinting

# Assume db and Asset are imported into this module somehow, 
# or passed via context. For Flask-SQLAlchemy, the standard is to 
# initialize the scheduler with the application context.

# Set up logging for the scheduler job
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

def get_expiring_warranties(app: Flask, days=30):
    """
    Queries the database for assets whose warranty is expiring within the next 'days'.
    
    :param app: The Flask application instance.
    :param days: The threshold in days for warranty expiry.
    :return: A list of expiring Asset objects.
    """
    # Import necessary objects within the function to ensure the app context is available
    from . import db
    from .models import Asset
    
    # Calculate the future date
    expiry_threshold = datetime.utcnow().date() + timedelta(days=days)
    
    app.logger.info(f"Scheduler checking for warranties expiring before {expiry_threshold}")
    
    with app.app_context():
        # Query for assets where:
        # 1. warranty_end_date is NOT NULL
        # 2. warranty_end_date is less than or equal to the threshold date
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

def warranty_reminder_job(app: Flask):
    """
    The scheduled job function that runs the check and generates notifications.
    """
    expiring_assets = get_expiring_warranties(app)
    
    if not expiring_assets:
        app.logger.info("Warranty check complete. No warranties expiring soon.")
        return

    app.logger.warning(f"--- ALERT: {len(expiring_assets)} ASSETS HAVE EXPIRING WARRANTIES ---")
    for asset in expiring_assets:
        # In a real application, you would send an email here.
        notification_message = (
            f"REMINDER: Asset '{asset.name}' (SN: {asset.serial_number}) "
            f"Warranty expires on {asset.warranty_end_date}. Action required."
        )
        app.logger.warning(notification_message)

def start_scheduler(app: Flask):
    """
    Initializes and starts the APScheduler process.
    """
    scheduler = BackgroundScheduler()
    
    # Add the job: Run the check_for_expiring_warranties function daily
    # Note: We pass 'app' as an argument so the job can operate within the Flask application context.
    scheduler.add_job(
        func=warranty_reminder_job, 
        trigger="interval", 
        days=1, 
        args=[app],
        id="warranty_check_daily",
        name="Daily Warranty Expiry Check"
    )
    
    # Start the scheduler
    scheduler.start()
    app.logger.info("Background Scheduler initialized and started.")