// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title THS42
/// @notice ERC20 token of the Tokenizer project (ticker SKS), with a capped supply.
/// @dev MAX_SUPPLY is immutable: no function can raise it or mint past it.
///      Inherits the OpenZeppelin implementation rather than reimplementing the
///      standard, so ERC20 compliance is guaranteed by audited code.
contract THS42 is ERC20, Ownable {

	/// @dev Absolute supply cap: 10,000,000 THS42 expressed in base units (18 decimals)
	uint256 public constant MAX_SUPPLY = 10_000_000 * 10 ** 18;

	/// @param initialOwner Admin address and recipient of the initial supply
	/// @param initialSupply Initial supply in whole tokens (e.g. 1000)
	constructor(address initialOwner, uint256 initialSupply)
		ERC20("THS42", "SKS")
		Ownable(initialOwner)
	{
		// Solidity 0.8 reverts the whole transaction on overflow / underflow,
		// so no SafeMath library is needed here.

		// Convert whole tokens -> base units, so fractional amounts such as 1.5 are representable
		uint256 supplyInBaseUnits = initialSupply * 10 ** decimals(); // 18 decimals, same convention as ETH
		require(supplyInBaseUnits <= MAX_SUPPLY, "Initial supply exceeds max supply"); // reverts the whole transaction if false
		_mint(initialOwner, supplyInBaseUnits);
	}

	/// @notice Creates tokens, restricted to the owner
	/// @dev The cap applies to the owner as well: privilege does not bypass MAX_SUPPLY.
	/// @param to Recipient
	/// @param amount Amount in base units (10^18 = 1 token)
	function mint(address to, uint256 amount) external onlyOwner {
		require(totalSupply() + amount <= MAX_SUPPLY, "Max supply exceeded");
		_mint(to, amount);
	}

	/// @notice Buy THS42: 1 wei sent creates 1 base unit of THS42
	/// @dev Deliberately not onlyOwner: any buyer can call this function.
	///      The ETH received stays in the contract and backs future sales.
	function buyTokens() external payable {
		require(msg.value > 0, "Le Montant doit etre positif");
		require(totalSupply() + msg.value <= MAX_SUPPLY, "Max supply exceeded");
		_mint(msg.sender, msg.value);
	}

	/// @notice Sell THS42: tokens are burned and ETH is sent back (1 base unit = 1 wei)
	/// @dev Deliberately not onlyOwner: any token holder can sell their own tokens.
	///      Follows Checks-Effects-Interactions, which makes reentrancy harmless here.
	/// @param amount Amount to sell, in base units
	function sellTokens(uint256 amount) external {
		// Checks: validate every condition before touching state
		require(amount > 0, "Le montant doit etre positif");
		require(balanceOf(msg.sender) >= amount, "Solde insufisant");
		require(address(this).balance >= amount, "Reserve d'ETH insuffisante");

		// Effects: burn before the external call, so a reentrant call sees the debited balance
		_burn(msg.sender, amount);

		// Interactions: `call` rather than `transfer`, which would cap gas at 2300 (EIP-1884)
		(bool success, ) = payable(msg.sender).call{value: amount}("");
		require(success, "Echec du transfert d'ETH");
	}
}
