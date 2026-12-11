"""
Response rules router (admin CRUD + evaluation preview).
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from config import settings
from dependencies import get_db, require_admin
from models.rule import ResponseRule
from models.user import User
from schemas.rule import RuleCreate, RuleUpdate, RuleResponse, RuleEvaluationResult
from services.rules_service import evaluate_rules

router = APIRouter(prefix="/rules", tags=["Rules Engine"])


@router.get("", response_model=List[RuleResponse])
def list_rules(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Returns all response rules ordered by priority."""
    rules = db.query(ResponseRule).order_by(ResponseRule.priority).all()
    return [RuleResponse.model_validate(r) for r in rules]


@router.post("", response_model=RuleResponse, status_code=status.HTTP_201_CREATED)
def create_rule(
    payload: RuleCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Create a new response rule."""
    if payload.incident_type not in settings.VALID_INCIDENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"incident_type must be one of {settings.VALID_INCIDENT_TYPES}",
        )
    rule = ResponseRule(**payload.model_dump())
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return RuleResponse.model_validate(rule)


@router.put("/{rule_id}", response_model=RuleResponse)
def update_rule(
    rule_id: int,
    payload: RuleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Update an existing rule."""
    rule = db.query(ResponseRule).filter(ResponseRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(rule, key, value)

    db.commit()
    db.refresh(rule)
    return RuleResponse.model_validate(rule)


@router.delete("/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Soft-delete: sets is_active=False."""
    rule = db.query(ResponseRule).filter(ResponseRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found")
    rule.is_active = False
    db.commit()
    return None


@router.get("/evaluate", response_model=RuleEvaluationResult)
def evaluate(
    incident_type: str = Query(...),
    severity: str = Query(...),
    zones: str = Query(..., description="Comma-separated list of zones"),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Admin only. Preview which rules would fire for the given parameters.
    Returns the merged, deduplicated teams and actions.
    """
    zones_list = [z.strip() for z in zones.split(",") if z.strip()]
    return evaluate_rules(db, incident_type, severity, zones_list)
