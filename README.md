# Tokenizer — THS42 (`SKS`)

An **ERC-20** token deployed on the **Ethereum Sepolia** public test network, built with Solidity, OpenZeppelin and Hardhat.

This README explains **the choices made and why**. Detailed usage documentation lives in [`documentation/`](documentation/).

---

## The deployed token

| | |
| --- | --- |
| **Name** | THS42 |
| **Ticker / symbol** | `SKS` |
| **Standard** | ERC-20 (OpenZeppelin v5) |
| **Network** | Ethereum **Sepolia** (public testnet, chain ID `11155111`) |
| **Contract address** | `0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5` |
| **Decimals** | 18 |
| **Initial supply** | 1,000 THS42 |
| **Maximum supply** | 10,000,000 THS42 (immutable cap) |
| **Owner / deployer** | `0x4e390283bb2Eb8Cb74E48A5E77D412b69a39c8A4` |

**Explorer:** https://sepolia.etherscan.io/address/0x4a2F8fe7543b8447CE7BF9ec7354E8D82862CCE5

To verify the deployment yourself, see [`documentation/deployment-proof.md`](documentation/deployment-proof.md).

> No real value is at stake: Sepolia is a test network, and the ETH used comes from a free faucet.

---

## Repository layout

```
.
├── README.md             # this file: the choices and their rationale
├── code/                 # the token's code
│   ├── contracts/        #   THS42.sol — the smart contract
│   └── tests/            #   THS42.ts  — the test suite
├── deployment/           # everything needed to deploy
│   ├── scripts/          #   deploy.js, verifyDeployed.js, proveDeployment.js
│   ├── utils/            #   verify.ts, logger.ts
│   ├── deployed.json     #   deployment record (address, network, chain ID)
│   └── HardHat.md        #   Hardhat command cheat sheet
├── documentation/        # project documentation (whitepaper, usage, security, proof)
└── hardhat.config.ts     # Hardhat configuration (networks, paths, compiler)
```

---

## The choices, and why

### Why Ethereum / Sepolia rather than BNB Chain?

The subject leaves the blockchain choice open. ERC-20 on Ethereum is the most documented and most widely supported token standard (wallets, explorers, tooling), which keeps the number of unknowns down on a first Web3 project.

**Sepolia** is the recommended public Ethereum testnet today: it behaves like mainnet, but its ETH is free from a faucet. The subject explicitly forbids using real money, so a testnet is the only option.

### Why Solidity + OpenZeppelin?

Solidity is the EVM's native language. For the ERC-20 part, the contract inherits the **OpenZeppelin** implementation rather than rewriting the standard:

- it is the reference implementation, audited and heavily used in production;
- hand-writing `transfer`, `approve` and `allowance` adds nothing and multiplies the risk of bugs;
- inheritance guarantees strict standard compliance, hence compatibility with MetaMask and explorers.

The project-specific code is limited to what is actually project-specific: the supply cap, the restricted mint, and buying and selling.

### Why Hardhat rather than Remix?

Remix is convenient for prototyping, but everything there is done by hand in a browser. **Hardhat** makes it possible to version the whole chain in the repository: compilation, automated tests, a reproducible deployment script and explorer verification. That is what lets a third party replay the project from the repository alone.

### Why a supply cap (`MAX_SUPPLY`)?

Without a cap, the owner could mint indefinitely and dilute every holder. `MAX_SUPPLY` is a `constant`: its value is baked into the bytecode and **no function can change it or mint past it**, not even for the owner. That is a guarantee anyone can check on the explorer.

### Why 18 decimals?

Solidity does not handle fractional numbers. The ERC-20 convention (and ETH's own) is to store amounts in their smallest unit with 18 decimals, which makes fractional tokens representable. It is also what wallets expect by default.

```
1 THS42   = 1 × 10^18 base units
0.5 THS42 = 5 × 10^17 base units
```

### Why `buyTokens` / `sellTokens`?

The subject asks to **demonstrate the token through minimal actions**. These two functions make a full demonstration possible from the explorer alone, with no dApp or frontend:

- `buyTokens()` — payable, **open to anyone**: sending `N` wei creates `N` base units of THS42 for the caller;
- `sellTokens(amount)` — **open to any holder**: burns `amount` and returns `amount` wei.

The rate is deliberately trivial — **1 wei = 1 base unit** — because this project demonstrates a mechanism, not a valuation. An arbitrary price would have added complexity without demonstrating anything more.

### Why `Ownable` and a restricted `mint`?

The subject stresses access rights. The contract draws a clear line between two levels:

| Function | Who can call it |
| --- | --- |
| `transfer`, `approve`, `transferFrom`, `buyTokens`, `sellTokens` | anyone |
| `mint`, `transferOwnership`, `renounceOwnership` | owner only |

`mint` is the only privileged function, and it stays bounded by `MAX_SUPPLY`. The owner has **no power over other holders' tokens**: they cannot transfer, freeze or burn them. All of this is covered by the test suite.

The full security model is documented in [`documentation/security.md`](documentation/security.md).

---

## Running the project

Requirements: Node.js 22+, a MetaMask wallet with Sepolia test ETH, an RPC key (Alchemy/Infura) and an Etherscan API key.

```bash
npm install
cp .env.example .env     # then fill in PRIVATE_KEY, SEPOLIA_RPC_URL, ETHERSCAN_API_KEY
npx hardhat compile
npx hardhat test                                                    # 19 tests
npx hardhat run deployment/scripts/deploy.js --network sepolia      # deploy + verify
```

> `.env` holds a private key and is **never** committed (it is in `.gitignore`). Use a wallet dedicated to testing, never one holding real funds.

The full procedure is detailed in [`documentation/deployment.md`](documentation/deployment.md).

---

## Documentation

| Document | Contents |
| --- | --- |
| [`documentation/README.md`](documentation/README.md) | Index and overview |
| [`documentation/whitepaper.md`](documentation/whitepaper.md) | What the token represents, tokenomics, lifecycle |
| [`documentation/usage.md`](documentation/usage.md) | Using the token: MetaMask, buying, selling, transferring |
| [`documentation/deployment-proof.md`](documentation/deployment-proof.md) | Proving the token is live on the public testnet |
| [`documentation/deployment.md`](documentation/deployment.md) | Reproducing the deployment and verification |
| [`documentation/security.md`](documentation/security.md) | Rights, privileges, known limits |
| [`documentation/erc20.md`](documentation/erc20.md) | Background: ERC-20, Hardhat, Sepolia, MetaMask |

---

## A note on revert strings

The `require` messages in the contract are in French. They are part of the **bytecode deployed** at `0x4a2F…CCE5`: changing them would change the bytecode, so the published source would no longer match the deployed contract and Etherscan verification would fail. They are kept as-is deliberately. All comments and documentation are in English.
