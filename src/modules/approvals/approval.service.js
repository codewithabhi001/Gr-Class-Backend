import db from '../../models/index.js';
const Approval = db.Approval;

export const getApprovals = async (query = {}) => {
    const { page = 1, limit = 20, status, entity_type } = query;
    const where = {};
    if (status) where.status = status;
    if (entity_type) where.entity_type = entity_type;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const { count, rows } = await Approval.findAndCountAll({
        where,
        order: [['createdAt', 'DESC']],
        limit: pageLimit,
        offset: (pageNum - 1) * pageLimit,
        useReplica: true,
    });

    return {
        total: count,
        page: pageNum,
        limit: pageLimit,
        totalPages: Math.ceil(count / pageLimit),
        rows,
    };
};

export const createApproval = async (data) => {
    return await Approval.create({ ...data, status: 'PENDING' });
};

export const updateStep = async (id, status, user) => {
    const approval = await Approval.findByPk(id, { useMaster: true });
    if (!approval) throw { statusCode: 404, message: 'Approval not found' };

    await approval.update({ status, approved_by: user.id, approved_at: new Date() });
    return approval;
};
