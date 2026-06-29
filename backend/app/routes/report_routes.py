from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from app.schemas.report_schema import SubmitReportResponse, StatusResponse
from app.services.report_service import submit_report, get_status_by_tracking_code

router = APIRouter(prefix="/api/reports", tags=["reports"])

@router.post("", response_model=SubmitReportResponse)
async def create_report(
    title: str = Form(..., min_length=5),
    category: str = Form(...),
    description: str = Form(..., min_length=20),
    incident_location: str | None = Form(default=None),
    incident_date: str | None = Form(default=None),
    evidence: UploadFile | None = File(default=None),
):
    return await submit_report(title, category, incident_location, incident_date, description, evidence)

@router.get("/status/{tracking_code}", response_model=StatusResponse)
def check_status(tracking_code: str):
    data = get_status_by_tracking_code(tracking_code)
    if not data:
        raise HTTPException(status_code=404, detail="Tracking code not found")
    return data
