import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

// Initial supply in whole tokens, same value as the one used at deployment.
const INITIAL_SUPPLY = 1000n;

const ONE_TOKEN = 10n ** 18n;

// Test fixture: deploys a fresh contract for every test, so no test depends
// on state left behind by another one.
async function deployTokenFixture() {
	const [owner, addr1, addrBuyer1] = await ethers.getSigners();
	const token = await ethers.deployContract("THS42", [owner.address, INITIAL_SUPPLY]);
	return { token, owner, addr1, addrBuyer1 };
}

describe("\nTHS42 token", function () {

	it("assigns the whole initial supply to the owner", async function () {
		const { token, owner } = await deployTokenFixture();

		expect(await token.balanceOf(owner.address)).to.equal(await token.totalSupply());
	});

	it("exposes the expected ERC20 metadata", async function () {
		const { token } = await deployTokenFixture();

		expect(await token.name()).to.equal("THS42");
		expect(await token.symbol()).to.equal("SKS");
		expect(await token.decimals()).to.equal(18n);
		expect(await token.totalSupply()).to.equal(INITIAL_SUPPLY * ONE_TOKEN);
	});

	it("transfers tokens between two accounts", async function () {
		const { token, owner, addr1 } = await deployTokenFixture();

		await token.transfer(addr1.address, 100n);

		expect(await token.balanceOf(addr1.address)).to.equal(100n);
		expect(await token.balanceOf(owner.address)).to.equal(await token.totalSupply() - 100n);
	});

	// --- Ownership and privileges -----------------------------------------------
	// The subject explicitly asks to address access rights: only the owner can
	// create tokens, and the supply cap binds the owner too.
	describe("\nownership and privileges", function () {

		it("sets the deployer as the owner", async function () {
			const { token, owner } = await deployTokenFixture();

			expect(await token.owner()).to.equal(owner.address);
		});

		it("lets the owner mint", async function () {
			const { token, owner, addr1 } = await deployTokenFixture();

			await token.connect(owner).mint(addr1.address, ONE_TOKEN);

			expect(await token.balanceOf(addr1.address)).to.equal(ONE_TOKEN);
		});

		it("rejects a mint from a non-owner address", async function () {
			const { token, addr1 } = await deployTokenFixture();

			await expect(
				token.connect(addr1).mint(addr1.address, ONE_TOKEN),
			).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
		});

		it("rejects a mint above MAX_SUPPLY, even for the owner", async function () {
			const { token, owner, addr1 } = await deployTokenFixture();

			const remaining = (await token.MAX_SUPPLY()) - (await token.totalSupply());

			await expect(
				token.connect(owner).mint(addr1.address, remaining + 1n),
			).to.be.revertedWith("Max supply exceeded");
		});

		it("rejects an ownership transfer from a non-owner", async function () {
			const { token, addr1 } = await deployTokenFixture();

			await expect(
				token.connect(addr1).transferOwnership(addr1.address),
			).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
		});

		it("transfers ownership and revokes the former owner's rights", async function () {
			const { token, owner, addr1 } = await deployTokenFixture();

			await token.connect(owner).transferOwnership(addr1.address);
			expect(await token.owner()).to.equal(addr1.address);

			// The former owner immediately loses the right to mint.
			await expect(
				token.connect(owner).mint(owner.address, ONE_TOKEN),
			).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
		});

		it("grants the owner no privilege over other holders' tokens", async function () {
			const { token, owner, addr1 } = await deployTokenFixture();

			await token.transfer(addr1.address, ONE_TOKEN);

			// Without a prior approve, not even the owner can move someone else's tokens.
			await expect(
				token.connect(owner).transferFrom(addr1.address, owner.address, ONE_TOKEN),
			).to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
		});
	});

	describe("\nbuying tokens", function () {

		// Sending N wei to the contract must increase the buyer's balance by N base units.
		it("credits the buyer with one base unit per wei sent", async function () {
			const { token, addrBuyer1 } = await deployTokenFixture();

			// 1e15 wei = 0.001 ETH
			const PURCHASE_AMOUNT = 1_000_000_000_000_000n;

			const balanceBefore = await token.balanceOf(addrBuyer1.address);

			await token.connect(addrBuyer1).buyTokens({ value: PURCHASE_AMOUNT });

			const balanceAfter = await token.balanceOf(addrBuyer1.address);

			// Exchange rate: 1 wei = 1 base unit
			expect(balanceAfter - balanceBefore).to.equal(PURCHASE_AMOUNT);
		});

		it("lets any address buy (the function is not restricted)", async function () {
			const { token, addr1, addrBuyer1 } = await deployTokenFixture();

			for (const buyer of [addr1, addrBuyer1]) {
				await token.connect(buyer).buyTokens({ value: 1000n });
				expect(await token.balanceOf(buyer.address)).to.equal(1000n);
			}
		});

		it("credits the contract's ETH reserve on every purchase", async function () {
			const { token, addrBuyer1 } = await deployTokenFixture();
			const PURCHASE_AMOUNT = 1_000_000_000_000_000n;

			await token.connect(addrBuyer1).buyTokens({ value: PURCHASE_AMOUNT });

			expect(await ethers.provider.getBalance(await token.getAddress())).to.equal(PURCHASE_AMOUNT);
		});

		it("rejects a purchase of 0 wei", async function () {
			const { token, addrBuyer1 } = await deployTokenFixture();

			await expect(
				token.connect(addrBuyer1).buyTokens({ value: 0n }),
			).to.be.revertedWith("Le Montant doit etre positif");
		});

		it("rejects a purchase that would exceed MAX_SUPPLY", async function () {
			const { token, addrBuyer1 } = await deployTokenFixture();

			const MAX_SUPPLY = await token.MAX_SUPPLY();
			const overflowPurchaseAmount = MAX_SUPPLY - (await token.totalSupply()) + 1n;

			await expect(
				token.connect(addrBuyer1).buyTokens({ value: overflowPurchaseAmount }),
			).to.be.revertedWith("Max supply exceeded");
		});
	});

	describe("\nselling tokens", function () {

		it("rejects a sale of 0", async function () {
			const { token, owner } = await deployTokenFixture();

			await expect(
				token.connect(owner).sellTokens(0n),
			).to.be.revertedWith("Le montant doit etre positif");
		});

		it("rejects a sale larger than the seller's balance", async function () {
			const { token, owner } = await deployTokenFixture();

			const ownerBalance = await token.balanceOf(owner.address);

			await expect(
				token.connect(owner).sellTokens(ownerBalance + 1n),
			).to.be.revertedWith("Solde insufisant");
		});

		it("returns the ETH, burns the tokens and reduces totalSupply", async function () {
			const { token, addrBuyer1 } = await deployTokenFixture();
			const PURCHASE_AMOUNT = 1_000_000_000_000_000n;

			await token.connect(addrBuyer1).buyTokens({ value: PURCHASE_AMOUNT });
			const supplyAfterBuy = await token.totalSupply();

			await token.connect(addrBuyer1).sellTokens(PURCHASE_AMOUNT);

			expect(await token.balanceOf(addrBuyer1.address)).to.equal(0n);
			// Sold tokens are burned: supply returns to its pre-purchase level.
			expect(await token.totalSupply()).to.equal(supplyAfterBuy - PURCHASE_AMOUNT);
			// The contract's ETH reserve has been paid back in full.
			expect(await ethers.provider.getBalance(await token.getAddress())).to.equal(0n);
		});

		it("rejects a sale when the contract's ETH reserve is insufficient", async function () {
			const { token, owner } = await deployTokenFixture();

			// The owner holds the initial supply, which was minted without any ETH
			// backing it: the contract has no reserve, so the sale must fail.
			await expect(
				token.connect(owner).sellTokens(ONE_TOKEN),
			).to.be.revertedWith("Reserve d'ETH insuffisante");
		});
	});
});
