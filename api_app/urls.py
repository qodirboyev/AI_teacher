from django.urls import path
from .views import teacher_response

urlpatterns = [
    path('gemini_respons/', teacher_response),
]