// ================= CONFIG =================
const RPC_URL = "https://stc-rpc.fly.dev/"; // RPC kamu
const CHAIN_ID = 9911;

const SCT = "0x90971A1ABD38B4275933f1DccFCBD8b1A0292EF7";
const SUSD = "0x033E8419570D5D417C3AFe6E972BEe27FCDa0120";
const ROUTER = "0xb2ef0a849a43C39019Dbc7bA841b2aB2f3c95855";

// ERC20 ABI minimal
const ERC20_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function approve(address,uint256) returns (bool)",
];

// Router ABI minimal
const ROUTER_ABI = [
  "function swapExactTokensForTokens(uint256,uint256,address[],address,uint256)",
];

let provider, signer, user;

// ================= WALLET =================
async function connectWallet() {
  if (!window.ethereum) {
    alert("MetaMask tidak ditemukan");
    return;
  }

  await ethereum.request({ method: "eth_requestAccounts" });

  provider = new ethers.BrowserProvider(window.ethereum);
  signer = await provider.getSigner();
  user = await signer.getAddress();

  document.getElementById("wallet").innerText = "Wallet: " + user;

  await updateBalance();
}

// ================= BALANCE =================
async function updateBalance() {
  const sct = new ethers.Contract(SCT, ERC20_ABI, provider);
  const susd = new ethers.Contract(SUSD, ERC20_ABI, provider);

  const sctBal = await sct.balanceOf(user);
  const susdBal = await susd.balanceOf(user);

  document.getElementById("balance").innerText = `SCT: ${ethers.formatEther(
    sctBal
  )} | sUSD: ${ethers.formatEther(susdBal)}`;
}

// ================= SWAP =================
async function swap() {
  const amount = document.getElementById("amount").value;
  if (!amount || amount <= 0) return;

  const status = document.getElementById("status");
  status.innerText = "⏳ Proses swap...";

  const susd = new ethers.Contract(SUSD, ERC20_ABI, signer);
  const router = new ethers.Contract(ROUTER, ROUTER_ABI, signer);

  const amountIn = ethers.parseEther(amount);

  // approve dulu
  await (await susd.approve(ROUTER, amountIn)).wait();

  const path = [SUSD, SCT];
  const deadline = Math.floor(Date.now() / 1000) + 60 * 5;

  await (
    await router.swapExactTokensForTokens(amountIn, 0, path, user, deadline)
  ).wait();

  status.innerText = "✅ Swap berhasil";
  await updateBalance();
}
