from django.db import migrations

FEATURES = [
    "Wi-Fi",
    "Air-conditioned",
    "Study-friendly",
    "Outdoor seating",
    "Power outlets",
    "Pet-friendly",
]


def seed_features(apps, schema_editor):
    BusinessFeature = apps.get_model("businesses", "BusinessFeature")

    for name in FEATURES:
        if not BusinessFeature.objects.filter(name__iexact=name).exists():
            BusinessFeature.objects.create(name=name)


class Migration(migrations.Migration):

    dependencies = [
        ("businesses", "0003_alter_business_business_type"),
    ]

    operations = [
        migrations.RunPython(seed_features, migrations.RunPython.noop),
    ]
