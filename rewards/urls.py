from django.urls import path

from .views import (
    CertificateView,
    MonthlyLeaderboardView,
    MyRewardsView,
    PlatinumPosterView,
)

urlpatterns = [
    path('me/', MyRewardsView.as_view(), name='rewards-me'),
    path('leaderboard/', MonthlyLeaderboardView.as_view(), name='rewards-leaderboard'),
    path('certificate/', CertificateView.as_view(), name='rewards-certificate'),
    path('poster/', PlatinumPosterView.as_view(), name='rewards-poster'),
]
