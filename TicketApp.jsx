import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './contractConfig';

// Utility to generate random 16 character string
const generateSecret = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const BuyerPage = () => {
  const [loading, setLoading] = useState(false);
  const [ticketSecret, setTicketSecret] = useState('');
  const [ticketHash, setTicketHash] = useState('');

  const buyTicket = async () => {
    setLoading(true);
    try {
      // 1. Generate Secret and Hash
      const secret = generateSecret();
      const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(secret));
      
      // 2. Set up the Relayer (Admin Wallet)
      // For the hackathon, we hardcode the private key (Replace with your actual burner wallet key!)
      // Ensure this wallet has testnet MATIC on Polygon Amoy
      const ADMIN_PRIVATE_KEY = "0x0000000000000000000000000000000000000000000000000000000000000000"; // REPLACE THIS!
      const RPC_URL = "https://rpc-amoy.polygon.technology"; // Public Amoy RPC 
      
      const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
      const adminWallet = new ethers.Wallet(ADMIN_PRIVATE_KEY, provider);
      
      // 3. Connect to the Contract using the Admin Wallet
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, adminWallet);
      
      // 4. Send the Transaction (Gas paid by adminWallet)
      const tx = await contract.mintTicket(hash);
      await tx.wait(); // Waiting for Amoy transaction confirmation
      
      setTicketSecret(secret);
      setTicketHash(hash);
    } catch (error) {
      console.error(error);
      alert("Error minting ticket: " + (error.reason || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Buy Your Event Ticket</h2>
      {!ticketSecret ? (
        <button 
          onClick={buyTicket} 
          disabled={loading}
          className={`px-8 py-3 text-white rounded-lg font-semibold text-lg transition-colors ${loading ? 'bg-blue-300' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
          {loading ? "Generating Ticket..." : "Get Ticket"}
        </button>
      ) : (
        <div className="flex flex-col items-center bg-white p-8 rounded-2xl shadow-xl mt-6">
          <p className="text-green-600 font-bold text-2xl mb-6">Ticket Minted Successfully!</p>
          <div className="bg-gray-100 p-6 rounded-xl mb-4">
            <QRCodeSVG value={ticketSecret} size={250} />
          </div>
          <p className="text-md text-gray-700 font-mono mb-2">Secret: {ticketSecret}</p>
          <p className="text-xs text-gray-400 break-all max-w-xs font-mono">Hash: {ticketHash}</p>
        </div>
      )}
      <p className="text-gray-500 mt-6 text-sm">No wallet connection required. Gas paid securely.</p>
    </div>
  );
};

const ScannerPage = ({ signer, account }) => {
  const [status, setStatus] = useState('idle'); // idle, verifying, success, fail
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Only render scanner when state is idle
    if (status !== 'idle') return;

    const scanner = new Html5QrcodeScanner("reader", { 
      fps: 10, 
      qrbox: { width: 250, height: 250 } 
    }, false);
    
    scanner.render(async (decodedText) => {
      // Pause scanner immediately upon read to prevent multiple scans
      scanner.pause(true);
      verifyTicket(decodedText, scanner);
    }, (error) => {
      // Ignore routine scanning errors
    });

    return () => {
      scanner.clear().catch(error => console.error("Failed to clear scanner", error));
    };
  }, [status, signer]);

  const verifyTicket = async (secret, scanner) => {
    if (!signer) {
      setStatus('fail');
      setMessage("Wallet not connected! Connect admin wallet first.");
      setTimeout(() => setStatus('idle'), 3000);
      return;
    }

    setStatus('verifying');
    try {
      const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(secret));
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      const tx = await contract.verifyTicket(hash);
      await tx.wait(); // Wait for confirmation on Polygon Amoy
      
      setStatus('success');
      setMessage("ENTRY GRANTED");
      
      // Auto-reset UI back to scanning after 4 seconds
      setTimeout(() => {
        setStatus('idle');
      }, 4000);
      
    } catch (error) {
      console.error(error);
      setStatus('fail');
      // If revert message includes "Used" (or generic failure)
      setMessage(error.reason?.includes("Used") ? "INVALID OR ALREADY USED" : "INVALID TICKET");
      
      setTimeout(() => {
        setStatus('idle');
      }, 4000);
    }
  };

  if (status === 'success') {
    return (
      <div className="flex items-center justify-center min-h-[70vh] bg-green-500 w-full rounded-2xl shadow-inner">
        <h1 className="text-5xl md:text-7xl font-extrabold text-white text-center p-8 tracking-wide">
          {message}
        </h1>
      </div>
    );
  }

  if (status === 'fail') {
    return (
      <div className="flex items-center justify-center min-h-[70vh] bg-red-500 w-full rounded-2xl shadow-inner">
        <h1 className="text-4xl md:text-6xl font-extrabold text-white text-center p-8 tracking-wide">
          {message}
        </h1>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center p-4">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Scan Ticket</h2>
      {status === 'verifying' ? (
        <div className="text-3xl font-bold text-blue-600 animate-pulse my-20">
          Verifying on Blockchain...
        </div>
      ) : (
        <div className="w-full max-w-md bg-white p-4 rounded-xl shadow-lg border border-gray-100">
          <div id="reader" className="w-full overflow-hidden rounded-lg"></div>
          <p className="text-center text-gray-500 mt-4 text-sm">Point camera at ticket QR code</p>
        </div>
      )}
    </div>
  );
};

export default function TicketApp() {
  const [view, setView] = useState('buyer'); 
  const [account, setAccount] = useState('');
  const [signer, setSigner] = useState(null);

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const _provider = new ethers.providers.Web3Provider(window.ethereum);
        await _provider.send("eth_requestAccounts", []);
        const _signer = _provider.getSigner();
        const _account = await _signer.getAddress();
        
        setSigner(_signer);
        setAccount(_account);
      } catch (err) {
        console.error("Wallet connection failed", err);
      }
    } else {
      alert("Please install MetaMask!");
    }
  };

  // Basic routing for /scan vs root based on Hash fragment
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.includes('/scan')) {
        setView('scanner');
      } else {
        setView('buyer');
      }
    };
    
    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); 
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <nav className="bg-white shadow-sm p-4 px-8 flex justify-between items-center sticky top-0 z-50">
        <div className="font-extrabold text-2xl tracking-tighter text-blue-700">BlockTix</div>
        <div className="flex gap-6 items-center">
          <a href="#/" className={`font-semibold transition-colors ${view === 'buyer' ? 'text-blue-600' : 'text-gray-500 hover:text-black'}`}>Buy Ticket</a>
          <a href="#/scan" className={`font-semibold transition-colors ${view === 'scanner' ? 'text-blue-600' : 'text-gray-500 hover:text-black'}`}>Scan</a>
          <button 
            onClick={connectWallet}
            className="ml-2 px-5 py-2.5 bg-black text-white rounded-full font-semibold text-sm hover:bg-gray-800 transition-colors shadow-md"
          >
            {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : "Connect Wallet"}
          </button>
        </div>
      </nav>
      
      <main className="max-w-4xl mx-auto p-4 mt-8">
        {view === 'buyer' ? (
          <BuyerPage />
        ) : (
          <ScannerPage signer={signer} account={account} />
        )}
      </main>
    </div>
  );
}
