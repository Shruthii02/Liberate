from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .serializers import RegisterSerializer


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        from rewards.services import get_badge_for_points

        payload = {
            'id': user.id,
            'username': user.username,
            'role': user.role,
            'email': user.email,
            'phone': user.phone,
            'reward_points': user.reward_points,
            'badge': get_badge_for_points(user.reward_points) if user.role == 'DONOR' else None,
        }
        return Response(payload)


class RegisterView(APIView):

    def post(self, request):

        serializer = RegisterSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "User registered"},
                status=status.HTTP_201_CREATED
            )

        return Response(serializer.errors)