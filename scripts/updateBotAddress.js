import { ethers } from 'ethers';
import 'dotenv/config';

const CONTRACT_ABI = [
  "function updateBotAddress(address _newBotAddress) external",
  "function botAddress() external view returns (address)"
];

const RPC_URL = process.env.AVALANCHE_RPC || 'https://api.avax-test.network/ext/bc/C/rpc';
const MNEMONIC = process.env.MNEMONIC;
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

async function main() {
  console.log('Updating bot address in contract...\n');

  const provider = new ethers.JsonRpcProvider(RPC_URL);

  // Get owner wallet (the one that deployed the contract)
  let ownerWallet;
  if (MNEMONIC) {
    ownerWallet = ethers.Wallet.fromPhrase(MNEMONIC).connect(provider);
  } else if (PRIVATE_KEY) {
    ownerWallet = new ethers.Wallet(PRIVATE_KEY, provider);
  } else {
    throw new Error('Either MNEMONIC or PRIVATE_KEY must be set in .env file');
  }

  console.log('Owner address:', ownerWallet.address);

  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, ownerWallet);

  // Get current bot address
  const currentBotAddress = await contract.botAddress();
  console.log('Current bot address:', currentBotAddress);
  console.log('New bot address:', ownerWallet.address);

  if (currentBotAddress.toLowerCase() === ownerWallet.address.toLowerCase()) {
    console.log('\nBot address is already correct!');
    return;
  }

  // Update bot address to the wallet address
  console.log('\nUpdating bot address...');
  const tx = await contract.updateBotAddress(ownerWallet.address);
  console.log('Transaction sent:', tx.hash);

  const receipt = await tx.wait();
  console.log('Bot address updated! Gas used:', receipt.gasUsed.toString());

  // Verify
  const newBotAddress = await contract.botAddress();
  console.log('Verified new bot address:', newBotAddress);
}

main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
