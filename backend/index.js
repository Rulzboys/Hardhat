require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ethers } = require("ethers");

const app = express();
app.use(cors());
app.use(express.json());

// ===== CONFIG =====
const PRIVATE_KEY = process.env.PRIVATE_KEY_RELAYER.trim().replace(/^0x/, "");
const RPC = process.env.RPC_URL;
const TOKEN_ADDRESS = process.env.TOKEN_ADDRESS;
const REWARD_ADDRESS = process.env.ABSEN_ADDRESS;

if (!PRIVATE_KEY || PRIVATE_KEY.length !== 64) {
  console.error("❌ PRIVATE_KEY_RELAYER invalid di .env");
  process.exit(1);
}

console.log("RPC:", RPC);
console.log("Token Address:", TOKEN_ADDRESS);
console.log("Reward Address:", REWARD_ADDRESS);

// ===== Provider & Wallet =====
const provider = new ethers.JsonRpcProvider(RPC);
const relayer = new ethers.Wallet("0x" + PRIVATE_KEY, provider);

console.log("Relayer wallet:", relayer.address);

// ===== LOAD ABI =====
const tokenAbi = require("./STTISSToken.json").abi;
const rewardAbi = require("./STTISSReward.json").abi;

// ===== Contracts =====
const Token = new ethers.Contract(TOKEN_ADDRESS, tokenAbi, relayer);
const Reward = new ethers.Contract(REWARD_ADDRESS, rewardAbi, relayer);

// ===== In-memory tracking (workaround untuk smart contract lama) =====
// CATATAN: Ini hanya temporary, data hilang jika server restart
const userAttendance = new Map(); // wallet -> lastDay
const userDailyClaim = new Map(); // wallet -> lastDay
const userMonthlyClaim = new Map(); // wallet -> lastPeriod

// ================================
//       API: CHECK BALANCE
// ================================
app.post("/balance", async (req, res) => {
  try {
    const { wallet } = req.body;
    if (!ethers.isAddress(wallet)) {
      return res.json({ error: "Wallet address invalid" });
    }

    const balance = await Token.balanceOf(wallet);
    res.json({
      wallet,
      balance: ethers.formatEther(balance),
      unit: "STC",
    });
  } catch (err) {
    console.error(err);
    res.json({ error: err.message || err.toString() });
  }
});

// ================================
//       API: CHECK-IN (ABSENSI)
// ================================
app.post("/checkin", async (req, res) => {
  try {
    const { wallet } = req.body;

    if (!ethers.isAddress(wallet)) {
      return res.json({ error: "Wallet address invalid" });
    }

    // Cek apakah sudah absen hari ini (in-memory check)
    const today = Math.floor(Date.now() / (1000 * 86400));
    const lastAttendance = userAttendance.get(wallet) || 0;

    if (lastAttendance >= today) {
      return res.json({
        error: "Sudah absen hari ini. Coba lagi besok!",
        lastAttendance: lastAttendance.toString(),
      });
    }

    // ✅ WORKAROUND: Mint langsung ke user (bypass smart contract tracking)
    const tx = await Token.mint(wallet, ethers.parseEther("10"));
    const receipt = await tx.wait();

    // Update in-memory tracking
    userAttendance.set(wallet, today);

    res.json({
      status: "SUCCESS",
      message: "Absensi berhasil! +10 STC",
      tx: tx.hash,
      blockNumber: receipt.blockNumber,
      wallet,
      note: "Using workaround (mint directly to user)",
    });
  } catch (err) {
    console.error(err);
    res.json({ error: err.message || err.toString() });
  }
});

// ================================
//       API: CLAIM AIRDROP
// ================================
app.post("/airdrop", async (req, res) => {
  try {
    const { wallet } = req.body;

    if (!ethers.isAddress(wallet)) {
      return res.json({ error: "Wallet address invalid" });
    }

    // Cek apakah sudah claim airdrop
    const claimed = await Reward.initialAirdropClaimed(wallet);

    if (claimed) {
      return res.json({
        error: "Airdrop sudah pernah diklaim sebelumnya",
        wallet,
      });
    }

    // ✅ Mint langsung ke user (ini sudah benar)
    const tx = await Token.mint(wallet, ethers.parseEther("50"));
    const receipt = await tx.wait();

    res.json({
      status: "SUCCESS",
      message: "Airdrop berhasil! +50 STC",
      tx: tx.hash,
      blockNumber: receipt.blockNumber,
      wallet,
      amount: "50 STC",
    });
  } catch (err) {
    console.error(err);
    res.json({ error: err.message || err.toString() });
  }
});

// ================================
//       API: CLAIM DAILY REWARD
// ================================
app.post("/claim-daily", async (req, res) => {
  try {
    const { wallet } = req.body;

    if (!ethers.isAddress(wallet)) {
      return res.json({ error: "Wallet address invalid" });
    }

    // Cek apakah sudah claim hari ini (in-memory check)
    const today = Math.floor(Date.now() / (1000 * 86400));
    const lastClaim = userDailyClaim.get(wallet) || 0;

    if (lastClaim >= today) {
      return res.json({
        error: "Daily reward sudah diklaim hari ini",
        nextClaimIn: "24 jam",
      });
    }

    // ✅ WORKAROUND: Mint langsung ke user
    const tx = await Token.mint(wallet, ethers.parseEther("10"));
    const receipt = await tx.wait();

    // Update in-memory tracking
    userDailyClaim.set(wallet, today);

    res.json({
      status: "SUCCESS",
      message: "Daily reward berhasil! +10 STC",
      tx: tx.hash,
      blockNumber: receipt.blockNumber,
      wallet,
      amount: "10 STC",
      note: "Using workaround (mint directly to user)",
    });
  } catch (err) {
    console.error(err);
    res.json({ error: err.message || err.toString() });
  }
});

// ================================
//       API: CLAIM MONTHLY REWARD
// ================================
app.post("/claim-monthly", async (req, res) => {
  try {
    const { wallet } = req.body;

    if (!ethers.isAddress(wallet)) {
      return res.json({ error: "Wallet address invalid" });
    }

    // Cek apakah sudah claim bulan ini (in-memory check)
    const currentMonth = Math.floor(Date.now() / (1000 * 86400 * 30));
    const lastClaim = userMonthlyClaim.get(wallet) || 0;

    if (lastClaim >= currentMonth) {
      return res.json({
        error: "Monthly reward sudah diklaim bulan ini",
        nextClaimIn: "30 hari",
      });
    }

    // ✅ WORKAROUND: Mint langsung ke user
    const tx = await Token.mint(wallet, ethers.parseEther("100"));
    const receipt = await tx.wait();

    // Update in-memory tracking
    userMonthlyClaim.set(wallet, currentMonth);

    res.json({
      status: "SUCCESS",
      message: "Monthly reward berhasil! +100 STC",
      tx: tx.hash,
      blockNumber: receipt.blockNumber,
      wallet,
      amount: "100 STC",
      note: "Using workaround (mint directly to user)",
    });
  } catch (err) {
    console.error(err);
    res.json({ error: err.message || err.toString() });
  }
});

// ================================
//       API: GET USER STATUS
// ================================
app.post("/status", async (req, res) => {
  try {
    const { wallet } = req.body;

    if (!ethers.isAddress(wallet)) {
      return res.json({ error: "Wallet address invalid" });
    }

    const balance = await Token.balanceOf(wallet);
    const airdropClaimed = await Reward.initialAirdropClaimed(wallet);

    // ✅ Gunakan in-memory tracking
    const lastDaily = userDailyClaim.get(wallet) || 0;
    const lastMonthly = userMonthlyClaim.get(wallet) || 0;
    const lastAttendance = userAttendance.get(wallet) || 0;

    const today = Math.floor(Date.now() / (1000 * 86400));
    const currentMonth = Math.floor(Date.now() / (1000 * 86400 * 30));

    res.json({
      wallet,
      balance: ethers.formatEther(balance) + " STC",
      airdropClaimed,
      canClaimDaily: lastDaily < today,
      canClaimMonthly: lastMonthly < currentMonth,
      canCheckIn: lastAttendance < today,
      lastDailyClaimDay: lastDaily.toString(),
      lastMonthlyClaimPeriod: lastMonthly.toString(),
      lastAttendanceDay: lastAttendance.toString(),
      note: "Using in-memory tracking (data lost on server restart)",
    });
  } catch (err) {
    console.error(err);
    res.json({ error: err.message || err.toString() });
  }
});

// ================================
//       HEALTH CHECK
// ================================
app.get("/", (req, res) => {
  res.json({
    status: "online",
    service: "STTISS Chain Relayer (Workaround Mode)",
    relayerAddress: relayer.address,
    tokenAddress: TOKEN_ADDRESS,
    rewardAddress: REWARD_ADDRESS,
    note: "Using Token.mint() directly + in-memory tracking",
  });
});

// ================================
//       START SERVER
// ================================
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`🚀 STTISS Chain Relayer running on port ${PORT}`);
  console.log(`📍 Relayer Address: ${relayer.address}`);
  console.log(`⚠️  WORKAROUND MODE: Using in-memory tracking`);
});
