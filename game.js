// 阿瓦隆游戏逻辑

// 角色定义
const ROLES = {
    // 好人人阵营
    MERLIN: { name: '梅林', team: 'good', icon: '🧙', desc: '能看到所有坏人，但不能被暴露' },
    PERCIVAL: { name: '帕西瓦尔', team: 'good', icon: '🛡️', desc: '能看到梅林但看不到莫甘娜的真实身份' },
    LOYAL: { name: '忠臣', team: 'good', icon: '👤', desc: '没有特殊能力，尽力找出坏人' },
    
    // 坏人阵营
    MORDRID: { name: '莫德雷德', team: 'evil', icon: '😈', desc: '隐藏身份的坏人，梅林看不到他' },
    MORGANA: { name: '莫甘娜', team: 'evil', icon: '🦹', desc: '假装梅林，帕西瓦尔看来和梅林一样' },
    ASSASSIN: { name: '刺客', team: 'evil', icon: '🗡️', desc: '好人即将胜利时，可以暗杀梅林' },
    EVIL: { name: '坏人', team: 'evil', icon: '👺', desc: '隐藏身份，阻止好人完成任务' }
};

// 角色配置 (基于玩家数量)
const ROLE_CONFIG = {
    5: { good: ['MERLIN', 'LOYAL', 'LOYAL'], evil: ['MORDRID', 'MORGANA'] },
    6: { good: ['MERLIN', 'LOYAL', 'LOYAL', 'LOYAL'], evil: ['MORDRID', 'MORGANA'] },
    7: { good: ['MERLIN', 'PERCIVAL', 'LOYAL', 'LOYAL'], evil: ['MORDRID', 'MORGANA', 'ASSASSIN'] },
    8: { good: ['MERLIN', 'PERCIVAL', 'LOYAL', 'LOYAL', 'LOYAL'], evil: ['MORDRID', 'MORGANA', 'ASSASSIN'] },
    9: { good: ['MERLIN', 'PERCIVAL', 'LOYAL', 'LOYAL', 'LOYAL', 'LOYAL'], evil: ['MORDRID', 'MORGANA', 'ASSASSIN'] },
    10: { good: ['MERLIN', 'PERCIVAL', 'LOYAL', 'LOYAL', 'LOYAL', 'LOYAL'], evil: ['MORDRID', 'MORGANA', 'ASSASSIN', 'EVIL'] }
};

// 任务配置
const MISSION_CONFIG = {
    5: [2, 3, 2, 3, 3],
    6: [2, 3, 4, 3, 4],
    7: [2, 3, 3, 4, 4],
    8: [3, 4, 4, 5, 5],
    9: [3, 4, 4, 5, 5],
    10: [3, 4, 4, 5, 5]
};

// 游戏状态
let gameState = {
    players: [],
    roles: [],
    currentPlayerIndex: 0,
    currentRound: 1,
    missionSuccess: 0,
    missionFail: 0,
    currentPhase: 'leader_select', // leader_select, team_build, team_vote, mission, discussion
    currentTeam: [],
    selectedTeamSize: 0,
    votes: [],
    missionResults: [],
    failedVotes: 0,
    isAssassinRound: false
};

// DOM 元素
const elements = {
    setupScreen: document.getElementById('setup-screen'),
    gameScreen: document.getElementById('game-screen'),
    playerCount: document.getElementById('player-count'),
    playerCountDisplay: document.getElementById('player-count-display'),
    rolesDisplay: document.getElementById('roles-display'),
    startGame: document.getElementById('start-game'),
    playersGrid: document.getElementById('players-grid'),
    actionArea: document.getElementById('action-area'),
    gameLogs: document.getElementById('game-logs'),
    roleReveal: document.getElementById('role-reveal'),
    myRoleIcon: document.getElementById('my-role-icon'),
    myRoleName: document.getElementById('my-role-name'),
    roleDescription: document.getElementById('role-description'),
    otherBadPlayers: document.getElementById('other-bad-players'),
    badPlayersList: document.getElementById('bad-players-list'),
    confirmRole: document.getElementById('confirm-role'),
    teamVote: document.getElementById('team-vote'),
    voteTeamDisplay: document.getElementById('vote-team-display'),
    missionAction: document.getElementById('mission-action'),
    gameOver: document.getElementById('game-over'),
    gameResultTitle: document.getElementById('game-result-title'),
    gameResultMessage: document.getElementById('game-result-message'),
    finalRoles: document.getElementById('final-roles'),
    playAgain: document.getElementById('play-again'),
    roundNumber: document.getElementById('round-number'),
    missionSuccessEl: document.getElementById('mission-success'),
    missionFailEl: document.getElementById('mission-fail'),
    currentPhaseEl: document.getElementById('current-phase')
};

// 玩家名称列表
const PLAYER_NAMES = [
    '阿尔托莉雅', '兰斯洛特', '梅林', '亚瑟王', '高文', 
    '莫德雷德', '莫甘娜', '贝德维尔', '凯', '珀西瓦尔'
];

// 初始化
function init() {
    elements.playerCount.addEventListener('input', updateRoleDisplay);
    elements.startGame.addEventListener('click', startGame);
    elements.confirmRole.addEventListener('click', confirmRoleReveal);
    elements.playAgain.addEventListener('click', resetGame);
    
    // 投票按钮
    document.querySelectorAll('.vote-approve').forEach(btn => {
        btn.addEventListener('click', () => submitVote('approve'));
    });
    document.querySelectorAll('.vote-reject').forEach(btn => {
        btn.addEventListener('click', () => submitVote('reject'));
    });
    
    // 任务按钮
    document.querySelectorAll('.mission-success').forEach(btn => {
        btn.addEventListener('click', () => submitMissionAction('success'));
    });
    document.querySelectorAll('.mission-fail').forEach(btn => {
        btn.addEventListener('click', () => submitMissionAction('fail'));
    });
    
    updateRoleDisplay();
}

// 更新角色显示
function updateRoleDisplay() {
    const count = parseInt(elements.playerCount.value);
    elements.playerCountDisplay.textContent = count;
    
    const config = ROLE_CONFIG[count];
    const roles = [...config.good, ...config.evil];
    
    elements.rolesDisplay.innerHTML = roles.map(roleKey => {
        const role = ROLES[roleKey];
        return `<div class="role-item" style="color: ${role.team === 'good' ? '#27ae60' : '#e74c3c'}">
            ${role.icon} ${role.name}
        </div>`;
    }).join('');
}

// 开始游戏
function startGame() {
    const playerCount = parseInt(elements.playerCount.value);
    
    // 分配角色
    const config = ROLE_CONFIG[playerCount];
    const allRoles = [...config.good, ...config.evil];
    shuffleArray(allRoles);
    
    // 创建玩家
    gameState.players = [];
    for (let i = 0; i < playerCount; i++) {
        gameState.players.push({
            id: i,
            name: PLAYER_NAMES[i],
            role: allRoles[i],
            isLeader: false,
            isInTeam: false,
            alive: true
        });
    }
    
    // 随机选择领袖
    gameState.currentPlayerIndex = Math.floor(Math.random() * playerCount);
    gameState.players[gameState.currentPlayerIndex].isLeader = true;
    
    // 显示角色
    showRoleReveal();
}

// 显示角色揭示
function showRoleReveal() {
    const currentPlayer = gameState.players[0]; // 本地玩家
    const role = ROLES[currentPlayer.role];
    
    elements.myRoleIcon.textContent = role.icon;
    elements.myRoleName.textContent = role.name;
    elements.roleDescription.textContent = role.desc;
    
    // 坏人看到其他坏人
    if (role.team === 'evil') {
        const badPlayers = gameState.players.filter(p => 
            p.role !== currentPlayer.role && ROLES[p.role].team === 'evil'
        );
        
        if (badPlayers.length > 0) {
            elements.otherBadPlayers.classList.remove('hidden');
            elements.badPlayersList.innerHTML = badPlayers.map(p => 
                `<li>${p.name} (${ROLES[p.role].icon} ${ROLES[p.role].name})</li>`
            ).join('');
        } else {
            elements.otherBadPlayers.classList.add('hidden');
        }
        elements.myRoleCard = document.getElementById('my-role-card');
        elements.myRoleCard.classList.add('evil');
        elements.myRoleCard.classList.remove('good');
    } else {
        elements.otherBadPlayers.classList.add('hidden');
        elements.myRoleCard = document.getElementById('my-role-card');
        elements.myRoleCard.classList.add('good');
        elements.myRoleCard.classList.remove('evil');
    }
    
    elements.roleReveal.classList.remove('hidden');
}

// 确认角色揭示
function confirmRoleReveal() {
    elements.roleReveal.classList.add('hidden');
    startGameLoop();
}

// 游戏主循环
function startGameLoop() {
    elements.setupScreen.classList.add('hidden');
    elements.gameScreen.classList.remove('hidden');
    
    updateGameUI();
    processPhase();
}

// 更新游戏UI
function updateGameUI() {
    elements.roundNumber.textContent = gameState.currentRound;
    elements.missionSuccessEl.textContent = gameState.missionSuccess;
    elements.missionFailEl.textContent = gameState.missionFail;
    
    // 更新阶段显示
    const phaseNames = {
        'leader_select': '领袖选择阶段',
        'team_build': '组建队伍阶段',
        'team_vote': '队伍投票阶段',
        'mission': '任务执行阶段',
        'discussion': '讨论阶段',
        'assassin': '刺客暗杀阶段'
    };
    elements.currentPhaseEl.textContent = phaseNames[gameState.currentPhase] || gameState.currentPhase;
    
    // 渲染玩家
    renderPlayers();
}

// 渲染玩家
function renderPlayers() {
    elements.playersGrid.innerHTML = gameState.players.map(player => {
        let status = '';
        if (player.isLeader) status = '<span class="player-status leader-badge">👑 领袖</span>';
        else if (player.isInTeam) status = '<span class="player-status team-badge">✅ 队伍成员</span>';
        
        return `
            <div class="player-card ${player.isLeader ? 'leader' : ''} ${player.isInTeam ? 'in-team' : ''}" 
                 data-player-id="${player.id}">
                <div class="player-icon">👤</div>
                <div class="player-name">${player.name}</div>
                ${status}
            </div>
        `;
    }).join('');
    
    // 添加点击事件（仅在队伍选择阶段）
    if (gameState.currentPhase === 'team_build') {
        document.querySelectorAll('.player-card').forEach(card => {
            card.addEventListener('click', () => togglePlayerSelection(parseInt(card.dataset.playerId)));
        });
    }
}

// 处理当前阶段
function processPhase() {
    switch (gameState.currentPhase) {
        case 'leader_select':
            leaderSelectPhase();
            break;
        case 'team_build':
            teamBuildPhase();
            break;
        case 'team_vote':
            teamVotePhase();
            break;
        case 'mission':
            missionPhase();
            break;
        case 'assassin':
            assassinPhase();
            break;
    }
}

// 领袖选择阶段
function leaderSelectPhase() {
    const leader = gameState.players[gameState.currentPlayerIndex];
    addLog(`🎭 ${leader.name} 是本回合领袖`, 'important');
    
    elements.actionArea.innerHTML = `
        <h3>领袖选择队伍成员</h3>
        <p>请选择 ${getTeamSize()} 名队伍成员</p>
    `;
    
    gameState.currentPhase = 'team_build';
    gameState.currentTeam = [];
    updateGameUI();
}

// 获取本回合队伍人数
function getTeamSize() {
    const playerCount = gameState.players.length;
    return MISSION_CONFIG[playerCount][gameState.currentRound - 1];
}

// 队伍选择阶段
function teamBuildPhase() {
    updateGameUI();
}

// 切换玩家选择
function togglePlayerSelection(playerId) {
    if (gameState.currentPhase !== 'team_build') return;
    
    const player = gameState.players[playerId];
    const index = gameState.currentTeam.indexOf(playerId);
    
    if (index > -1) {
        gameState.currentTeam.splice(index, 1);
        player.isInTeam = false;
    } else {
        if (gameState.currentTeam.length < getTeamSize()) {
            gameState.currentTeam.push(playerId);
            player.isInTeam = true;
        }
    }
    
    updateGameUI();
    
    // 确认队伍按钮
    if (gameState.currentTeam.length === getTeamSize()) {
        elements.actionArea.innerHTML = `
            <h3>已选择 ${getTeamSize()} 名队伍成员</h3>
            <div class="action-buttons">
                <button class="btn btn-primary" onclick="confirmTeam()">确认队伍</button>
            </div>
        `;
    }
}

// 确认队伍
function confirmTeam() {
    gameState.currentPhase = 'team_vote';
    teamVotePhase();
}

// 队伍投票阶段
function teamVotePhase() {
    const teamMembers = gameState.currentTeam.map(id => gameState.players[id].name).join('、');
    addLog(`📋 队伍候选: ${teamMembers}`, 'important');
    
    // 显示投票界面
    elements.voteTeamDisplay.innerHTML = gameState.currentTeam.map(id => 
        `<span>${gameState.players[id].name}</span>`
    ).join(' | ');
    
    elements.teamVote.classList.remove('hidden');
    
    // 模拟AI投票
    simulateVotes();
}

// 模拟AI投票
function simulateVotes() {
    gameState.votes = [];
    
    gameState.players.forEach(player => {
        let vote;
        const role = ROLES[player.role];
        
        // 好人倾向于拒绝可疑队伍
        if (role.team === 'good') {
            // 梅林会拒绝有莫德雷德的队伍（如果看得到）
            if (player.role === 'MERLIN') {
                const hasEvilInTeam = gameState.currentTeam.some(id => {
                    const p = gameState.players[id];
                    return ROLES[p.role].team === 'evil' && p.role !== 'MORDRID';
                });
                vote = hasEvilInTeam ? 'reject' : 'approve';
            } else {
                // 随机决定
                vote = Math.random() > 0.4 ? 'approve' : 'reject';
            }
        } else {
            // 坏人根据情况投票
            const hasGoodInTeam = gameState.currentTeam.some(id => 
                ROLES[gameState.players[id].role].team === 'good'
            );
            vote = hasGoodInTeam || Math.random() > 0.3 ? 'approve' : 'reject';
        }
        
        gameState.votes.push({ playerId: player.id, vote });
    });
    
    // 显示投票结果（3秒后自动提交）
    setTimeout(() => submitVote(null), 3000);
}

// 提交投票
function submitVote(vote) {
    elements.teamVote.classList.add('hidden');
    
    // 显示投票结果
    let approveCount = 0;
    let rejectCount = 0;
    
    gameState.votes.forEach(v => {
        const player = gameState.players[v.playerId];
        if (v.vote === 'approve') {
            approveCount++;
            addLog(`✅ ${player.name} 同意`, 'vote-approve');
        } else {
            rejectCount++;
            addLog(`❌ ${player.name} 拒绝`, 'vote-reject');
        }
    });
    
    addLog(`📊 投票结果: ${approveCount} 同意 - ${rejectCount} 拒绝`, 'important');
    
    if (approveCount > rejectCount) {
        // 队伍通过
        gameState.currentPhase = 'mission';
        gameState.failedVotes = 0;
        
        // 判断是否是刺客暗杀回合（好人3:1领先）
        if (gameState.missionSuccess === 3) {
            gameState.isAssassinRound = true;
        }
        
        processPhase();
    } else {
        // 队伍被拒绝
        gameState.failedVotes++;
        addLog(`❌ 队伍被拒绝！已连续 ${gameState.failedVotes} 次`, 'important');
        
        if (gameState.failedVotes >= 5) {
            // 5次失败，坏人胜利
            endGame('evil', '队伍连续5次被拒绝，坏人胜利！');
        } else {
            // 下一位领袖
            nextLeader();
            gameState.currentPhase = 'leader_select';
            processPhase();
        }
    }
}

// 下一位领袖
function nextLeader() {
    // 清除当前领袖标记
    gameState.players.forEach(p => p.isLeader = false);
    
    // 移动到下一位玩家
    gameState.currentPlayerIndex = (gameState.currentPlayerIndex + 1) % gameState.players.length;
    gameState.players[gameState.currentPlayerIndex].isLeader = true;
    
    // 清除队伍选择
    gameState.currentTeam = [];
    gameState.players.forEach(p => p.isInTeam = false);
}

// 任务阶段
function missionPhase() {
    if (gameState.isAssassinRound) {
        gameState.currentPhase = 'assassin';
        processPhase();
        return;
    }
    
    const teamMembers = gameState.currentTeam.map(id => gameState.players[id].name).join('、');
    addLog(`⚔️ 任务开始: ${teamMembers}`, 'important');
    
    // 显示任务执行界面
    elements.missionAction.classList.remove('hidden');
    
    // 模拟AI任务结果
    simulateMission();
}

// 模拟任务结果
function simulateMission() {
    let successCount = 0;
    let failCount = 0;
    
    gameState.currentTeam.forEach(playerId => {
        const player = gameState.players[playerId];
        const role = ROLES[player.role];
        
        let action;
        if (role.team === 'evil') {
            // 坏人可以选失败
            action = Math.random() > 0.6 ? 'fail' : 'success';
        } else {
            // 好人的任务只能成功
            action = 'success';
        }
        
        if (action === 'success') successCount++;
        else failCount++;
    });
    
    // 3秒后自动提交
    setTimeout(() => submitMissionAction(null, successCount, failCount), 3000);
}

// 提交任务动作
function submitMissionAction(action, successCount, failCount) {
    elements.missionAction.classList.add('hidden');
    
    // 如果玩家点击了按钮，使用玩家选择
    if (action) {
        // 计算结果
        successCount = 0;
        failCount = 0;
        
        gameState.currentTeam.forEach(playerId => {
            const player = gameState.players[playerId];
            const role = ROLES[player.role];
            
            if (player.id === 0 && action === 'success') successCount++; // 玩家选择成功
            else if (player.id === 0 && action === 'fail') failCount++;
            else if (role.team === 'evil') {
                if (Math.random() > 0.6) failCount++;
                else successCount++;
            } else {
                successCount++;
            }
        });
    }
    
    const isSuccess = failCount === 0;
    
    if (isSuccess) {
        gameState.missionSuccess++;
        addLog(`✅ 任务成功! (${successCount}成功/${failCount}失败)`, 'important');
    } else {
        gameState.missionFail++;
        addLog(`❌ 任务失败! (${successCount}成功/${failCount}失败)`, 'important');
    }
    
    // 检查游戏结束
    if (gameState.missionSuccess >= 3) {
        if (gameState.isAssassinRound) {
            // 进入刺客暗杀阶段
            gameState.currentPhase = 'assassin';
            processPhase();
        } else {
            endGame('good', '好人完成3个任务，胜利在望！');
        }
    } else if (gameState.missionFail >= 3) {
        endGame('evil', '坏人完成3个任务，胜利！');
    } else {
        // 下一轮
        nextLeader();
        gameState.currentPhase = 'leader_select';
        
        // 清除队伍
        gameState.currentTeam = [];
        gameState.players.forEach(p => p.isInTeam = false);
        
        gameState.currentRound++;
        updateGameUI();
        processPhase();
    }
}

// 刺客暗杀阶段
function assassinPhase() {
    addLog(`🗡️ 刺客暗杀阶段！`, 'important');
    
    const merlin = gameState.players.find(p => p.role === 'MERLIN');
    
    elements.actionArea.innerHTML = `
        <h3>🗡️ 好人即将胜利！刺客可以暗杀梅林</h3>
        <p>刺客 ${gameState.players.find(p => p.role === 'ASSASSIN').name}，请选择你认为的梅林</p>
        <div class="action-buttons">
            ${gameState.players.filter(p => p.role !== 'ASSASSIN').map(p => `
                <button class="btn btn-danger" onclick="assassinKill(${p.id})">${p.name}</button>
            `).join('')}
        </div>
    `;
    
    updateGameUI();
}

// 刺客暗杀
function assassinKill(targetId) {
    const target = gameState.players[targetId];
    
    if (target.role === 'MERLIN') {
        endGame('evil', `刺客暗杀了真正的梅林 ${target.name}！坏人胜利！`);
    } else {
        endGame('good', `刺客杀错了！${target.name} 不是梅林，好人胜利！`);
    }
}

// 结束游戏
function endGame(winner, message) {
    gameState.winner = winner;
    gameState.message = message;
    
    elements.gameResultTitle.textContent = winner === 'good' ? '🎉 好人胜利！' : '💀 坏人胜利！';
    elements.gameResultMessage.textContent = message;
    
    // 显示所有角色
    elements.finalRoles.innerHTML = gameState.players.map(player => {
        const role = ROLES[player.role];
        return `
            <div class="final-player ${role.team}">
                <span>${player.name}</span>
                <span>${role.icon} ${role.name}</span>
            </div>
        `;
    }).join('');
    
    elements.gameOver.classList.remove('hidden');
}

// 重置游戏
function resetGame() {
    elements.gameOver.classList.add('hidden');
    elements.setupScreen.classList.remove('hidden');
    elements.gameScreen.classList.add('hidden');
    
    gameState = {
        players: [],
        roles: [],
        currentPlayerIndex: 0,
        currentRound: 1,
        missionSuccess: 0,
        missionFail: 0,
        currentPhase: 'leader_select',
        currentTeam: [],
        selectedTeamSize: 0,
        votes: [],
        missionResults: [],
        failedVotes: 0,
        isAssassinRound: false
    };
    
    elements.gameLogs.innerHTML = '';
    updateRoleDisplay();
}

// 添加日志
function addLog(text, className = '') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${className}`;
    entry.textContent = text;
    elements.gameLogs.appendChild(entry);
    elements.gameLogs.scrollTop = elements.gameLogs.scrollHeight;
}

// 随机打乱数组
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// 启动游戏
init();
