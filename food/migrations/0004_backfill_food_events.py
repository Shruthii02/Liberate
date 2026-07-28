# Generated manually — backfill FoodEvent for existing FoodListing rows

from django.db import migrations


def forwards(apps, schema_editor):
    FoodListing = apps.get_model('food', 'FoodListing')
    FoodEvent = apps.get_model('food', 'FoodEvent')

    for listing in FoodListing.objects.filter(event__isnull=True).select_related('location', 'donor'):
        event = FoodEvent.objects.create(
            donor=listing.donor,
            location=listing.location,
            organization_event_name=listing.organization_event_name or f'Event #{listing.id}',
            expiry_hours=listing.expiry_hours or 1,
            expires_at=listing.expires_at,
            other_details=listing.other_details or '',
            status='AVAILABLE' if listing.status in ('AVAILABLE', 'PARTIALLY_CLAIMED') else (
                'CANCELLED' if listing.status == 'CANCELLED' else 'AVAILABLE'
            ),
            created_at=listing.created_at,
            updated_at=listing.updated_at,
        )
        listing.event = event
        listing.save(update_fields=['event'])


def backwards(apps, schema_editor):
    FoodListing = apps.get_model('food', 'FoodListing')
    FoodEvent = apps.get_model('food', 'FoodEvent')
    FoodListing.objects.update(event=None)
    FoodEvent.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('food', '0003_event_with_food_items'),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
