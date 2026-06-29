from typing import Optional

from pydantic import BaseModel


class SubmitReportResponse(BaseModel):
    report_id: str
    tracking_code: str
    status: str
    report_hash: str
    evidence_hash: Optional[str]
    combined_hash: str
    tx_hash: Optional[str]
    chain_status: str


class StatusResponse(BaseModel):
    report_id: str
    status: str
    category: str
    created_at: str
    updated_at: str
    chain_status: str
    tx_hash: Optional[str]


class InvestigatorReportListItem(BaseModel):
    report_id: str
    title_preview: str
    category: str
    status: str
    created_at: str
    chain_status: str


class InvestigatorReportDetail(BaseModel):
    report_id: str
    title: str
    category: str
    incident_location: Optional[str]
    incident_date: Optional[str]
    description: str
    evidence_filename: Optional[str]
    status: str
    integrity_valid: bool
    report_hash: str
    evidence_hash: Optional[str]
    combined_hash: str
    tx_hash: Optional[str]
    chain_status: str
    created_at: str
    updated_at: str


class UpdateStatusRequest(BaseModel):
    status: str


class UpdateStatusResponse(BaseModel):
    report_id: str
    status: str
    tx_hash: Optional[str]
    chain_status: str


class InvestigatorStats(BaseModel):
    total_reports: int
    on_chain_reports: int
    open_reports: int
    tampered_reports: int
    closed_reports: int
    rejected_reports: int


class AuditLogItem(BaseModel):
    id: int
    report_id: str
    actor_role: str
    action: str
    details: Optional[str]
    tx_hash: Optional[str]
    created_at: str


class VerifyIntegrityResponse(BaseModel):
    report_id: str
    integrity_valid: bool
    status: str
    message: str
