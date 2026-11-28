
import logging

from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def send_order_email(order, subject, heading, message):
    recipient = order.email or order.user.email

    if not recipient:
        logger.warning(
            "Order email skipped: no recipient for %s",
            order.order_number
        )
        return False

    email_message = f"""
Hello {order.full_name},

{heading}

{message}

Order Number: {order.order_number}
Order Total: ₹{order.total_amount}
Payment Method: {order.payment_method}

Thank you for shopping with ÉLAN Menswear.

Regards,
ÉLAN Menswear Team
"""

    try:
        result = send_mail(
            subject=subject,
            message=email_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )

        return result == 1

    except Exception:
        logger.exception(
            "Failed to send order email for %s",
            order.order_number
        )
        return False
