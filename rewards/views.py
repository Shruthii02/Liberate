from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Certificate, RewardTransaction
from .serializers import (
    CertificateSerializer,
    DonorRewardSummarySerializer,
    RewardTransactionSerializer,
)
from .services import (
    CERTIFICATE_EXPORT_POINTS,
    PLATINUM_POINTS,
    build_donor_reward_summary,
    ensure_certificate,
    get_badge_for_points,
    get_monthly_leaderboard,
)


class MyRewardsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role != 'DONOR':
            return Response(
                {
                    'role': user.role,
                    'message': 'Rewards apply to donors. You can still view the monthly Top Food Saver ranking.',
                }
            )

        ensure_certificate(user) if user.reward_points >= 50 else None
        summary = build_donor_reward_summary(user)
        recent = RewardTransaction.objects.filter(user=user)[:10]
        summary['recent_transactions'] = RewardTransactionSerializer(recent, many=True).data
        return Response(DonorRewardSummarySerializer(summary).data | {
            'recent_transactions': summary['recent_transactions'],
        })


class MonthlyLeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        year = request.query_params.get('year')
        month = request.query_params.get('month')
        try:
            year = int(year) if year else None
            month = int(month) if month else None
        except ValueError:
            return Response({'detail': 'year and month must be integers.'}, status=400)

        data = get_monthly_leaderboard(limit=10, year=year, month=month)
        return Response(data)


class CertificateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role != 'DONOR':
            return Response({'detail': 'Only donors can access certificates.'}, status=403)

        if user.reward_points < 50:
            return Response(
                {
                    'detail': 'Earn 50 reward points to unlock your Certificate of Excellence.',
                    'reward_points': user.reward_points,
                    'points_needed': 50 - user.reward_points,
                },
                status=400,
            )

        cert = ensure_certificate(user)
        export = request.query_params.get('export') == '1'

        if export and user.reward_points < CERTIFICATE_EXPORT_POINTS:
            return Response(
                {
                    'detail': 'You need 100 reward points to export your certificate.',
                    'reward_points': user.reward_points,
                    'points_needed': CERTIFICATE_EXPORT_POINTS - user.reward_points,
                },
                status=400,
            )

        payload = CertificateSerializer(cert).data
        payload['organization'] = 'Liberate Food Sharing Platform'
        payload['message'] = (
            f'This certifies that {user.username} has demonstrated excellence in '
            f'reducing food waste and feeding the community.'
        )
        payload['exportable'] = user.reward_points >= CERTIFICATE_EXPORT_POINTS
        payload['issued_on'] = cert.issued_at.strftime('%d %B %Y')
        return Response(payload)


class PlatinumPosterView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role != 'DONOR':
            return Response({'detail': 'Only donors can access share posters.'}, status=403)

        if user.reward_points < PLATINUM_POINTS:
            return Response(
                {
                    'detail': 'Platinum badge required (151+ points) to unlock the shareable poster.',
                    'reward_points': user.reward_points,
                    'points_needed': PLATINUM_POINTS - user.reward_points,
                    'unlocked': False,
                },
                status=400,
            )

        badge = get_badge_for_points(user.reward_points)
        month_label = timezone.now().strftime('%B %Y')
        share_text = (
            f"I'm a Platinum Verified Donor on Liberate! "
            f"{user.reward_points} reward points earned helping reduce food waste. "
            f"#Liberate #FoodSaver #ZeroWaste"
        )

        return Response(
            {
                'unlocked': True,
                'username': user.username,
                'badge': badge,
                'reward_points': user.reward_points,
                'headline': 'Platinum Food Saver',
                'tagline': 'Verified Donor · Liberate',
                'month_label': month_label,
                'share_text': share_text,
                'share_url': request.build_absolute_uri('/'),
                'colors': {
                    'background': 'linear-gradient(135deg, #0d1b2a 0%, #1b4332 50%, #c9a227 100%)',
                    'accent': '#ffd700',
                    'text': '#ffffff',
                },
            }
        )
