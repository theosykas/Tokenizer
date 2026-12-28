# Using the THS42 token

A step-by-step guide to holding and trading THS42. No Solidity knowledge required.

> **Nothing real is at stake.** THS42 lives on Sepolia, a test network. The ETH involved is free and worthless.

---

## Prerequisites

| | |
| --- | --- |
| A wallet | [MetaMask](https://metamask.io/) (browser extension) |
| A network | **Sepolia** |
| Some gas | A little Sepolia test ETH |
| The token address | `0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5` |

---

## Step 1 — Switch MetaMask to Sepolia

1. Open MetaMask.
2. Click the network selector, top left.
3. Enable **"Show test networks"** if needed.
4. Pick **Sepolia**.

## Step 2 — Get test ETH

Gas is paid in ETH on every transaction, test network included.

1. Copy your public address (`0x…`) from MetaMask.
2. Open a faucet, for example the [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de/).
3. Paste the address, start mining, then claim the ETH.
4. Check the balance in MetaMask with the network set to Sepolia.

## Step 3 — Add THS42 to MetaMask

MetaMask does not show custom tokens automatically.

1. **Tokens** tab → **Import tokens** → **Custom token**.
2. Paste the contract address: `0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5`.
3. The symbol (`SKS`) and decimals (`18`) fill in automatically.
4. Confirm.

THS42 now appears in your token list with your balance.

---

## Step 4 — Interact with the contract from Etherscan

Everything can be done from the explorer, with nothing to install.

Open: **https://sepolia.etherscan.io/address/0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5**

Then the **Contract** tab:

- **Read Contract** — inspect state (balances, supply, owner). Free, no transaction.
- **Write Contract** — perform actions. Requires **Connect to Web3** to link MetaMask, and costs gas.

> These sub-tabs only appear once the source code is verified. See [deployment-proof.md](deployment-proof.md#5-verifying-the-source-code-remaining-step).

### Check a balance (read)

**Read Contract** → `balanceOf` → paste an address → **Query**.

The result is in **base units**. Divide by 10¹⁸ to get THS42:

```
1000000000000000000000  ÷ 10^18  =  1,000 THS42
```

### Buy tokens

**Write Contract** → `buyTokens`:

1. In the `payableAmount (ether)` field, enter the amount of ETH to send — for example `0.001`.
2. Click **Write** and confirm in MetaMask.

You receive as many base units as wei you sent:

```
0.001 ETH  =  1,000,000,000,000,000 wei  →  1,000,000,000,000,000 base units
           =  0.001 THS42
```

> `buyTokens` is open to **any address**, with no prior authorisation.

### Sell tokens

**Write Contract** → `sellTokens`:

1. In the `amount` field, enter the amount **in base units** (not in THS42).
2. Click **Write** and confirm.

The tokens are burned and the matching ETH is sent back to you.

> The sale reverts with `Reserve d'ETH insuffisante` if the contract does not hold enough ETH — which is the case for tokens that came from `mint` or from the initial supply, as those have no ETH backing. See the [whitepaper](whitepaper.md#44-the-reserve-and-its-accepted-limit).

### Transfer tokens

Two options:

- **From MetaMask** — select THS42, click **Send**, enter the recipient and amount.
- **From Etherscan** — **Write Contract** → `transfer` → fill in `to` and `amount` (in base units).

### Delegate spending (`approve` / `transferFrom`)

The standard ERC-20 trio lets a third party (an exchange, another contract) move your tokens on your behalf, up to a limit you set:

1. `approve(spender, amount)` — you authorise `spender` to spend up to `amount`.
2. `allowance(your_address, spender)` — shows the remaining authorised amount.
3. `transferFrom(you, recipient, amount)` — called by `spender`, within that limit.

---

## Common error messages

| Message | Cause | What to do |
| --- | --- | --- |
| `Le Montant doit etre positif` | `buyTokens` called with 0 ETH | Enter a strictly positive amount |
| `Le montant doit etre positif` | `sellTokens(0)` | Enter a strictly positive amount |
| `Solde insufisant` | Selling more than you hold | Check your balance with `balanceOf` |
| `Reserve d'ETH insuffisante` | The contract holds too little ETH | Wait for purchases, or sell a smaller amount |
| `Max supply exceeded` | The operation would exceed 10,000,000 THS42 | Lower the amount |
| `OwnableUnauthorizedAccount` | `mint` called by a non-owner address | Owner-only operation |
| *insufficient funds for gas* | Not enough test ETH | Go back to the faucet (step 2) |

> Revert messages are in French because they are part of the deployed bytecode and cannot be changed without redeploying. See [security.md](security.md#35-key-protection).

---

## Checking an operation

Every transaction is public. From the **Transactions** tab of the contract on Etherscan, or from your MetaMask history, you can find the sender, the amount and the status.

ERC-20 events make each movement readable:

- a **purchase** shows as a `Transfer` from `0x000…000` (mint);
- a **sale** shows as a `Transfer` to `0x000…000` (burn);
- a **transfer** shows as a `Transfer` between two addresses.
