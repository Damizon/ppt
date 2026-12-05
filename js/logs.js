(function () {
    const calculator = window.ProdTimerCalculator;
    const storage = window.ProdTimerStorage;

    const elements = {};

    window.addEventListener('DOMContentLoaded', init);

    async function init() {
        cacheElements();
        await storage.init(calculator.DEFAULT_SETTINGS);
        renderStorageStatus();
        await renderLogs();
    }

    function cacheElements() {
        elements.storageStatus = document.getElementById('storageStatus');
        elements.logCount = document.getElementById('logCount');
        elements.latestLogTime = document.getElementById('latestLogTime');
        elements.allLogRows = document.getElementById('allLogRows');
    }

    function renderStorageStatus() {
        elements.storageStatus.innerText = 'Browser storage';
    }

    async function renderLogs() {
        const logs = await storage.loadAllHistory();
        elements.logCount.innerText = logs.length.toString();
        elements.latestLogTime.innerText = logs.length ? formatCreatedAt(logs[0]) : '-';
        elements.allLogRows.innerHTML = '';

        logs.forEach((entry, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `<td>${escapeHtml(formatCreatedAt(entry))}</td>
                             <td>${escapeHtml(entry.id || '-')}</td>
                             <td>${escapeHtml(formatMeasured(entry))}</td>
                             <td>${escapeHtml(entry.totalQty || '-')}</td>
                             <td>${escapeHtml(entry.idealMP || '-')}</td>
                             <td>${escapeHtml(formatIdealEstimate(entry))}</td>
                             <td>${escapeHtml(entry.factor || '-')}</td>
                             <td>${escapeHtml(entry.mp || '-')}</td>
                             <td>${escapeHtml(formatRealEstimate(entry))}</td>
                             <td>
                                 <button type="button" class="log-delete-btn" title="Delete log">
                                     <svg viewBox="0 0 24 24" aria-hidden="true" fill="none"
                                          stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                         <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/>
                                     </svg>
                                 </button>
                             </td>`;
            const deleteButton = row.querySelector('.log-delete-btn');
            deleteButton.setAttribute('aria-label', entry.id ? 'Delete log for ' + entry.id : 'Delete log');
            deleteButton.addEventListener('click', async () => {
                if (!confirm('Delete this log entry?')) {
                    return;
                }

                try {
                    if (!storage.deleteHistoryEntry(index, logs)) {
                        alert('The log list changed. Select the entry again.');
                    }
                    await renderLogs();
                } catch (error) {
                    alert('The log could not be updated.');
                }
            });
            elements.allLogRows.appendChild(row);
        });
    }

    function formatCreatedAt(entry) {
        if (entry.createdAt) {
            return new Date(entry.createdAt).toLocaleString('en-GB');
        }

        return entry.time || '-';
    }

    function formatMeasured(entry) {
        const qty = entry.testQty || '-';
        const duration = entry.duration || '-';
        return `${qty} pcs / ${duration}`;
    }

    function formatIdealEstimate(entry) {
        if (entry.idealEst && entry.idealEstClock) {
            return `${entry.idealEst} / ${entry.idealEstClock}`;
        }

        return entry.idealEst || entry.idealEstClock || '-';
    }

    function formatRealEstimate(entry) {
        if (entry.est && entry.realEstClock) {
            return `${entry.est} / ${entry.realEstClock}`;
        }

        return entry.est || entry.realEstClock || '-';
    }

    function escapeHtml(value) {
        return String(value)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }
})();
