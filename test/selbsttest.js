// Nur für den Testbau: legt nach dem Start eine Notiz an, als hätte jemand sie getippt
setTimeout(() => AppBruecke.setNote('1-1-1', { color: 'y', note: 'Selbsttest' }), 12000);
