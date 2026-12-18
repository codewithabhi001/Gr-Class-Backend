import * as approvalService from './approval.service.js';

export const getApprovals = async (req, res, next) => {
    try {
        const result = await approvalService.getApprovals(req.query);
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const createApproval = async (req, res, next) => {
    try {
        const result = await approvalService.createApproval(req.body);
        res.status(201).json(result);
    } catch (error) {
        next(error);
    }
};

export const updateStep = async (req, res, next) => {
    try {
        const result = await approvalService.updateStep(req.params.id, req.body.status, req.user);
        res.json(result);
    } catch (error) {
        next(error);
    }
};
