from rest_framework.exceptions import APIException


class PhotoUploadsUnavailable(APIException):
    """Cloudinary isn't configured on this server."""

    status_code = 503
    default_detail = "Photo uploads aren\u2019t set up yet. Please try again later."
    default_code = "uploads_unavailable"
