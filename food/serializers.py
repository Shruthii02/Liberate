from rest_framework import serializers

from location.serializers import LocationSerializer
from location.models import Location

from .models import FoodClaim, FoodEvent, FoodListing


class ReceiverLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Location
        fields = ('address', 'landmark')


class FoodClaimSerializer(serializers.ModelSerializer):
    receiver_username = serializers.CharField(source='receiver.username', read_only=True)

    class Meta:
        model = FoodClaim
        fields = (
            'id',
            'receiver_username',
            'response',
            'accepted_quantity',
            'receiver_full_name',
            'organization_name',
            'created_at',
        )


class FoodItemSerializer(serializers.ModelSerializer):
    claims = FoodClaimSerializer(many=True, read_only=True)

    class Meta:
        model = FoodListing
        fields = (
            'id',
            'food_name',
            'quantity',
            'remaining_quantity',
            'quantity_unit',
            'other_details',
            'status',
            'claims',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'remaining_quantity',
            'claims',
            'created_at',
            'updated_at',
        )

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('Quantity must be greater than 0.')
        return value

    def validate_status(self, value):
        if value not in ('AVAILABLE', 'CANCELLED', 'PARTIALLY_CLAIMED'):
            raise serializers.ValidationError(
                'Status must be AVAILABLE, CANCELLED or PARTIALLY_CLAIMED.'
            )
        return value


class FoodItemCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodListing
        fields = (
            'food_name',
            'quantity',
            'quantity_unit',
            'other_details',
            'status',
        )

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('Quantity must be greater than 0.')
        return value


class FoodEventSerializer(serializers.ModelSerializer):
    location = LocationSerializer()
    food_items = FoodItemSerializer(many=True, read_only=True)
    items = FoodItemCreateSerializer(many=True, write_only=True, required=False)
    donor_username = serializers.CharField(source='donor.username', read_only=True)
    donor_id = serializers.IntegerField(source='donor.id', read_only=True)
    food_items_count = serializers.SerializerMethodField()

    class Meta:
        model = FoodEvent
        fields = (
            'id',
            'donor_id',
            'donor_username',
            'organization_event_name',
            'location',
            'expiry_hours',
            'expires_at',
            'other_details',
            'status',
            'food_items',
            'items',
            'food_items_count',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'donor_id',
            'donor_username',
            'expires_at',
            'food_items',
            'food_items_count',
            'created_at',
            'updated_at',
        )

    def get_food_items_count(self, obj):
        return obj.food_items.count()

    def validate_expiry_hours(self, value):
        if value <= 0:
            raise serializers.ValidationError('Expiry hours must be greater than 0.')
        return value

    def validate_status(self, value):
        if value not in ('AVAILABLE', 'CANCELLED'):
            raise serializers.ValidationError('Status must be AVAILABLE or CANCELLED.')
        return value

    def validate_items(self, value):
        if self.instance is None and (not value or len(value) < 1):
            raise serializers.ValidationError('Add at least one food item to the event.')
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        location_data = validated_data.pop('location')
        location = Location.objects.create(**location_data)
        validated_data['location'] = location
        validated_data['donor'] = self.context['request'].user
        validated_data.setdefault('status', 'AVAILABLE')

        event = FoodEvent.objects.create(**validated_data)

        for item in items_data:
            FoodListing.objects.create(
                event=event,
                food_name=item['food_name'],
                quantity=item['quantity'],
                quantity_unit=item['quantity_unit'],
                other_details=item.get('other_details', ''),
                status=item.get('status', 'AVAILABLE'),
                remaining_quantity=item['quantity'],
            )

        from rewards.services import award_event_created
        from .signals import notify_receivers_for_event

        award_event_created(self.context['request'].user, event)
        notify_receivers_for_event(event)
        return event

    def update(self, instance, validated_data):
        location_data = validated_data.pop('location', None)
        validated_data.pop('items', None)

        if location_data:
            for attr, value in location_data.items():
                setattr(instance.location, attr, value)
            instance.location.save()

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if 'expiry_hours' in validated_data:
            from django.utils import timezone
            instance.expires_at = timezone.now() + timezone.timedelta(hours=instance.expiry_hours)
        instance.save()

        # Sync denormalized fields on food items
        instance.food_items.update(
            organization_event_name=instance.organization_event_name,
            location=instance.location,
            expiry_hours=instance.expiry_hours,
            expires_at=instance.expires_at,
            donor=instance.donor,
        )
        return instance


class AvailableFoodItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodListing
        fields = (
            'id',
            'food_name',
            'quantity',
            'remaining_quantity',
            'quantity_unit',
            'other_details',
            'status',
        )


class AvailableFoodEventSerializer(serializers.ModelSerializer):
    location = ReceiverLocationSerializer(read_only=True)
    food_items = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = FoodEvent
        fields = (
            'id',
            'organization_event_name',
            'expires_at',
            'other_details',
            'status',
            'location',
            'food_items',
            'distance_km',
            'created_at',
        )

    def get_food_items(self, obj):
        items = obj.food_items.filter(
            status__in=('AVAILABLE', 'PARTIALLY_CLAIMED'),
            remaining_quantity__gt=0,
        )
        # Exclude items this receiver already responded to
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            responded = FoodClaim.objects.filter(
                receiver=request.user,
                food_listing__event=obj,
            ).values_list('food_listing_id', flat=True)
            items = items.exclude(id__in=responded)
        return AvailableFoodItemSerializer(items, many=True).data

    def get_distance_km(self, obj):
        return getattr(obj, 'distance_km', None)


# Backward-compatible serializers for single food item respond / edit
class FoodListingSerializer(serializers.ModelSerializer):
    location = LocationSerializer(read_only=True)
    donor_username = serializers.CharField(source='donor.username', read_only=True)
    donor_id = serializers.IntegerField(source='donor.id', read_only=True)
    claims = FoodClaimSerializer(many=True, read_only=True)
    event_id = serializers.IntegerField(source='event.id', read_only=True)
    organization_event_name = serializers.CharField(source='event.organization_event_name', read_only=True)

    class Meta:
        model = FoodListing
        fields = (
            'id',
            'event_id',
            'donor_id',
            'donor_username',
            'location',
            'organization_event_name',
            'food_name',
            'quantity',
            'remaining_quantity',
            'quantity_unit',
            'expiry_hours',
            'expires_at',
            'other_details',
            'status',
            'claims',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'event_id',
            'donor_id',
            'donor_username',
            'location',
            'organization_event_name',
            'remaining_quantity',
            'expiry_hours',
            'expires_at',
            'claims',
            'created_at',
            'updated_at',
        )

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('Quantity must be greater than 0.')
        return value

    def validate_status(self, value):
        if value not in ('AVAILABLE', 'CANCELLED', 'PARTIALLY_CLAIMED'):
            raise serializers.ValidationError(
                'Status must be AVAILABLE, CANCELLED or PARTIALLY_CLAIMED.'
            )
        return value

    def update(self, instance, validated_data):
        validated_data.pop('remaining_quantity', None)
        validated_data.pop('quantity', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if (
            instance.remaining_quantity < instance.quantity
            and validated_data.get('status') == 'AVAILABLE'
        ):
            instance.update_status_from_remaining()
            instance.save(update_fields=['status', 'updated_at'])
        return instance


class AvailableFoodListingSerializer(serializers.ModelSerializer):
    location = ReceiverLocationSerializer(source='event.location', read_only=True)
    organization_event_name = serializers.CharField(
        source='event.organization_event_name', read_only=True
    )
    expires_at = serializers.DateTimeField(source='event.expires_at', read_only=True)

    class Meta:
        model = FoodListing
        fields = (
            'id',
            'organization_event_name',
            'food_name',
            'quantity',
            'remaining_quantity',
            'quantity_unit',
            'expires_at',
            'other_details',
            'status',
            'location',
            'created_at',
        )


class FoodClaimRespondSerializer(serializers.Serializer):
    response = serializers.ChoiceField(choices=FoodClaim.RESPONSE_CHOICES)
    accepted_quantity = serializers.IntegerField(required=False, min_value=1)

    def validate(self, attrs):
        if attrs['response'] == 'ACCEPTED' and not attrs.get('accepted_quantity'):
            raise serializers.ValidationError(
                {'accepted_quantity': 'This field is required when accepting.'}
            )
        if attrs['response'] == 'REJECTED':
            attrs['accepted_quantity'] = None
        return attrs


class FoodClaimResponseSerializer(serializers.ModelSerializer):
    listing = AvailableFoodListingSerializer(source='food_listing', read_only=True)

    class Meta:
        model = FoodClaim
        fields = (
            'id',
            'response',
            'accepted_quantity',
            'receiver_full_name',
            'organization_name',
            'created_at',
            'listing',
        )
