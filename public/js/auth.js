document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');
    const loginForm = document.getElementById('loginForm');
    const messageDiv = document.getElementById('message');

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;

            try {
                const res = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password, confirmPassword })
                });
                const data = await res.json();
                if (res.ok) {
                    messageDiv.textContent = 'Inscription réussie ! Redirection...';
                    setTimeout(() => window.location.href = 'login.html', 1500);
                } else {
                    messageDiv.textContent = data.error;
                }
            } catch (err) {
                messageDiv.textContent = 'Erreur réseau';
            }
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (res.ok) {
                    window.location.href = 'dashboard.html';
                } else {
                    messageDiv.textContent = data.error;
                }
            } catch (err) {
                messageDiv.textContent = 'Erreur réseau';
            }
        });
    }
});
