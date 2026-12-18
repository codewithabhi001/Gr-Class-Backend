import db from '../../models/index.js';
import { Op } from 'sequelize';

export const listComplianceRecords = async (query = {}) => {
    const { page = 1, limit = 10, q, search } = query;
    const where = {};
    const searchTerm = (q || search || '').trim();
    if (searchTerm) {
        where[Op.or] = [
            { name: { [Op.like]: `%${searchTerm}%` } },
            { email: { [Op.like]: `%${searchTerm}%` } },
        ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const { count, rows } = await db.User.findAndCountAll({
        where,
        attributes: { exclude: ['password_hash', 'reset_password_token', 'reset_password_expires'] },
        order: [['createdAt', 'DESC']],
        limit: pageLimit,
        offset: (pageNum - 1) * pageLimit,
        useReplica: true,
    });

    const activeCount = await db.User.count({ where: { status: 'ACTIVE' }, useReplica: true });
    return {
        total: count,
        count,
        page: pageNum,
        limit: pageLimit,
        totalPages: Math.ceil(count / pageLimit),
        stats: { total_users: count, active_users: activeCount },
        rows,
    };
};

export const exportUserData = async (userId) => {
    const user = await db.User.findByPk(userId, {
        attributes: { exclude: ['password_hash', 'reset_password_token', 'reset_password_expires'] },
        include: [
            { model: db.JobRequest, as: 'ClientJobs' },
            { model: db.SupportTicket, as: 'Tickets' }
        ]
    });
    if (!user) throw { statusCode: 404, message: 'User not found' };

    const plainUser = user.get({ plain: true });
    plainUser.RequestedJobs = plainUser.ClientJobs;
    delete plainUser.ClientJobs;

    return plainUser;
};

export const anonymizeUser = async (userId) => {
    const user = await db.User.findByPk(userId, { useMaster: true });
    if (!user) throw { statusCode: 404, message: 'User not found' };

    await user.update({
        name: 'ANONYMOUS',
        email: `anon-${userId}@gr-class.internal`,
        phone: '0000000000',
        status: 'INACTIVE'
    });

    return { success: true, message: 'User data anonymized' };
};
