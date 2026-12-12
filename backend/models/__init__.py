"""
Import all models here so that SQLAlchemy's metadata is fully populated
before create_all_tables() is called in main.py.
"""

from models.user import User, Role
from models.alert import Alert, AlertUpdate, Severity, AlertStatus, NotifyStatus, IncidentType
from models.ack import Acknowledgement
from models.audit import AuditLog
from models.rule import ResponseRule
from models.notification import NotificationLog, NotificationChannel, NotificationStatus
from models.dispatch import Dispatch, DispatchStatus
from models.report import IncidentReport, ReportStatus, VALID_REPORT_TRANSITIONS

__all__ = [
    "User", "Role",
    "Alert", "AlertUpdate", "Severity", "AlertStatus", "NotifyStatus", "IncidentType",
    "Acknowledgement",
    "AuditLog",
    "ResponseRule",
    "NotificationLog", "NotificationChannel", "NotificationStatus",
    "Dispatch", "DispatchStatus",
    "IncidentReport", "ReportStatus", "VALID_REPORT_TRANSITIONS",
]
