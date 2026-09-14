/* ============================================
   PINBOT - JavaScript Functionality
   Voice Control, Command Processing, API Integration
   ============================================ */

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
    API_URL: 'http://localhost:5000/api',
    VOICE_ENABLED: true,
    LANGUAGE: 'en-US',
    RESPONSE_TIMEOUT: 30000, // 30 seconds
};

// ============================================
// STATE MANAGEMENT
// ============================================

const state = {
    isListening: false,
    isProcessing: false,
    commandHistory: [],
    tasks: [],
    systemUptime: 0,
};

// ============================================
// DOM ELEMENTS
// ============================================

const DOM = {
    micButton: document.getElementById('mic-button'),
    commandInput: document.getElementById('command-input'),
    sendButton: document.getElementById('send-button'),
    terminalContent: document.getElementById('terminal-content'),
    clearTerminal: document.getElementById('clear-terminal'),
    statusText: document.getElementById('status-text'),
    taskList: document.getElementById('task-list'),
    notificationToast: document.getElementById('notification-toast'),
    listeningIndicator: document.getElementById('listening-indicator'),
    currentTime: document.getElementById('current-time'),
    currentDate: document.getElementById('current-date'),
    cpuUsage: document.getElementById('cpu-usage'),
    memoryUsage: document.getElementById('memory-usage'),
    systemMode: document.getElementById('system-mode'),
    voiceStatus: document.getElementById('voice-status'),
    browserStatus: document.getElementById('browser-status'),
    uptime: document.getElementById('uptime'),
    waveform: document.getElementById('waveform'),
    quickActionBtns: document.querySelectorAll('.quick-action-btn'),
};

// ============================================
// SPEECH RECOGNITION SETUP
// ============================================

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;

function initSpeechRecognition() {
    if (!SpeechRecognition) {
        showNotification('Speech Recognition not supported in this browser', 'error');
        return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.language = CONFIG.LANGUAGE;

    recognition.onstart = () => {
        state.isListening = true;
        DOM.micButton.classList.add('listening');
        DOM.listeningIndicator.classList.remove('hidden');
        updateStatusText('🎤 Listening for command...');
        animateWaveform(true);
    };

    recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
        }

        if (event.isFinal) {
            DOM.commandInput.value = transcript;
            updateStatusText(`Voice captured: "${transcript}"`);
        }
    };

    recognition.onerror = (event) => {
        updateStatusText(`❌ Error: ${event.error}`);
        showNotification(`Speech Recognition Error: ${event.error}`, 'error');
    };

    recognition.onend = () => {
        state.isListening = false;
        DOM.micButton.classList.remove('listening');
        DOM.listeningIndicator.classList.add('hidden');
        updateStatusText('Ready for next command...');
        animateWaveform(false);
    };
}

// ============================================
// WAVEFORM ANIMATION
// ============================================

function animateWaveform(isActive) {
    const bars = DOM.waveform.querySelectorAll('.waveform-bar');
    if (isActive) {
        bars.forEach((bar, index) => {
            const height = Math.random() * 80 + 20;
            bar.style.height = height + '%';
        });
    } else {
        bars.forEach((bar) => {
            bar.style.height = '20%';
        });
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

DOM.micButton.addEventListener('click', toggleVoiceRecognition);
DOM.sendButton.addEventListener('click', processCommand);
DOM.commandInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') processCommand();
});
DOM.clearTerminal.addEventListener('click', clearTerminal);

DOM.quickActionBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
        const action = e.currentTarget.dataset.action;
        handleQuickAction(action);
    });
});

// ============================================
// VOICE CONTROL
// ============================================

function toggleVoiceRecognition() {
    if (!recognition) {
        showNotification('Initializing speech recognition...', 'info');
        initSpeechRecognition();
        return;
    }

    if (state.isListening) {
        recognition.stop();
    } else {
        recognition.start();
    }
}

// ============================================
// COMMAND PROCESSING
// ============================================

async function processCommand() {
    const command = DOM.commandInput.value.trim();

    if (!command) {
        showNotification('Please enter a command', 'warning');
        return;
    }

    state.isProcessing = true;
    DOM.sendButton.disabled = true;
    DOM.commandInput.disabled = true;
    DOM.micButton.disabled = true;

    updateStatusText('⚙️ Processing command...');
    DOM.systemMode.textContent = 'PROCESSING';

    addTerminalLine(`[COMMAND] ${command}`);

    try {
        const response = await sendCommandToBackend(command);
        handleCommandResponse(response, command);
    } catch (error) {
        addTerminalLine(`[ERROR] ${error.message}`, 'error');
        showNotification(`Error: ${error.message}`, 'error');
        updateStatusText(`Error processing command`);
    } finally {
        state.isProcessing = false;
        DOM.sendButton.disabled = false;
        DOM.commandInput.disabled = false;
        DOM.micButton.disabled = false;
        DOM.systemMode.textContent = 'STANDBY';
        updateStatusText('Ready for next command');
        DOM.commandInput.value = '';
    }
}

// ============================================
// BACKEND COMMUNICATION
// ============================================

async function sendCommandToBackend(command) {
    try {
        const response = await fetch(`${CONFIG.API_URL}/process-command`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                command: command,
                timestamp: new Date().toISOString(),
            }),
            timeout: CONFIG.RESPONSE_TIMEOUT,
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        throw new Error(`Failed to communicate with backend: ${error.message}`);
    }
}

// ============================================
// RESPONSE HANDLING
// ============================================

function handleCommandResponse(response, command) {
    addTerminalLine(`[RESPONSE] ${response.message || 'Command processed'}`, 'success');

    if (response.result) {
        addTerminalLine(`[RESULT] ${response.result}`);
    }

    if (response.action) {
        executeAction(response.action);
    }

    if (response.voice_response) {
        speakResponse(response.voice_response);
    }

    state.commandHistory.push({
        command,
        response: response.message,
        timestamp: new Date(),
    });

    showNotification('Command executed successfully', 'success');
}

// ============================================
// QUICK ACTIONS
// ============================================

async function handleQuickAction(action) {
    let command = '';

    switch (action) {
        case 'search':
            command = 'Search for latest tech news';
            break;
        case 'login':
            command = 'Open login interface';
            break;
        case 'automate':
            command = 'Show automation options';
            break;
        case 'github':
            command = 'Check GitHub status';
            break;
        default:
            command = action;
    }

    DOM.commandInput.value = command;
    processCommand();
}

// ============================================
// ACTION EXECUTION
// ============================================

async function executeAction(action) {
    const taskId = 'task-' + Date.now();

    addTask(taskId, `Executing: ${action.type}`);

    try {
        switch (action.type) {
            case 'search_web':
                await executeWebSearch(action.query, taskId);
                break;
            case 'login':
                await executeLogin(action.credentials, taskId);
                break;
            case 'automate':
                await executeAutomation(action.steps, taskId);
                break;
            case 'github_api':
                await executeGitHubAction(action.operation, taskId);
                break;
            default:
                addTerminalLine(`[ACTION] Unknown action type: ${action.type}`, 'error');
        }

        updateTask(taskId, 'completed');
    } catch (error) {
        addTerminalLine(`[ACTION ERROR] ${error.message}`, 'error');
        updateTask(taskId, 'error');
    }
}

async function executeWebSearch(query, taskId) {
    addTerminalLine(`🔍 Searching for: "${query}"`);

    try {
        const response = await fetch(`${CONFIG.API_URL}/search`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query }),
        });

        const data = await response.json();
        const results = data.results || [];

        addTerminalLine(`Found ${results.length} results:`);
        results.slice(0, 5).forEach((result) => {
            addTerminalLine(`  • ${result.title}`);
            addTerminalLine(`    ${result.url}`);
        });

        updateTask(taskId, 'Web search completed');
    } catch (error) {
        throw new Error(`Web search failed: ${error.message}`);
    }
}

async function executeLogin(credentials, taskId) {
    addTerminalLine('🔐 Initiating login sequence...');
    addTerminalLine(`   Service: ${credentials.service}`);

    try {
        const response = await fetch(`${CONFIG.API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials),
        });

        const data = await response.json();
        addTerminalLine(`✓ Login successful for ${credentials.service}`);
        updateTask(taskId, 'Login completed');
    } catch (error) {
        throw new Error(`Login failed: ${error.message}`);
    }
}

async function executeAutomation(steps, taskId) {
    addTerminalLine('⚙️ Automation started...');

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        addTerminalLine(`  Step ${i + 1}/${steps.length}: ${step.description}`);

        try {
            await fetch(`${CONFIG.API_URL}/automate-step`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(step),
            });

            addTerminalLine(`  ✓ Step ${i + 1} completed`);
        } catch (error) {
            addTerminalLine(`  ✗ Step ${i + 1} failed: ${error.message}`, 'error');
        }
    }

    updateTask(taskId, 'Automation completed');
}

async function executeGitHubAction(operation, taskId) {
    addTerminalLine(`💻 GitHub operation: ${operation.type}`);

    try {
        const response = await fetch(`${CONFIG.API_URL}/github`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(operation),
        });

        const data = await response.json();
        addTerminalLine(`✓ GitHub operation successful`);
        updateTask(taskId, 'GitHub operation completed');
    } catch (error) {
        throw new Error(`GitHub operation failed: ${error.message}`);
    }
}

// ============================================
// TEXT TO SPEECH
// ============================================

function speakResponse(text) {
    if (!('speechSynthesis' in window)) {
        console.log('Speech synthesis not supported');
        return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
}

// ============================================
// TERMINAL OUTPUT
// ============================================

function addTerminalLine(text, type = 'default') {
    const line = document.createElement('div');
    line.className = `terminal-line ${type}`;

    const timestamp = new Date().toLocaleTimeString();

    line.innerHTML = `
        <span class="timestamp">[${timestamp}]</span>
        <span class="prompt">$</span>
        <span class="text">${escapeHtml(text)}</span>
    `;

    DOM.terminalContent.appendChild(line);
    DOM.terminalContent.scrollTop = DOM.terminalContent.scrollHeight;

    // Keep only last 50 lines for performance
    const lines = DOM.terminalContent.querySelectorAll('.terminal-line');
    if (lines.length > 50) {
        lines[0].remove();
    }
}

function clearTerminal() {
    DOM.terminalContent.innerHTML = `
        <div class="terminal-line">
            <span class="timestamp">[${new Date().toLocaleTimeString()}]</span>
            <span class="prompt">$</span>
            <span class="text">Terminal cleared</span>
        </div>
    `;
}

// ============================================
// TASK MANAGEMENT
// ============================================

function addTask(id, name) {
    const task = { id, name, status: 'active', progress: 0 };
    state.tasks.push(task);
    renderTasks();
}

function updateTask(id, status) {
    const task = state.tasks.find((t) => t.id === id);
    if (task) {
        task.status = status;
        task.progress = status === 'completed' ? 100 : status === 'error' ? 0 : 50;
        renderTasks();
    }
}

function renderTasks() {
    DOM.taskList.innerHTML = '';

    if (state.tasks.length === 0) {
        DOM.taskList.innerHTML = `
            <div class="task-item idle">
                <span class="task-status">○</span>
                <span class="task-name">Ready for commands</span>
                <span class="task-progress">0%</span>
            </div>
        `;
        return;
    }

    state.tasks.slice(-5).forEach((task) => {
        const statusClass =
            task.status === 'completed' ? 'active' : task.status === 'error' ? 'error' : '';
        const statusSymbol = task.status === 'completed' ? '✓' : task.status === 'error' ? '✗' : '●';

        const taskElement = document.createElement('div');
        taskElement.className = `task-item ${statusClass}`;
        taskElement.innerHTML = `
            <span class="task-status">${statusSymbol}</span>
            <span class="task-name">${escapeHtml(task.name)}</span>
            <span class="task-progress">${task.progress}%</span>
        `;
        DOM.taskList.appendChild(taskElement);
    });
}

// ============================================
// UI UPDATES
// ============================================

function updateStatusText(text) {
    DOM.statusText.textContent = text;
}

function showNotification(message, type = 'info') {
    DOM.notificationToast.textContent = message;
    DOM.notificationToast.classList.add('show');

    setTimeout(() => {
        DOM.notificationToast.classList.remove('show');
    }, 3000);
}

// ============================================
// SYSTEM MONITORING
// ============================================

function updateSystemInfo() {
    // Update time
    const now = new Date();
    DOM.currentTime.textContent = now.toLocaleTimeString();
    DOM.currentDate.textContent = now.toLocaleDateString();

    // Simulate system metrics (in production, get from backend)
    const cpuUsage = Math.floor(Math.random() * 40 + 20);
    const memoryUsage = Math.floor(Math.random() * 40 + 40);
    DOM.cpuUsage.textContent = cpuUsage + '%';
    DOM.memoryUsage.textContent = memoryUsage + '%';

    // Update uptime
    state.systemUptime++;
    const hours = Math.floor(state.systemUptime / 3600);
    const minutes = Math.floor((state.systemUptime % 3600) / 60);
    const seconds = state.systemUptime % 60;
    DOM.uptime.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
        2,
        '0'
    )}:${String(seconds).padStart(2, '0')}`;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// INITIALIZATION
// ============================================

function init() {
    addTerminalLine('PINBOT System initialized...');
    addTerminalLine('Speech Recognition: ' + (SpeechRecognition ? 'Ready' : 'Not Available'));
    addTerminalLine('Waiting for commands...');

    initSpeechRecognition();

    // Update system info every second
    setInterval(updateSystemInfo, 1000);

    // Update waveform animation during listening
    setInterval(() => {
        if (state.isListening) {
            animateWaveform(true);
        }
    }, 200);

    updateStatusText('System Ready - Awaiting Commands');
    showNotification('PINBOT Ready', 'success');

    renderTasks();
}

// ============================================
// START APPLICATION
// ============================================

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
