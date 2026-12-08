"""Small helpers shared by serializers that show a business inside a list."""


def cover_image_url(business):
    """The cover photo's url (or the first photo's), without extra queries
    when `images` was prefetched. None if there are no photos."""
    images = list(business.images.all())

    if not images:
        return None

    for image in images:
        if image.is_cover:
            return image.url

    return images[0].url


def first_barangay(business):
    location = next(iter(business.locations.all()), None)
    return location.barangay if location else ""
