const fs = require("fs");
const path = require("path");

async function main() {
  const Registry = await ethers.getContractFactory("WhistleblowingRegistry");
  const registry = await Registry.deploy();
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  console.log(`WhistleblowingRegistry deployed to: ${address}`);

  const artifact = await hre.artifacts.readArtifact("WhistleblowingRegistry");
  const output = {
    address,
    abi: artifact.abi,
    network: hre.network.name,
    generatedAt: new Date().toISOString(),
  };

  const backendDir = path.join(__dirname, "..", "..", "backend", "app", "blockchain");
  fs.mkdirSync(backendDir, { recursive: true });
  fs.writeFileSync(
    path.join(backendDir, "contract_artifact.json"),
    JSON.stringify(output, null, 2)
  );

  console.log("Artifact copied to backend/app/blockchain/contract_artifact.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
