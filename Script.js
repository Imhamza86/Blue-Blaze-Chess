document.addEventListener('DOMContentLoaded', () => {
    // Simulate loading
    const loadingScreen = document.getElementById('loadingScreen');
    const loadingProgress = document.querySelector('.loading-progress');
    const gameContainer = document.getElementById('gameContainer');
    
    // Show loading screen immediately
    loadingScreen.style.display = 'flex';
    
    let progress = 0;
    const loadingInterval = setInterval(() => {
        progress += Math.random() * 10;
        if (progress >= 100) {
            progress = 100;
            clearInterval(loadingInterval);
            setTimeout(() => {
                loadingScreen.style.opacity = '0';
                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                    gameContainer.style.display = 'block';
                    setTimeout(() => {
                        gameContainer.style.opacity = '1';
                        initGame();
                    }, 100);
                }, 1000);
            }, 500);
        }
        loadingProgress.style.width = `${progress}%`;
    }, 200);
});

function initGame() {
    // Game state
    const game = new Chess();
    let selectedSquare = null;
    let moveHistory = [];
    let positionFens = [game.fen()];
    let reviewPly = null;
    let aiThinking = false;
    let promotionMove = null;
    
    // DOM elements
    const chessBoard = document.getElementById('chessBoard');
    const moveList = document.getElementById('moveList');
    const livePositionBtn = document.getElementById('livePositionBtn');
    const moveHistoryHint = document.getElementById('moveHistoryHint');
    const playerStatus = document.getElementById('playerStatus');
    const aiStatus = document.getElementById('aiStatus');
    const newGameBtn = document.getElementById('newGameBtn');
    const undoBtn = document.getElementById('undoBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const exportPgnBtn = document.getElementById('exportPgnBtn');
    const actionFeedback = document.getElementById('actionFeedback');
    const aiLevel = document.getElementById('aiLevel');
    const promotionModal = document.getElementById('promotionModal');
    const promotionOptions = document.querySelectorAll('.promotion-option');
    const gameOverModal = document.getElementById('gameOverModal');
    const gameOutcomeText = document.getElementById('gameOutcomeText');
    const gameOutcomeDescription = document.getElementById('gameOutcomeDescription');
    const playAgainBtn = document.getElementById('playAgainBtn');
    const mainMenuBtn = document.getElementById('mainMenuBtn');
    const settingsModal = document.getElementById('settingsModal');
    const soundVolume = document.getElementById('soundVolume');
    const musicVolume = document.getElementById('musicVolume');
    const animationSpeed = document.getElementById('animationSpeed');
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
    
    // Audio elements
    const moveSound = document.getElementById('moveSound');
    const captureSound = document.getElementById('captureSound');
    const checkSound = document.getElementById('checkSound');
    const victorySound = document.getElementById('victorySound');
    const defeatSound = document.getElementById('defeatSound');
    const backgroundMusic = document.getElementById('backgroundMusic');
    
    let stockfish = null;
    let engineReady = false;
    let engineFailed = false;
    let engineBusy = false;
    let ignoreNextBestMove = false;
    let pendingAiMove = false;
    let searchFen = null;
    let searchGeneration = 0;
    let gameGeneration = 0;
    let searchTimeout = null;
    let engineReadyTimeout = null;
    let workerBlobUrl = null;

    // Start Stockfish with a real UCI readiness handshake. The worker's
    // script-load event is not proof that the engine itself is ready.
    if (typeof Worker !== 'undefined') {
        try {
            const stockfishCode = `
                importScripts('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js');
            `;
            const blob = new Blob([stockfishCode], { type: 'application/javascript' });
            workerBlobUrl = URL.createObjectURL(blob);
            stockfish = new Worker(workerBlobUrl);
            stockfish.addEventListener('message', handleStockfishMessage);
            stockfish.addEventListener('error', handleStockfishError);
            stockfish.postMessage('uci');
            engineReadyTimeout = setTimeout(() => {
                if (!engineReady) handleStockfishError(new Error('Stockfish initialization timed out.'));
            }, 15000);
            aiStatus.textContent = 'INITIALIZING AI';
        } catch (error) {
            handleStockfishError(error);
        }
    } else {
        handleStockfishError(new Error('Web Workers are not supported in this browser.'));
    }
    
    // Settings
    let settings = {
        soundVolume: 70,
        musicVolume: 50,
        animationSpeed: 3
    };
    
    // Load settings defensively: storage may be unavailable or contain old/corrupt data.
    try {
        const savedSettings = localStorage.getItem('blueBlazeChessSettings');
        if (savedSettings) {
            const parsed = JSON.parse(savedSettings);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                throw new Error('Saved settings have an invalid format.');
            }
            const validRange = (value, fallback, min, max) =>
                Number.isFinite(Number(value))
                    ? Math.min(max, Math.max(min, Number(value)))
                    : fallback;

            settings = {
                soundVolume: validRange(parsed.soundVolume, 70, 0, 100),
                musicVolume: validRange(parsed.musicVolume, 50, 0, 100),
                animationSpeed: validRange(parsed.animationSpeed, 3, 1, 5)
            };
        }
    } catch (error) {
        console.warn('Saved settings could not be loaded; defaults will be used.', error);
    }

    soundVolume.value = settings.soundVolume;
    musicVolume.value = settings.musicVolume;
    animationSpeed.value = settings.animationSpeed;
    updateAudioVolumes();
    
    // Initialize the board
    function initBoard() {
        // Clear the board
        chessBoard.innerHTML = '';
        
        // Create an accessible 8x8 board with persistent coordinate labels.
        chessBoard.setAttribute('role', 'grid');
        chessBoard.setAttribute('aria-label', 'Chessboard');
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                const square = document.createElement('div');
                const file = String.fromCharCode(97 + j);
                const rank = String(8 - i);
                square.className = `square ${(i + j) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.row = i;
                square.dataset.col = j;
                square.dataset.square = `${file}${rank}`;
                square.setAttribute('role', 'gridcell');
                square.setAttribute('aria-label', `${file}${rank} square`);

                if (i === 7) {
                    const fileLabel = document.createElement('span');
                    fileLabel.className = 'square-coordinate square-coordinate-file';
                    fileLabel.textContent = file;
                    fileLabel.setAttribute('aria-hidden', 'true');
                    square.appendChild(fileLabel);
                }
                if (j === 0) {
                    const rankLabel = document.createElement('span');
                    rankLabel.className = 'square-coordinate square-coordinate-rank';
                    rankLabel.textContent = rank;
                    rankLabel.setAttribute('aria-hidden', 'true');
                    square.appendChild(rankLabel);
                }
                
                square.addEventListener('click', () => handleSquareClick(square));
                
                // Add drag and drop events
                square.addEventListener('dragover', (e) => e.preventDefault());
                square.addEventListener('drop', (e) => handleDrop(e, square));
                
                chessBoard.appendChild(square);
            }
        }
        
        updateBoard();
    }
    
    // Update the board based on current game state
    function updateBoard() {
        const displayGame = reviewPly === null ? game : new Chess(positionFens[reviewPly]);

        // Clear all pieces and highlights
        document.querySelectorAll('.square').forEach(square => {
            square.querySelectorAll('.piece').forEach(piece => piece.remove());
            square.classList.remove('highlight', 'selected', 'last-move', 'check');
        });
        
        // Highlight last move if available
        const visiblePly = reviewPly === null ? moveHistory.length : reviewPly;
        if (visiblePly > 0) {
            const lastMove = moveHistory[visiblePly - 1];
            const fromSquare = document.querySelector(`[data-square="${lastMove.from}"]`);
            const toSquare = document.querySelector(`[data-square="${lastMove.to}"]`);
            
            if (fromSquare) fromSquare.classList.add('last-move');
            if (toSquare) toSquare.classList.add('last-move');
        }
        
        // Highlight king in check
        const kingSquare = displayGame.turn() === 'w' ? displayGame.board().flat().find(sq => sq && sq.type === 'k' && sq.color === 'w') 
                                                       : displayGame.board().flat().find(sq => sq && sq.type === 'k' && sq.color === 'b');
        
        if (kingSquare) {
            const kingPos = displayGame.board().flat().indexOf(kingSquare);
            const row = Math.floor(kingPos / 8);
            const col = kingPos % 8;
            const squareNotation = `${String.fromCharCode(97 + col)}${8 - row}`;
            const squareElement = document.querySelector(`[data-square="${squareNotation}"]`);
            
            if (squareElement && displayGame.in_check()) {
                squareElement.classList.add('check');
            }
        }
        
        // Place pieces on the board
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                const piece = displayGame.board()[i][j];
                const square = document.querySelector(`[data-square="${String.fromCharCode(97 + j)}${8 - i}"]`);
                
                if (piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.className = `piece ${piece.color === 'w' ? 'white' : 'black'}`;
                    pieceElement.dataset.piece = `${piece.color}${piece.type}`;
                    pieceElement.draggable = reviewPly === null && piece.color === displayGame.turn();
                    
                    // Set piece SVG based on type and color
                    pieceElement.innerHTML = getPieceSVG(piece.type, piece.color);
                    
                    // Add drag events
                    pieceElement.addEventListener('dragstart', (e) => handleDragStart(e, pieceElement));
                    
                    square.appendChild(pieceElement);
                }
            }
        }
        
        // Update status
        updateGameStatus();
        livePositionBtn.hidden = reviewPly === null;
        moveHistoryHint.textContent = reviewPly === null
            ? 'Select a move to review the position'
            : `Reviewing position after ${reviewPly} ${reviewPly === 1 ? 'move' : 'moves'}`;
    }
    
    // Get SVG for a piece
    function getPieceSVG(type, color) {
        const isWhite = color === 'w';
        const baseColor = isWhite ? "#ffffff" : "#333333";
        const highlightColor = "#00bfff";
        
        switch (type) {
            case 'p': // Pawn
                return `
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="50" cy="30" r="15" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="40" y="45" width="20" height="25" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <path d="M35 70 L65 70 L60 90 L40 90 Z" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="47" y="30" width="6" height="40" fill="${highlightColor}"/>
                    </svg>
                `;
            case 'n': // Knight
                return `
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <path d="M30 30 Q50 10 70 30 Q80 40 75 50 Q85 60 70 70 Q60 80 50 75 Q40 90 30 80 Z" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <circle cx="40" cy="40" r="5" fill="${highlightColor}"/>
                        <path d="M60 40 L70 30" stroke="${highlightColor}" stroke-width="3" stroke-linecap="round"/>
                    </svg>
                `;
            case 'b': // Bishop
                return `
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="50" cy="25" r="10" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <path d="M40 35 L60 35 L55 80 L45 80 Z" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="30" y="80" width="40" height="15" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <path d="M50 35 L50 60" stroke="${highlightColor}" stroke-width="3"/>
                        <circle cx="50" cy="65" r="5" fill="${highlightColor}"/>
                    </svg>
                `;
            case 'r': // Rook
                return `
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <rect x="30" y="20" width="40" height="20" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="35" y="40" width="30" height="40" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="20" y="80" width="60" height="15" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="40" y="30" width="5" height="10" fill="${highlightColor}"/>
                        <rect x="55" y="30" width="5" height="10" fill="${highlightColor}"/>
                    </svg>
                `;
            case 'q': // Queen
                return `
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="50" cy="25" r="15" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <path d="M35 40 L65 40 L60 80 L40 80 Z" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="25" y="80" width="50" height="15" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <circle cx="50" cy="35" r="5" fill="${highlightColor}"/>
                        <circle cx="40" cy="30" r="3" fill="${highlightColor}"/>
                        <circle cx="60" cy="30" r="3" fill="${highlightColor}"/>
                        <path d="M50 45 L50 65" stroke="${highlightColor}" stroke-width="3"/>
                    </svg>
                `;
            case 'k': // King
                return `
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <rect x="35" y="20" width="30" height="20" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <path d="M50 20 L50 10 L55 15 L60 10 L60 20" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="40" y="40" width="20" height="40" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <rect x="25" y="80" width="50" height="15" fill="${baseColor}" stroke="${highlightColor}" stroke-width="2"/>
                        <path d="M40 30 L60 30" stroke="${highlightColor}" stroke-width="3"/>
                        <path d="M45 35 L55 35" stroke="${highlightColor}" stroke-width="3"/>
                        <path d="M50 45 L50 65" stroke="${highlightColor}" stroke-width="3"/>
                    </svg>
                `;
            default:
                return '';
        }
    }
    
    // Handle square click
    function handleSquareClick(square) {
        if (reviewPly !== null || aiThinking || game.game_over()) return;
        
        const squareNotation = square.dataset.square;
        const piece = game.get(squareNotation);
        
        // If a square is already selected
        if (selectedSquare) {
            // If clicking on the same square, deselect it
            if (selectedSquare === squareNotation) {
                clearSelection();
                return;
            }
            
            // If clicking on another piece of the same color, select that piece instead
            if (piece && piece.color === game.turn()) {
                selectSquare(squareNotation);
                return;
            }
            
            // Try to make a move
            const move = {
                from: selectedSquare,
                to: squareNotation
            };
            
            tryMove(move);
        } 
        // If no square is selected and this square has a piece of the current turn's color
        else if (piece && piece.color === game.turn()) {
            selectSquare(squareNotation);
        }
    }
    
    // Select a square and show available moves
    function selectSquare(squareNotation) {
        clearSelection();
        
        selectedSquare = squareNotation;
        const squareElement = document.querySelector(`[data-square="${squareNotation}"]`);
        squareElement.classList.add('selected');
        
        // Highlight possible moves
        const moves = game.moves({
            square: squareNotation,
            verbose: true
        });
        
        moves.forEach(move => {
            const targetSquare = document.querySelector(`[data-square="${move.to}"]`);
            if (targetSquare) {
                targetSquare.classList.add('highlight');
                
                // Add ripple effect
                const ripple = document.createElement('div');
                ripple.className = 'ripple-effect';
                targetSquare.appendChild(ripple);
                
                setTimeout(() => {
                    ripple.remove();
                }, 600);
            }
        });
    }
    
    // Clear selection and highlights
    function clearSelection() {
        if (selectedSquare) {
            const squareElement = document.querySelector(`[data-square="${selectedSquare}"]`);
            if (squareElement) squareElement.classList.remove('selected');
        }
        
        document.querySelectorAll('.highlight').forEach(el => {
            el.classList.remove('highlight');
        });
        
        selectedSquare = null;
    }
    
    // Try to make a move
    function tryMove(move) {
        if (reviewPly !== null) return;
        const movingPiece = game.get(move.from);
        const reachesPromotionRank = movingPiece &&
            movingPiece.type === 'p' &&
            ((movingPiece.color === 'w' && move.to[1] === '8') ||
             (movingPiece.color === 'b' && move.to[1] === '1'));

        if (reachesPromotionRank && !move.promotion) {
            promotionMove = { from: move.from, to: move.to };
            showPromotionModal();
            return;
        }

        const legalMove = game.move(move);
        
        if (legalMove) {
            // Play sound
            if (legalMove.captured) {
                playSound(captureSound);
            } else {
                playSound(moveSound);
            }
            
            // Add to move history
            moveHistory.push({
                from: legalMove.from,
                to: legalMove.to,
                piece: legalMove.piece,
                captured: legalMove.captured,
                flags: legalMove.flags,
                promotion: legalMove.promotion,
                san: legalMove.san
            });
            positionFens.push(game.fen());
            
            updateMoveHistory();
            updateBoard();
            
            // Check for game over
            if (game.game_over()) {
                handleGameOver();
                return;
            }
            
            // AI's turn
            if (game.turn() === 'b') {
                makeAIMove();
            }
        } else {
            // Invalid move
            clearSelection();
        }
    }
    
    // Handle drag start
    function handleDragStart(e, pieceElement) {
        if (reviewPly !== null || aiThinking || game.game_over()) {
            e.preventDefault();
            return;
        }
        
        const square = pieceElement.parentElement;
        const squareNotation = square.dataset.square;
        const piece = game.get(squareNotation);
        
        if (piece && piece.color === game.turn()) {
            e.dataTransfer.setData('text/plain', squareNotation);
            pieceElement.classList.add('dragging');
            
            // Select the piece and show moves
            selectSquare(squareNotation);
        } else {
            e.preventDefault();
        }
    }
    
    // Handle drop
    function handleDrop(e, square) {
        e.preventDefault();
        
        if (reviewPly !== null || aiThinking || game.game_over()) return;
        
        const fromSquare = e.dataTransfer.getData('text/plain');
        const toSquare = square.dataset.square;
        const pieceElement = document.querySelector(`[data-square="${fromSquare}"] .piece`);
        
        if (pieceElement) {
            pieceElement.classList.remove('dragging');
        }
        
        if (fromSquare === toSquare) {
            clearSelection();
            return;
        }
        
        const move = {
            from: fromSquare,
            to: toSquare
        };
        
        tryMove(move);
    }
    
    // Update move history display
    function updateMoveHistory() {
        moveList.innerHTML = '';
        
        for (let i = 0; i < moveHistory.length; i += 2) {
            const moveItem = document.createElement('div');
            moveItem.className = 'move-item';
            
            const moveNumber = document.createElement('span');
            moveNumber.className = 'move-number';
            moveNumber.textContent = `${i / 2 + 1}.`;
            
            const moveWhite = document.createElement('button');
            moveWhite.type = 'button';
            moveWhite.className = `move-white move-review-button${reviewPly === i + 1 ? ' is-active' : ''}`;
            moveWhite.textContent = moveToNotation(moveHistory[i]);
            moveWhite.setAttribute('aria-label', `Review move ${i + 1}: ${moveWhite.textContent}`);
            moveWhite.setAttribute('aria-pressed', String(reviewPly === i + 1));
            moveWhite.addEventListener('click', () => reviewPosition(i + 1));
            
            let moveBlack = null;
            if (i + 1 < moveHistory.length) {
                moveBlack = document.createElement('button');
                moveBlack.type = 'button';
                moveBlack.className = `move-black move-review-button${reviewPly === i + 2 ? ' is-active' : ''}`;
                moveBlack.textContent = moveToNotation(moveHistory[i + 1]);
                moveBlack.setAttribute('aria-label', `Review move ${i + 2}: ${moveBlack.textContent}`);
                moveBlack.setAttribute('aria-pressed', String(reviewPly === i + 2));
                moveBlack.addEventListener('click', () => reviewPosition(i + 2));
            }
            
            moveItem.appendChild(moveNumber);
            moveItem.appendChild(moveWhite);
            if (moveBlack) moveItem.appendChild(moveBlack);
            
            moveList.appendChild(moveItem);
        }
        
        // Keep the newest move visible during live play, but preserve the selected move during review.
        if (reviewPly === null) moveList.scrollTop = moveList.scrollHeight;
    }

    function reviewPosition(ply) {
        if (aiThinking || !Number.isInteger(ply) || ply < 1 || ply > moveHistory.length) return;
        reviewPly = ply;
        clearSelection();
        updateBoard();
        updateMoveHistory();
        playerStatus.textContent = `REVIEWING MOVE ${ply}`;
        aiStatus.textContent = 'GAME HISTORY';
    }

    function returnToLivePosition() {
        reviewPly = null;
        updateBoard();
        updateMoveHistory();
    }

    // Convert move to notation
    function moveToNotation(move) {
        // Store SAN at move time so old check, mate and disambiguation markers stay correct.
        return move.san || '';
    }

    // Update game status display
    function updateGameStatus() {
        if (reviewPly !== null) {
            playerStatus.textContent = `REVIEWING MOVE ${reviewPly}`;
            aiStatus.textContent = 'GAME HISTORY';
            return;
        }
        if (game.game_over()) {
            if (game.in_checkmate()) {
                playerStatus.textContent = game.turn() === 'w' ? 'DEFEATED' : 'VICTORIOUS';
                aiStatus.textContent = game.turn() === 'b' ? 'DEFEATED' : 'VICTORIOUS';
            } else {
                playerStatus.textContent = 'DRAW';
                aiStatus.textContent = 'DRAW';
            }
            return;
        }
        
        if (game.turn() === 'w') {
            playerStatus.textContent = 'YOUR TURN';
            aiStatus.textContent = engineReady ? 'AWAITING' : 'INITIALIZING AI';
        } else {
            playerStatus.textContent = 'WAITING...';
            aiStatus.textContent = 'AI THINKING';
        }
        
        if (game.in_check()) {
            playSound(checkSound);
            
            const checkStatus = game.turn() === 'w' ? playerStatus : aiStatus;
            checkStatus.textContent = 'IN CHECK!';
        }
    }
    
    // Make an AI move only after Stockfish has completed its UCI handshake.
    function makeAIMove() {
        if (game.game_over() || game.turn() !== 'b') return;

        if (!stockfish || engineFailed) {
            aiThinking = true;
            aiStatus.textContent = 'AI UNAVAILABLE — START A NEW GAME';
            return;
        }

        if (!engineReady || engineBusy) {
            aiThinking = true;
            pendingAiMove = true;
            aiStatus.textContent = engineBusy ? 'AI RESTARTING...' : 'INITIALIZING AI';
            return;
        }

        pendingAiMove = false;
        aiThinking = true;
        engineBusy = true;
        searchFen = game.fen();
        searchGeneration = gameGeneration;
        aiStatus.textContent = 'THINKING...';

        const level = Number.parseInt(aiLevel.value, 10);
        const depthByLevel = { 1: 1, 2: 3, 3: 5, 4: 8 };
        const depth = depthByLevel[level] || 3;

        try {
            stockfish.postMessage(`position fen ${searchFen}`);
            stockfish.postMessage(`go depth ${depth}`);

            searchTimeout = setTimeout(() => {
                if (!aiThinking || searchGeneration !== gameGeneration) return;
                aiThinking = true;
                ignoreNextBestMove = true;
                aiStatus.textContent = 'AI TIMED OUT — START A NEW GAME';
                try {
                    stockfish.postMessage('stop');
                } catch (error) {
                    handleStockfishError(error);
                }
            }, 20000);
        } catch (error) {
            engineBusy = false;
            aiThinking = false;
            handleStockfishError(error);
        }
    }

    function handleStockfishError(error) {
        console.error('Stockfish engine error:', error);
        engineFailed = true;
        engineReady = false;
        engineBusy = false;
        aiThinking = true;
        pendingAiMove = false;
        if (engineReadyTimeout) clearTimeout(engineReadyTimeout);
        if (searchTimeout) clearTimeout(searchTimeout);
        aiStatus.textContent = 'AI UNAVAILABLE';
    }

    // Handle UCI lifecycle messages and completed engine searches.
    function handleStockfishMessage(e) {
        const message = String(e.data || '').trim();
        if (!message) return;

        if (message === 'uciok') {
            stockfish.postMessage('isready');
            return;
        }

        if (message === 'readyok') {
            engineReady = true;
            engineFailed = false;
            if (engineReadyTimeout) clearTimeout(engineReadyTimeout);
            aiStatus.textContent = game.turn() === 'b' ? 'READY' : 'AWAITING';
            if (pendingAiMove && game.turn() === 'b' && !game.game_over()) {
                makeAIMove();
            }
            return;
        }

        if (!message.startsWith('bestmove')) return;

        if (searchTimeout) {
            clearTimeout(searchTimeout);
            searchTimeout = null;
        }

        // A stop command completes the old search with a bestmove response.
        // Consume that response before allowing a newer search to start.
        if (ignoreNextBestMove) {
            ignoreNextBestMove = false;
            engineBusy = false;
            if (pendingAiMove && game.turn() === 'b' && !game.game_over()) {
                makeAIMove();
            }
            return;
        }

        if (!aiThinking || !searchFen) {
            engineBusy = false;
            return;
        }

        const completedFen = searchFen;
        const completedGeneration = searchGeneration;
        const bestMove = message.split(/\s+/)[1];
        engineBusy = false;
        searchFen = null;

        if (completedGeneration !== gameGeneration || completedFen !== game.fen()) {
            return;
        }

        if (!bestMove || bestMove === '(none)') {
            aiThinking = false;
            updateGameStatus();
            return;
        }

        const move = {
            from: bestMove.substring(0, 2),
            to: bestMove.substring(2, 4)
        };
        if (bestMove.length > 4) {
            move.promotion = bestMove.substring(4, 5);
        }

        // A short presentation delay is fine, but never apply a stale result.
        setTimeout(() => {
            if (completedGeneration !== gameGeneration || completedFen !== game.fen() || game.game_over()) {
                return;
            }
            tryMove(move);
            aiThinking = false;
        }, 250);
    }
    
    // Show promotion modal
    function showPromotionModal() {
        if (!promotionMove) return;
        
        promotionModal.style.display = 'flex';
        setTimeout(() => {
            promotionModal.style.opacity = '1';
        }, 10);
    }
    
    // Hide promotion modal
    function hidePromotionModal() {
        promotionModal.style.opacity = '0';
        setTimeout(() => {
            promotionModal.style.display = 'none';
        }, 300);
    }
    
    // Handle promotion selection
    promotionOptions.forEach(option => {
        option.addEventListener('click', () => {
            if (!promotionMove) return;
            
            const piece = option.dataset.piece;
            const move = {
                from: promotionMove.from,
                to: promotionMove.to,
                promotion: piece
            };
            
            hidePromotionModal();
            tryMove(move);
            promotionMove = null;
        });
    });
    
    // Handle game over
    function handleGameOver() {
        updateGameStatus();
        
        let outcomeText = '';
        let outcomeDescription = '';
        let sound = null;
        
        if (game.in_checkmate()) {
            if (game.turn() === 'w') {
                outcomeText = 'DEFEAT';
                outcomeDescription = 'The AI has checkmated you!';
                sound = defeatSound;
            } else {
                outcomeText = 'VICTORY';
                outcomeDescription = 'You have checkmated the AI!';
                sound = victorySound;
                
                // Show victory animation
                showVictoryAnimation();
            }
        } else if (game.in_draw()) {
            outcomeText = 'DRAW';
            
            if (game.in_stalemate()) {
                outcomeDescription = 'The game ended in stalemate.';
            } else if (game.in_threefold_repetition()) {
                outcomeDescription = 'Draw by threefold repetition.';
            } else if (game.insufficient_material()) {
                outcomeDescription = 'Draw by insufficient material.';
            } else {
                outcomeDescription = 'Draw by the 50-move rule.';
            }
        }
        
        gameOutcomeText.textContent = outcomeText;
        gameOutcomeDescription.textContent = outcomeDescription;
        
        // Play sound if available
        if (sound) {
            playSound(sound);
        }
        
        // Show game over modal after delay
        setTimeout(() => {
            gameOverModal.style.display = 'flex';
            setTimeout(() => {
                gameOverModal.style.opacity = '1';
            }, 10);
        }, 1500);
    }
    
    // Show victory animation
    function showVictoryAnimation() {
        const victoryAnimation = document.createElement('div');
        victoryAnimation.className = 'victory-animation';
        
        const victoryText = document.createElement('div');
        victoryText.className = 'victory-text';
        victoryText.textContent = 'VICTORY';
        
        victoryAnimation.appendChild(victoryText);
        document.body.appendChild(victoryAnimation);
        
        // Animate
        setTimeout(() => {
            victoryText.style.opacity = '1';
            victoryText.style.transform = 'scale(1)';
        }, 100);
        
        // Remove after animation
        setTimeout(() => {
            victoryAnimation.style.opacity = '0';
            setTimeout(() => {
                victoryAnimation.remove();
            }, 1000);
        }, 3000);
    }
    
    // Play a sound with current volume
    function playSound(soundElement) {
        if (settings.soundVolume > 0) {
            soundElement.currentTime = 0;
            soundElement.volume = settings.soundVolume / 100;
            soundElement.play().catch(e => console.log('Audio play error:', e));
        }
    }
    
    // Update audio volumes based on settings
    function updateAudioVolumes() {
        moveSound.volume = settings.soundVolume / 100;
        captureSound.volume = settings.soundVolume / 100;
        checkSound.volume = settings.soundVolume / 100;
        victorySound.volume = settings.soundVolume / 100;
        defeatSound.volume = settings.soundVolume / 100;
        backgroundMusic.volume = settings.musicVolume / 100;
    }
    
    // Start a new game
    function newGame() {
        gameGeneration += 1;
        pendingAiMove = false;
        promotionMove = null;

        if (searchTimeout) {
            clearTimeout(searchTimeout);
            searchTimeout = null;
        }

        if (aiThinking && engineBusy && stockfish) {
            // Keep the worker occupied until its stopped search reports bestmove.
            ignoreNextBestMove = true;
            try {
                stockfish.postMessage('stop');
            } catch (error) {
                handleStockfishError(error);
            }
        }

        game.reset();
        moveHistory = [];
        positionFens = [game.fen()];
        reviewPly = null;
        selectedSquare = null;
        aiThinking = false;
        
        updateBoard();
        updateMoveHistory();
        
        // Hide modals
        gameOverModal.style.opacity = '0';
        setTimeout(() => {
            gameOverModal.style.display = 'none';
        }, 300);
        
        promotionModal.style.opacity = '0';
        setTimeout(() => {
            promotionModal.style.display = 'none';
        }, 300);
        
        // Start background music if not already playing
        if (settings.musicVolume > 0 && backgroundMusic.paused) {
            backgroundMusic.play().catch(e => console.log('Music play error:', e));
        }
    }
    
    // Undo last move
    function undoMove() {
        if (aiThinking || moveHistory.length === 0) return;
        reviewPly = null;
        
        // Need to undo both player and AI moves
        const movesToUndo = game.turn() === 'w' ? 2 : 1;
        
        for (let i = 0; i < movesToUndo && moveHistory.length > 0; i++) {
            game.undo();
            moveHistory.pop();
            positionFens.pop();
        }
        
        updateBoard();
        updateMoveHistory();
    }
    
    // Export the current game in portable PGN notation.
    async function exportGamePgn() {
        const pgn = game.pgn({ max_width: 80, newline: '\n' });
        if (!pgn.trim()) {
            actionFeedback.textContent = 'Play at least one move before exporting a game.';
            return;
        }

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(pgn);
            } else {
                const temporaryField = document.createElement('textarea');
                temporaryField.value = pgn;
                temporaryField.setAttribute('readonly', '');
                temporaryField.style.position = 'fixed';
                temporaryField.style.opacity = '0';
                document.body.appendChild(temporaryField);
                temporaryField.select();
                const copied = document.execCommand('copy');
                temporaryField.remove();
                if (!copied) throw new Error('Clipboard copy was not accepted.');
            }
            actionFeedback.textContent = 'PGN copied. You can paste it into a chess analysis tool.';
        } catch (error) {
            console.warn('PGN export failed:', error);
            actionFeedback.textContent = 'Could not copy automatically. Try again in a secure browser tab.';
        }
    }

    // Show settings modal
    function showSettings() {
        soundVolume.value = settings.soundVolume;
        musicVolume.value = settings.musicVolume;
        animationSpeed.value = settings.animationSpeed;
        
        settingsModal.style.display = 'flex';
        setTimeout(() => {
            settingsModal.style.opacity = '1';
        }, 10);
    }
    
    // Hide settings modal
    function hideSettings() {
        settingsModal.style.opacity = '0';
        setTimeout(() => {
            settingsModal.style.display = 'none';
        }, 300);
    }
    
    // Save settings
    function saveSettings() {
        settings = {
            soundVolume: parseInt(soundVolume.value),
            musicVolume: parseInt(musicVolume.value),
            animationSpeed: parseInt(animationSpeed.value)
        };
        
        try {
            localStorage.setItem('blueBlazeChessSettings', JSON.stringify(settings));
        } catch (error) {
            console.warn('Settings could not be saved in this browser.', error);
        }
        updateAudioVolumes();
        hideSettings();
    }
    
    // Event listeners
    livePositionBtn.addEventListener('click', returnToLivePosition);
    document.addEventListener('keydown', (event) => {
        if (reviewPly === null || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
        if (event.key === 'ArrowLeft' && reviewPly > 1) {
            event.preventDefault();
            reviewPosition(reviewPly - 1);
        } else if (event.key === 'ArrowRight' && reviewPly < moveHistory.length) {
            event.preventDefault();
            reviewPosition(reviewPly + 1);
        } else if (event.key === 'Escape') {
            returnToLivePosition();
        }
    });
    newGameBtn.addEventListener('click', newGame);
    undoBtn.addEventListener('click', undoMove);
    settingsBtn.addEventListener('click', showSettings);
    exportPgnBtn.addEventListener('click', exportGamePgn);

    playAgainBtn.addEventListener('click', () => {
        gameOverModal.style.opacity = '0';
        setTimeout(() => {
            gameOverModal.style.display = 'none';
            newGame();
        }, 300);
    });
    
    mainMenuBtn.addEventListener('click', () => {
        gameOverModal.style.opacity = '0';
        setTimeout(() => {
            gameOverModal.style.display = 'none';
        }, 300);
    });
    
    saveSettingsBtn.addEventListener('click', saveSettings);
    cancelSettingsBtn.addEventListener('click', hideSettings);
    
    // Initialize the game
    initBoard();
    newGame();
}
