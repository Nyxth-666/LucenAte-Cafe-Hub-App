from django.urls import path

from .views import (
    UserRegistrationView,
    BusinessOwnerRegistrationView,
    ChangePasswordView,
    EmailTokenObtainPairView,
    LogoutView,
    MeView,
)

from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path(
        "register/",
        UserRegistrationView.as_view(),
        name="user-register",
    ),
    path(
        "register/business-owner/",
        BusinessOwnerRegistrationView.as_view(),
        name="business-owner-register",
    ),
    path("token/", EmailTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("me/", MeView.as_view(), name="me"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("change-password/", ChangePasswordView.as_view(), name="change-password"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]
