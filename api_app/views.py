
from google import genai
from google.genai import errors
import os

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .serializers import PostSerializer


@api_view(['POST'])
def teacher_response(request):
    message = PostSerializer(data=request.data)

    if message.is_valid():
        user_message = message.validated_data['message']

        answer = gemini_api(message=user_message)

        return Response(
            {"response": answer},
            status=status.HTTP_200_OK
        )

    return Response(
        message.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


def gemini_api(message):
    try:
        client = genai.Client(
            api_key=os.getenv("API_KEY")
        )

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=f"""
                Sen AI Teacher san.
                Senga savollar beriladi.
                Sen dars o'tasan.
                Savolga qisqa va aniq javob ber.
                Mavzuni tushunarli qilib tushuntir.
                Keraksiz gaplarni yozma.
                Agar savol bo'lmasa:
                "Darsga tayyormisiz?" deb javob ber.

                O'quvchining savoli:
                {message}
            """
        )

        return response.text

    except errors.ServerError as e:
        if e.code == 500:
            return "AI Teacher serverida ichki xato yuz berdi (500)."

        elif e.code == 503:
            return "AI Teacher serveri hozir band (503)."

        return "AI Teacher serverida noma'lum xato yuz berdi."
