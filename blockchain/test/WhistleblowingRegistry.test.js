const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("WhistleblowingRegistry", function () {
  it("registers and verifies a report hash", async function () {
    const Registry = await ethers.getContractFactory("WhistleblowingRegistry");
    const registry = await Registry.deploy();
    await registry.waitForDeployment();

    const reportId = "RPT-TEST-001";
    const reportHash = ethers.keccak256(ethers.toUtf8Bytes("report"));
    const evidenceHash = ethers.keccak256(ethers.toUtf8Bytes("evidence"));
    const combinedHash = ethers.keccak256(ethers.toUtf8Bytes("combined"));

    await registry.registerReport(reportId, reportHash, evidenceHash, combinedHash);
    expect(await registry.isHashValid(reportId, combinedHash)).to.equal(true);
    expect(await registry.isHashValid(reportId, reportHash)).to.equal(false);
  });
});
