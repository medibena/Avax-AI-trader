const hre = require("hardhat");

async function main() {
  console.log("Deploying AITradingRecorder to Avalanche Fuji testnet...");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "AVAX");

  // Deploy the contract with bot address (using deployer as bot for now)
  const AITradingRecorder = await hre.ethers.getContractFactory("AITradingRecorder");
  const botAddress = process.env.BOT_ADDRESS || deployer.address;

  console.log("Bot address:", botAddress);

  const contract = await AITradingRecorder.deploy(botAddress);
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("AITradingRecorder deployed to:", contractAddress);
  console.log("\nSave this address to your .env file:");
  console.log(`VITE_CONTRACT_ADDRESS=${contractAddress}`);
  console.log(`CONTRACT_ADDRESS=${contractAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
