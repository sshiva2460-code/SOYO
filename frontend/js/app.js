const pages = {
    dashboard: renderDashboard,
    rooms: renderRooms,
    bookings: renderBookings,
    guests: renderGuests,
    services: renderServices,
    housekeeping: renderHousekeeping,
    payments: renderPayments,
    staff: renderStaff,
    reports: renderReports
};

window.currentPage = 'dashboard';

function navigate(page) {
    window.currentPage = page;
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.toggle('active', el.dataset.page === page);
    });
    if (pages[page]) pages[page]();
}

document.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', e => {
        e.preventDefault();
        navigate(el.dataset.page);
    });
});

navigate('dashboard');
