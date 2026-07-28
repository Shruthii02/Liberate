import secrets
from datetime import datetime

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from accounts.models import User

from .models import Certificate, RewardTransaction

POINTS_EVENT_CREATED = 1
POINTS_SUPPLY_COMPLETED = 5

BADGE_THRESHOLDS = (
    (151, 'PLATINUM'),
    (150, 'GOLD'),
    (100, 'SILVER'),
    (50, 'BRONZE'),
)

CERTIFICATE_UNLOCK_POINTS = 50
CERTIFICATE_EXPORT_POINTS = 100
PLATINUM_POINTS = 151


def get_badge_for_points(points):
    for threshold, badge in BADGE_THRESHOLDS:
        if points >= threshold:
            return badge
    return None


def get_next_badge_info(points):
    milestones = [
        (50, 'BRONZE'),
        (100, 'SILVER'),
        (150, 'GOLD'),
        (151, 'PLATINUM'),
    ]
    for threshold, badge in milestones:
        if points < threshold:
            return {'next_badge': badge, 'points_needed': threshold - points, 'threshold': threshold}
    return {'next_badge': None, 'points_needed': 0, 'threshold': None}


def _generate_certificate_code(user_id):
    token = secrets.token_hex(4).upper()
    year = timezone.now().year
    return f'LIB-{year}-{user_id:04d}-{token}'


@transaction.atomic
def award_points(user, points, reason, food_listing=None, food_event=None, note=''):
    """Award points once per (user, reason, listing/event). Returns transaction or None if already awarded."""
    if user.role != 'DONOR':
        return None

    if food_listing is not None:
        if RewardTransaction.objects.filter(
            user=user, reason=reason, food_listing=food_listing
        ).exists():
            return None

    if food_event is not None:
        if RewardTransaction.objects.filter(
            user=user, reason=reason, food_event=food_event
        ).exists():
            return None

    tx = RewardTransaction.objects.create(
        user=user,
        points=points,
        reason=reason,
        food_listing=food_listing,
        food_event=food_event,
        note=note,
    )
    user.reward_points = User.objects.select_for_update().get(pk=user.pk).reward_points + points
    user.save(update_fields=['reward_points'])

    if user.reward_points >= CERTIFICATE_UNLOCK_POINTS:
        ensure_certificate(user)

    return tx


def award_event_created(user, food_event):
    return award_points(
        user,
        POINTS_EVENT_CREATED,
        'EVENT_CREATED',
        food_event=food_event,
        note=f'Created event: {food_event.organization_event_name}',
    )


def award_supply_completed(user, food_listing):
    return award_points(
        user,
        POINTS_SUPPLY_COMPLETED,
        'SUPPLY_COMPLETED',
        food_listing=food_listing,
        note=f'Fully completed supply: {food_listing.food_name}',
    )


def ensure_certificate(user):
    if user.reward_points < CERTIFICATE_UNLOCK_POINTS:
        return None
    cert, created = Certificate.objects.get_or_create(
        user=user,
        defaults={
            'certificate_code': _generate_certificate_code(user.id),
            'points_at_issue': user.reward_points,
        },
    )
    return cert


def get_monthly_leaderboard(limit=10, year=None, month=None):
    now = timezone.now()
    year = year or now.year
    month = month or now.month

    start = timezone.make_aware(datetime(year, month, 1))
    if month == 12:
        end = timezone.make_aware(datetime(year + 1, 1, 1))
    else:
        end = timezone.make_aware(datetime(year, month + 1, 1))

    rows = (
        RewardTransaction.objects.filter(
            created_at__gte=start,
            created_at__lt=end,
            user__role='DONOR',
        )
        .values('user_id', 'user__username')
        .annotate(monthly_points=Sum('points'))
        .order_by('-monthly_points')[:limit]
    )

    results = []
    for rank, row in enumerate(rows, start=1):
        user = User.objects.filter(pk=row['user_id']).first()
        total_points = user.reward_points if user else 0
        results.append(
            {
                'rank': rank,
                'user_id': row['user_id'],
                'username': row['user__username'],
                'monthly_points': row['monthly_points'] or 0,
                'total_points': total_points,
                'badge': get_badge_for_points(total_points),
            }
        )
    return {
        'year': year,
        'month': month,
        'month_label': start.strftime('%B %Y'),
        'leaders': results,
    }


def build_donor_reward_summary(user):
    badge = get_badge_for_points(user.reward_points)
    next_info = get_next_badge_info(user.reward_points)
    try:
        cert = user.excellence_certificate
    except Certificate.DoesNotExist:
        cert = None

    return {
        'reward_points': user.reward_points,
        'badge': badge,
        'badge_label': badge.title() if badge else 'No badge yet',
        'next_badge': next_info['next_badge'],
        'points_to_next_badge': next_info['points_needed'],
        'certificate_unlocked': user.reward_points >= CERTIFICATE_UNLOCK_POINTS,
        'certificate_exportable': user.reward_points >= CERTIFICATE_EXPORT_POINTS and cert is not None,
        'is_platinum': user.reward_points >= PLATINUM_POINTS,
        'certificate': (
            {
                'code': cert.certificate_code,
                'title': cert.title,
                'issued_at': cert.issued_at,
                'points_at_issue': cert.points_at_issue,
            }
            if cert
            else None
        ),
        'thresholds': {
            'bronze': 50,
            'silver': 100,
            'gold': 150,
            'platinum': 151,
            'certificate_unlock': CERTIFICATE_UNLOCK_POINTS,
            'certificate_export': CERTIFICATE_EXPORT_POINTS,
        },
    }
