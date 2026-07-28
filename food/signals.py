from accounts.models import User
from notifications.models import Notification


def notify_receivers_for_event(event):
    if event.status != 'AVAILABLE':
        return

    item_count = event.food_items.count()
    if item_count == 0:
        return

    receivers = User.objects.filter(role='RECEIVER', is_active=True)
    message = (
        f'{event.organization_event_name} — {item_count} food item(s) '
        f'at {event.location.address}'
    )
    first_item = event.food_items.first()
    notifications = [
        Notification(
            user=receiver,
            food_listing=first_item,
            title='New food event available',
            message=message,
            notification_type='NEW_LISTING',
        )
        for receiver in receivers
    ]
    Notification.objects.bulk_create(notifications)
