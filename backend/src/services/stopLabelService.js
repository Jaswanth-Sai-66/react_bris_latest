import prisma from '../config/database.js';
import { logger } from '../utils/logger.js';

/**
 * Get all stop labels
 */
export const getAllStopLabels = async () => {
  logger.debug('Fetching all stop labels');

  const labels = await prisma.defStopLabel.findMany();
  logger.info(`Fetched ${labels.length} stop labels`);

  // Return in frontend-friendly format: { languageCode, labelType, labelText, ...original }
  return labels.map(label => ({
    languageCode: label.LanguageCode,
    labelType: label.LabelType,
    labelText: label.EnglishLabel || label.Regional1Label || label.Regional2Label || '',
    englishLabel: label.EnglishLabel,
    regional1Label: label.Regional1Label,
    regional2Label: label.Regional2Label,
  }));
};

/**
 * Save (upsert) stop labels
 * Accepts frontend format: { languageCode, labelType, labelText }
 * The labelText is stored in the appropriate field based on language code
 */
export const saveStopLabels = async (labels) => {
  logger.info(`Saving ${labels.length} stop labels`);

  const results = [];
  for (const item of labels) {
    // Support both frontend format { languageCode, labelType, labelText }
    // and full format { languageCode, labelType, englishLabel, regional1Label, regional2Label }
    let englishLabel = item.englishLabel;
    let regional1Label = item.regional1Label;
    let regional2Label = item.regional2Label;

    // If only labelText is provided, store it in EnglishLabel field
    // (the frontend will map this to the appropriate Reg1/Reg2 fields based on current language settings)
    if (!englishLabel && !regional1Label && !regional2Label && item.labelText) {
      englishLabel = item.labelText;
    }

    const result = await prisma.defStopLabel.upsert({
      where: {
        LanguageCode_LabelType: {
          LanguageCode: item.languageCode,
          LabelType: item.labelType,
        },
      },
      update: {
        EnglishLabel: englishLabel || null,
        Regional1Label: regional1Label || null,
        Regional2Label: regional2Label || null,
      },
      create: {
        LanguageCode: item.languageCode,
        LabelType: item.labelType,
        EnglishLabel: englishLabel || null,
        Regional1Label: regional1Label || null,
        Regional2Label: regional2Label || null,
      },
    });
    results.push(result);
  }

  logger.info('Stop labels saved successfully');
  return results;
};

export default {
  getAllStopLabels,
  saveStopLabels,
};

