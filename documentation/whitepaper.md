# Whitepaper — THS42 (`SKS`)

## 1. Summary

**THS42** is an ERC-20 token deployed on the Ethereum **Sepolia** test network. It was built for the 42 *Tokenizer* project, whose goal is to create a digital asset that complies with a public blockchain standard and to demonstrate how it works.

THS42 is a **demonstration utility token**. It represents no real-world asset, grants no financial rights and carries no monetary value: it lives on a test network whose ETH is obtained for free.

## 2. What the token represents

THS42 represents a **unit of value redeemable against an ETH reserve held by the contract itself**.

The contract behaves like a vending machine:

- anyone can **issue** THS42 by depositing ETH;
- any holder can **redeem** their ETH by destroying THS42.

This deliberately minimal mechanism is enough to demonstrate the three fundamental token operations: creation (`mint`), transfer (`transfer`) and destruction (`burn`).

## 3. Characteristics

| Parameter | Value |
| --- | --- |
| Name | THS42 |
| Ticker | `SKS` |
| Standard | ERC-20 (OpenZeppelin v5) |
| Decimals | 18 |
| Initial supply | 1,000 THS42 |
| Maximum supply | 10,000,000 THS42 |
| Network | Ethereum Sepolia (chain ID `11155111`) |
| Address | `0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5` |

The name contains **42**, as required by the subject.

## 4. Tokenomics

### 4.1 An immutable cap

`MAX_SUPPLY` is 10,000,000 THS42 and is declared `constant` in Solidity: its value is baked into the bytecode at compile time. **No function can change it or mint past it**, not even for the owner. Every issuance path (`mint`, `buyTokens`, the constructor) checks the cap before creating a single token.

This is the core guarantee offered to holders: dilution is bounded, and that bound is publicly verifiable on the explorer.

### 4.2 Initial distribution

At deployment, 1,000 THS42 are minted to the owner. This initial supply is used for demonstrations (transfers, access-control checks). It is **not backed by ETH** — see section 4.4.

### 4.3 The exchange rate

The contract applies a fixed and deliberately trivial rate:

```
1 wei sent        →  1 base unit of THS42 created
1 base unit burned →  1 wei returned
```

In readable units: **1 ETH ↔ 1 THS42**.

This rate is not a valuation. The project demonstrates an issuance and redemption *mechanism*, not an economic model. An arbitrary price (or a price oracle) would have added complexity without demonstrating anything further about the ERC-20 standard.

### 4.4 The reserve and its accepted limit

ETH sent through `buyTokens()` stays in the contract and forms the **reserve** that backs redemptions. `sellTokens()` only executes if the reserve is sufficient:

```solidity
require(address(this).balance >= amount, "Reserve d'ETH insuffisante");
```

Two sources of tokens are **not** backed by ETH: the initial supply, and tokens created through `mint()`. Those tokens are transferable, but cannot be sold back to the contract while the reserve does not cover them — the transaction then reverts cleanly, without ever draining other holders' reserve.

This is an **accepted and documented limit**, not a bug: it follows from the choice to keep an owner-restricted `mint` function. The contract protects the invariant that matters — *the reserve can never be over-drawn* — rather than claiming full backing. See [security.md](security.md).

## 5. Token lifecycle

```
                  buyTokens()  (N wei)
   User ─────────────────────────────────►  Contract
      ▲                                        │
      │                                        │ _mint(buyer, N)
      │          N base units of THS42         │
      └────────────────────────────────────────┘

                  transfer() / transferFrom()
   Holder A ◄────────────────────────────►  Holder B

                  sellTokens(N)
   Holder ───────────────────────────────►  Contract
      ▲                                        │ _burn(holder, N)
      │                 N wei                  │
      └────────────────────────────────────────┘
```

All of these emit the standard ERC-20 events (`Transfer`, `Approval`), making them traceable on the explorer with no extra tooling. An issuance reads as a `Transfer` from the zero address; a destruction as a `Transfer` to the zero address.

## 6. Governance

A single address is privileged: the **owner**, set at deployment through `Ownable` (OpenZeppelin).

| Owner capability | |
| --- | --- |
| Create tokens via `mint` | ✅ within `MAX_SUPPLY` |
| Transfer or renounce ownership | ✅ |
| Change `MAX_SUPPLY` | ❌ impossible, the value is `constant` |
| Move another holder's tokens | ❌ impossible without a prior `approve` |
| Freeze, block or burn others' tokens | ❌ no such function exists |
| Withdraw ETH from the reserve | ❌ no withdrawal function exists |

The absence of a withdrawal function is deliberate: ETH deposited by buyers can leave the contract **only through `sellTokens`**, to a holder who destroys their tokens in exchange. The owner cannot siphon the reserve.

## 7. Roadmap

This token is an educational project and is not intended for mainnet. Going to production would require, at a minimum: an external audit, an explicit `ReentrancyGuard` on `sellTokens`, dedicated events for purchases and sales, and moving ownership to a **multisig** (the subject's bonus part).
