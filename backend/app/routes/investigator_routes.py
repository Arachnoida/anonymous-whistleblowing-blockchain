from fastapi import APIRouter, Depends, HTTPException

from app.core.security import require_investigator
from app.schemas.report_schema import (
    AuditLogItem,
    InvestigatorReportDetail,
    InvestigatorReportListItem,
    InvestigatorStats,
    UpdateStatusRequest,
    UpdateStatusResponse,
    VerifyIntegrityResponse,
)
from app.services.report_service import (
    get_investigator_stats,
    get_report_audit_logs,
    get_report_detail,
    list_reports,
    update_report_status,
    verify_report_integrity,
)

router = APIRouter(
    prefix="/api/investigator",
    tags=["investigator"],
    dependencies=[Depends(require_investigator)],
)


@router.get("/stats", response_model=InvestigatorStats)
def get_stats():
    return get_investigator_stats()


@router.get("/reports", response_model=list[InvestigatorReportListItem])
def get_reports():
    return list_reports()


@router.get("/reports/{report_id}", response_model=InvestigatorReportDetail)
def get_detail(report_id: str):
    data = get_report_detail(report_id)
    if not data:
        raise HTTPException(status_code=404, detail="Report not found")
    return data


@router.get("/reports/{report_id}/audit-logs", response_model=list[AuditLogItem])
def get_audit_logs(report_id: str):
    data = get_report_audit_logs(report_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return data


@router.post("/reports/{report_id}/verify", response_model=VerifyIntegrityResponse)
def verify_integrity(report_id: str):
    data = verify_report_integrity(report_id)
    if not data:
        raise HTTPException(status_code=404, detail="Report not found")
    return data


@router.patch("/reports/{report_id}/status", response_model=UpdateStatusResponse)
def update_status(report_id: str, payload: UpdateStatusRequest):
    try:
        data = update_report_status(report_id, payload.status)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not data:
        raise HTTPException(status_code=404, detail="Report not found")
    return data
