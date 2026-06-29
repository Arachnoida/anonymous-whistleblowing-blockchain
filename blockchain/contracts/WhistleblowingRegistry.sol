// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract WhistleblowingRegistry {
    address public owner;

    enum ReportStatus {
        SUBMITTED,
        REGISTERED_ON_CHAIN,
        VERIFIED,
        UNDER_REVIEW,
        INVESTIGATING,
        REJECTED,
        CLOSED,
        TAMPERED
    }

    struct ReportRecord {
        bytes32 reportHash;
        bytes32 evidenceHash;
        bytes32 combinedHash;
        uint256 createdAt;
        uint256 updatedAt;
        ReportStatus status;
        bool exists;
    }

    mapping(string => ReportRecord) private reports;

    event ReportRegistered(
        string indexed reportId,
        bytes32 indexed combinedHash,
        uint256 createdAt
    );

    event ReportStatusUpdated(
        string indexed reportId,
        ReportStatus status,
        uint256 updatedAt
    );

    event ReportVerified(
        string indexed reportId,
        bool valid,
        uint256 checkedAt
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can perform this action");
        _;
    }

    modifier reportExists(string calldata reportId) {
        require(reports[reportId].exists, "Report does not exist");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerReport(
        string calldata reportId,
        bytes32 reportHash,
        bytes32 evidenceHash,
        bytes32 combinedHash
    ) external onlyOwner {
        require(!reports[reportId].exists, "Report already exists");
        require(combinedHash != bytes32(0), "Combined hash cannot be empty");

        reports[reportId] = ReportRecord({
            reportHash: reportHash,
            evidenceHash: evidenceHash,
            combinedHash: combinedHash,
            createdAt: block.timestamp,
            updatedAt: block.timestamp,
            status: ReportStatus.REGISTERED_ON_CHAIN,
            exists: true
        });

        emit ReportRegistered(reportId, combinedHash, block.timestamp);
    }

    function updateStatus(
        string calldata reportId,
        ReportStatus status
    ) external onlyOwner reportExists(reportId) {
        reports[reportId].status = status;
        reports[reportId].updatedAt = block.timestamp;
        emit ReportStatusUpdated(reportId, status, block.timestamp);
    }

    function isHashValid(
        string calldata reportId,
        bytes32 combinedHash
    ) external view reportExists(reportId) returns (bool) {
        return reports[reportId].combinedHash == combinedHash;
    }

    function verifyAndLogHash(
        string calldata reportId,
        bytes32 combinedHash
    ) external onlyOwner reportExists(reportId) returns (bool) {
        bool valid = reports[reportId].combinedHash == combinedHash;
        emit ReportVerified(reportId, valid, block.timestamp);
        return valid;
    }

    function getReport(
        string calldata reportId
    ) external view reportExists(reportId) returns (
        bytes32 reportHash,
        bytes32 evidenceHash,
        bytes32 combinedHash,
        uint256 createdAt,
        uint256 updatedAt,
        ReportStatus status
    ) {
        ReportRecord memory record = reports[reportId];
        return (
            record.reportHash,
            record.evidenceHash,
            record.combinedHash,
            record.createdAt,
            record.updatedAt,
            record.status
        );
    }
}
