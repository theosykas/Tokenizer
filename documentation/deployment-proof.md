# Proving the token is deployed on the public testnet

This guide shows how to prove — to a reviewer, with no prior trust — that **THS42 is genuinely deployed and working on the Sepolia public testnet**, and not merely running on a local machine.

Each section is an independent piece of evidence. Sections 1 and 2 need nothing but a web browser.

| | |
| --- | --- |
| Contract address | `0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5` |
| Network | Ethereum **Sepolia**, chain ID `11155111` |
| Explorer | https://sepolia.etherscan.io/address/0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5 |

---

## Why this matters

A contract running on a local Hardhat node and a contract running on a public testnet look identical in a terminal. The difference is that **a public chain is shared and independently observable**: anyone, anywhere, can query the same state without trusting your machine.

That is what every check below relies on.

---

## 1. The explorer page (no setup required)

Open the explorer link above. This alone establishes most of what the subject asks for.

**What to point at:**

| On the page | What it proves |
| --- | --- |
| The page exists and shows a balance/transaction history | An address on the real Sepolia chain |
| **Contract** tab | Bytecode is deployed at this address — it is a contract, not a plain wallet |
| **Contract Creation** transaction | The exact transaction that deployed it, with its block number and timestamp |
| The creator address | Matches the `deployer` field in `deployment/deployed.json` |

Then open the **token page**:

https://sepolia.etherscan.io/token/0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5

Etherscan only renders this view when the contract genuinely implements ERC-20. It shows the **name (THS42)**, the **ticker (SKS)**, the decimals, the total supply and the holders — which is exactly the "define its ticker and publish it on a blockchain explorer" requirement.

> **Note.** The source code is not verified yet, so the **Read/Write Contract** sub-tabs are unavailable. See section 5 — this is the one remaining step.

---

## 2. Query the chain yourself, from any machine

The strongest argument: a reviewer runs this on **their own computer**, against a public RPC node you do not control. No cloning, no install.

```bash
# Is there contract bytecode at this address? ("0x" would mean no contract)
curl -s -X POST https://ethereum-sepolia-rpc.publicnode.com \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_getCode",
       "params":["0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5","latest"]}' \
  | head -c 120; echo
```

A long hex string comes back: **6199 bytes of bytecode are deployed there**.

Now ask the contract for its own ticker. `0x95d89b41` is the function selector for `symbol()`:

```bash
curl -s -X POST https://ethereum-sepolia-rpc.publicnode.com \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_call",
       "params":[{"to":"0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5","data":"0x95d89b41"},"latest"]}'
```

The returned hex decodes to `SKS`. The same trick works for `name()` (`0x06fdde03`) and `totalSupply()` (`0x18160ddd`).

This evidence comes from a public node, over the public internet, with nothing of yours involved.

---

## 3. The repository's own proof script

The repository ships a script that gathers every on-chain fact in one pass and cross-checks it against `deployment/deployed.json`:

```bash
npx hardhat run deployment/scripts/proveDeployment.js --network sepolia
```

Expected output:

```
=== Network ===
  configured network : sepolia
  chain ID           : 11155111 (Sepolia public testnet)
  current block      : 12428396

=== Deployed bytecode ===
  address            : 0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5
  bytecode size      : 6199 bytes
  A contract is deployed at this address.

=== Token state (read live from the contract) ===
  name               : THS42
  symbol (ticker)    : SKS
  decimals           : 18
  totalSupply        : 1000000000000000000000 (1000.0 SKS)
  MAX_SUPPLY         : 10000000000000000000000000 (10000000.0 SKS)
  owner              : 0x4e390283bb2Eb8Cb74E48A5E77D412b69a39c8A4
  contract ETH reserve: 0.0 ETH

=== Consistency with the repository ===
  OK    chain ID matches deployed.json
  OK    token name contains "42" (subject requirement)
  OK    owner matches the recorded deployer
  OK    totalSupply is within MAX_SUPPLY

All checks passed: the token is live on the public testnet.
```

Every printed value is fetched over RPC. The `chain ID 11155111` line is the key one: it is **Sepolia's** identifier. A local Hardhat node would report `31337`.

---

## 4. A live demo: see the state change on a public chain

Reading state proves the contract exists. **Writing** state proves it is usable — and leaves a permanent public record a reviewer can open afterwards.

### Preparation

1. MetaMask switched to **Sepolia**.
2. A little test ETH from a [faucet](https://sepolia-faucet.pk910.de/).
3. The token imported into MetaMask (see [usage.md](usage.md)).

### The demonstration, step by step

**Step 1 — Record the starting point.** Run the proof script (section 3) and note `totalSupply` and the ETH reserve. Or read them on the explorer.

**Step 2 — Buy tokens.** On the explorer's **Write Contract** tab, connect MetaMask, call `buyTokens` with `0.001` ETH. Confirm in MetaMask.

**Step 3 — Show the transaction.** MetaMask gives a transaction hash. Open it on the explorer: block number, sender, timestamp and status are public and permanent.

**Step 4 — Observe the change.** Re-run the proof script. `totalSupply` rose by `1000000000000000` base units — 0.001 ETH is 10^15 wei, and 1 wei creates 1 base unit, so that is 0.001 SKS, and `contract ETH reserve` rose to `0.001 ETH`. MetaMask shows the new THS42 balance.

**Step 5 — Sell them back.** Call `sellTokens` with `1000000000000000` as `amount`. The tokens are burned, the ETH comes back. Re-run the script: supply and reserve return to their previous values.

**Step 6 — Demonstrate the access control.** From an address that is **not** the owner, call `mint`. The transaction is rejected with `OwnableUnauthorizedAccount`. This shows on-chain what the test suite asserts locally.

### What this sequence demonstrates

- The contract **accepts and processes real transactions** on a public chain.
- Mint and burn work, and `totalSupply` moves accordingly.
- The ETH reserve genuinely backs sales.
- **Privileges are enforced by the chain**, not by any client-side check.

---

## 5. Verifying the source code (remaining step)

The source code is **not yet published** on Etherscan. Until it is:

- the explorer shows bytecode only, so nobody can read the code there;
- the **Read Contract** / **Write Contract** tabs are unavailable, which makes the section 4 demo much harder.

To publish it:

```bash
# 1. Get an API key: https://etherscan.io/myapikey
# 2. Put it in .env as ETHERSCAN_API_KEY (34 alphanumeric characters)
# 3. Publish the source, without redeploying and without spending gas:
npx hardhat run deployment/scripts/verifyDeployed.js --network sepolia
```

Once done, the **Contract** tab shows a green check mark and the full source.

Verification is itself a strong proof: Etherscan **recompiles the source from the repository and compares the resulting bytecode to what is deployed**. A green check mark means the code in this repository is provably the code running at that address.

| Error | Cause | Fix |
| --- | --- | --- |
| `Invalid API Key (#err2)` | Key missing, truncated or malformed | A valid key is 34 alphanumeric characters, no quotes or spaces |
| `Fail - Unable to verify` | Constructor arguments differ | They must match `deployment/deployed.json` exactly |
| `Already Verified` | Already published | Nothing to do, this is the desired outcome |

---

## Evidence summary

| # | Evidence | Needs | Proves |
| --- | --- | --- | --- |
| 1 | Explorer page + token page | A browser | A contract exists on Sepolia and is a valid ERC-20 with ticker `SKS` |
| 2 | `curl` against a public RPC node | A terminal | Bytecode and token state, read from a third-party node |
| 3 | `proveDeployment.js` | The repository | Chain ID 11155111, live state, consistency with the repo |
| 4 | Buy / sell / rejected mint | MetaMask + test ETH | The contract processes real transactions and enforces its access rules |
| 5 | Etherscan verification | An API key | The deployed bytecode provably matches this repository's source |
