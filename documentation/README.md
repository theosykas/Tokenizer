# THS42 (`SKS`): user and deployment guide

How to use, deploy and check the token. What it represents, its economic rules and its security model are in the [whitepaper](whitepaper.md); the design choices are in the [root README](../README.md).

> **Addresses in this documentation are examples.** Replace `0xYOUR_CONTRACT_ADDRESS` with the `address` field of [`deployment/deployed.json`](../deployment/deployed.json), which records the actual deployment.

1. [Contract functions](#1-contract-functions)
2. [Using the token](#2-using-the-token)
3. [Deploying](#3-deploying)
4. [Proving the deployment](#4-proving-the-deployment)
5. [Troubleshooting](#5-troubleshooting)

---

## 1. Contract functions

| Function | Access | Role |
| --- | --- | --- |
| `name()`, `symbol()`, `decimals()` | read | Token metadata |
| `totalSupply()`, `MAX_SUPPLY()` | read | Tokens in circulation, immutable cap |
| `balanceOf(account)` | read | Balance of an address |
| `allowance(owner, spender)` | read | Remaining approved amount |
| `owner()` | read | Address holding the privileges |
| `transfer(to, amount)` | anyone | Send your own tokens |
| `approve(spender, amount)` | anyone | Let an address spend your tokens, up to a limit |
| `transferFrom(from, to, amount)` | approved spender | Move tokens within that limit |
| `buyTokens()` | anyone, payable | Send `N` wei, receive `N` base units |
| `sellTokens(amount)` | any holder | Burn `amount`, receive `amount` wei |
| `mint(to, amount)` | **owner only** | Create tokens, within `MAX_SUPPLY` |
| `transferOwnership(newOwner)`, `renounceOwnership()` | **owner only** | Hand over or drop the privileges |

Amounts are always in **base units**: 1 THS42 = 10^18 base units.

## 2. Using the token

You need [MetaMask](https://metamask.io/) and a little Sepolia test ETH. No real money is involved.

1. **Network**: in MetaMask, enable "Show test networks" and select **Sepolia**.
2. **Test ETH**: paste your public address into a faucet, such as the [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de/), and claim the ETH.
3. **Import the token**: Tokens → Import tokens → Custom token, then paste `0xYOUR_CONTRACT_ADDRESS`. The symbol `SKS` and the 18 decimals fill in automatically.
4. **Open the contract** at `https://sepolia.etherscan.io/address/0xYOUR_CONTRACT_ADDRESS`, **Contract** tab:
   - **Read Contract** is free and needs no wallet;
   - **Write Contract** needs **Connect to Web3** and costs gas.

| Action | On Etherscan |
| --- | --- |
| Check a balance | `balanceOf` → an address. Divide the result by 10^18 |
| Buy | `buyTokens` → `0.001` as the ETH amount gives 0.001 THS42 |
| Sell | `sellTokens` → `1000000000000000` sells 0.001 THS42 |
| Transfer | `transfer` → recipient and amount (or **Send** in MetaMask) |
| Delegate | `approve(spender, amount)`, then `spender` calls `transferFrom` |

A purchase appears on the explorer as a `Transfer` from the zero address, a sale as a `Transfer` to it.

## 3. Deploying

You need Node.js 22+, a wallet holding Sepolia test ETH, a Sepolia RPC URL ([Alchemy](https://www.alchemy.com/) or Infura) and an [Etherscan API key](https://etherscan.io/myapikey).

```bash
npm install
cp .env.example .env    # fill in PRIVATE_KEY, SEPOLIA_RPC_URL, ETHERSCAN_API_KEY
npx hardhat compile
npx hardhat test        # runs locally, no ETH needed
npx hardhat run deployment/scripts/deploy.js --network sepolia
```

> **Never commit `.env`**: it holds a private key. Use a wallet dedicated to testing.

The deployment script deploys the contract, writes `deployment/deployed.json`, waits 5 confirmations and publishes the source code on Etherscan. Verification is what makes the **Read/Write Contract** tabs available. If it fails, retry without redeploying:

```bash
npx hardhat run deployment/scripts/verifyDeployed.js --network sepolia
```

> Without `--network sepolia`, the script deploys to a temporary local network and **overwrites `deployed.json`** with a local address. Commit the Sepolia record first, so you can restore it with `git checkout -- deployment/deployed.json`.

## 4. Proving the deployment

**From a browser.** The explorer page shows the creation transaction, the verified source and the token's name, ticker and supply.

**With the repository script.** It reads the live contract and compares it with `deployed.json`:

```bash
npx hardhat run deployment/scripts/proveDeployment.js --network sepolia
```

Chain ID `11155111` identifies Sepolia; a local Hardhat node reports `31337`.

**From any machine, through a public node.** This asks the contract for its ticker (`0x95d89b41` is the selector of `symbol()`); the returned hex decodes to `SKS`:

```bash
curl -s -X POST https://ethereum-sepolia-rpc.publicnode.com \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_call",
       "params":[{"to":"0xYOUR_CONTRACT_ADDRESS","data":"0x95d89b41"},"latest"]}'
```

**Live demo:**

1. Run the proof script and note the supply and the ETH reserve.
2. Call `buyTokens` with `0.001` ETH, then run the script again: both have increased.
3. Call `sellTokens` with `1000000000000000`: both return to their previous values.
4. Call `mint` from an address that is not the owner: it is rejected with `OwnableUnauthorizedAccount`.

## 5. Troubleshooting

| Message | Cause and fix |
| --- | --- |
| `Le montant doit etre positif` | Amount is 0: enter a positive one |
| `Solde insufisant` | Selling more than you hold |
| `Reserve d'ETH insuffisante` | The contract holds too little ETH ([why](whitepaper.md#reserve-and-accepted-limit)) |
| `Max supply exceeded` | The operation would exceed 10,000,000 THS42 |
| `OwnableUnauthorizedAccount` | Function reserved for the owner |
| `insufficient funds for gas` | Not enough test ETH: use the faucet |
| `invalid private key` | `PRIVATE_KEY` must be 64 hexadecimal characters, without `0x` |
| `could not detect network` | Check `SEPOLIA_RPC_URL` |
| `Invalid API Key (#err2)` | Check `ETHERSCAN_API_KEY` (34 characters, no quotes) |
| `Fail - Unable to verify` | Constructor arguments must match `deployed.json` exactly |
| `Already Verified` | Nothing to do |
