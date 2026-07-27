from django.contrib import admin

from .models import Certificate, RewardTransaction


@admin.register(RewardTransaction)
class RewardTransactionAdmin(admin.ModelAdmin):
    list_display = ('user', 'points', 'reason', 'food_listing', 'created_at')
    list_filter = ('reason',)
    search_fields = ('user__username', 'note')


@admin.register(Certificate)
class CertificateAdmin(admin.ModelAdmin):
    list_display = ('certificate_code', 'user', 'points_at_issue', 'issued_at')
    search_fields = ('certificate_code', 'user__username')
