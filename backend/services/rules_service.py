"""
Rules engine service.

Multi-match semantics: ALL active rules whose conditions are satisfied by
(incident_type, severity, zones) are collected. Their teams and actions are
merged into deduplicated lists. First-match-wins is NOT used.

Matching conditions:
  - incident_type must match exactly.
  - severity: NULL in rule → matches any severity; otherwise must match exactly.
  - zone: NULL in rule → matches any zone; otherwise at least one alert zone must match.
"""

from sqlalchemy.orm import Session

from models.rule import ResponseRule
from schemas.rule import RuleEvaluationResult


def evaluate_rules(
    db: Session,
    incident_type: str,
    severity: str,
    zones: list[str],
) -> RuleEvaluationResult:
    """
    Evaluate all active rules against the given alert attributes.
    Returns merged, deduplicated teams and actions from every matching rule.
    """
    active_rules = (
        db.query(ResponseRule)
        .filter(ResponseRule.is_active == True)
        .order_by(ResponseRule.priority)
        .all()
    )

    matched_ids: list[int] = []
    all_teams: list[str] = []
    all_actions: list[str] = []

    for rule in active_rules:
        # Condition 1: incident_type must match
        if rule.incident_type != incident_type:
            continue

        # Condition 2: severity (None in rule = match any)
        if rule.severity is not None and rule.severity != severity:
            continue

        # Condition 3: zone (None in rule = match any)
        if rule.zone is not None and rule.zone not in zones:
            continue

        # Rule matches — collect its contributions
        matched_ids.append(rule.id)
        all_teams.extend(rule.teams or [])
        all_actions.extend(rule.actions or [])

    # Deduplicate while preserving first-occurrence order
    def dedup(items: list[str]) -> list[str]:
        seen: set[str] = set()
        result: list[str] = []
        for item in items:
            if item not in seen:
                seen.add(item)
                result.append(item)
        return result

    return RuleEvaluationResult(
        incident_type=incident_type,
        severity=severity,
        zones=zones,
        matched_rule_ids=matched_ids,
        dispatched_teams=dedup(all_teams),
        dispatched_actions=dedup(all_actions),
    )
