// import hre from "hardhat";
// import { verifyContract } from "@nomicfoundation/hardhat-verify/verify";
// import { logger } from "./logger.js";

// /**
//  * Publishes the contract source code on the block explorer (Etherscan).
//  *
//  * Without this step the explorer only shows bytecode: reviewers can neither read
//  * the source nor call the functions from the web interface, which is what makes
//  * the token demonstrable without any extra tooling.
//  *
//  * @param address Address of the deployed contract
//  * @param constructorArgs Constructor arguments, identical to those used at deployment
//  * @returns true if the contract ends up verified, false otherwise
//  */
// export async function verify(address: string, constructorArgs: unknown[]): Promise<boolean> {
// 	try {
// 		await verifyContract({ address, constructorArgs, provider: "etherscan" }, hre);
// 		logger.success("Contract verified on the explorer:", address);
// 		return true;
// 	} catch (error: any) {
// 		const message = String(error?.message ?? error);

// 		// Already verified is not a failure: the desired end state is reached.
// 		if (message.toLowerCase().includes("already verified")) {
// 			logger.success("Contract already verified on the explorer:", address);
// 			return true;
// 		}

// 		logger.error("Verification failed:", message);
// 		return false;
// 	}
// }
