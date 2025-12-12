// Global variables
let teams = [];
let challenges = [];
let currentChallengeId = null;
let timerRunning = false;
let globalStartTime = null;
let timerInterval = null;
let tempMembers = [];

function loadData() {
    const storedTeams = localStorage.getItem('teams');
    const storedChallenges = localStorage.getItem('challenges');

    if (storedTeams) {
        teams = JSON.parse(storedTeams);
        // Ensure all teams have required properties
        teams = teams.map(team => ({
            id: team.id,
            name: team.name,
            members: team.members || [],
            challengeResults: team.challengeResults || {},
            totalDuration: team.totalDuration || 0,
            currentChallengeStart: team.currentChallengeStart || null,
            currentChallengeCompleted: team.currentChallengeCompleted || false
        }));
    }
    if (storedChallenges) challenges = JSON.parse(storedChallenges);
}


function saveData() {
    localStorage.setItem('teams', JSON.stringify(teams));
    localStorage.setItem('challenges', JSON.stringify(challenges));
}

// Switch between tabs
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.getElementById(tabName).classList.add('active');

    
    const buttons = document.querySelectorAll('.tab-btn');
    if(tabName === 'competition') buttons[0].classList.add('active');
    if(tabName === 'ranking') buttons[1].classList.add('active');
    if(tabName === 'admin') buttons[2].classList.add('active');
    
    // Refresh the view when switching tabs
    if (tabName === 'competition') {
        renderTeamsGrid();
    } else if (tabName === 'ranking') {
        renderRanking();
    }
}

// Add member to temporary list
function addMemberToTemp() {
    const input = document.getElementById('memberNameInput');
    const name = input.value.trim();
    
    if (!name) return;
    
    tempMembers.push(name);
    input.value = '';
    renderTempMembers();
}

// Remove member from temporary list
function removeTempMember(index) {
    tempMembers.splice(index, 1);
    renderTempMembers();
}

// Render temporary members
function renderTempMembers() {
    const container = document.getElementById('tempMembers');
    container.innerHTML = tempMembers.map((member, i) => 
        `<span class="member-tag">${member}<i class="fas fa-times" onclick="removeTempMember(${i})"></i></span>`
    ).join('');
}

// Add a new team
function addTeam() {
    const nameInput = document.getElementById('teamNameInput');
    const name = nameInput.value.trim();
    
    if (!name) {
        alert('Please enter a team name');
        return;
    }

    if (tempMembers.length === 0) {
        alert('Please add at least one team member');
        return;
    }

    const team = {
        id: Date.now(),
        name: name,
        members: [...tempMembers],
        challengeResults: {}, 
        totalDuration: 0,
        currentChallengeStart: null,
        currentChallengeCompleted: false
    };

    teams.push(team);
    saveData();
    nameInput.value = '';
    tempMembers = [];
    renderTempMembers();
    renderTeamsList();
    renderTeamsGrid();
    alert('Team added successfully!');
}

// Delete a team
function deleteTeam(teamId) {
    if (confirm('Are you sure you want to delete this team?')) {
        teams = teams.filter(t => t.id !== teamId);
        saveData();
        renderTeamsList();
        renderTeamsGrid();
    }
}

// Add a new challenge
function addChallenge() {
    const name = document.getElementById('challengeNameInput').value.trim();
    const description = document.getElementById('challengeDescInput').value.trim();

    if (!name) {
        alert('Please enter challenge name');
        return;
    }

    if (!description) {
        alert('Please enter a challenge description');
        return;
    }

    const challenge = {
        id: Date.now(),
        name: name,
        description: description
    };

    challenges.push(challenge);
    saveData();
    
    document.getElementById('challengeNameInput').value = '';
    document.getElementById('challengeDescInput').value = '';
    
    renderChallengesList();
    updateChallengeSelect();
}

// Delete a challenge
function deleteChallenge(challengeId) {
    if (confirm('Are you sure you want to delete this challenge?')) {
        challenges = challenges.filter(c => c.id !== challengeId);
        saveData();
        renderChallengesList();
        updateChallengeSelect();
    }
}

// Update challenge dropdown
function updateChallengeSelect() {
    const select = document.getElementById('challengeSelect');
    select.innerHTML = '<option value="">-- Select a Challenge --</option>' +
        challenges.map((c, i) => 
            `<option value="${c.id}">Challenge ${i + 1}: ${c.name}</option>`
        ).join('');
}

// Update selected challenge
function updateSelectedChallenge() {
    const select = document.getElementById('challengeSelect');
    currentChallengeId = select.value ? parseInt(select.value) : null;
    
    const startBtn = document.getElementById('startBtn');
    if (currentChallengeId && !timerRunning) {
        startBtn.disabled = false;
        const challenge = challenges.find(c => c.id === currentChallengeId);
        document.getElementById('currentChallengeInfo').innerHTML = 
            `<i class="fas fa-info-circle"></i> Selected: <span style="color:white; font-weight:bold">${challenge.name}</span>`;
    } else {
        startBtn.disabled = true;
        document.getElementById('currentChallengeInfo').innerHTML = 
            'Select a challenge to begin';
    }
}

// Show challenge explanation modal
function showChallengeModal() {
    if (!currentChallengeId) {
        alert('Please select a challenge first');
        return;
    }

    const challenge = challenges.find(c => c.id === currentChallengeId);
    if (!challenge) return;

    const challengeIndex = challenges.findIndex(c => c.id === currentChallengeId);
    
    document.getElementById('modalChallengeNumber').textContent = 
        `Challenge ${challengeIndex + 1} of ${challenges.length}`;
    document.getElementById('modalChallengeName').textContent = challenge.name;
    document.getElementById('modalChallengeDesc').textContent = challenge.description;
    
    document.getElementById('challengeModal').classList.add('active');
}

// Start challenge timer
function startChallengeTimer() {
    document.getElementById('challengeModal').classList.remove('active');
    
    if (!currentChallengeId || timerRunning) return;

    timerRunning = true;
    globalStartTime = Date.now();

    // Initialize all teams for this challenge
    teams.forEach(team => {
        team.currentChallengeStart = Date.now();
        team.currentChallengeCompleted = false;
    });

    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('challengeSelect').disabled = true;

    const challenge = challenges.find(c => c.id === currentChallengeId);
    document.getElementById('currentChallengeInfo').innerHTML = 
        `<i class="fas fa-running"></i> RUNNING: <span style="color:#2ecc71; font-weight:bold">${challenge.name}</span>`;

    timerInterval = setInterval(updateTimers, 100);
    renderTeamsGrid();
}

// Update all timers
function updateTimers() {
    if (!timerRunning) return;

    const now = Date.now();
    const elapsed = now - globalStartTime;

    // Update global timer
    const hours = Math.floor(elapsed / 3600000);
    const minutes = Math.floor((elapsed % 3600000) / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);

    document.getElementById('globalTimerDisplay').textContent = 
        `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    // Update each team's timer
    teams.forEach(team => {
        if (!team.currentChallengeCompleted && team.currentChallengeStart) {
            const teamElapsed = now - team.currentChallengeStart;
            const teamCard = document.querySelector(`[data-team-id="${team.id}"] .team-timer`);
            if (teamCard) {
                const h = Math.floor(teamElapsed / 3600000);
                const m = Math.floor((teamElapsed % 3600000) / 60000);
                const s = Math.floor((teamElapsed % 60000) / 1000);
                teamCard.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            }
        }
    });
}

// Complete team challenge
function completeTeamChallenge(teamId) {
    const team = teams.find(t => t.id === teamId);
    if (!team || team.currentChallengeCompleted) return;

    const endTime = Date.now();
    const duration = endTime - team.currentChallengeStart;

    team.challengeResults[currentChallengeId] = {
        startTime: team.currentChallengeStart,
        endTime: endTime,
        duration: duration
    };

    team.totalDuration += duration;
    team.currentChallengeCompleted = true;

    saveData();
    renderTeamsGrid();
}

// Stop all timers
function stopAllTimers() {
    if (!timerRunning) return;

    if (confirm('Stop and save this challenge? Unfinished teams will not be recorded.')) {
        timerRunning = false;
        clearInterval(timerInterval);

        // Reset current challenge state
        teams.forEach(team => {
            team.currentChallengeStart = null;
            team.currentChallengeCompleted = false;
        });

        currentChallengeId = null;
        globalStartTime = null;

        document.getElementById('startBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        document.getElementById('challengeSelect').disabled = false;
        document.getElementById('challengeSelect').value = '';
        document.getElementById('globalTimerDisplay').textContent = '00:00:00';
        document.getElementById('currentChallengeInfo').innerHTML = 'Challenge stopped. Select next challenge.';

        saveData();
        renderTeamsGrid();
    }
}

// Show winner
function showWinner() {
    if (teams.length === 0) {
        alert('No teams available!');
        return;
    }

    const teamsWithResults = teams.filter(t => Object.keys(t.challengeResults || {}).length > 0);

    if (teamsWithResults.length === 0) {
        alert('No team has completed any challenge yet!');
        return;
    }

    // Sort teams by total duration (ascending - lower is better)
    const sortedTeams = teamsWithResults.sort((a, b) => a.totalDuration - b.totalDuration);
    
    createConfetti();
    
    // Build podium for top 3
    let podiumHTML = '<div class="podium-container">';
    
    for (let i = 0; i < Math.min(3, sortedTeams.length); i++) {
        const team = sortedTeams[i];
        const totalMs = team.totalDuration;
        const hours = Math.floor(totalMs / 3600000);
        const minutes = Math.floor((totalMs % 3600000) / 60000);
        const seconds = Math.floor((totalMs % 60000) / 1000);
        const totalTimeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        
        let rankClass = '';
        let rankEmoji = '';
        if (i === 0) {
            rankClass = 'first';
            rankEmoji = '🥇';
        } else if (i === 1) {
            rankClass = 'second';
            rankEmoji = '🥈';
        } else {
            rankClass = 'third';
            rankEmoji = '🥉';
        }
        
        podiumHTML += `
            <div class="podium-place ${rankClass}">
                <div class="rank-number">${rankEmoji}</div>
                <div class="team-name">${team.name}</div>
                <div class="team-time">${totalTimeStr}</div>
                <div class="team-members-list">
                    <i class="fas fa-users"></i> ${team.members.join(', ')}
                </div>
            </div>
        `;
    }
    
    podiumHTML += '</div>';

    // Show detailed results for winner
    const winner = sortedTeams[0];
    let detailsHTML = podiumHTML + `
        <div class="winner-details-list">
            <h3 style="color:var(--secondary); margin:20px 0;"><i class="fas fa-list"></i> Winner's Stats (${winner.name})</h3>
            <div class="challenge-times" style="text-align:left; background:rgba(0,0,0,0.2); padding:20px; border-radius:10px;">
    `;

    challenges.forEach((challenge, index) => {
        const result = winner.challengeResults[challenge.id];
        if (result) {
            const h = Math.floor(result.duration / 3600000);
            const m = Math.floor((result.duration % 3600000) / 60000);
            const s = Math.floor((result.duration % 60000) / 1000);
            const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            detailsHTML += `<p><strong>Challenge ${index + 1} (${challenge.name}):</strong> <span style="color:#2ecc71">${timeStr}</span></p>`;
        } else {
            detailsHTML += `<p><strong>Challenge ${index + 1} (${challenge.name}):</strong> <span style="color:#666">Not completed</span></p>`;
        }
    });

    detailsHTML += '</div></div>';
    
    document.getElementById('winnerTeamName').textContent = '🏆 TOP 3 TEAMS 🏆';
    document.getElementById('winnerDetails').innerHTML = detailsHTML;
    document.getElementById('winnerModal').classList.add('active');
}

// Create confetti animation
function createConfetti() {
    const winnerContent = document.getElementById('winnerContent');
    const colors = ['#ffd700', '#2596be', '#ff4757', '#2ecc71', '#f7dc6f'];
    
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = Math.random() * 2 + 's';
        winnerContent.appendChild(confetti);
        
        setTimeout(() => confetti.remove(), 3000);
    }
}

// Close winner modal
function closeWinnerModal() {
    document.getElementById('winnerModal').classList.remove('active');
}

// Render ranking page
function renderRanking() {
    const container = document.getElementById('rankingContainer');
    if (!container) return;

    const teamsWithResults = teams.filter(t => Object.keys(t.challengeResults || {}).length > 0);

    if (teamsWithResults.length === 0) {
        container.innerHTML = `
            <div class="no-ranking" style="text-align:center; padding:50px; color:#b0c4de;">
                <i class="fas fa-trophy" style="font-size:4rem; color:#2596be; margin-bottom:20px;"></i>
                <p>No rankings available yet.</p>
                <p style="font-size: 14px; margin-top: 10px; opacity:0.7;">Teams must complete at least one challenge to appear.</p>
            </div>
        `;
        return;
    }

    // Sort teams by total duration (ascending - lower is better)
    const sortedTeams = teamsWithResults.sort((a, b) => a.totalDuration - b.totalDuration);

    let html = ''; // Removed duplicated Top 3 header
    html += '<div class="podium-container">';
    
    for (let i = 0; i < Math.min(3, sortedTeams.length); i++) {
        const team = sortedTeams[i];
        const totalMs = team.totalDuration;
        const hours = Math.floor(totalMs / 3600000);
        const minutes = Math.floor((totalMs % 3600000) / 60000);
        const seconds = Math.floor((totalMs % 60000) / 1000);
        const totalTimeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        
        let rankClass = '';
        let rankEmoji = '';
        if (i === 0) {
            rankClass = 'first';
            rankEmoji = '🥇';
        } else if (i === 1) {
            rankClass = 'second';
            rankEmoji = '🥈';
        } else {
            rankClass = 'third';
            rankEmoji = '🥉';
        }
        
        const completedCount = Object.keys(team.challengeResults || {}).length;
        
        html += `
            <div class="podium-place ${rankClass}">
                <div class="rank-number">${rankEmoji}</div>
                <div class="team-name">${team.name}</div>
                <div class="team-time">${totalTimeStr}</div>
                <div class="team-members-list">
                    <i class="fas fa-users"></i> ${team.members.join(', ')}
                </div>
                <div style="margin-top: 10px; font-size: 13px; color:var(--text-muted);">
                    <i class="fas fa-check-circle"></i> ${completedCount} / ${challenges.length} Done
                </div>
            </div>
        `;
    }
    
    html += '</div>';

    // Build full ranking table
    html += '<h3 style="text-align: center; color: var(--secondary); margin: 30px 0 20px;">Complete Standings</h3>';
    html += `
        <table class="ranking-table">
            <thead>
                <tr>
                    <th>#</th>
                    <th>Team Name</th>
                    <th>Total Time</th>
                    <th>Members</th>
                    <th>Progress</th>
                </tr>
            </thead>
            <tbody>
    `;

    sortedTeams.forEach((team, index) => {
        const totalMs = team.totalDuration;
        const hours = Math.floor(totalMs / 3600000);
        const minutes = Math.floor((totalMs % 3600000) / 60000);
        const seconds = Math.floor((totalMs % 60000) / 1000);
        const totalTimeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        
        const completedCount = Object.keys(team.challengeResults || {}).length;
        
        html += `
            <tr>
                <td>${index + 1}</td>
                <td style="font-weight:bold; color:white;">${team.name}</td>
                <td class="time-col">${totalTimeStr}</td>
                <td style="color:#b0c4de;">${team.members.join(', ')}</td>
                <td>${completedCount} / ${challenges.length}</td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    container.innerHTML = html;
}

// Render teams grid
function renderTeamsGrid() {
    const grid = document.getElementById('teamsGrid');
    
    if (!grid) return;

    if (teams.length === 0) {
        grid.innerHTML = '<p style="text-align:center;color:#b0c4de; width:100%; padding:20px;">No teams available. Add teams in Admin panel.</p>';
        return;
    }

    const cardsHTML = teams.map(team => {
        // Ensure challengeResults exists
        if (!team.challengeResults) {
            team.challengeResults = {};
        }
        
        let timerDisplay = '00:00:00';
        let isCompleted = team.currentChallengeCompleted || false;
        
        if (timerRunning && team.currentChallengeStart && !isCompleted) {
            const elapsed = Date.now() - team.currentChallengeStart;
            const h = Math.floor(elapsed / 3600000);
            const m = Math.floor((elapsed % 3600000) / 60000);
            const s = Math.floor((elapsed % 60000) / 1000);
            timerDisplay = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        } else if (isCompleted && currentChallengeId && team.challengeResults[currentChallengeId]) {
            const duration = team.challengeResults[currentChallengeId].duration;
            const h = Math.floor(duration / 3600000);
            const m = Math.floor((duration % 3600000) / 60000);
            const s = Math.floor((duration % 60000) / 1000);
            timerDisplay = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }

        const completedCount = Object.keys(team.challengeResults).length;
        const totalChallenges = challenges.length > 0 ? challenges.length : 0;

        return `
            <div class="team-card ${isCompleted ? 'completed' : ''}" data-team-id="${team.id}">
                <h3><i class="fas fa-robot"></i> ${team.name}</h3>
                <div class="team-members">
                    ${team.members.join(', ')}
                </div>
                <div class="team-info">
                    <p style="color:#b0c4de;">Completed: ${completedCount} / ${totalChallenges}</p>
                    <p style="font-weight:bold;">${isCompleted ? '<span style="color: #2ecc71;">✓ FINISHED</span>' : (timerRunning ? '<span style="color: #ffd700;">⏱ RUNNING</span>' : '<span style="color: #8cdbf7;">⏸ READY</span>')}</p>
                </div>
                <div class="team-timer">${timerDisplay}</div>
                ${timerRunning && !isCompleted ? `
                    <div class="team-actions" style="text-align:center;">
                        <button class="btn btn-success" onclick="completeTeamChallenge(${team.id})">
                            <i class="fas fa-check"></i> DONE
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
    
    grid.innerHTML = cardsHTML;
}

// Render teams list (admin view)
function renderTeamsList() {
    const list = document.getElementById('teamsList');
    if (!list) return;

    if (teams.length === 0) {
        list.innerHTML = '<p style="color:#b0c4de;">No teams added yet.</p>';
        return;
    }

    list.innerHTML = teams.map(team => {
        const challengeResults = team.challengeResults || {};
        const completedCount = Object.keys(challengeResults).length;
        
        return `
            <div class="challenge-item">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <h4 style="color:white;">${team.name}</h4>
                        <p style="color:#b0c4de; font-size:0.9rem;">${team.members.join(', ')}</p>
                    </div>
                    <button class="btn btn-danger" onclick="deleteTeam(${team.id})" style="padding:5px 10px; font-size:0.8rem;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Render challenges list (admin view)
function renderChallengesList() {
    const list = document.getElementById('challengesList');
    if (!list) return;

    if (challenges.length === 0) {
        list.innerHTML = '<p style="color:#b0c4de;">No challenges added yet.</p>';
        return;
    }

    list.innerHTML = challenges.map((challenge, index) => `
        <div class="challenge-item">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h4 style="color:white;">Challenge ${index + 1}: ${challenge.name}</h4>
                    <p style="color:#b0c4de; font-size:0.9rem;">${challenge.description.substring(0, 50)}...</p>
                </div>
                <button class="btn btn-danger" onclick="deleteChallenge(${challenge.id})" style="padding:5px 10px; font-size:0.8rem;">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Reset everything
function resetEverything() {
    if (confirm('Are you sure? This will delete ALL teams, challenges, and timer data!')) {
        teams = [];
        challenges = [];
        currentChallengeId = null;
        timerRunning = false;
        globalStartTime = null;
        if (timerInterval) clearInterval(timerInterval);
        
        localStorage.clear();
        
        renderTeamsList();
        renderChallengesList();
        renderTeamsGrid();
        updateChallengeSelect();
        
        document.getElementById('globalTimerDisplay').textContent = '00:00:00';
        document.getElementById('currentChallengeInfo').innerHTML = 'Select a challenge to begin';
        document.getElementById('startBtn').disabled = true;
        document.getElementById('stopBtn').disabled = true;
        document.getElementById('challengeSelect').disabled = false;
        
        alert('System reset complete.');
    }
}

// Particle generation (Visuals only)
function createParticles() {
    const particlesContainer = document.getElementById('particles');
    if(!particlesContainer) return;
    
    const particleCount = 40;
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        const size = Math.random() * 4 + 2;
        particle.style.width = size + 'px';
        particle.style.height = size + 'px';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 5 + 's';
        particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
        particlesContainer.appendChild(particle);
    }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', function() {
    loadData();
    renderTeamsList();
    renderChallengesList();
    renderTeamsGrid();
    renderRanking();
    updateChallengeSelect();
    createParticles(); // Start animations
});