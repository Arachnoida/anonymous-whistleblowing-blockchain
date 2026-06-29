from fastapi import APIRouter, Depends, HTTPException
from app.core.security import require_investigator
from app.schemas.report_schema import (
    InvestigatorReportListItem,
    InvestigatorReportDetail,
    UpdateStatusRequest,
    UpdateStatusResponse,
)
from app.services.report_service import list_reports, get_report_detail, update_report_status

router = APIRouter(prefix="/api/investigator", tags=["investigator"], dependencies=[Depends(require_investigator)])

@router.get("/reports", response_model=list[InvestigatorReportListItem])
def get_reports():
    return list_reports()

@router.get("/reports/{report_id}", response_model=InvestigatorReportDetail)
def get_detail(report_id: str):
    data = get_report_detail(report_id)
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
