# Hardhat 3: command cheat sheet

## Installation
npm init -y
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox-mocha-ethers ethers typescript
npm install @openzeppelin/contracts dotenv
npx hardhat --init

## If the wrong toolbox got installed (Viem / legacy toolbox)
npm uninstall @nomicfoundation/hardhat-toolbox @nomicfoundation/hardhat-toolbox-viem viem

## Usage
npx hardhat compile
npx hardhat test
npx hardhat run deployment/scripts/deploy.js                             # local deployment
npx hardhat run deployment/scripts/deploy.js --network sepolia           # deploy + verify on Sepolia
npx hardhat run deployment/scripts/verifyDeployed.js --network sepolia   # verify only, no redeployment
npx hardhat run deployment/scripts/proveDeployment.js --network sepolia  # prove the contract is live on Sepolia
npx hardhat verify --help

## Misc
npx hardhat --version
node -v

Compiled 1 Solidity file with solc 0.8.39 (evm target: osaka)
