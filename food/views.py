from django.db import transaction
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import ReceiverProfile

from .models import FoodClaim, FoodEvent, FoodListing
from .permissions import IsDonor, IsDonorOwner, IsReceiver
from .serializers import (
    AvailableFoodEventSerializer,
    AvailableFoodListingSerializer,
    FoodClaimRespondSerializer,
    FoodClaimResponseSerializer,
    FoodEventSerializer,
    FoodItemCreateSerializer,
    FoodItemSerializer,
    FoodListingSerializer,
)


class FoodEventCreateView(generics.CreateAPIView):
    serializer_class = FoodEventSerializer
    permission_classes = [IsDonor]


class FoodEventMineView(generics.ListAPIView):
    serializer_class = FoodEventSerializer
    permission_classes = [IsDonor]

    def get_queryset(self):
        return FoodEvent.objects.filter(donor=self.request.user).select_related(
            'location', 'donor'
        ).prefetch_related('food_items', 'food_items__claims', 'food_items__claims__receiver')


class FoodEventDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = FoodEventSerializer
    permission_classes = [IsAuthenticated, IsDonorOwner]

    def get_queryset(self):
        return FoodEvent.objects.filter(donor=self.request.user).select_related(
            'location', 'donor'
        ).prefetch_related('food_items', 'food_items__claims', 'food_items__claims__receiver')


class FoodEventAddItemView(APIView):
    permission_classes = [IsDonor]

    def post(self, request, pk):
        try:
            event = FoodEvent.objects.get(pk=pk, donor=request.user)
        except FoodEvent.DoesNotExist:
            return Response({'detail': 'Event not found.'}, status=status.HTTP_404_NOT_FOUND)

        if event.status == 'CANCELLED':
            return Response(
                {'detail': 'Cannot add items to a cancelled event.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = FoodItemCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        item = FoodListing.objects.create(
            event=event,
            food_name=serializer.validated_data['food_name'],
            quantity=serializer.validated_data['quantity'],
            quantity_unit=serializer.validated_data['quantity_unit'],
            other_details=serializer.validated_data.get('other_details', ''),
            status=serializer.validated_data.get('status', 'AVAILABLE'),
            remaining_quantity=serializer.validated_data['quantity'],
        )
        return Response(FoodItemSerializer(item).data, status=status.HTTP_201_CREATED)


class AvailableFoodEventListView(generics.ListAPIView):
    serializer_class = AvailableFoodEventSerializer
    permission_classes = [IsReceiver]

    def get_queryset(self):
        return FoodEvent.objects.filter(
            status='AVAILABLE',
            food_items__status__in=('AVAILABLE', 'PARTIALLY_CLAIMED'),
            food_items__remaining_quantity__gt=0,
        ).distinct().select_related('location').prefetch_related('food_items').order_by('-created_at')


class AvailableFoodEventDetailView(generics.RetrieveAPIView):
    serializer_class = AvailableFoodEventSerializer
    permission_classes = [IsReceiver]
    lookup_url_kwarg = 'pk'

    def get_queryset(self):
        return FoodEvent.objects.filter(status='AVAILABLE').select_related(
            'location'
        ).prefetch_related('food_items')


# Legacy / item-level endpoints
class FoodListingMineView(generics.ListAPIView):
    serializer_class = FoodListingSerializer
    permission_classes = [IsDonor]

    def get_queryset(self):
        return FoodListing.objects.filter(donor=self.request.user).select_related(
            'location', 'donor', 'event'
        ).prefetch_related('claims', 'claims__receiver')


class FoodListingDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = FoodListingSerializer
    permission_classes = [IsAuthenticated, IsDonorOwner]

    def get_queryset(self):
        return FoodListing.objects.filter(donor=self.request.user).select_related(
            'location', 'donor', 'event'
        ).prefetch_related('claims', 'claims__receiver')


class AvailableFoodListingListView(generics.ListAPIView):
    """Flat list of available food items (for receivers who prefer item view)."""
    serializer_class = AvailableFoodListingSerializer
    permission_classes = [IsReceiver]

    def get_queryset(self):
        responded_ids = FoodClaim.objects.filter(
            receiver=self.request.user
        ).values_list('food_listing_id', flat=True)

        return FoodListing.objects.filter(
            status__in=('AVAILABLE', 'PARTIALLY_CLAIMED'),
            remaining_quantity__gt=0,
            event__status='AVAILABLE',
        ).exclude(
            id__in=responded_ids
        ).select_related('location', 'event').order_by('-created_at')


class AvailableFoodListingDetailView(generics.RetrieveAPIView):
    serializer_class = AvailableFoodListingSerializer
    permission_classes = [IsReceiver]
    lookup_url_kwarg = 'pk'

    def get_queryset(self):
        responded_ids = FoodClaim.objects.filter(
            receiver=self.request.user
        ).values_list('food_listing_id', flat=True)

        return FoodListing.objects.filter(
            status__in=('AVAILABLE', 'PARTIALLY_CLAIMED'),
            remaining_quantity__gt=0,
        ).exclude(
            id__in=responded_ids
        ).select_related('location', 'event')


class FoodListingRespondView(APIView):
    permission_classes = [IsReceiver]

    def post(self, request, pk):
        serializer = FoodClaimRespondSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        response_type = serializer.validated_data['response']
        accepted_quantity = serializer.validated_data.get('accepted_quantity')

        try:
            profile = request.user.receiver_profile
        except ReceiverProfile.DoesNotExist:
            profile = None

        if response_type == 'ACCEPTED' and (profile is None or not profile.is_complete):
            return Response(
                {
                    'detail': (
                        'Receiver profile is incomplete. Please provide full name, '
                        'organization, and ID card before accepting.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        receiver_full_name = profile.full_name if profile else request.user.username
        organization_name = profile.organization_name if profile else 'N/A'

        if FoodClaim.objects.filter(food_listing_id=pk, receiver=request.user).exists():
            return Response(
                {'detail': 'You have already responded to this listing.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            try:
                listing = FoodListing.objects.select_for_update().select_related('event').get(pk=pk)
            except FoodListing.DoesNotExist:
                return Response(
                    {'detail': 'Listing not found.'},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if listing.status not in ('AVAILABLE', 'PARTIALLY_CLAIMED'):
                return Response(
                    {'detail': 'This listing is no longer available.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if response_type == 'ACCEPTED':
                if listing.remaining_quantity <= 0:
                    return Response(
                        {'detail': 'No quantity remaining on this listing.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if accepted_quantity > listing.remaining_quantity:
                    return Response(
                        {
                            'accepted_quantity': (
                                f'Cannot accept more than remaining quantity '
                                f'({listing.remaining_quantity}).'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                listing.remaining_quantity -= accepted_quantity
                listing.update_status_from_remaining()
                listing.save(update_fields=['remaining_quantity', 'status', 'updated_at'])

                if listing.status == 'CLAIMED':
                    from rewards.services import award_supply_completed

                    award_supply_completed(listing.donor, listing)

            claim = FoodClaim.objects.create(
                food_listing=listing,
                receiver=request.user,
                response=response_type,
                accepted_quantity=accepted_quantity if response_type == 'ACCEPTED' else None,
                receiver_full_name=receiver_full_name,
                organization_name=organization_name,
            )

        return Response(
            FoodClaimResponseSerializer(claim).data,
            status=status.HTTP_201_CREATED,
        )
