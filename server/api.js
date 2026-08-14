/**
 * Token Ledger API
 * ------------------------------------------------------------------
 * A small Express router that exposes the in-memory TokenLedger
 * "contract" over REST endpoints. This is what the shared project
 * (RentVerse test_demo) integrates with instead of talking to a
 * real blockchain node directly — keeping the smart-contract logic
 * swappable later (e.g. behind ethers.js) without touching the
 * frontend.
 *
 * Mount this router in your existing Express app, e.g.:
 *
 *   const tokenLedgerRouter = require("./server/api");
 *   app.use("/api/token", tokenLedgerRouter);
 */

const express = require("express");
const { TokenLedger, InsufficientBalanceError, InvalidAddressError, InvalidAmountError } = require("../contracts/TokenLedger");

const router = express.Router();

// Single shared ledger instance for this demo/API process.
const ledger = new TokenLedger({
  name: "RentVerse Token",
  symbol: "RVT",
  decimals: 18,
  owner: "0xOWNER0000000000000000000000000000000001",
});

function handleContractError(res, err) {
  if (
    err instanceof InsufficientBalanceError ||
    err instanceof InvalidAddressError ||
    err instanceof InvalidAmountError
  ) {
    return res.status(400).json({ success: false, error: err.message, type: err.name });
  }
  if (err.message && err.message.startsWith("Only the owner")) {
    return res.status(403).json({ success: false, error: err.message, type: "Unauthorized" });
  }
  console.error(err);
  return res.status(500).json({ success: false, error: "Internal server error" });
}

// GET /api/token/info — contract metadata
router.get("/info", (req, res) => {
  res.json({ success: true, data: ledger.getInfo() });
});

// POST /api/token/mint  { to, amount, caller? }
router.post("/mint", (req, res) => {
  try {
    const { to, amount, caller } = req.body;
    const result = ledger.mint(to, Number(amount), caller ? { caller } : {});
    res.json({ success: true, data: result });
  } catch (err) {
    handleContractError(res, err);
  }
});

// POST /api/token/transfer  { from, to, amount }
router.post("/transfer", (req, res) => {
  try {
    const { from, to, amount } = req.body;
    const result = ledger.transfer(from, to, Number(amount));
    res.json({ success: true, data: result });
  } catch (err) {
    handleContractError(res, err);
  }
});

// GET /api/token/balance/:address
router.get("/balance/:address", (req, res) => {
  try {
    const balance = ledger.balanceOf(req.params.address);
    res.json({ success: true, data: { address: req.params.address, balance } });
  } catch (err) {
    handleContractError(res, err);
  }
});

// GET /api/token/history?address=0x...
router.get("/history", (req, res) => {
  try {
    const { address } = req.query;
    const history = ledger.getHistory(address || null);
    res.json({ success: true, data: history });
  } catch (err) {
    handleContractError(res, err);
  }
});

module.exports = router;
module.exports.ledger = ledger; // exported for tests
