function fmtDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function fmtMoney(n) {
    if (n === null || n === undefined) return '—';
    return '₹' + parseFloat(n).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}

function statusBadge(s) {
    const map = {
        available: 'badge-green', occupied: 'badge-red', reserved: 'badge-amber',
        maintenance: 'badge-dim', confirmed: 'badge-blue', checked_in: 'badge-green',
        checked_out: 'badge-dim', cancelled: 'badge-red', pending: 'badge-amber',
        delivered: 'badge-green', in_progress: 'badge-blue', done: 'badge-green'
    };
    return `<span class="badge ${map[s] || 'badge-dim'}">${s.replace('_', ' ')}</span>`;
}

function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `toast ${type}`;
    setTimeout(() => t.classList.add('hidden'), 3000);
}

function openModal(html) {
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-content').innerHTML = '';
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
});
