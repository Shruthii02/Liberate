from django.conf import settings
from django.db import models
from django.utils import timezone


class RewardTransaction(models.Model):
    REASON_CHOICES = (
        ('EVENT_CREATED', 'Event Created'),
        ('SUPPLY_COMPLETED', 'Supply Fully Completed'),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reward_transactions',
    )
    points = models.PositiveIntegerField()
    reason = models.CharField(max_length=40, choices=REASON_CHOICES)
    food_listing = models.ForeignKey(
        'food.FoodListing',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reward_transactions',
    )
    food_event = models.ForeignKey(
        'food.FoodEvent',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reward_transactions',
    )
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'reason', 'food_listing'],
                name='unique_reward_per_listing_reason',
                condition=models.Q(food_listing__isnull=False),
            ),
            models.UniqueConstraint(
                fields=['user', 'reason', 'food_event'],
                name='unique_reward_per_event_reason',
                condition=models.Q(food_event__isnull=False),
            ),
        ]

    def __str__(self):
        return f'{self.user.username} +{self.points} ({self.reason})'


class Certificate(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='excellence_certificate',
    )
    certificate_code = models.CharField(max_length=32, unique=True)
    title = models.CharField(max_length=120, default='Certificate of Excellence')
    points_at_issue = models.PositiveIntegerField()
    issued_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f'{self.certificate_code} — {self.user.username}'

    @property
    def can_export(self):
        return self.user.reward_points >= 100
