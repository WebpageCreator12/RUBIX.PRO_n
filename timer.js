// Mobile menu toggle functionality
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');
mobileMenuButton.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
});

// --- Timer & Scrambler Logic ---

// DOM Elements
const timerDisplay = document.getElementById('timer-display');
const scrambleDisplay = document.getElementById('scramble-display');
const cubeTypeSelector = document.getElementById('cube-type');
const generateScrambleBtn = document.getElementById('generate-scramble-btn');
const resetTimerBtn = document.getElementById('reset-timer-btn');
const ao5Display = document.getElementById('ao5-display');
const ao12Display = document.getElementById('ao12-display');
const currentSolveTimeDisplay = document.getElementById('current-solve-time');
const currentSolveScrambleDisplay = document.getElementById('current-solve-scramble');
const solveHistoryBody = document.getElementById('solve-history-body');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// Timer Variables
let startTime;
let elapsedTime = 0;
let timerInterval;
let isTiming = false;
let spacebarHeld = false; // To differentiate between timer start/stop and page scroll

// Scramble Variables
const scrambleLengths = {
    '2x2': 9,
    '3x3': 20,
    '4x4': 40,
    'Pyraminx': 9,
    'Megaminx': 70 // Megaminx scrambles are usually longer
};

const moves = {
    '3x3': ["R", "L", "U", "D", "F", "B"],
    '2x2': ["R", "U", "F"],
    '4x4': ["R", "L", "U", "D", "F", "B", "r", "u", "f"], // Added wide moves
    'Pyraminx': ["U", "L", "R", "B"], // Pyraminx tips handled separately
    'Megaminx': ["R", "D", "U", "L"] // Main faces
};

const suffixes = ["", "'", "2"]; // Normal, Prime, Double

// Solve History
let sessionHistory = [];

// --- Helper Functions ---

// Formats milliseconds into HH:MM:SS.mmm
function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = ms % 1000;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(3, '0')}`;
}

// Generates a random scramble for the selected cube type
function generateScramble(cubeType) {
    const scramble = [];
    const numMoves = scrambleLengths[cubeType];
    const cubeMoves = moves[cubeType];
    let lastMove = '';
    let lastAxis = ''; // To prevent U U', R R', etc. and U D, R L etc.

    for (let i = 0; i < numMoves; i++) {
        let newMove;
        let newAxis;

        do {
            newMove = cubeMoves[Math.floor(Math.random() * cubeMoves.length)];
            // Determine axis based on standard notation (R/L=X, U/D=Y, F/B=Z)
            // Simplified axis logic for this scramble generator
            if (['R', 'L', 'r'].includes(newMove)) newAxis = 'X';
            else if (['U', 'D', 'u'].includes(newMove)) newAxis = 'Y';
            else if (['F', 'B', 'f'].includes(newMove)) newAxis = 'Z';
            else newAxis = ''; // For Pyraminx/Megaminx, axis logic might be different or less strict

            // Avoid moves on the same axis if the last move was on that axis
            // and prevent immediate opposite faces (R then L)
        } while (
            (lastAxis !== '' && newAxis === lastAxis &&
            (
                (newMove === 'R' && lastMove.startsWith('L')) || (newMove === 'L' && lastMove.startsWith('R')) ||
                (newMove === 'U' && lastMove.startsWith('D')) || (newMove === 'D' && lastMove.startsWith('U')) ||
                (newMove === 'F' && lastMove.startsWith('B')) || (newMove === 'B' && lastMove.startsWith('F')) ||
                // For wide moves like r, u, f, treat them like R, U, F axis-wise
                (newMove === 'r' && lastMove.startsWith('l')) || (newMove === 'l' && lastMove.startsWith('r')) ||
                (newMove === 'u' && lastMove.startsWith('d')) || (newMove === 'd' && lastMove.startsWith('u')) ||
                (newMove === 'f' && lastMove.startsWith('b')) || (newMove === 'b' && lastMove.startsWith('f'))
            )) ||
            // Prevent same move followed by its prime (e.g., R R')
            (lastMove.startsWith(newMove) && lastMove.endsWith("'")) ||
            (newMove.startsWith(lastMove) && newMove.endsWith("'"))
        );


        const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        scramble.push(newMove + suffix);
        lastMove = newMove;
        lastAxis = newAxis; // Update last axis
    }

    // Special handling for Pyraminx tips
    if (cubeType === 'Pyraminx') {
        const tips = ["l", "r", "u", "b"]; // Pyraminx tip moves
        for (let i = 0; i < 4; i++) {
            const tipMove = tips[Math.floor(Math.random() * tips.length)];
            const tipSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
            scramble.push(tipMove + tipSuffix);
        }
    }
    // Simple Megaminx scramble (can be expanded if needed)
    if (cubeType === 'Megaminx') {
        // Megaminx scrambles are often a sequence of (R--) and (D++) moves
        const megaminxScramble = [];
        for (let i = 0; i < 10; i++) { // Generate a sequence of R/D moves
            megaminxScramble.push('R++');
            megaminxScramble.push('D--');
        }
        return megaminxScramble.join(' ');
    }


    return scramble.join(' ');
}


// --- Timer Functions ---

function startTimer() {
    if (isTiming) return; // Prevent starting if already running
    startTime = Date.now() - elapsedTime;
    timerInterval = setInterval(updateTimerDisplay, 10); // Update every 10ms
    isTiming = true;
    timerDisplay.classList.add('text-green-600'); // Indicate running
    timerDisplay.classList.remove('text-indigo-700', 'text-red-600');
}

function stopTimer() {
    if (!isTiming) return; // Prevent stopping if not running
    clearInterval(timerInterval);
    isTiming = false;
    timerDisplay.classList.add('text-red-600'); // Indicate stopped
    timerDisplay.classList.remove('text-green-600', 'text-indigo-700');
    saveSolve(); // Save the solve time when stopped
}

function resetTimer() {
    stopTimer();
    elapsedTime = 0;
    timerDisplay.textContent = formatTime(0);
    timerDisplay.classList.add('text-indigo-700'); // Default color
    timerDisplay.classList.remove('text-green-600', 'text-red-600');
    // Generate new scramble on reset (or when timer is ready for new solve)
    scrambleDisplay.textContent = generateScramble(cubeTypeSelector.value);
    currentSolveTimeDisplay.textContent = '--:--.--';
    currentSolveScrambleDisplay.textContent = '-- scramble --';
}

function updateTimerDisplay() {
    elapsedTime = Date.now() - startTime;
    timerDisplay.textContent = formatTime(elapsedTime);
}

// --- History & Statistics Functions ---

function loadHistory() {
    const storedHistory = localStorage.getItem('cubeTimerHistory');
    if (storedHistory) {
        sessionHistory = JSON.parse(storedHistory);
        renderHistory(); // Always render history on load
        updateStatistics(); // Always update statistics on load
    }
}

function saveHistory() {
    localStorage.setItem('cubeTimerHistory', JSON.stringify(sessionHistory));
}

function saveSolve() {
    const time = elapsedTime;
    const scramble = scrambleDisplay.textContent;
    const cubeType = cubeTypeSelector.value;

    sessionHistory.unshift({ time: time, scramble: scramble, cubeType: cubeType }); // Add to beginning
    renderHistory();
    updateStatistics();
    saveHistory(); // Persist to local storage

    // Update current solve display with the just-completed solve
    currentSolveTimeDisplay.textContent = formatTime(time);
    currentSolveScrambleDisplay.textContent = scramble;

    // Generate a new scramble for the next solve immediately after saving
    scrambleDisplay.textContent = generateScramble(cubeTypeSelector.value);

    // Reset timer display for the next solve (but don't start it)
    elapsedTime = 0;
    timerDisplay.textContent = formatTime(0);
    timerDisplay.classList.add('text-indigo-700'); // Default color
    timerDisplay.classList.remove('text-green-600', 'text-red-600');
}

function deleteSolve(index) {
    // Confirm before deleting
    const confirmDelete = confirm("Are you sure you want to delete this solve?");
    if (confirmDelete) {
        sessionHistory.splice(index, 1);
        renderHistory();
        updateStatistics();
        saveHistory();
        // If history becomes empty, reset current solve display
        if (sessionHistory.length === 0) {
            currentSolveTimeDisplay.textContent = '--:--.--';
            currentSolveScrambleDisplay.textContent = '-- scramble --';
        }
    }
}

function renderHistory() {
    solveHistoryBody.innerHTML = ''; // Clear existing rows

    sessionHistory.forEach((solve, index) => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50'; // Tailwind hover effect

        const timeCell = document.createElement('td');
        timeCell.className = 'px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900';
        timeCell.textContent = formatTime(solve.time);

        const cubeTypeCell = document.createElement('td');
        cubeTypeCell.className = 'px-6 py-4 whitespace-nowrap text-sm text-gray-500';
        cubeTypeCell.textContent = solve.cubeType;

        const scrambleCell = document.createElement('td');
        scrambleCell.className = 'px-6 py-4 text-sm text-gray-500 font-mono break-words max-w-xs';
        scrambleCell.textContent = solve.scramble;

        const actionsCell = document.createElement('td');
        actionsCell.className = 'px-6 py-4 whitespace-nowrap text-right text-sm font-medium';
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'text-red-600 hover:text-red-900 transition duration-150 ease-in-out';
        deleteBtn.textContent = 'Delete';
        // Using a data attribute for the index to pass to deleteSolve
        deleteBtn.dataset.index = index;
        deleteBtn.onclick = (event) => {
            const deleteIndex = parseInt(event.target.dataset.index);
            deleteSolve(deleteIndex);
        };
        actionsCell.appendChild(deleteBtn);

        row.appendChild(timeCell);
        row.appendChild(cubeTypeCell);
        row.appendChild(scrambleCell);
        row.appendChild(actionsCell);
        solveHistoryBody.appendChild(row);
    });
}

function updateStatistics() {
    const times = sessionHistory.map(solve => solve.time);

    // Filter out invalid or non-numeric entries if any (shouldn't happen with current saveSolve)
    const validTimes = times.filter(time => typeof time === 'number' && !isNaN(time));

    // Calculate Ao5 (WCA standard: average of 3 middle times from 5, discard best and worst)
    if (validTimes.length >= 5) {
        // Create a copy and sort to not modify original array
        const sortedTimes = [...validTimes].sort((a, b) => a - b);
        // Exclude the fastest (index 0) and slowest (last index), then average the rest
        const ao5Times = sortedTimes.slice(1, 4); // Get elements at index 1, 2, 3 (middle 3 of sorted 5)
        const ao5Sum = ao5Times.reduce((sum, time) => sum + time, 0);
        ao5Display.textContent = formatTime(ao5Sum / ao5Times.length);
    } else {
        ao5Display.textContent = '--:--.--';
    }

    // Calculate Ao12 (WCA standard: average of 10 middle times from 12, discard best and worst)
    if (validTimes.length >= 12) {
        const sortedTimes = [...validTimes].sort((a, b) => a - b);
        // Exclude the fastest (index 0) and slowest (last index), then average the rest
        const ao12Sum = sortedTimes.slice(1, 11).reduce((sum, time) => sum + time, 0); // Get elements at index 1 to 10 (middle 10 of sorted 12)
        ao12Display.textContent = formatTime(ao12Sum / 10);
    } else {
        ao12Display.textContent = '--:--.--';
    }
}

// --- Event Listeners ---

// Spacebar for timer control
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault(); // Prevent scrolling the page
        if (!spacebarHeld) { // Only trigger on initial press
            if (!isTiming) {
                // If timer is not running, prepare it (show green)
                timerDisplay.classList.add('text-green-600');
                timerDisplay.classList.remove('text-indigo-700', 'text-red-600');
            }
        }
        spacebarHeld = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
        if (spacebarHeld) { // Only trigger on release if it was held
            if (isTiming) {
                stopTimer();
            } else {
                startTimer();
            }
        }
        spacebarHeld = false;
    }
});


generateScrambleBtn.addEventListener('click', () => {
    resetTimer(); // Reset timer and generate new scramble
});

resetTimerBtn.addEventListener('click', resetTimer);

cubeTypeSelector.addEventListener('change', () => {
    resetTimer(); // Reset timer and generate new scramble for selected type
});

clearHistoryBtn.addEventListener('click', () => {
    // Use the native confirm dialog (which is supported in Canvas environment)
    const confirmClear = confirm("Are you sure you want to clear all solve history? This action cannot be undone.");
    if (confirmClear) {
        sessionHistory = [];
        saveHistory();
        renderHistory();
        updateStatistics();
        currentSolveTimeDisplay.textContent = '--:--.--';
        currentSolveScrambleDisplay.textContent = '-- scramble --';
    }
});


// Initial setup on page load
document.addEventListener('DOMContentLoaded', () => {
    loadHistory(); // Load history from local storage
    scrambleDisplay.textContent = generateScramble(cubeTypeSelector.value); // Generate initial scramble
    updateStatistics(); // Update stats based on loaded history
});

// Polyfill for window.confirm (since it's not allowed directly in immersive, but for robustness)
// IMPORTANT: In Canvas environment, window.confirm() *is* directly supported and will show a native dialog.
// This polyfill is technically not needed for Canvas itself but included for general robustness.
if (typeof window.confirm === 'undefined') {
    window.confirm = (message) => {
        // Implement a custom modal or message box here if not in Canvas
        console.warn("window.confirm() is not available. Displaying message:", message);
        return prompt(message + "\nType 'yes' to confirm."); // Fallback to prompt
    };
}
