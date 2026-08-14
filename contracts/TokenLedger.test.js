const { TokenLedger, InsufficientBalanceError } = require("./TokenLedger");

function assert(cond, msg) {
  if (!cond) throw new Error("FAILED: " + msg);
  console.log("PASS: " + msg);
}

function run() {
  const owner = "0xOWNER";
  const alice = "0xALICE";
  const bob = "0xBOB";

  const ledger = new TokenLedger({ name: "Test", symbol: "TST", owner });

  // Mint
  const mintResult = ledger.mint(alice, 100);
  assert(mintResult.success === true, "mint returns success");
  assert(ledger.balanceOf(alice) === 100, "alice balance is 100 after mint");
  assert(ledger.totalSupply === 100, "totalSupply is 100 after mint");

  // Transfer
  const transferResult = ledger.transfer(alice, bob, 40);
  assert(transferResult.success === true, "transfer returns success");
  assert(ledger.balanceOf(alice) === 60, "alice balance is 60 after transfer");
  assert(ledger.balanceOf(bob) === 40, "bob balance is 40 after transfer");

  // Insufficient balance
  let threw = false;
  try {
    ledger.transfer(bob, alice, 1000);
  } catch (err) {
    threw = err instanceof InsufficientBalanceError;
  }
  assert(threw, "transfer throws InsufficientBalanceError when overdrawing");

  // Only owner can mint
  threw = false;
  try {
    ledger.mint(bob, 10, { caller: bob });
  } catch (err) {
    threw = /Only the owner/.test(err.message);
  }
  assert(threw, "mint rejects non-owner caller");

  // History
  const history = ledger.getHistory(alice);
  assert(history.length === 2, "alice history has 2 entries (mint + transfer)");

  console.log("\nAll TokenLedger tests passed.");
}

run();
