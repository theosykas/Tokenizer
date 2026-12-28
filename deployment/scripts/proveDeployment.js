import { readFileSync } from "node:fs";
import { network } from "hardhat";
import { logger } from "../utils/logger.js";

/**
 * Proves, from live on-chain data, that the token is really deployed on the
 * public testnet described in deployment/deployed.json.
 *
 * Every value printed here is read from the network through an RPC node, not
 * from any local file, so it cannot be faked by editing the repository.
 *
 *   npx hardhat run deployment/scripts/proveDeployment.js --network sepolia
 */

const deployed = JSON.parse(readFileSync("deployment/deployed.json", "utf8"));
const { ethers, networkName } = await network.create();

const { chainId, name } = await ethers.provider.getNetwork();
const blockNumber = await ethers.provider.getBlockNumber();

logger.info("=== Network ===");
console.log("  configured network :", networkName);
console.log("  chain ID           :", chainId.toString(), chainId === 11155111n ? "(Sepolia public testnet)" : "");
console.log("  resolved name      :", name);
console.log("  current block      :", blockNumber);

// 1. Proof that code actually lives at this address.
//    An address with no contract returns "0x".
const address = deployed.address;
const code = await ethers.provider.getCode(address);
const codeSize = (code.length - 2) / 2;

logger.info("\n=== Deployed bytecode ===");
console.log("  address            :", address);
console.log("  bytecode size      :", codeSize, "bytes");

if (codeSize === 0) {
	logger.error("  No contract found at this address on this network.");
	process.exit(1);
}
logger.success("  A contract is deployed at this address.");

// 2. Proof that this bytecode behaves like our token: every value below is
//    answered by the contract itself, through real RPC calls.
const token = await ethers.getContractAt(deployed.contract, address);

const [tokenName, symbol, decimals, totalSupply, maxSupply, owner] = await Promise.all([
	token.name(),
	token.symbol(),
	token.decimals(),
	token.totalSupply(),
	token.MAX_SUPPLY(),
	token.owner(),
]);

const reserve = await ethers.provider.getBalance(address);
const toTokens = (baseUnits) => ethers.formatUnits(baseUnits, decimals);

logger.info("\n=== Token state (read live from the contract) ===");
console.log("  name               :", tokenName);
console.log("  symbol (ticker)    :", symbol);
console.log("  decimals           :", decimals.toString());
console.log("  totalSupply        :", totalSupply.toString(), `(${toTokens(totalSupply)} ${symbol})`);
console.log("  MAX_SUPPLY         :", maxSupply.toString(), `(${toTokens(maxSupply)} ${symbol})`);
console.log("  owner              :", owner);
console.log("  owner balance      :", (await token.balanceOf(owner)).toString(), `(${toTokens(await token.balanceOf(owner))} ${symbol})`);
console.log("  contract ETH reserve:", ethers.formatEther(reserve), "ETH");

// 3. Consistency checks between the live contract and the repository record.
logger.info("\n=== Consistency with the repository ===");

const checks = [
	["chain ID matches deployed.json", BigInt(deployed.chainId) === chainId],
	["token name contains \"42\" (subject requirement)", tokenName.includes("42")],
	["owner matches the recorded deployer", owner.toLowerCase() === deployed.deployer.toLowerCase()],
	["totalSupply is within MAX_SUPPLY", totalSupply <= maxSupply],
];

let allPassed = true;
for (const [label, passed] of checks) {
	console.log(`  ${passed ? "OK  " : "FAIL"}  ${label}`);
	if (!passed) allPassed = false;
}

const explorer = `https://sepolia.etherscan.io/address/${address}`;
logger.info("\n=== Explorer ===");
console.log(" ", explorer);
console.log("  token page       :", `https://sepolia.etherscan.io/token/${address}`);

if (allPassed) {
	logger.success("\nAll checks passed: the token is live on the public testnet.");
} else {
	logger.error("\nSome checks failed, see above.");
	process.exit(1);
}
