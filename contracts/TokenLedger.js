/**
 * TokenLedger
 * ------------------------------------------------------------------
 * A simulated smart-contract token ledger. It mimics the core
 * behaviors of an ERC-20-style contract (mint, transfer, balanceOf)
 * WITHOUT any direct blockchain/network dependency. This makes it
 * easy to unit test, run locally, and later swap out for a real
 * on-chain contract (e.g. via ethers.js) behind the same interface.
 *
 * State is kept in memory. Every mutating call returns a "receipt"
 * object shaped like a transaction result, and an internal event
 * log is kept so the API layer can expose transaction history.
 */

class InsufficientBalanceError extends Error {
  constructor(address, requested, available) {
    super(
      `Insufficient balance for ${address}: requested ${requested}, available ${available}`
    );
    this.name = "InsufficientBalanceError";
  }
}

class InvalidAddressError extends Error {
  constructor(address) {
    super(`Invalid address: ${address}`);
    this.name = "InvalidAddressError";
  }
}

class InvalidAmountError extends Error {
  constructor(amount) {
    super(`Invalid amount: ${amount}. Amount must be a positive number.`);
    this.name = "InvalidAmountError";
  }
}

class TokenLedger {
  /**
   * @param {Object} opts
   * @param {string} opts.name - Token name (e.g. "Test Token")
   * @param {string} opts.symbol - Token symbol (e.g. "TST")
   * @param {number} opts.decimals - Decimal precision (default 18)
   * @param {string} opts.owner - Address considered the contract owner/minter
   */
  constructor({ name = "TestToken", symbol = "TST", decimals = 18, owner = "0xOWNER" } = {}) {
    this.name = name;
    this.symbol = symbol;
    this.decimals = decimals;
    this.owner = owner;

    this.totalSupply = 0;
    this.balances = new Map(); // address -> balance
    this.events = []; // { type, from, to, amount, timestamp, txHash }
    this._txCounter = 0;
  }

  // -------------------- internal helpers --------------------

  _assertValidAddress(address) {
    if (typeof address !== "string" || address.trim().length === 0) {
      throw new InvalidAddressError(address);
    }
  }

  _assertValidAmount(amount) {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      throw new InvalidAmountError(amount);
    }
  }

  _generateTxHash() {
    this._txCounter += 1;
    // Deterministic, fake-looking hash for demo purposes (not cryptographic)
    const raw = `${Date.now()}-${this._txCounter}-${Math.random()}`;
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash << 5) - hash + raw.charCodeAt(i);
      hash |= 0;
    }
    return "0x" + Math.abs(hash).toString(16).padStart(16, "0");
  }

  _recordEvent(type, from, to, amount) {
    const event = {
      type,
      from: from || null,
      to: to || null,
      amount,
      timestamp: new Date().toISOString(),
      txHash: this._generateTxHash(),
    };
    this.events.push(event);
    return event;
  }

  // -------------------- core operations --------------------

  /**
   * Mint new tokens to an address. Only the contract owner may mint.
   */
  mint(to, amount, { caller = this.owner } = {}) {
    this._assertValidAddress(to);
    this._assertValidAmount(amount);

    if (caller !== this.owner) {
      throw new Error(`Only the owner (${this.owner}) can mint tokens`);
    }

    const current = this.balances.get(to) || 0;
    this.balances.set(to, current + amount);
    this.totalSupply += amount;

    const event = this._recordEvent("mint", null, to, amount);
    return {
      success: true,
      txHash: event.txHash,
      to,
      amount,
      newBalance: this.balances.get(to),
      totalSupply: this.totalSupply,
    };
  }

  /**
   * Transfer tokens from one address to another.
   */
  transfer(from, to, amount) {
    this._assertValidAddress(from);
    this._assertValidAddress(to);
    this._assertValidAmount(amount);

    const fromBalance = this.balances.get(from) || 0;
    if (fromBalance < amount) {
      throw new InsufficientBalanceError(from, amount, fromBalance);
    }

    this.balances.set(from, fromBalance - amount);
    const toBalance = this.balances.get(to) || 0;
    this.balances.set(to, toBalance + amount);

    const event = this._recordEvent("transfer", from, to, amount);
    return {
      success: true,
      txHash: event.txHash,
      from,
      to,
      amount,
      fromBalance: this.balances.get(from),
      toBalance: this.balances.get(to),
    };
  }

  /**
   * Check the balance of a given address.
   */
  balanceOf(address) {
    this._assertValidAddress(address);
    return this.balances.get(address) || 0;
  }

  /**
   * Return the full transaction/event history, optionally filtered by address.
   */
  getHistory(address = null) {
    if (!address) return [...this.events];
    return this.events.filter((e) => e.from === address || e.to === address);
  }

  /**
   * Snapshot of contract metadata + aggregate state.
   */
  getInfo() {
    return {
      name: this.name,
      symbol: this.symbol,
      decimals: this.decimals,
      owner: this.owner,
      totalSupply: this.totalSupply,
      holderCount: this.balances.size,
    };
  }
}

module.exports = {
  TokenLedger,
  InsufficientBalanceError,
  InvalidAddressError,
  InvalidAmountError,
};
