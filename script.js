// ================================================================
// SUPABASE CONFIG (YAKO TAYARI)
// ================================================================
const SUPABASE_URL = 'https://nlkplbkplkoaelkmjotv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_8eyvuROLl1cVLY9lPc19dg_MUg7hvKf';

const { createClient } = supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// ================================================================
// VARIABLES
// ================================================================
let currentUser = null;
let generatedOTP = null;
let otpVerified = false;
let allMatches = [];

// ================================================================
// TABS (Login/Register)
// ================================================================
function switchTab(tab) {
    document.querySelectorAll('#authPage .tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    if (tab === 'login') {
        document.querySelector('#authPage .tab-btn:first-child').classList.add('active');
        document.getElementById('loginForm').classList.remove('hidden');
    } else {
        document.querySelector('#authPage .tab-btn:last-child').classList.add('active');
        document.getElementById('registerForm').classList.remove('hidden');
    }
    document.getElementById('loginMessage').textContent = '';
    document.getElementById('registerMessage').textContent = '';
}

// ================================================================
// OTP (Simulated)
// ================================================================
function sendOTP() {
    const phone = document.getElementById('regPhone').value.trim();
    const msg = document.getElementById('registerMessage');
    if (!phone) {
        msg.className = 'message error';
        msg.textContent = '❌ Enter phone number!';
        return;
    }
    generatedOTP = Math.floor(100000 + Math.random() * 900000);
    document.getElementById('otpDisplay').classList.remove('hidden');
    document.getElementById('otpCode').textContent = generatedOTP;
    msg.className = 'message success';
    msg.textContent = '✅ OTP sent (simulated). Check above.';
}

function verifyOTP() {
    const otp = document.getElementById('otpInput').value.trim();
    const msg = document.getElementById('registerMessage');
    if (otp == generatedOTP) {
        otpVerified = true;
        msg.className = 'message success';
        msg.textContent = '✅ OTP verified! Register now.';
    } else {
        msg.className = 'message error';
        msg.textContent = '❌ Invalid OTP!';
    }
}

// ================================================================
// REGISTER
// ================================================================
async function registerUser() {
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value.trim();
    const msg = document.getElementById('registerMessage');

    if (!username || !password) {
        msg.className = 'message error';
        msg.textContent = '❌ Username and password required!';
        return;
    }
    if (password.length < 4) {
        msg.className = 'message error';
        msg.textContent = '❌ Password 4+ chars!';
        return;
    }
    if (!otpVerified) {
        msg.className = 'message error';
        msg.textContent = '❌ Verify OTP first!';
        return;
    }

    try {
        const { data: existingUser } = await sb
            .from('users')
            .select('username')
            .eq('username', username);
        if (existingUser && existingUser.length > 0) {
            msg.className = 'message error';
            msg.textContent = '❌ Username taken!';
            return;
        }

        const { error } = await sb
            .from('users')
            .insert([{ username, email, phone: phone || null, password, is_admin: false, paid: true }]);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        msg.className = 'message success';
        msg.textContent = '✅ Registration successful! Login now.';
        otpVerified = false;
        document.getElementById('otpDisplay').classList.add('hidden');
        document.getElementById('otpInput').value = '';
        setTimeout(() => {
            switchTab('login');
            msg.textContent = '';
        }, 1500);
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// LOGIN
// ================================================================
async function loginUser() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    const msg = document.getElementById('loginMessage');

    if (!username || !password) {
        msg.className = 'message error';
        msg.textContent = '❌ Username and password required!';
        return;
    }

    if (username === 'Twizzy' && password === 'admin123') {
        currentUser = { username: 'Twizzy', is_admin: true };
        showDashboard();
        msg.textContent = '';
        return;
    }

    try {
        const { data, error } = await sb
            .from('users')
            .select('*')
            .eq('username', username)
            .eq('password', password);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        if (data && data.length > 0) {
            currentUser = data[0];
            showDashboard();
            msg.textContent = '';
        } else {
            msg.className = 'message error';
            msg.textContent = '❌ Invalid username or password!';
        }
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// DASHBOARD
// ================================================================
function showDashboard() {
    document.getElementById('authPage').classList.add('hidden');
    document.getElementById('dashboardPage').classList.remove('hidden');
    document.getElementById('dashUsername').textContent = currentUser.username;

    const badge = document.getElementById('dashBadge');
    if (currentUser.is_admin) {
        badge.textContent = '👑 Admin';
        badge.style.background = '#e74c3c';
        badge.style.color = '#fff';
        document.getElementById('adminForm').classList.remove('hidden');
        document.getElementById('addMatchForm').classList.remove('hidden');
        document.getElementById('adminManagementBox').classList.remove('hidden');
        document.getElementById('inviteUsername').disabled = (currentUser.username !== 'Twizzy');
        document.getElementById('removeUsername').disabled = (currentUser.username !== 'Twizzy');
        document.getElementById('ownerName').textContent = currentUser.username === 'Twizzy' ? 'Twizzy 👑 (Owner)' : 'Twizzy (Owner)';
        loadAdminList();
    } else {
        badge.textContent = '🧑 User';
        badge.style.background = '#f0a500';
        badge.style.color = '#000';
        document.getElementById('adminForm').classList.add('hidden');
        document.getElementById('addMatchForm').classList.add('hidden');
        document.getElementById('adminManagementBox').classList.add('hidden');
    }

    loadMatches();
    loadPredictions();
}

// ================================================================
// LOAD MATCHES
// ================================================================
async function loadMatches() {
    try {
        const { data, error } = await sb
            .from('matches')
            .select('*')
            .order('match_date', { ascending: true });

        if (error) {
            console.error('Error loading matches:', error);
            return;
        }

        allMatches = data || [];
        renderMatches();
        populateMatchSelect();
    } catch (e) {
        console.error('Error:', e);
    }
}

// ================================================================
// RENDER MATCHES (Yesterday, Today, Tomorrow)
// ================================================================
function renderMatches() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const groups = { yesterday: [], today: [], tomorrow: [] };

    allMatches.forEach(m => {
        const d = new Date(m.match_date);
        const dateOnly = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        if (dateOnly.getTime() === yesterday.getTime()) groups.yesterday.push(m);
        else if (dateOnly.getTime() === today.getTime()) groups.today.push(m);
        else if (dateOnly.getTime() === tomorrow.getTime()) groups.tomorrow.push(m);
    });

    ['yesterday', 'today', 'tomorrow'].forEach(day => {
        const container = document.getElementById(day + 'Matches');
        if (!container) return;
        const matches = groups[day];
        if (matches.length === 0) {
            container.innerHTML = `<p style="color:#888;font-size:0.9rem;">No matches</p>`;
            return;
        }
        let html = '';
        matches.forEach(m => {
            const statusIcon = m.status === 'finished' ? '✅' : (m.status === 'live' ? '🔴' : '⏳');
            const resultText = m.result === 'home' ? '🏠 Home' : (m.result === 'away' ? '🚀 Away' : (m.result === 'draw' ? '🤝 Draw' : 'Pending'));
            const dateStr = new Date(m.match_date).toLocaleString();
            html += `
                <div class="match-item">
                    <div>
                        <strong>${m.home_team} vs ${m.away_team}</strong>
                        <div style="font-size:0.75rem;color:#888;">${dateStr}</div>
                        ${m.status === 'finished' ? `<div style="font-size:0.85rem;color:#ddd;">${m.home_score} - ${m.away_score}</div>` : ''}
                    </div>
                    <div style="text-align:right;">
                        <span class="status ${m.status === 'finished' ? 'status-done' : (m.status === 'live' ? 'status-active' : 'status-pending')}">${m.status}</span>
                        <span style="font-size:1.2rem;margin-left:6px;">${statusIcon}</span>
                        ${m.result !== 'pending' ? `<div style="font-size:0.7rem;color:#f0a500;">${resultText}</div>` : ''}
                        ${currentUser && currentUser.is_admin ? `<button onclick="deleteMatch('${m.id}')" style="background:#e74c3c;color:#fff;border:none;border-radius:30px;padding:2px 10px;cursor:pointer;font-size:0.6rem;margin-top:4px;">🗑️</button>` : ''}
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    });
}

// ================================================================
// POPULATE MATCH SELECT
// ================================================================
function populateMatchSelect() {
    const select = document.getElementById('matchSelect');
    if (!select) return;
    select.innerHTML = '<option value="">-- Select Match --</option>';
    allMatches.forEach(m => {
        const option = document.createElement('option');
        option.value = m.id;
        option.textContent = `${m.home_team} vs ${m.away_team} (${new Date(m.match_date).toLocaleDateString()})`;
        select.appendChild(option);
    });
}

// ================================================================
// ADD MATCH (Admin Only)
// ================================================================
async function addMatch() {
    if (!currentUser || !currentUser.is_admin) {
        alert('You are not an Admin!');
        return;
    }

    const homeTeam = document.getElementById('homeTeam').value.trim();
    const awayTeam = document.getElementById('awayTeam').value.trim();
    const matchDateTime = document.getElementById('matchDateTime').value;
    const msg = document.getElementById('addMatchMsg');

    if (!homeTeam || !awayTeam || !matchDateTime) {
        msg.className = 'message error';
        msg.textContent = '❌ Fill all fields!';
        return;
    }

    try {
        const { error } = await sb.from('matches').insert([{
            home_team: homeTeam,
            away_team: awayTeam,
            match_date: new Date(matchDateTime).toISOString(),
            status: 'upcoming',
            result: 'pending'
        }]);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        msg.className = 'message success';
        msg.textContent = '✅ Match added!';
        document.getElementById('homeTeam').value = '';
        document.getElementById('awayTeam').value = '';
        document.getElementById('matchDateTime').value = '';
        loadMatches();
        setTimeout(() => msg.textContent = '', 2000);
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// DELETE MATCH (Admin Only)
// ================================================================
async function deleteMatch(matchId) {
    if (!currentUser || !currentUser.is_admin) {
        alert('You are not an Admin!');
        return;
    }
    if (!confirm('Delete this match and all its predictions?')) return;

    try {
        const { error } = await sb.from('matches').delete().eq('id', matchId);
        if (error) {
            alert('Error: ' + error.message);
            return;
        }
        loadMatches();
    } catch (e) {
        alert('Error: ' + e.message);
    }
}

// ================================================================
// ADD PREDICTION (Admin Only)
// ================================================================
async function addPrediction() {
    if (!currentUser || !currentUser.is_admin) {
        alert('You are not an Admin!');
        return;
    }

    const matchId = document.getElementById('matchSelect').value;
    const market = document.getElementById('marketSelect').value;
    const result = document.getElementById('resultSelect').value;
    const odds = document.getElementById('totalOdds').value.trim();
    const desc = document.getElementById('predDesc').value.trim();
    const msg = document.getElementById('predMsg');

    if (!matchId) {
        msg.className = 'message error';
        msg.textContent = '❌ Select a match!';
        return;
    }

    try {
        const { error } = await sb.from('predictions').insert([{
            match_id: parseInt(matchId),
            market,
            result,
            description: desc || null,
            total_odds: odds ? parseFloat(odds) : 1.00,
            author: currentUser.username,
            time: new Date().toLocaleString()
        }]);

        if (error) {
            msg.className = 'message error';
            msg.textContent = '❌ Error: ' + error.message;
            return;
        }

        document.getElementById('predDesc').value = '';
        document.getElementById('totalOdds').value = '';
        msg.className = 'message success';
        msg.textContent = '✅ Prediction published!';
        loadPredictions();
        setTimeout(() => msg.textContent = '', 2000);
    } catch (e) {
        msg.className = 'message error';
        msg.textContent = '❌ Error: ' + e.message;
    }
}

// ================================================================
// LOAD PREDICTIONS
// ================================================================
async function loadPredictions() {
    const container = document.getElementById('predictionList');
    if (!container) return;
    container.innerHTML = '<p style="color:#888;">Loading...</p>';

    try {
        const { data, error } = await sb
            .from('predictions')
            .select('*, matches(home_team, away_team, status, result)')
            .order('created_at', { ascending: false });

        if (error) {
            container.innerHTML = '<p style="color:#e74c3c;">Error: ' + error.message + '</p>';
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML = '<p style="color:#888;">No predictions yet.</p>';
            return;
        }

        let html = '';
        data.forEach(p => {
            const match = p.matches || {};
            const matchName = match.home_team && match.away_team ? `${match.home_team} vs ${match.away_team}` : 'Unknown Match';
            const statusIcon = match.status === 'finished' ? '✅' : (match.status === 'live' ? '🔴' : '⏳');
            html += `
                <div style="background:rgba(255,255,255,0.05);padding:12px;border-radius:8px;margin-bottom:10px;border-left:4px solid #f0a500;">
                    <div><span style="font-weight:bold;color:#f0a500;">${matchName}</span> <span style="float:right;color:#888;font-size:0.7rem;">${p.time}</span></div>
                    <div style="margin-top:4px;">
                        <span style="display:inline-block;padding:2px 12px;border-radius:20px;font-size:0.75rem;background:#2a2a5a;color:#ddd;">${p.market}</span>
                        <span style="display:inline-block;padding:2px 12px;border-radius:20px;font-size:0.75rem;background:#f0a500;color:#000;">${p.result}</span>
                        ${p.total_odds ? `<span style="display:inline-block;padding:2px 12px;border-radius:20px;font-size:0.75rem;background:#3498db;color:#fff;">Odds: ${p.total_odds}</span>` : ''}
                        <span style="display:inline-block;padding:2px 12px;border-radius:20px;font-size:0.75rem;background:#2a2a5a;color:#ddd;">${statusIcon}</span>
                    </div>
                    ${p.description ? `<div style="color:#ddd;margin-top:6px;">${p.description}</div>` : ''}
                    <div style="color:#888;font-size:0.65rem;margin-top:4px;">By: ${p.author}</div>
                </div>
            `;
        });
        container.innerHTML = html;
    } catch (e) {
        container.innerHTML = '<p style="color:#e74c3c;">Error loading predictions.</p>';
    }
}

// ================================================================
// ADMIN LIST, INVITE, REMOVE
// ================================================================
async function loadAdminList() {
    const container = document.getElementById('adminList');
    if (!container) return;
    container.innerHTML = '<p style="color:#888;">Loading...</p>';
    try {
        const { data, error } = await sb.from('users').select('username, is_admin').eq('is_admin', true);
        if (error) { container.innerHTML = '<p style="color:#e74c3c;">Error loading admins.</p>'; return; }
        if (!data || data.length === 0) { container.innerHTML = '<p style="color:#888;">No admins found.</p>'; return; }
        let html = '';
        data.forEach(user => {
            const isOwner = user.username === 'Twizzy' ? '👑 (Owner)' : '';
            html += `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                <span style="color:#f0a500;">${user.username} ${isOwner}</span>
            </div>`;
        });
        container.innerHTML = html;
    } catch (e) { container.innerHTML = '<p style="color:#e74c3c;">