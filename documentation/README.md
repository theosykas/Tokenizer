# Documentation — THS42 (`SKS`)

Documentation for **THS42**, an ERC-20 token deployed on the Ethereum **Sepolia** test network.

Design choices and their rationale are in the [root README](../README.md). This folder explains **how the token works and what is needed to use it**.

## Where to start

| You want to… | Read |
| --- | --- |
| Understand what the token represents and its economic rules | [whitepaper.md](whitepaper.md) |
| Use the token: add it to MetaMask, buy, sell, transfer | [usage.md](usage.md) |
| **Prove the token is really deployed on the public testnet** | [deployment-proof.md](deployment-proof.md) |
| Redeploy the contract yourself | [deployment.md](deployment.md) |
| Know who holds which rights, and the known limits | [security.md](security.md) |
| Review the fundamentals (ERC-20, Hardhat, Sepolia, MetaMask) | [erc20.md](erc20.md) |

## The contract at a glance

| | |
| --- | --- |
| Name | THS42 |
| Ticker | `SKS` |
| Standard | ERC-20 (OpenZeppelin v5) |
| Network | Ethereum Sepolia — chain ID `11155111` |
| Address | `0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5` |
| Decimals | 18 |
| Initial supply | 1,000 THS42 |
| Maximum supply | 10,000,000 THS42 |
| Owner | `0x4e390283bb2Eb8Cb74E48A5E77D412b69a39c8A4` |

**Explorer:** https://sepolia.etherscan.io/address/0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5

## What you need to use the token

1. An Ethereum-compatible wallet — **MetaMask** works.
2. The wallet switched to the **Sepolia** network.
3. Some **Sepolia test ETH** to pay for gas, free from a [faucet](https://sepolia-faucet.pk910.de/).
4. The contract address above, imported as a custom token.

No real ETH is needed, and no real money is at stake.

## Contract interface

### Standard ERC-20 functions

| Function | Role |
| --- | --- |
| `name()` / `symbol()` / `decimals()` | Token metadata |
| `totalSupply()` | Total tokens in circulation |
| `balanceOf(account)` | Balance of an address |
| `transfer(to, amount)` | Send your own tokens |
| `approve(spender, amount)` | Allow an address to spend your tokens |
| `allowance(owner, spender)` | Remaining approved amount |
| `transferFrom(from, to, amount)` | Move tokens within the approved limit |

### THS42-specific functions

| Function | Access | Role |
| --- | --- | --- |
| `MAX_SUPPLY()` | public read | Immutable cap: 10,000,000 THS42 |
| `buyTokens()` | **anyone**, payable | Send `N` wei → receive `N` base units |
| `sellTokens(amount)` | **any holder** | Burn `amount` → receive `amount` wei |
| `mint(to, amount)` | **owner only** | Create tokens, within `MAX_SUPPLY` |
| `owner()` | public read | Address holding the privileges |
| `transferOwnership(newOwner)` | **owner only** | Transfer the privileges |
