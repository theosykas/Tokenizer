# Deploying and verifying the contract

Full procedure to reproduce the THS42 deployment from this repository.

---

## 1. Prerequisites

| | |
| --- | --- |
| Node.js | 22 or later |
| A wallet | MetaMask, holding Sepolia test ETH ([faucet](https://sepolia-faucet.pk910.de/)) |
| An RPC node | A Sepolia URL ([Alchemy](https://www.alchemy.com/) or Infura; the free tier is enough) |
| An explorer API key | [Etherscan](https://etherscan.io/myapikey), to publish the source code |

## 2. Install

```bash
git clone <repository-url>
cd tokenizer
npm install
```

## 3. Configure

```bash
cp .env.example .env
```

Then fill in the three variables in `.env`:

```bash
PRIVATE_KEY=...          # private key of the MetaMask wallet that deploys and pays gas
SEPOLIA_RPC_URL=...      # Alchemy/Infura RPC node URL for Sepolia
ETHERSCAN_API_KEY=...    # Etherscan API key, to publish the source code
```

> ⚠️ **`.env` must never be committed.** It is already covered by `.gitignore`. Use a wallet dedicated to testing, never one holding real funds — an exposed private key grants full control of the wallet.

## 4. Compile and test

```bash
npx hardhat compile
npx hardhat test
```

The suite contains 19 tests covering ERC-20 metadata, transfers, buying, selling, and the access model (ownership and privileges). It runs on a locally simulated network: no ETH and no network connection needed.

## 5. Deploy

### To a local network (dry run)

```bash
npx hardhat run deployment/scripts/deploy.js
```

No verification is attempted: a local network has no explorer. The script says so and stops there.

### To Sepolia

```bash
npx hardhat run deployment/scripts/deploy.js --network sepolia
```

The script chains automatically:

1. deploys `THS42` with `[deployer_address, 1000]` as constructor arguments;
2. writes `deployment/deployed.json` (network, chain ID, address, deployer, arguments);
3. waits 5 confirmations, giving Etherscan time to index the contract;
4. publishes the source code on Etherscan.

Expected output:

```
Deploying THS42 to sepolia...
Contract address: 0x…
Waiting for 5 confirmations before verifying...
Contract verified on the explorer: 0x…
```

## 6. Verify an already deployed contract

If verification failed or was interrupted, it can be retried **without redeploying**:

```bash
npx hardhat run deployment/scripts/verifyDeployed.js --network sepolia
```

The script reads `deployment/deployed.json` and resubmits the same contract with the same constructor arguments. No gas is spent.

> Arguments must match the deployment **exactly**: the explorer recompiles the source and compares the resulting bytecode. Any discrepancy fails verification.

### Why verification matters

The subject requires publishing the token on a block explorer. Without verification, Etherscan shows bytecode only: nobody can read the source, nor use the **Read Contract** / **Write Contract** tabs to interact with the token from a browser. That is what makes the demonstration possible with no extra tooling.

## 7. Confirm the deployment

```bash
npx hardhat run deployment/scripts/proveDeployment.js --network sepolia
```

Reads the live contract state over RPC and cross-checks it against `deployment/deployed.json`. See [deployment-proof.md](deployment-proof.md) for the full set of evidence a reviewer can ask for.

## 8. After deploying

1. Take the address from `deployment/deployed.json`.
2. Update it in the [root README](../README.md) and in [README.md](README.md) if it changed.
3. Open the contract page on the explorer and confirm the **Contract** tab shows a green check mark.
4. Import the token into MetaMask — see [usage.md](usage.md).

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `insufficient funds for gas` | The deployer wallet has no Sepolia ETH | Use the faucet |
| `invalid private key` | Malformed `PRIVATE_KEY` | 64 hexadecimal characters, **without** the `0x` prefix |
| `could not detect network` | Missing or wrong `SEPOLIA_RPC_URL` | Check the RPC node URL |
| `Invalid API Key (#err2)` | Missing or malformed `ETHERSCAN_API_KEY` | A valid key is 34 alphanumeric characters, no quotes or spaces |
| `Fail - Unable to verify` | Constructor arguments differ | Align them with `deployment/deployed.json` |
| `Already Verified` | The contract is already published | Nothing to do, this is the desired outcome |
| Verification never runs | Deployed to a local network | Add `--network sepolia` |

## 10. Useful commands

See also [`../deployment/HardHat.md`](../deployment/HardHat.md).

```bash
npx hardhat compile                                                     # compile
npx hardhat test                                                        # local tests
npx hardhat run deployment/scripts/deploy.js --network sepolia          # deploy + verify
npx hardhat run deployment/scripts/verifyDeployed.js --network sepolia  # verify only
npx hardhat run deployment/scripts/proveDeployment.js --network sepolia # prove deployment
npx hardhat --version
```
