import express from 'express';
import * as siteStaticController from './site_static.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate, schemas } from '../../middlewares/validate.middleware.js';

const router = express.Router();

// Dedicated Explicit Public Endpoints
router.get('/faq', siteStaticController.getFaq);
router.get('/news', siteStaticController.getNews);
router.get('/privacy', siteStaticController.getPrivacy);
router.get('/terms-compliance', siteStaticController.getTerms);
router.get('/terms-and-conditions', siteStaticController.getTerms); // Support alias
router.get('/about-us', siteStaticController.getAboutUs);

// Admin Read/Write Endpoints
router.get('/admin', authenticate, authorizeRoles('ADMIN'), siteStaticController.listAllContent);
router.put('/admin/:key', authenticate, authorizeRoles('ADMIN'), validate(schemas.updateSiteStaticContent), siteStaticController.updateContent);
router.post('/admin', authenticate, authorizeRoles('ADMIN'), validate(schemas.createSiteStaticContent), siteStaticController.createContent);
router.delete('/admin/:key', authenticate, authorizeRoles('ADMIN'), siteStaticController.deleteContent);

// Generic public lookup by key (e.g. /website/static-content/:key)
router.get('/:key', siteStaticController.getByKey);

export default router;

