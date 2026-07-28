from django.contrib import admin

from .models import FoodClaim, FoodEvent, FoodListing


class FoodItemInline(admin.TabularInline):
    model = FoodListing
    extra = 0
    fields = (
        'food_name',
        'quantity',
        'remaining_quantity',
        'quantity_unit',
        'status',
    )
    readonly_fields = ('remaining_quantity',)


@admin.register(FoodEvent)
class FoodEventAdmin(admin.ModelAdmin):
    list_display = (
        'organization_event_name',
        'donor',
        'status',
        'expires_at',
        'created_at',
    )
    list_filter = ('status',)
    search_fields = ('organization_event_name', 'donor__username')
    inlines = [FoodItemInline]


@admin.register(FoodListing)
class FoodListingAdmin(admin.ModelAdmin):
    list_display = (
        'food_name',
        'event',
        'donor',
        'quantity',
        'remaining_quantity',
        'quantity_unit',
        'status',
        'expires_at',
        'created_at',
    )
    list_filter = ('status', 'quantity_unit')
    search_fields = ('food_name', 'organization_event_name', 'donor__username')


@admin.register(FoodClaim)
class FoodClaimAdmin(admin.ModelAdmin):
    list_display = (
        'food_listing',
        'receiver',
        'response',
        'accepted_quantity',
        'created_at',
    )
    list_filter = ('response',)
