"""Permissions basées sur les rôles (RBAC) pour PayFlow Store & POS."""

from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import UserRole


def get_user_role(user) -> str | None:
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return UserRole.ADMIN
    profile = getattr(user, "profile", None)
    return profile.role if profile else UserRole.CUSTOMER


class IsAdminRole(BasePermission):
    """Autorise uniquement les administrateurs (ou superusers Django)."""

    def has_permission(self, request, view) -> bool:
        return get_user_role(request.user) == UserRole.ADMIN


class IsCashierOrAdmin(BasePermission):
    """Autorise les caissiers POS et administrateurs."""

    def has_permission(self, request, view) -> bool:
        return get_user_role(request.user) in {UserRole.ADMIN, UserRole.CASHIER}


class IsAdminOrReadOnly(BasePermission):
    """Lecture libre pour le catalogue public, écriture réservée aux administrateurs."""

    def has_permission(self, request, view) -> bool:
        if request.method in SAFE_METHODS:
            return True
        return get_user_role(request.user) == UserRole.ADMIN
