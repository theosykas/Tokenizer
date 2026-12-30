import { network } from "hardhat";
import { writeFileSync } from "node:fs";
// import { verify } from "../utils/verify.js";
import { logger } from "../utils/logger.js";

const CONTRACT_NAME = "THS42";

// Initial supply in whole tokens. The constructor converts it to base units (x 10^18).
const INITIAL_SUPPLY = 1000n;

// Local / simulated networks have no block explorer, so verification is impossible there.
const LOCAL_CHAIN_IDS = new Set([31337n, 1337n]);

// Confirmations to wait for before asking the explorer to verify,
// giving it time to index the newly deployed contract.
const CONFIRMATIONS_BEFORE_VERIFY = 5;

const { ethers, networkName } = await network.create();
const [deployer] = await ethers.getSigners();

const constructorArgs = [deployer.address, INITIAL_SUPPLY];

logger.info(`Deploying ${CONTRACT_NAME} to ${networkName}...`);
const token = await ethers.deployContract(CONTRACT_NAME, constructorArgs);
await token.waitForDeployment();

const address = await token.getAddress();
const { chainId } = await ethers.provider.getNetwork();
logger.success("Contract address:", address);

// Deployment record: the subject requires the address and network to be stated in the repository.
writeFileSync(
  "deployment/deployed.json",
  JSON.stringify(
    {
      network: networkName,
      chainId: Number(chainId),
      contract: CONTRACT_NAME,
      address,
      deployer: deployer.address,
      constructorArgs: constructorArgs.map(String),
    },
    null,
    2,
  ),
);

// Publish the source code on the explorer (Etherscan) — public networks only.
const isLocalNetwork = LOCAL_CHAIN_IDS.has(chainId);

if (isLocalNetwork) {
  logger.warn("Local network: skipping explorer verification.");
} else {
  logger.info(`Waiting for ${CONFIRMATIONS_BEFORE_VERIFY} confirmations before verifying...`);
  await token.deploymentTransaction()?.wait(CONFIRMATIONS_BEFORE_VERIFY);
  // await verify(address, constructorArgs);
}
