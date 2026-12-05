(function () {
    const calculator = window.ProdTimerCalculator;
    const storage = window.ProdTimerStorage;

    const elements = {};
    let presets = [];
    let selectedPresetId;
    let activePresetId;
    let baselineSettings;

    window.addEventListener('DOMContentLoaded', init);

    async function init() {
        cacheElements();
        const defaults = calculator.DEFAULT_SETTINGS;
        try {
            await storage.init(defaults);
            presets = await storage.loadCalibrationPresets(defaults);
            activePresetId = (await storage.loadActiveCalibrationPreset(defaults)).id;
        } catch (error) {
            console.warn('Could not load calibration presets.', error);
            activePresetId = storage.DEFAULT_PRESET_ID;
            presets = [{ id: activePresetId, name: 'Default', settings: defaults }];
            elements.storageStatus.innerText = 'Presets unavailable';
            elements.storageHint.innerText = 'You can still calculate a test estimate.';
            elements.loadPresetBtn.disabled = true;
            elements.saveAsPresetBtn.disabled = true;
        }
        selectedPresetId = activePresetId;
        bindEvents();
        renderPresetOptions();
        loadPreset(selectedPresetId);
    }

    function cacheElements() {
        [
            'profileLevel',
            'profileLevelValue',
            'shiftHoursValue',
            'sampleQty',
            'totalQty',
            'sampleMinutes',
            'actualHours',
            'previewIdeal',
            'previewReal',
            'previewFactor',
            'previewError',
            'presetSelect',
            'presetName',
            'activePresetName',
            'loadPresetBtn',
            'saveAsPresetBtn',
            'updatePresetBtn',
            'deletePresetBtn',
            'loadDefaultsBtn',
            'autoFitBtn',
            'storageStatus',
            'storageHint'
        ].forEach((id) => {
            elements[id] = document.getElementById(id);
        });
    }

    function bindEvents() {
        [elements.profileLevel, elements.sampleQty, elements.totalQty, elements.sampleMinutes, elements.actualHours].forEach((input) => {
            input.addEventListener('input', updatePreview);
        });

        elements.presetSelect.addEventListener('change', () => {
            selectedPresetId = elements.presetSelect.value;
            loadPreset(selectedPresetId);
        });

        elements.loadPresetBtn.addEventListener('click', async () => {
            loadPreset(elements.presetSelect.value);
            await setActivePreset(elements.presetSelect.value);
        });

        elements.saveAsPresetBtn.addEventListener('click', saveAsNewPreset);
        elements.updatePresetBtn.addEventListener('click', updateSelectedPreset);
        elements.deletePresetBtn.addEventListener('click', deleteSelectedPreset);

        elements.loadDefaultsBtn.addEventListener('click', () => {
            setSettings(calculator.DEFAULT_SETTINGS);
            elements.presetName.value = 'Default';
            updatePreview();
        });

        elements.autoFitBtn.addEventListener('click', autoFitProfile);
    }

    function renderPresetOptions() {
        elements.presetSelect.innerHTML = '';

        presets.forEach((preset) => {
            const option = document.createElement('option');
            option.value = preset.id;
            option.innerText = preset.name;
            elements.presetSelect.appendChild(option);
        });

        elements.presetSelect.value = selectedPresetId;
        renderPresetActions();
    }

    function renderPresetActions() {
        const selectedPreset = findPreset(selectedPresetId);
        const isDefault = selectedPresetId === storage.DEFAULT_PRESET_ID;
        const activePreset = findPreset(activePresetId);

        elements.presetName.value = selectedPreset ? selectedPreset.name : '';
        elements.activePresetName.innerText = activePreset ? activePreset.name : 'Default';
        elements.updatePresetBtn.disabled = isDefault;
        elements.deletePresetBtn.disabled = isDefault;
    }

    function loadPreset(id) {
        const preset = findPreset(id) || presets[0];

        selectedPresetId = preset.id;
        elements.presetSelect.value = selectedPresetId;
        setSettings(preset.settings);
        renderPresetActions();
        updatePreview();
    }

    async function saveAsNewPreset() {
        const preset = storage.createCalibrationPreset(readPresetName(), readSettings());

        presets.push(preset);
        selectedPresetId = preset.id;
        try {
            await savePresetList();
            await setActivePreset(preset.id);
            renderPresetOptions();
            alert('Calibration preset saved.');
        } catch (error) {
            presets = presets.filter((item) => item.id !== preset.id);
            selectedPresetId = activePresetId;
            renderPresetOptions();
            alert(error.message || 'The preset could not be saved in browser storage.');
        }
    }

    async function updateSelectedPreset() {
        if (selectedPresetId === storage.DEFAULT_PRESET_ID) {
            return;
        }

        const preset = findPreset(selectedPresetId);

        if (!preset) {
            return;
        }

        preset.name = readPresetName();
        preset.settings = readSettings();
        preset.updatedAt = new Date().toISOString();
        try {
            await savePresetList();
            await setActivePreset(preset.id);
            renderPresetOptions();
            alert('Calibration preset updated.');
        } catch (error) {
            alert(error.message || 'The preset could not be saved in browser storage.');
        }
    }

    async function deleteSelectedPreset() {
        if (selectedPresetId === storage.DEFAULT_PRESET_ID) {
            return;
        }

        const preset = findPreset(selectedPresetId);

        if (!preset || !confirm('Delete calibration preset "' + preset.name + '"?')) {
            return;
        }

        presets = presets.filter((item) => item.id !== selectedPresetId);

        if (activePresetId === selectedPresetId) {
            await setActivePreset(storage.DEFAULT_PRESET_ID);
        }

        selectedPresetId = activePresetId;
        try {
            await savePresetList();
            renderPresetOptions();
            loadPreset(selectedPresetId);
        } catch (error) {
            alert(error.message || 'The preset could not be deleted from browser storage.');
        }
    }

    async function setActivePreset(id) {
        activePresetId = id;
        await storage.saveActiveCalibrationPresetId(id);

        const activePreset = findPreset(activePresetId);
        if (activePreset) {
            await storage.saveCalibrationSettings(activePreset.settings);
        }

        renderPresetActions();
    }

    function updatePreview() {
        const settings = readSettings();
        elements.profileLevelValue.value = settings.profileLevel;
        elements.shiftHoursValue.innerText = settings.shiftHours;

        const input = readSample();
        const actualHours = Number.parseFloat(elements.actualHours.value);
        const result = input ? calculator.calculateProductionEstimate(input, settings) : null;
        const hasActual = Number.isFinite(actualHours) && actualHours > 0;
        const errorPercent = result && hasActual
            ? ((result.real.totalHours / actualHours) - 1) * 100
            : null;

        elements.autoFitBtn.disabled = !result || !hasActual;
        elements.previewIdeal.innerText = result ? result.ideal.totalHours.toFixed(2) + ' h' : '—';
        elements.previewReal.innerText = result ? result.real.totalHours.toFixed(2) + ' h' : '—';
        elements.previewFactor.innerText = result ? formatSignedPercent(result.factor.percent) : '—';
        elements.previewError.innerText = errorPercent === null ? '—' : formatSignedPercent(errorPercent);
    }

    function autoFitProfile() {
        const input = readSample();
        const actualHours = Number.parseFloat(elements.actualHours.value);

        if (!input || !Number.isFinite(actualHours) || actualHours <= 0) {
            return;
        }

        const settings = readSettings();
        const currentLevel = settings.profileLevel;
        let bestLevel = currentLevel;
        let bestError = Math.abs(calculator.calculateProductionEstimate(input, settings).real.totalHours - actualHours);

        for (let level = 0; level <= 100; level += 1) {
            const result = calculator.calculateProductionEstimate(input, { ...settings, profileLevel: level });
            const error = Math.abs(result.real.totalHours - actualHours);
            if (error < bestError || (error === bestError && Math.abs(level - currentLevel) < Math.abs(bestLevel - currentLevel))) {
                bestError = error;
                bestLevel = level;
            }
        }

        elements.profileLevel.value = bestLevel;
        updatePreview();
    }

    function readSettings() {
        return { ...baselineSettings, profileLevel: Number(elements.profileLevel.value) };
    }

    function setSettings(settings) {
        baselineSettings = calculator.normalizeSettings(settings);
        elements.profileLevel.value = baselineSettings.profileLevel;
    }

    function readSample() {
        const testQty = Number.parseFloat(elements.sampleQty.value);
        const totalQty = Number.parseFloat(elements.totalQty.value);
        const sampleMinutes = Number.parseFloat(elements.sampleMinutes.value);

        if (testQty >= 1 && totalQty >= 1 && sampleMinutes > 0) {
            return { testQty, totalQty, elapsedMs: sampleMinutes * 60 * 1000 };
        }

        return null;
    }

    function readPresetName() {
        const name = elements.presetName.value.trim();
        return name || 'New Calibration';
    }

    function findPreset(id) {
        return presets.find((preset) => preset.id === id);
    }

    async function savePresetList() {
        await storage.saveCalibrationPresets(presets);
    }

    function formatSignedPercent(value) {
        const prefix = value > 0 ? '+' : '';
        return prefix + value.toFixed(1) + '%';
    }

})();
