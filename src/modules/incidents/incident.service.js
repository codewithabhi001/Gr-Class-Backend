import db from '../../models/index.js';
import { Op } from 'sequelize';
import { INCIDENT_STATUSES } from '../../constants/statuses.js';
import { buildFullStatusCounts } from '../../utils/statusCount.util.js';
import { flatIncidentListRow } from '../../utils/listRowFlatten.util.js';

const Incident = db.Incident;
const Vessel = db.Vessel;

export const reportIncident = async (data, userId, clientId) => {
    // If clientId is provided (from CLIENT role), ensure vessel belongs to them
    if (clientId) {
        if (!data.vessel_id) throw { statusCode: 400, message: 'Vessel ID is required for reporting an incident' };
        const vessel = await Vessel.findOne({ where: { id: data.vessel_id, client_id: clientId }, useMaster: true });
        if (!vessel) throw { statusCode: 403, message: 'Unauthorized vessel selection' };
    }

    return await Incident.create({
        ...data,
        reported_by: userId,
        status: 'OPEN'
    });
};

const buildScopedWhere = async (scopeFilters = {}) => {
    const where = {};
    const { _client_id, reported_by, ...restScope } = scopeFilters;
    Object.assign(where, restScope);

    if (_client_id && reported_by) {
        const clientVessels = await Vessel.findAll({
            where: { client_id: _client_id },
            attributes: ['id'],
            raw: true,
            useReplica: true
        });
        const vesselIds = clientVessels.map(v => v.id);
        where[Op.or] = vesselIds.length > 0
            ? [{ reported_by }, { vessel_id: { [Op.in]: vesselIds } }]
            : [{ reported_by }];
    } else if (reported_by) {
        where.reported_by = reported_by;
    }
    return where;
};

export const getIncidents = async (query, scopeFilters = {}) => {
    const { page = 1, limit = 10, status, vessel_id, search, q } = query;
    const where = await buildScopedWhere(scopeFilters);
    if (status) where.status = status;
    if (vessel_id) where.vessel_id = vessel_id;

    const searchTerm = (search || q || '').trim();
    if (searchTerm) {
        const searchCondition = [
            { title: { [Op.like]: `%${searchTerm}%` } },
            { description: { [Op.like]: `%${searchTerm}%` } },
            { remarks: { [Op.like]: `%${searchTerm}%` } }
        ];
        if (where[Op.or]) {
            where[Op.and] = [{ [Op.or]: where[Op.or] }, { [Op.or]: searchCondition }];
            delete where[Op.or];
        } else {
            where[Op.or] = searchCondition;
        }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, parseInt(limit, 10) || 10);

    const { count, rows } = await Incident.findAndCountAll({
        where,
        attributes: ['id', 'vessel_id', 'reported_by', 'title', 'description', 'remarks', 'status', 'created_at', 'updated_at'],
        include: [{ model: Vessel, attributes: ['id', 'vessel_name', 'imo_number'] }],
        order: [['createdAt', 'DESC']],
        limit: pageLimit,
        offset: (pageNum - 1) * pageLimit
    });

    // Calculate status counts
    const statusWhere = { ...where };
    delete statusWhere.status;
    const statusCounts = await Incident.findAll({
        where: statusWhere,
        attributes: [
            ['status', 'status'],
            [db.sequelize.fn('COUNT', db.sequelize.col('status')), 'count']
        ],
        group: ['status'],
        raw: true
    });

    return {
        total: count,
        page: pageNum,
        limit: pageLimit,
        totalPages: Math.ceil(count / pageLimit),
        status_counts: buildFullStatusCounts(statusCounts, INCIDENT_STATUSES),
        rows: rows.map(flatIncidentListRow),
    };
};


export const getIncidentById = async (id, scopeFilters = {}) => {
    const scopedWhere = await buildScopedWhere(scopeFilters);
    const incident = await Incident.findOne({
        where: { id, ...scopedWhere },
        include: [{ model: Vessel, attributes: ['id', 'vessel_name', 'imo_number'] }]
    });
    if (!incident) throw { statusCode: 404, message: 'Incident not found' };
    return incident;
};

export const updateIncidentStatus = async (id, status, remarks) => {
    const incident = await Incident.findByPk(id, { useMaster: true });
    if (!incident) throw { statusCode: 404, message: 'Incident not found' };
    return await incident.update({ status, remarks });
};
