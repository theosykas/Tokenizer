# Whitepaper: THS42 (`SKS`)

## What the token represents

THS42 is an ERC-20 **demonstration token** built for the 42 *Tokenizer* project. It lives on the Ethereum **Sepolia** test network and has no monetary value.

It represents a unit redeemable against an ETH reserve held by the contract. The contract works like a vending machine: anyone can deposit ETH to create tokens, and any holder can burn tokens to get ETH back, as long as the reserve is sufficient.

| Parameter | Value |
| --- | --- |
| Name / ticker | THS42 / `SKS` |
| Standard | ERC-20 (OpenZeppelin v5) |
| Network | Ethereum Sepolia (chain ID `11155111`) |
| Decimals | 18 |
| Initial supply | 1,000 THS42, minted to the owner |
| Maximum supply | 10,000,000 THS42 |
| Rate | 1 wei = 1 base unit (1 ETH = 1 THS42) |

## Tokenomics

### Immutable cap

`MAX_SUPPLY` is a `constant` baked into the bytecode. The constructor, `mint` and `buyTokens` all check it before creating tokens, so nobody can exceed it, not even the owner.

### Fixed rate

The rate is deliberately trivial: the project demonstrates an issuance and redemption mechanism, not a valuation.

### Reserve and accepted limit

ETH sent through `buyTokens` forms the reserve that pays for sales. The initial supply and tokens created by `mint` are **not backed by ETH**, yet can be sold like any other.

The owner can therefore empty the reserve. For example, if a buyer deposits 0.001 ETH and the owner then sells 0.001 THS42 from the initial supply, the buyer's own sale reverts until new ETH comes in. **Buyers must trust the owner.** This is acceptable here only because the ETH is worthless test ETH.

## Security

### Rights and privileges

| Function | Access | Checks |
| --- | --- | --- |
| `transfer`, `approve`, `transferFrom` | anyone | Balance and allowance (OpenZeppelin) |
| `buyTokens` | anyone | Amount > 0, `MAX_SUPPLY` |
| `sellTokens` | any holder | Amount > 0, balance, reserve |
| `mint` | **owner only** | `onlyOwner`, `MAX_SUPPLY` |
| `transferOwnership`, `renounceOwnership` | **owner only** | `onlyOwner` |

The owner **cannot** exceed the cap, move another holder's tokens without an allowance, burn them, or freeze or pause anything. There is no withdrawal function, but the owner can drain the reserve as described above.

The main ownership rules are covered by the *ownership and privileges* block in `code/tests/THS42.ts`.

### Protections

- **Overflow**: Solidity 0.8 reverts automatically.
- **Reentrancy**: `sellTokens` follows Checks-Effects-Interactions. Tokens are burned before the ETH is sent, so a reentrant call sees the balance already debited.
- **Sending ETH**: `call` is used instead of `transfer`, which is limited to 2300 gas, and its result is checked.
- **Keys**: the private key stays in `.env`, which is ignored by git.

### Known limits and hardening

| Limit | What production would need |
| --- | --- |
| Tokens not backed by ETH | Back every token, for example with a payable `mint` |
| One private key holds the `mint` privilege | Move ownership to a multisig (the subject's bonus) |
| Reentrancy protection relies on ordering only | Add `ReentrancyGuard` |
| No dedicated purchase and sale events | Emit them (`Transfer` already traces both) |
| No emergency pause | Deliberate: it would be one more owner privilege |
| No external audit | Audit before any mainnet deployment |
