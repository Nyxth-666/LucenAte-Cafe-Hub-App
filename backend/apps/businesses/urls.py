from django.urls import path

from .views import (
    AdminBusinessListView,
    AdminStatsView,
    ApproveBusinessApplicationView,
    BusinessDocumentDownloadView,
    BusinessDocumentUploadView,
    BusinessFeatureListView,
    MyBusinessDetailView,
    MyBusinessListView,
    PendingBusinessApplicationsView,
    ReinstateBusinessView,
    RejectBusinessApplicationView,
    ResubmitBusinessApplicationView,
    SuspendBusinessView,
)

urlpatterns = [
    # Public
    path("features/", BusinessFeatureListView.as_view(), name="business-features"),

    # Business owner
    path("mine/", MyBusinessListView.as_view(), name="my-businesses"),
    path("mine/<int:pk>/", MyBusinessDetailView.as_view(), name="my-business-detail"),
    path(
        "<int:business_id>/documents/upload/",
        BusinessDocumentUploadView.as_view(),
        name="business-document-upload",
    ),
    path(
        "documents/<int:document_id>/download/",
        BusinessDocumentDownloadView.as_view(),
        name="business-document-download",
    ),
    path(
        "<int:business_id>/resubmit/",
        ResubmitBusinessApplicationView.as_view(),
        name="resubmit-business-application",
    ),

    # Admin
    path("admin/businesses/", AdminBusinessListView.as_view(), name="admin-businesses"),
    path("admin/stats/", AdminStatsView.as_view(), name="admin-stats"),
    path(
        "applications/pending/",
        PendingBusinessApplicationsView.as_view(),
        name="pending-business-applications",
    ),
    path(
        "<int:business_id>/approve/",
        ApproveBusinessApplicationView.as_view(),
        name="approve-business-application",
    ),
    path(
        "<int:business_id>/reject/",
        RejectBusinessApplicationView.as_view(),
        name="reject-business-application",
    ),
    path(
        "<int:business_id>/suspend/",
        SuspendBusinessView.as_view(),
        name="suspend-business",
    ),
    path(
        "<int:business_id>/reinstate/",
        ReinstateBusinessView.as_view(),
        name="reinstate-business",
    ),
]
