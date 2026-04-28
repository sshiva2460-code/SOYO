const API_BASE = 'http://localhost:3000/api';

const api = {
    async get(path) {
        const res = await fetch(API_BASE + path);
        if (!res.ok) throw new Error(await res.text());
        return res.json();
    },
    async post(path, data) {
        const res = await fetch(API_BASE + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error(await res.text());
        return res.json();
    },
    async put(path, data) {
        const res = await fetch(API_BASE + path, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error(await res.text());
        return res.json();
    }
};
