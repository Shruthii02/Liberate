from django.urls import path

from .views import (
    AvailableFoodEventDetailView,
    AvailableFoodEventListView,
    AvailableFoodListingDetailView,
    AvailableFoodListingListView,
    FoodEventAddItemView,
    FoodEventCreateView,
    FoodEventDetailView,
    FoodEventMineView,
    FoodListingDetailView,
    FoodListingMineView,
    FoodListingRespondView,
)

urlpatterns = [
    # Event-centric APIs (primary)
    path('events/', FoodEventCreateView.as_view(), name='food-event-create'),
    path('events/mine/', FoodEventMineView.as_view(), name='food-event-mine'),
    path('events/available/', AvailableFoodEventListView.as_view(), name='food-event-available'),
    path(
        'events/available/<int:pk>/',
        AvailableFoodEventDetailView.as_view(),
        name='food-event-available-detail',
    ),
    path('events/<int:pk>/', FoodEventDetailView.as_view(), name='food-event-detail'),
    path('events/<int:pk>/items/', FoodEventAddItemView.as_view(), name='food-event-add-item'),
    # Food item APIs
    path('listings/mine/', FoodListingMineView.as_view(), name='food-listing-mine'),
    path('listings/available/', AvailableFoodListingListView.as_view(), name='food-listing-available'),
    path(
        'listings/available/<int:pk>/',
        AvailableFoodListingDetailView.as_view(),
        name='food-listing-available-detail',
    ),
    path('listings/<int:pk>/', FoodListingDetailView.as_view(), name='food-listing-detail'),
    path('listings/<int:pk>/respond/', FoodListingRespondView.as_view(), name='food-listing-respond'),
]
