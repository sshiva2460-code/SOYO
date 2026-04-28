async function renderDashboard() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading dashboard</div>';

    try {
        const d = await api.get('/dashboard');

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <div class="page-title">Good Morning, <span>SOYO</span></div>
                    <div class="page-sub">Overview · ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-label">Occupied Rooms</div>
                    <div class="stat-value red">${d.occupied}</div>
                    <div class="stat-meta">rooms in use</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Available</div>
                    <div class="stat-value green">${d.available}</div>
                    <div class="stat-meta">ready to book</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Check-ins Today</div>
                    <div class="stat-value blue">${d.todayCheckins}</div>
                    <div class="stat-meta">arrivals</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Check-outs Today</div>
                    <div class="stat-value gold">${d.todayCheckouts}</div>
                    <div class="stat-meta">departures</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Month Revenue</div>
                    <div class="stat-value gold" style="font-size:22px">${fmtMoney(d.monthRevenue)}</div>
                    <div class="stat-meta">${new Date().toLocaleString('en-IN', { month: 'long' })}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Pending Services</div>
                    <div class="stat-value amber" style="color:var(--amber)">${d.pendingServices}</div>
                    <div class="stat-meta">awaiting delivery</div>
                </div>
            </div>

            <div class="two-col">
                <div class="card">
                    <div class="card-title">Recent Bookings</div>
                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Guest</th>
                                    <th>Room</th>
                                    <th>Check-in</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${d.recentBookings.map(b => `
                                    <tr>
                                        <td style="color:var(--text-muted)">${b.booking_id}</td>
                                        <td>${b.guest_name}</td>
                                        <td>${b.room_number} <span style="color:var(--text-muted);font-size:11px">${b.room_type}</span></td>
                                        <td>${fmtDate(b.check_in)}</td>
                                        <td>${statusBadge(b.status)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="card">
                    <div class="card-title">Room Type Summary</div>
                    ${d.roomTypeStats.map(r => `
                        <div style="margin-bottom:14px">
                            <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                                <span style="text-transform:capitalize;font-size:13px">${r.room_type}</span>
                                <span style="font-size:12px;color:var(--text-muted)">${r.occupied}/${r.total} occupied</span>
                            </div>
                            <div style="height:6px;background:var(--surface2);border-radius:3px;overflow:hidden">
                                <div style="height:100%;width:${r.total > 0 ? (r.occupied/r.total*100) : 0}%;background:var(--gold);border-radius:3px;transition:width 0.6s"></div>
                            </div>
                            <div style="display:flex;justify-content:space-between;margin-top:4px;font-size:11px;color:var(--text-muted)">
                                <span>${r.available} available</span>
                                <span>${r.total > 0 ? Math.round(r.occupied/r.total*100) : 0}%</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    } catch (err) {
        container.innerHTML = `<div class="card"><p style="color:var(--red)">Failed to load dashboard: ${err.message}</p></div>`;
    }
}
