"""
Cloudinary helpers, with no extra Python package needed.

How uploads work (signed uploads):
  1. The browser asks OUR API for a signature   (GET .../images/signature/)
  2. The browser uploads the file straight to Cloudinary using that signature
     (so the file never passes through our server)
  3. The browser tells OUR API the resulting url + public_id (POST .../images/)
     and we check they really belong to this business before saving.

The API secret never leaves the server.
"""

import hashlib
import json
import logging
import time
from urllib import parse, request

from django.conf import settings

logger = logging.getLogger(__name__)


class CloudinaryNotConfigured(Exception):
    pass


def is_configured():
    return all(
        [
            settings.CLOUDINARY_CLOUD_NAME,
            settings.CLOUDINARY_API_KEY,
            settings.CLOUDINARY_API_SECRET,
        ]
    )


# "" = the business's own photos, "menu" = product photos of its menu items.
ALLOWED_SUBFOLDERS = ("", "menu")


def folder_for(business_id, subfolder=""):
    base = f"lucenate/businesses/{business_id}"
    return f"{base}/{subfolder}" if subfolder else base


def sign(params):
    """Cloudinary signature: SHA-1 of 'a=1&b=2' (sorted keys) + API secret."""
    to_sign = "&".join(
        f"{key}={params[key]}"
        for key in sorted(params)
        if params[key] not in (None, "")
    )
    digest = hashlib.sha1(
        (to_sign + settings.CLOUDINARY_API_SECRET).encode("utf-8")
    )
    return digest.hexdigest()


def upload_credentials(business_id, subfolder=""):
    if not is_configured():
        raise CloudinaryNotConfigured

    params = {
        "folder": folder_for(business_id, subfolder),
        "timestamp": int(time.time()),
    }

    return {
        "cloud_name": settings.CLOUDINARY_CLOUD_NAME,
        "api_key": settings.CLOUDINARY_API_KEY,
        "folder": params["folder"],
        "timestamp": params["timestamp"],
        "signature": sign(params),
    }


def check_image(business_id, url, public_id, subfolder=""):
    """
    Returns an error message, or None if the image really is one this
    business uploaded to OUR Cloudinary account and folder.
    """
    if not is_configured():
        raise CloudinaryNotConfigured

    prefix = f"https://res.cloudinary.com/{settings.CLOUDINARY_CLOUD_NAME}/"

    if not url.startswith(prefix):
        return "The photo must be hosted on LucenAte\u2019s Cloudinary account."

    if ".." in public_id or " " in public_id:
        return "Invalid photo id."

    if not public_id.startswith(folder_for(business_id, subfolder) + "/"):
        return "This photo doesn\u2019t belong to this business."

    if public_id not in url:
        return "The photo address doesn\u2019t match its id."

    return None


def delete_asset(public_id):
    """Best effort: a failure here must never block deleting the record."""
    if not is_configured():
        return

    params = {"public_id": public_id, "timestamp": int(time.time())}
    data = {
        **params,
        "api_key": settings.CLOUDINARY_API_KEY,
        "signature": sign(params),
    }

    try:
        req = request.Request(
            f"https://api.cloudinary.com/v1_1/{settings.CLOUDINARY_CLOUD_NAME}/image/destroy",
            data=parse.urlencode(data).encode("utf-8"),
            method="POST",
        )
        with request.urlopen(req, timeout=5) as response:
            json.load(response)
    except Exception:  # noqa: BLE001 - deliberately broad, see docstring
        logger.warning("Could not delete Cloudinary asset %s", public_id)
