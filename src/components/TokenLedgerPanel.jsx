import React, { useState, useEffect, useCallback } from "react";

/**
 * TokenLedgerPanel
 * ------------------------------------------------------------------
 * Drop-in React component demonstrating integration with the
 * Token Ledger API (mint / transfer / balance). Intended to be
 * placed into the RentVerse (test_demo) project, e.g. under
 * src/components/TokenLedgerPanel.jsx, and rendered on a
 * dashboard or wallet page.
 *
 * Set REACT_APP_TOKEN_API_URL in your .env if the API isn't at
 * the default http://localhost:4000.
 */

const API_BASE = process.env.REACT_APP_TOKEN_API_URL || "http://localhost:3099/api/token";

export default function TokenLedgerPanel() {
  const [info, setInfo] = useState(null);
  const [address, setAddress] = useState("0xALICE");
  const [balance, setBalance] = useState(null);
  const [mintTo, setMintTo] = useState("0xALICE");
  const [mintAmount, setMintAmount] = useState(100);
  const [transferTo, setTransferTo] = useState("0xBOB");
  const [transferAmount, setTransferAmount] = useState(10);
  const [log, setLog] = useState([]);
  const [error, setError] = useState(null);

  const pushLog = (msg) => setLog((prev) => [msg, ...prev].slice(0, 10));

  const fetchInfo = useCallback(async () => {
    const res = await fetch(`${API_BASE}/info`);
    const json = await res.json();
    if (json.success) setInfo(json.data);
  }, []);

  const fetchBalance = useCallback(async (addr) => {
    const res = await fetch(`${API_BASE}/balance/${addr}`);
    const json = await res.json();
    if (json.success) setBalance(json.data.balance);
  }, []);

  useEffect(() => {
    fetchInfo();
    fetchBalance(address);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMint = async () => {
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/mint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: mintTo, amount: Number(mintAmount) }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      pushLog(`Minted ${mintAmount} to ${mintTo} (tx ${json.data.txHash})`);
      fetchInfo();
      if (mintTo === address) fetchBalance(address);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTransfer = async () => {
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: address, to: transferTo, amount: Number(transferAmount) }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      pushLog(`Transferred ${transferAmount} from ${address} to ${transferTo} (tx ${json.data.txHash})`);
      fetchBalance(address);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="p-6 max-w-xl mx-auto rounded-2xl shadow bg-white space-y-4">
      <h2 className="text-xl font-bold">Token Ledger {info ? `(${info.symbol})` : ""}</h2>

      {info && (
        <div className="text-sm text-gray-600">
          Total Supply: {info.totalSupply} {info.symbol} · Holders: {info.holderCount}
        </div>
      )}

      <div className="space-y-1">
        <label className="text-sm font-medium">Your address</label>
        <div className="flex gap-2">
          <input
            className="border rounded px-2 py-1 flex-1"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <button
            className="px-3 py-1 rounded bg-gray-200"
            onClick={() => fetchBalance(address)}
          >
            Check Balance
          </button>
        </div>
        {balance !== null && <div className="text-sm">Balance: {balance}</div>}
      </div>

      <div className="border-t pt-4 space-y-2">
        <h3 className="font-semibold">Mint</h3>
        <div className="flex gap-2">
          <input className="border rounded px-2 py-1 flex-1" value={mintTo} onChange={(e) => setMintTo(e.target.value)} placeholder="to address" />
          <input className="border rounded px-2 py-1 w-24" type="number" value={mintAmount} onChange={(e) => setMintAmount(e.target.value)} />
          <button className="px-3 py-1 rounded bg-blue-600 text-white" onClick={handleMint}>Mint</button>
        </div>
      </div>

      <div className="border-t pt-4 space-y-2">
        <h3 className="font-semibold">Transfer</h3>
        <div className="flex gap-2">
          <input className="border rounded px-2 py-1 flex-1" value={transferTo} onChange={(e) => setTransferTo(e.target.value)} placeholder="to address" />
          <input className="border rounded px-2 py-1 w-24" type="number" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} />
          <button className="px-3 py-1 rounded bg-green-600 text-white" onClick={handleTransfer}>Transfer</button>
        </div>
      </div>

      {error && <div className="text-red-600 text-sm">{error}</div>}

      <div className="border-t pt-4">
        <h3 className="font-semibold mb-1">Activity Log</h3>
        <ul className="text-xs text-gray-600 space-y-1 max-h-40 overflow-auto">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
