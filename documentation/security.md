# Security: ownership, privileges and limits

The subject explicitly asks to address "all aspects of security such as ownership or privileges". This document lists the contract's access model, the protections in place, and the limits that are knowingly accepted.

---

## 1. Who can do what

| Function | Access | Guard |
| --- | --- | --- |
| `transfer`, `approve`, `transferFrom` | anyone | OpenZeppelin implementation; balance and allowance checked |
| `buyTokens()` | anyone | `msg.value > 0` and `MAX_SUPPLY` |
| `sellTokens(amount)` | any holder | amount > 0, sufficient balance, sufficient reserve |
| `mint(to, amount)` | **owner only** | `onlyOwner` + `MAX_SUPPLY` |
| `transferOwnership`, `renounceOwnership` | **owner only** | `onlyOwner` (OpenZeppelin) |

`buyTokens` and `sellTokens` are **deliberately open**: a token that only its owner could buy or sell would not be usable. `mint` is the single privileged function.

## 2. What the owner cannot do

This is the most important part of the access model.

| | |
| --- | --- |
| Exceed `MAX_SUPPLY` | ❌ `constant` baked into the bytecode, checked on every minting path |
| Move another holder's tokens | ❌ `transferFrom` requires an allowance granted by that holder |
| Freeze, block or seize tokens | ❌ no such function exists |
| Burn someone else's tokens | ❌ `_burn` is only ever called on `msg.sender`, inside `sellTokens` |
| Withdraw ETH from the reserve | ❌ no withdrawal function exists |
| Pause the contract | ❌ intentionally not implemented |

The absence of a withdrawal function is a deliberate choice: ETH deposited by buyers can leave the contract **only** through `sellTokens`, to a holder who burns their tokens in exchange. The owner has no path to drain the reserve.

These properties are covered by the test suite (`code/tests/THS42.ts`, *ownership and privileges* block):

- `rejects a mint from a non-owner address`
- `rejects a mint above MAX_SUPPLY, even for the owner`
- `transfers ownership and revokes the former owner's rights`
- `grants the owner no privilege over other holders' tokens`

## 3. Implemented protections

### 3.1 Overflow / underflow

The contract targets Solidity `^0.8.20`. Since 0.8, arithmetic overflows **revert the transaction automatically** instead of wrapping silently. No `SafeMath` library is needed.

### 3.2 Supply cap

All three minting paths check the cap **before** creating any token:

```solidity
// constructor
require(supplyInBaseUnits <= MAX_SUPPLY, "Initial supply exceeds max supply");
// mint
require(totalSupply() + amount <= MAX_SUPPLY, "Max supply exceeded");
// buyTokens
require(totalSupply() + msg.value <= MAX_SUPPLY, "Max supply exceeded");
```

### 3.3 Reentrancy: the Checks-Effects-Interactions pattern

`sellTokens` is the only function that sends ETH, so the only one exposed to reentrancy. It strictly follows the **CEI** pattern:

```solidity
function sellTokens(uint256 amount) external {
    // 1. CHECKS — validate every condition first
    require(amount > 0, "Le montant doit etre positif");
    require(balanceOf(msg.sender) >= amount, "Solde insufisant");
    require(address(this).balance >= amount, "Reserve d'ETH insuffisante");

    // 2. EFFECTS — state is modified BEFORE any external call
    _burn(msg.sender, amount);

    // 3. INTERACTIONS — the external call comes last
    (bool success, ) = payable(msg.sender).call{value: amount}("");
    require(success, "Echec du transfert d'ETH");
}
```

Tokens are burned **before** the ETH is sent. If a malicious contract called `sellTokens` again from its `receive()`, its balance would already have been debited, so the second call's `require(balanceOf(msg.sender) >= amount)` would fail. Draining the reserve through reentrancy is therefore impossible.

### 3.4 Sending ETH with `call`

`sellTokens` uses `call{value:}` rather than `transfer()` or `send()`. Those two forward only 2300 gas, which breaks transfers to contracts whose `receive()` costs more — a problem introduced by the gas repricing of EIP-1884. The call's success is checked explicitly:

```solidity
require(success, "Echec du transfert d'ETH");
```

### 3.5 Key protection

- The private key and RPC URLs live in `.env`, which is listed in `.gitignore` and **never committed**.
- `.env.example` contains placeholder values only.
- The wallet in use is dedicated to the testnet and holds no real funds.

> **Note on revert strings.** The `require` messages are in French because they are part of the **deployed bytecode** at `0x4a2F…CCE5`. Changing them would change the bytecode, so the published source would no longer match the deployed contract and Etherscan verification would fail. They are kept as-is deliberately; all comments and documentation are in English.

## 4. Known and accepted limits

These are acceptable for an educational testnet project. They would be blocking for a production deployment.

| Limit | Detail | Why it is acceptable here |
| --- | --- | --- |
| **Unbacked tokens** | The initial supply and minted tokens have no ETH counterpart in the reserve | They simply cannot be sold back until the reserve covers them; the transaction reverts cleanly and other holders' reserve stays intact |
| **No explicit `ReentrancyGuard`** | Protection relies on the CEI pattern (§3.3) | CEI is sufficient here; a guard would add defence in depth at some gas cost |
| **Owner is a single EOA key** | One private key holds the `mint` privilege | Compromising it would allow minting up to `MAX_SUPPLY`. This is exactly what the subject's **multisig bonus** addresses |
| **No dedicated events** | No `TokensPurchased` / `TokensSold` | The ERC-20 `Transfer` events emitted by `_mint` and `_burn` already make purchases and sales traceable on the explorer |
| **Fixed 1 wei = 1 base unit rate** | No oracle, no bonding curve | The project demonstrates a mechanism, not a valuation |
| **No emergency pause** | The contract cannot be frozen after an incident | Deliberate: a `Pausable` switch is itself another owner privilege |

## 5. Hardening roadmap

In priority order, for any move towards production:

1. **Move ownership to a multisig** — removes the single point of failure of the owner key *(the subject's bonus part)*.
2. **Add `ReentrancyGuard`** to `sellTokens` — defence in depth on top of CEI.
3. **Emit dedicated events** for purchases and sales — easier indexing and monitoring.
4. **External audit** before any mainnet deployment.
