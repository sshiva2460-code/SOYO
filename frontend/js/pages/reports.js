async function renderReports() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="loading">Loading reports</div>';

    const [occupancy, topGuests] = await Promise.all([
        api.get('/reports/occupancy'),
        api.get('/reports/top-guests')
    ]);

    const totalRooms = occupancy.reduce((a, b) => a + b.total_rooms, 0);
    const totalOccupied = occupancy.reduce((a, b) => a + b.occupied, 0);

    container.innerHTML = `
        <div class="page-header">
            <div>
                <div class="page-title">Analytics & <span>Reports</span></div>
                <div class="page-sub">Hotel performance overview</div>
            </div>
        </div>

        <div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">
            <div class="stat-card">
                <div class="stat-label">Overall Occupancy</div>
                <div class="stat-value gold">${totalRooms > 0 ? Math.round(totalOccupied/totalRooms*100) : 0}%</div>
                <div class="stat-meta">${totalOccupied} of ${totalRooms} rooms</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Total Rooms</div>
                <div class="stat-value">${totalRooms}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Occupied</div>
                <div class="stat-value red">${totalOccupied}</div>
            </div>
        </div>

        <div class="two-col">
            <div class="card">
                <div class="card-title">Occupancy by Room Type</div>
                ${occupancy.map(r => `
                    <div style="margin-bottom:18px">
                        <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px">
                            <span style="text-transform:capitalize;font-weight:500">${r.room_type}</span>
                            <span style="color:var(--text-muted)">${r.occupied}/${r.total_rooms} — ${r.occupancy_rate}%</span>
                        </div>
                        <div style="height:8px;background:var(--surface2);border-radius:4px;overflow:hidden">
                            <div style="height:100%;width:${r.occupancy_rate}%;background:linear-gradient(90deg, var(--gold), var(--gold-light));border-radius:4px;transition:width 0.8s"></div>
                        </div>
                    </div>
                `).join('')}
            </div>

            <div class="card">
                <div class="card-title">Top Guests by Spend</div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Guest</th><th>Bookings</th><th>Total Spent</th></tr></thead>
                        <tbody>
                            ${topGuests.map((g, i) => `
                                <tr>
                                    <td>
                                        <div style="display:flex;align-items:center;gap:8px">
                                            <span style="width:20px;height:20px;border-radius:50%;background:var(--gold-dim);color:var(--gold);display:flex;align-items:center;justify-content:center;font-size:10px">${i+1}</span>
                                            <div>
                                                <div>${g.full_name}</div>
                                                <div style="font-size:11px;color:var(--text-muted)">${g.phone}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style="text-align:center">${g.total_bookings}</td>
                                    <td class="amount-sm" style="color:var(--gold)">${fmtMoney(g.total_spent)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <div class="card">
            <div class="card-title">Room Type Detail</div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>Type</th><th>Total Rooms</th><th>Occupied</th><th>Available</th><th>Occupancy Rate</th></tr></thead>
                    <tbody>
                        ${occupancy.map(r => `
                            <tr>
                                <td style="text-transform:capitalize;font-weight:500">${r.room_type}</td>
                                <td style="text-align:center">${r.total_rooms}</td>
                                <td style="text-align:center;color:var(--red)">${r.occupied}</td>
                                <td style="text-align:center;color:var(--green)">${r.total_rooms - r.occupied}</td>
                                <td>
                                    <div style="display:flex;align-items:center;gap:10px">
                                        <div style="flex:1;height:6px;background:var(--surface2);border-radius:3px;overflow:hidden">
                                            <div style="height:100%;width:${r.occupancy_rate}%;background:var(--gold);border-radius:3px"></div>
                                        </div>
                                        <span style="min-width:36px;font-size:12px;color:var(--gold)">${r.occupancy_rate}%</span>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}
