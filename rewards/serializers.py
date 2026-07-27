from rest_framework import serializers

from .models import Certificate, RewardTransaction
from .services import build_donor_reward_summary, get_badge_for_points


class RewardTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RewardTransaction
        fields = ('id', 'points', 'reason', 'note', 'food_listing', 'created_at')


class CertificateSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    can_export = serializers.SerializerMethodField()
    badge = serializers.SerializerMethodField()

    class Meta:
        model = Certificate
        fields = (
            'certificate_code',
            'title',
            'points_at_issue',
            'issued_at',
            'username',
            'can_export',
            'badge',
        )

    def get_can_export(self, obj):
        return obj.user.reward_points >= 100

    def get_badge(self, obj):
        return get_badge_for_points(obj.user.reward_points)


class DonorRewardSummarySerializer(serializers.Serializer):
    reward_points = serializers.IntegerField()
    badge = serializers.CharField(allow_null=True)
    badge_label = serializers.CharField()
    next_badge = serializers.CharField(allow_null=True)
    points_to_next_badge = serializers.IntegerField()
    certificate_unlocked = serializers.BooleanField()
    certificate_exportable = serializers.BooleanField()
    is_platinum = serializers.BooleanField()
    certificate = serializers.DictField(allow_null=True)
    thresholds = serializers.DictField()


class LeaderboardEntrySerializer(serializers.Serializer):
    rank = serializers.IntegerField()
    user_id = serializers.IntegerField()
    username = serializers.CharField()
    monthly_points = serializers.IntegerField()
    total_points = serializers.IntegerField()
    badge = serializers.CharField(allow_null=True)
