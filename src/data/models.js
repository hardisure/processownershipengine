/**
 * Models - Data shape definitions and validators
 */

export function createProcess(data = {}) {
    return {
        id: data.id || '',
        l1: data.l1 || '',
        l2: data.l2 || '',
        l3: data.l3 || '',
        category: data.category || 'Operating'
    };
}

export function createOrgUnit(data = {}) {
    return {
        direktorat: data.direktorat || '',
        subdit: data.subdit || '',
        jabatan: data.jabatan || ''
    };
}

export function createOwnership(data = {}) {
    return {
        l3Id: data.l3Id || '',
        subdit: data.subdit || '',
        accountable: data.accountable || false
    };
}

export function createScoring(data = {}) {
    return {
        l3Id: data.l3Id || '',
        strategicImpact: data.strategicImpact || 1,
        riskExposure: data.riskExposure || 1,
        financialSensitivity: data.financialSensitivity || 0.5,
        complexityScore: data.complexityScore || 1,
        interdependencyCount: data.interdependencyCount || 1,
        domainCount: data.domainCount || 1,
        regulatoryIntensity: data.regulatoryIntensity || 1,
        specializationLevel: data.specializationLevel || 1,
        // New: Agency Theory & Systemic Exposure Scale
        freedomToAct: data.freedomToAct || 3,            // 1-5: delegasi keagenan
        regulatoryExposure: data.regulatoryExposure || 1, // 1-5: paparan regulasi
        reputationalRisk: data.reputationalRisk || 1,     // 1-5: risiko reputasi/sistemik
        esgImpact: data.esgImpact || 1                    // 1-5: double materiality (ESG)
    };
}

export function createWorkload(data = {}) {
    return {
        l3Id: data.l3Id || '',
        structuralWeight: data.structuralWeight || 1,
        volumeCategory: data.volumeCategory || 1,
        standardTimeHours: data.standardTimeHours || 0,
        volumePerMonth: data.volumePerMonth || 0
    };
}

export const CATEGORIES = ['Strategic', 'Operating', 'Management & Support'];

export const SCALE_LABELS = {
    1: 'Very Low',
    2: 'Low',
    3: 'Medium',
    4: 'High',
    5: 'Very High'
};

export const VOLUME_LABELS = {
    1: 'Rare (1-2/mo)',
    2: 'Occasional (3-5/mo)',
    3: 'Regular (6-12/mo)',
    4: 'Frequent (13-25/mo)',
    5: 'Continuous (25+/mo)'
};
