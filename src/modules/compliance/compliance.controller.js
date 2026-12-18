import * as complianceService from './compliance.service.js';

export const listCompliance = async (req, res, next) => {
    try {
        const result = await complianceService.listComplianceRecords(req.query);
        res.json({ success: true, data: result });
    } catch (e) { next(e); }
};

export const exportData = async (req, res, next) => {
    try {
        if (req.user?.role === 'CLIENT' && String(req.params.id) !== String(req.user.id)) {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }
        const result = await complianceService.exportUserData(req.params.id);
        res.json({ success: true, data: result });
    } catch (e) { next(e); }
};

export const anonymize = async (req, res, next) => {
    try {
        const result = await complianceService.anonymizeUser(req.params.id);
        res.json({ success: true, data: result });
    } catch (e) { next(e); }
};
