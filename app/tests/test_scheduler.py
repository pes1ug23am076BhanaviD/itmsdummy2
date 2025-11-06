import unittest
from datetime import datetime, timedelta
from app import create_app, db
from app.models import Asset
# Import the specific function we are testing
from app.scheduler import get_expiring_warranties 

class SchedulerTestCase(unittest.TestCase):
    """
    Tests the business logic within the scheduler module.
    """

    def setUp(self):
        """Setup in-memory database and test context."""
        test_config = {
            'TESTING': True,
            'SQLALCHEMY_DATABASE_URI': 'sqlite:///:memory:',
            'SECRET_KEY': 'test_key'
        }
        self.app = create_app(test_config=test_config)
        self.app_context = self.app.app_context()
        self.app_context.push()
        db.create_all()

    def tearDown(self):
        """Clean up database and application context."""
        db.session.remove()
        db.drop_all()
        self.app_context.pop()

    def _create_asset(self, name, warranty_days_from_now):
        """Helper to create and COMMIT an asset with a specific warranty date."""
        warranty_date = datetime.utcnow().date() + timedelta(days=warranty_days_from_now)
        
        asset = Asset(
            name=name,
            serial_number=f"SN-{name}",
            purchase_date=datetime.utcnow().date() - timedelta(days=100),
            warranty_end_date=warranty_date
        )
        db.session.add(asset)
        db.session.commit()
        
        # We must return the instance retrieved from the database to fix object identity mismatch
        return db.session.get(Asset, asset.id)


    def test_1_expiring_assets_are_collected(self):
        """Tests that assets expiring within the 30-day window are found."""
        # Setup: Create assets (Asset1 is found, Asset3 is too far out)
        asset1 = self._create_asset("Laptop_A", 30)
        asset2 = self._create_asset("Monitor_B", 15)
        self._create_asset("Far_Future_Z", 35) # Should be ignored
        
        # Action: Run the scheduler logic (30-day threshold)
        expiring = get_expiring_warranties(self.app, days=30)
        
        # Assertion: Check that both assets were found
        self.assertEqual(len(expiring), 2)
        # Use simple name check instead of object comparison for safety, though the object identity issue is fixed
        asset_names = [a.name for a in expiring]
        self.assertIn("Laptop_A", asset_names)
        self.assertIn("Monitor_B", asset_names)


    def test_2_non_expiring_assets_are_ignored(self):
        """Tests that assets expiring outside the window are ignored."""
        # Asset 1: Expires far in the future (31 days - SHOULD BE IGNORED)
        self._create_asset("Server_C", 31) 
        
        # Asset 2: Expires exactly on the threshold (30 days - SHOULD BE FOUND)
        self._create_asset("Router_D", 30)
        
        # Action: Run the scheduler logic
        expiring = get_expiring_warranties(self.app, days=30)

        # Assertion: Only one asset should be found
        self.assertEqual(len(expiring), 1)
        self.assertEqual(expiring[0].name, "Router_D")


    def test_3_null_warranty_is_ignored(self):
        """Tests that assets with NULL warranty dates are ignored."""
        # Asset 1: No warranty date set
        asset = Asset(name="Null_Warranty", serial_number="SN-Null", purchase_date=datetime.utcnow().date())
        db.session.add(asset)
        db.session.commit()

        # Action: Run the scheduler logic
        expiring = get_expiring_warranties(self.app, days=30)
        
        # Assertion: Should find 0 assets
        self.assertEqual(len(expiring), 0)