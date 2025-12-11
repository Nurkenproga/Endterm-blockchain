import { useState, useEffect } from "react";
import { BrowserProvider, Contract, Interface } from "ethers";

const CONTRACT_ADDRESS = "0xE825390dccA87e9cbf78c69a00BBD0393946785E";

const ABI = [
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "player", "type": "address" },
      { "indexed": false, "internalType": "uint8", "name": "playerMove", "type": "uint8" },
      { "indexed": false, "internalType": "uint8", "name": "contractMove", "type": "uint8" },
      { "indexed": false, "internalType": "string", "name": "result", "type": "string" }
    ],
    "name": "GamePlayed",
    "type": "event"
  },
  {
    "inputs": [{ "internalType": "uint8", "name": "move", "type": "uint8" }],
    "name": "play",
    "outputs": [
      { "internalType": "string", "name": "", "type": "string" },
      { "internalType": "uint8", "name": "", "type": "uint8" },
      { "internalType": "uint8", "name": "", "type": "uint8" }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getHistory",
    "outputs": [
      {
        "components": [
          { "internalType": "address", "name": "player", "type": "address" },
          { "internalType": "uint8", "name": "playerMove", "type": "uint8" },
          { "internalType": "uint8", "name": "contractMove", "type": "uint8" },
          { "internalType": "bool", "name": "win", "type": "bool" }
        ],
        "internalType": "struct RPS.Game[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

function App() {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const MOVES = ["Rock", "Paper", "Scissors"];

  // ---------------- CONNECT WALLET ----------------
  async function connect() {
    if (!window.ethereum) {
      alert("Install MetaMask!");
      return;
    }

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts"
    });

    setAccount(accounts[0]);

    const provider = new BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const c = new Contract(CONTRACT_ADDRESS, ABI, signer);
    setContract(c);
  }

  // ---------------- PLAY ----------------
  async function play(move) {
    if (!contract) return;

    try {
      setLoading(true);
      setLastResult(null);

      const tx = await contract.play(move);
      const receipt = await tx.wait();

      const iface = new Interface(ABI);

      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog(log);

          if (parsed && parsed.name === "GamePlayed") {
            const { playerMove, contractMove, result } = parsed.args;

            setLastResult({
              result,
              yourMove: Number(playerMove),
              contractMove: Number(contractMove)
            });
          }
        } catch {
          // skip
        }
      }

      await loadHistory();
    } catch (err) {
      console.error(err);
      alert("Transaction error");
    }

    setLoading(false);
  }

  // ---------------- LOAD HISTORY ----------------
  async function loadHistory() {
    if (!contract) return;

    try {
      const h = await contract.getHistory();

      const parsed = h.map((g) => ({
        player: g.player,
        playerMove: Number(g.playerMove),
        contractMove: Number(g.contractMove),
        win: g.win
      }));

      setHistory(parsed);
    } catch (err) {
      console.error("history error", err);
    }
  }

  useEffect(() => {
    if (contract) loadHistory();
  }, [contract]);

  return (
    <div className="container">

      <h1>GAMBLE Game!</h1>

      {!account ? (
        <button onClick={connect}>Connect Wallet</button>
      ) : (
        <p>Connected: {account}</p>
      )}

      <h2 style={{ textAlign: "center" }}>Choose your move:</h2>

      <div className="moves-buttons">
        {MOVES.map((m, i) => (
          <button key={i} onClick={() => play(i)} disabled={loading}>
            {m}
          </button>
        ))}
      </div>

      {/* RESULT BOX */}
      {lastResult && (
        <div
          className="result-box"
          style={{
            background:
              lastResult.result === "win"
                ? "#4CAF50"
                : lastResult.result === "lose"
                ? "#F44336"
                : "#FFC107"
          }}
        >
          <b>
            {lastResult.result === "win" && "🎉 YOU WON!"}
            {lastResult.result === "lose" && "💀 YOU LOST!"}
            {lastResult.result === "draw" && "🤝 DRAW!"}
          </b>

          <p>Your move: {MOVES[lastResult.yourMove]}</p>
          <p>Computer move: {MOVES[lastResult.contractMove]}</p>
        </div>
      )}

      <h2 style={{ marginTop: 40, textAlign: "center" }}>Game History</h2>

      {history.length === 0 && <p>No games yet</p>}

      {history.map((g, i) => (
        <div key={i} className="history-card">
          <p><b>Player:</b> {g.player}</p>
          <p><b>Your move:</b> {MOVES[g.playerMove]}</p>
          <p><b>Contract move:</b> {MOVES[g.contractMove]}</p>
          <p><b>Result:</b> {g.win ? "Win" : "Lose"}</p>
        </div>
      ))}
    </div>
  );
}

export default App;
