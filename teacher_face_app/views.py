from django.shortcuts import render
from django.views.generic import TemplateView
from django.contrib.auth.mixins import LoginRequiredMixin
# Create your views here.



class Teacher_faceView(LoginRequiredMixin,TemplateView):
    template_name = 'teacher_face_app/teacher_face.html'