
from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):

    ROLE_CHOICES = [
        ("customer", "Customer"),
        ("admin", "Admin"),
    ]

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="customer"
    )

    phone = models.CharField(
        max_length=15,
        blank=True,
        null=True
    )

    # Default customer shipping address
    address = models.TextField(
        blank=True,
        null=True
    )

    city = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    state = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    pincode = models.CharField(
        max_length=10,
        blank=True,
        null=True
    )

    landmark = models.CharField(
        max_length=150,
        blank=True,
        null=True
    )

    def save(self, *args, **kwargs):
        if self.is_staff or self.is_superuser:
            self.role = "admin"

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"
