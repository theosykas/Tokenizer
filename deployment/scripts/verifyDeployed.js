import { readFileSync } from "node:fs";
import { verify } from "../utils/verify.js";
import { logger } from "../utils/logger.js";

// Publishes the source code of an already deployed contract on the explorer,
// reading deployment/deployed.json. Nothing is redeployed and no gas is spent.
//
//   npx hardhat run deployment/scripts/verifyDeployed.js --network sepolia

const deployed = JSON.parse(readFileSync("deployment/deployed.json", "utf8"));

logger.info(`Verifying ${deployed.contract} (${deployed.address}) on ${deployed.network}...`);

// Constructor arguments must match the deployment exactly: the explorer recompiles
// the source and compares the resulting bytecode. Any mismatch fails verification.
const constructorArgs = [deployed.deployer, BigInt(deployed.constructorArgs?.[1] ?? 1000n)];

await verify(deployed.address, constructorArgs);
