import * as curNxtArrRepo from '../repositories/curNxtArrRepository.js';
import { logger } from '../utils/logger.js';

/**
 * Get current/next/arriving stop label data
 */
export const getCurNxtArrData = async () => {
  logger.debug('Fetching CurNxtArrStop data');
  return curNxtArrRepo.getCurNxtArrData();
};

/**
 * Save current/next/arriving stop label data
 */
export const saveCurNxtArrData = async (data) => {
  logger.info('Saving CurNxtArrStop data');
  return curNxtArrRepo.saveCurNxtArrData(data);
};

export default {
  getCurNxtArrData,
  saveCurNxtArrData,
};
