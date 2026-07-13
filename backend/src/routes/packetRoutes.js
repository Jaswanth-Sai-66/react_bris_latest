import express from 'express';
import { generateRoutePacket, generateSloganPacket, generateCurPacket, validatePacket } from '../controllers/packetController.js';

const router = express.Router();

router.post('/route', generateRoutePacket);
router.post('/slogan', generateSloganPacket);
router.post('/current', generateCurPacket);
router.post('/validate', validatePacket);

export default router;
