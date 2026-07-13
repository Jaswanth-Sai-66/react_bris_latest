/**
 * Export Controller
 * Handles route export and display board file generation requests
 */

import exportService from '../services/exportService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get list of groups available for export
 * @route   GET /api/v1/export/groups
 * @access  Private
 */
export const getExportableGroups = asyncHandler(async (req, res) => {
  logger.debug('Fetching exportable groups');

  const groups = await exportService.getExportableGroups();

  res.status(200).json({
    success: true,
    message: 'Exportable groups fetched successfully',
    data: groups,
  });
});

/**
 * @desc    Generate export ZIP for a group
 * @route   POST /api/v1/export/generate
 * @access  Private/Admin or Operator
 */
export const generateExport = asyncHandler(async (req, res) => {
  const { groupId, version } = req.body;

  if (!groupId) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Group ID is required',
      },
    });
  }

  logger.info('Generating export', { groupId, version });

  const { buffer, fileName, fileCount } = await exportService.generateGroupExport(groupId, {
    version,
  });

  logger.info('Export generated successfully', {
    groupId,
    fileName,
    fileCount,
    fileSize: buffer.length,
  });

  // Set headers for file download
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('Content-Length', buffer.length);

  res.status(200).send(buffer);
});

/**
 * @desc    Generate export files as JSON array (for folder browse export)
 * @route   POST /api/v1/export/files
 * @access  Private/Admin or Operator
 */
export const generateExportFiles = asyncHandler(async (req, res) => {
  const { groupId, version } = req.body;

  if (!groupId) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Group ID is required',
      },
    });
  }

  logger.info('Generating export files', { groupId, version });

  const { files, fileCount } = await exportService.generateGroupFiles(groupId, {
    version,
  });

  logger.info('Export files generated successfully', {
    groupId,
    fileCount,
  });

  res.status(200).json({
    success: true,
    message: `Export files generated successfully (${fileCount} files)`,
    data: { files, fileCount },
  });
});

/**
 * @desc    Get diagnostic data for comparing input data between .NET and React BRIS
 * @route   GET /api/v1/export/diagnostics/:groupId/:routeName
 * @access  Private
 */
export const getExportDataDiagnostics = asyncHandler(async (req, res) => {
  const { groupId, routeName } = req.params;

  const data = await exportService.getExportDataDiagnostics(groupId, routeName);

  res.status(200).json({
    success: true,
    message: 'Export data diagnostics fetched successfully',
    data,
  });
});

export default {
  getExportableGroups,
  generateExport,
  generateExportFiles,
  getExportDataDiagnostics,
};