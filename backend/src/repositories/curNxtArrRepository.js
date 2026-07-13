import prisma from '../config/database.js';

/**
 * Get the single CurNxtArrStop record
 */
export const getCurNxtArrData = async () => {
  const records = await prisma.defCurNxtArrStop.findMany();
  return records[0] || null;
};

/**
 * Upsert CurNxtArrStop data (single record)
 */
export const saveCurNxtArrData = async (data) => {
  const existing = await getCurNxtArrData();

  if (existing) {
    return prisma.defCurNxtArrStop.update({
      where: { id: existing.id },
      data,
    });
  }

  return prisma.defCurNxtArrStop.create({ data });
};

export default {
  getCurNxtArrData,
  saveCurNxtArrData,
};
