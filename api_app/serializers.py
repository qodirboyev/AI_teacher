from rest_framework import serializers

class PostSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=200)
