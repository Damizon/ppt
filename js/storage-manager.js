(function () {
    const localStorageApi = window.ProdTimerLocalStorage;
    const activeStorage = localStorageApi;

    async function init(defaultSettings) {
        return defaultSettings;
    }

    async function connectSharedFolder(defaultSettings) {
        return Boolean(defaultSettings);
    }

    async function disconnectSharedFolder() {
        return false;
    }

    function getStorageStatus() {
        return {
            mode: 'browser',
            sharedSupported: false,
            sharedConnected: false,
            sharedRemembered: false,
            requiresConnection: false
        };
    }

    async function loadHistory() {
        return activeStorage.loadHistory();
    }

    async function loadAllHistory() {
        if (activeStorage.loadAllHistory) {
            return activeStorage.loadAllHistory();
        }

        return activeStorage.loadHistory();
    }

    async function saveHistory(history) {
        if (activeStorage.saveHistory) {
            return activeStorage.saveHistory(history);
        }

        return Promise.resolve();
    }

    async function addHistoryEntry(entry) {
        return activeStorage.addHistoryEntry(entry);
    }

    async function loadCalibrationSettings(defaultSettings) {
        return activeStorage.loadCalibrationSettings(defaultSettings);
    }

    async function saveCalibrationSettings(settings) {
        return activeStorage.saveCalibrationSettings(settings);
    }

    async function loadCalibrationPresets(defaultSettings) {
        return activeStorage.loadCalibrationPresets(defaultSettings);
    }

    async function saveCalibrationPresets(presets) {
        return activeStorage.saveCalibrationPresets(presets);
    }

    async function loadActiveCalibrationPreset(defaultSettings) {
        return activeStorage.loadActiveCalibrationPreset(defaultSettings);
    }

    async function saveActiveCalibrationPresetId(id) {
        return activeStorage.saveActiveCalibrationPresetId(id);
    }

    function createDefaultPreset(defaultSettings) {
        return {
            id: localStorageApi.DEFAULT_PRESET_ID,
            name: 'Default',
            settings: defaultSettings,
            createdAt: null,
            updatedAt: null
        };
    }

    window.ProdTimerStorage = {
        init,
        connectSharedFolder,
        disconnectSharedFolder,
        getStorageStatus,
        loadHistory,
        loadAllHistory,
        saveHistory,
        addHistoryEntry,
        deleteHistoryEntry: localStorageApi.deleteHistoryEntry,
        loadCalibrationSettings,
        saveCalibrationSettings,
        loadCalibrationPresets,
        saveCalibrationPresets,
        loadActiveCalibrationPreset,
        saveActiveCalibrationPresetId,
        createCalibrationPreset: localStorageApi.createCalibrationPreset,
        DEFAULT_PRESET_ID: localStorageApi.DEFAULT_PRESET_ID
    };
})();
