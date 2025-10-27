let blockchain = [];
let veereshBalance = 10;
let ronikBalance = 10;
let txnBuffer = [];

// Hashing function
function hashMe(msg = "") {
    const msgStr = typeof msg === "string" ? msg : JSON.stringify(msg);
    return sha256(msgStr);
}

// SHA-256 hash function using the SubtleCrypto interface
async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => ('00' + b.toString(16)).slice(-2)).join('');
}

// Generate random transactions between Veeresh and Ronik
function makeTransaction(maxValue = 3) {
    const sign = Math.random() < 0.5 ? -1 : 1; // Randomly chooses -1 or 1
    const amount = Math.floor(Math.random() * maxValue) + 1;
    const veereshPays = sign * amount;
    const ronikPays = -veereshPays;
    return { 'Veeresh': veereshPays, 'Ronik': ronikPays };
}

// Verify transaction based on balance
function verifyTransaction(transaction) {
    const veereshPays = transaction['Veeresh'];
    const ronikPays = transaction['Ronik'];

    if (veereshPays < 0 && veereshBalance + veereshPays < 0) {
        return false;
    }
    if (ronikPays < 0 && ronikBalance + ronikPays < 0) {
        return false;
    }

    return true;
}

// Define a block structure
function makeBlock(transactions, previousHash, nonce = 0) {
    return {
        transactions: transactions,
        previousHash: previousHash,
        nonce: nonce
    };
}

// Proof of Work
async function proofOfWork(block, difficulty = 2) {
    block.nonce = 0; // Reset the nonce
    let computedHash = await hashMe(JSON.stringify(block));

    while (!computedHash.startsWith('0'.repeat(difficulty))) {
        block.nonce++;
        computedHash = await hashMe(JSON.stringify(block));
    }

    return { hash: computedHash, nonce: block.nonce };
}

// Initialize blockchain with genesis block
async function initBlockchain() {
    const genesisBlock = makeBlock([], '0'.repeat(64));
    const { hash, nonce } = await proofOfWork(genesisBlock);
    genesisBlock.hash = hash;
    blockchain.push(genesisBlock);
    updateBlockchain();
}

// Add a transaction
function addTransaction() {
    const txn = makeTransaction();
    txnBuffer.push(txn);
    updateTransactions();

    const isValid = verifyTransaction(txn);
    const feedback = document.getElementById('feedback');
    feedback.textContent = isValid ? "Transaction added (valid)!" : "Transaction added (invalid)!";
    feedback.style.color = isValid ? "green" : "orange";
}

// Update transaction display
function updateTransactions() {
    const transactionsText = document.getElementById('transactions');
    transactionsText.textContent = txnBuffer.map(txn => JSON.stringify(txn)).join('\n');
}

// Mine a block
async function mineBlock() {
    const blockTransactions = [];
    for (const txn of txnBuffer) {
        if (verifyTransaction(txn)) {
            veereshBalance += txn['Veeresh'];
            ronikBalance += txn['Ronik'];
            blockTransactions.push(txn);
        }
    }

    if (blockTransactions.length > 0) {
        const lastBlock = blockchain[blockchain.length - 1];
        const newBlock = makeBlock(blockTransactions, lastBlock.hash);

        // Proof of Work
        const { hash, nonce } = await proofOfWork(newBlock, 4);
        newBlock.hash = hash;
        blockchain.push(newBlock);

        updateBlockchain();
        txnBuffer = []; // Clear transaction buffer after mining
        updateTransactions();
        document.getElementById('feedback').textContent = "Block mined successfully!";
    } else {
        document.getElementById('feedback').textContent = "No valid transactions to mine!";
        document.getElementById('feedback').style.color = "orange";
    }
}

// Update blockchain display
function updateBlockchain() {
    const blockchainText = document.getElementById('blockchain');
    blockchainText.textContent = blockchain.map((block, idx) => `Block ${idx} - Hash: ${block.hash}`).join('\n');
}

// Start the blockchain
initBlockchain();