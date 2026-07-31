from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .serializers import ChatSerializer
from .services import GeminiService


class ChatAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = ChatSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        service = GeminiService()

        answer = service.generate(
            serializer.validated_data["message"]
        )

        return Response({
            "answer": answer
        })