(function () {
    const DEFAULT_SETTINGS = {
        shiftHours: 9,
        maxFactor: 89,
        baseAllowance: 0,
        rampCurve: 1,
        batchSensitivity: 100,
        profileLevel: 50
    };

    function calculateProductionEstimate(input, settings = DEFAULT_SETTINGS) {
        const activeSettings = getProfileSettings(settings);
        const testQty = Number.parseFloat(input.testQty) || 1;
        const totalQty = Number.parseFloat(input.totalQty) || 0;
        const seconds = Number(input.elapsedMs || 0) / 1000;

        if (seconds <= 0) {
            return null;
        }

        const idealMP = (seconds / testQty) / 60;
        const idealTotalHours = (idealMP * totalQty) / 60;
        const idealUnitSeconds = seconds / testQty;

        const shiftHours = activeSettings.shiftHours;
        const maxFactor = activeSettings.maxFactor;
        const baseAllowance = activeSettings.baseAllowance;
        const rampCurve = activeSettings.rampCurve;
        const batchSensitivity = activeSettings.batchSensitivity;
        let dynamicFactorPercent = 0;
        let shiftProgress = 0;
        let batchMultiplier = 0;

        if (totalQty > testQty) {
            let hoursInsideCurrentShift = idealTotalHours % shiftHours;

            if (hoursInsideCurrentShift === 0 && idealTotalHours > 0) {
                hoursInsideCurrentShift = shiftHours;
            }

            shiftProgress = hoursInsideCurrentShift / shiftHours;
            batchMultiplier = 1 - (batchSensitivity / 100) * (testQty / totalQty);
            batchMultiplier = clamp(batchMultiplier, 0, 1);
            dynamicFactorPercent = Math.pow(shiftProgress, rampCurve) * maxFactor;
            dynamicFactorPercent *= batchMultiplier;
            dynamicFactorPercent = Math.min(dynamicFactorPercent, maxFactor);
        }

        const totalFactorPercent = baseAllowance + dynamicFactorPercent;
        const realTotalHours = idealTotalHours * (1 + totalFactorPercent / 100);
        const realMP = (realTotalHours * 60) / totalQty;
        const realUnitSeconds = (realTotalHours * 3600) / totalQty;

        return {
            ideal: {
                mp: idealMP,
                unitSeconds: idealUnitSeconds,
                totalHours: idealTotalHours
            },
            factor: {
                percent: totalFactorPercent,
                basePercent: baseAllowance,
                dynamicPercent: dynamicFactorPercent,
                shiftProgress,
                batchMultiplier
            },
            real: {
                mp: realMP,
                unitSeconds: realUnitSeconds,
                totalHours: realTotalHours
            }
        };
    }

    function normalizeSettings(settings = {}) {
        return {
            shiftHours: numberOrDefault(settings.shiftHours, DEFAULT_SETTINGS.shiftHours),
            maxFactor: numberOrDefault(settings.maxFactor, DEFAULT_SETTINGS.maxFactor),
            baseAllowance: numberOrDefault(settings.baseAllowance, DEFAULT_SETTINGS.baseAllowance),
            rampCurve: numberOrDefault(settings.rampCurve, DEFAULT_SETTINGS.rampCurve),
            batchSensitivity: numberOrDefault(settings.batchSensitivity, DEFAULT_SETTINGS.batchSensitivity),
            profileLevel: clamp(Math.round(numberOrDefault(settings.profileLevel, DEFAULT_SETTINGS.profileLevel)), 0, 100)
        };
    }

    function getProfileSettings(settings) {
        const baseline = normalizeSettings(settings);
        const { baseAllowance, maxFactor, rampCurve, batchSensitivity, profileLevel } = baseline;
        const strength = (profileLevel - 50) / 50;
        const fraction = Math.abs(strength);
        const endpoint = strength < 0 ? {
            baseAllowance: baseAllowance * 0.5,
            maxFactor: maxFactor * 0.5,
            rampCurve: rampCurve + 0.5,
            batchSensitivity: 100
        } : {
            baseAllowance: baseAllowance + 40,
            maxFactor: maxFactor * 1.35,
            rampCurve: rampCurve * 0.7,
            batchSensitivity: batchSensitivity * 0.65
        };

        return {
            shiftHours: baseline.shiftHours,
            baseAllowance: interpolate(baseAllowance, endpoint.baseAllowance, fraction),
            maxFactor: interpolate(maxFactor, endpoint.maxFactor, fraction),
            rampCurve: interpolate(rampCurve, endpoint.rampCurve, fraction),
            batchSensitivity: interpolate(batchSensitivity, endpoint.batchSensitivity, fraction)
        };
    }

    function interpolate(from, to, fraction) {
        return from + (to - from) * fraction;
    }

    function numberOrDefault(value, fallback) {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    }

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    window.ProdTimerCalculator = {
        DEFAULT_SETTINGS,
        normalizeSettings,
        calculateProductionEstimate
    };
})();
