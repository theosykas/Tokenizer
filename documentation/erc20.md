# Background: ERC-20, Hardhat, Sepolia and MetaMask

Reference notes on the concepts and tools this project relies on.

## ERC-20

ERC-20 is the most widely adopted token standard on Ethereum, and the basis of many cryptocurrencies.

It defines a common set of rules: every ERC-20 token exposes the same functions and behaves the same way. That makes them compatible with wallets (such as MetaMask), exchanges and dApps (decentralised applications).

An ERC-20 token is a **smart contract** that:

- keeps a ledger of balances (who owns how much);
- exposes standardised functions to move tokens around.

### Mandatory functions

| Function | Role |
| --- | --- |
| `totalSupply()` | Total number of tokens in existence |
| `balanceOf(account)` | Balance of an address |
| `transfer(to, amount)` | Send your own tokens to another address |
| `approve(spender, amount)` | Allow an address to spend up to a given amount of your tokens |
| `allowance(owner, spender)` | How much `spender` may still spend on behalf of `owner` |
| `transferFrom(from, to, amount)` | Move tokens from `from` to `to`, within the approved limit |

### The `approve` / `allowance` / `transferFrom` trio

It lets a contract (an exchange, for instance) move tokens on behalf of their owner:

1. Alice calls `approve(platform, 100)`.
2. `allowance(alice, platform)` returns 100.
3. The platform calls `transferFrom(alice, bob, 40)`.
4. `allowance(alice, platform)` now returns 60.

### Decimals

Solidity has no decimal numbers. A token with 18 decimals therefore stores everything in its smallest unit:

```text
1 token   = 1 * 10^18 units
0.5 token = 5 * 10^17 units
```

### Installing OpenZeppelin

OpenZeppelin provides a ready-made, widely used ERC-20 implementation:

```bash
npm install @openzeppelin/contracts
```

## Hardhat

An Ethereum development environment: compiles, tests and deploys smart contracts. It provides a local blockchain (fast, free, private) and can also deploy to a public network (Sepolia, mainnet).

## Sepolia

Ethereum's public test network, recommended for testing applications.

- On mainnet, every deployment and every state-changing transaction costs gas, paid in real ETH.
- Sepolia behaves almost identically, but with test ETH that has no financial value and is obtained for free from a faucet.
- The network is shared: contracts and transactions are visible to everyone.

## Usual progression

Hardhat (local) → Sepolia (testnet) → Mainnet (production)

## Getting test ETH with MetaMask

1. In MetaMask, copy your **public address** (`0x…`).
2. Open the [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de/) and paste the address.
3. Start mining, then stop once the minimum is reached.
4. Claim the ETH.
5. Check the balance in MetaMask with the network filter set to **Sepolia**.

## What each piece does

| Piece | Role |
| --- | --- |
| **Sepolia** | The test network (the blockchain) where the contract lives and executes |
| **MetaMask** | The wallet: holds the private key, signs transactions and pays gas |
| **Alchemy** | The RPC node: receives Hardhat's requests and forwards them to the Sepolia network |
| **Hardhat** | Local tooling: compiles, tests, deploys and verifies |
| **Etherscan** | The explorer: shows the contract, its verified source code and its transactions |

## Checking the deployed contract

https://sepolia.etherscan.io/address/0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5
