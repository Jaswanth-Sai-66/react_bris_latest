/**
 * Display Controller
 * Handles display configuration requests
 */

import displayService from '../services/displayService.js';
import { logger } from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all display configurations for a route
 * @route   GET /api/v1/displays/:routeName
 * @access  Private
 */

export const getAllDisplays = asyncHandler(async (req, res) => {

  logger.debug('Fetching all display configs');

  // Temporary empty response
  // Replace later with actual DB/service call

  res.status(200).json({
    success: true,
    message: 'All display configurations fetched successfully',
    data: []
  });
});



export const getDisplays = asyncHandler(async (req, res) => {
  const { routeName } = req.params;

  logger.debug('Fetching all display configs for route', { routeName });

  const result = await displayService.getAllDisplayConfigs(routeName);

  res.status(200).json({
    success: true,
    message: 'Display configurations fetched successfully',
    data: result
  });
});

/**
 * @desc    Get display configuration by board type
 * @route   GET /api/v1/displays/:routeName/:boardType
 * @access  Private
 */
export const getDisplay = asyncHandler(async (req, res) => {
  const { routeName, boardType } = req.params;

  logger.debug('Fetching display config', { routeName, boardType });

  const config = await displayService.getDisplayConfig(routeName, boardType);

  res.status(200).json({
    success: true,
    message: 'Display configuration fetched successfully',
    data: config
  });
});

/**
 * @desc    Create display configuration
 * @route   POST /api/v1/displays
 * @access  Private/Admin or Operator
 */
/**
 * @desc    Save (upsert) display configuration by GroupId
 * @route   POST /api/v1/displays
 * @access  Private/Admin or Operator
 */
export const saveDisplay = asyncHandler(async (req, res) => {
  const { boardType, routeName, GroupId, BoardType, ...configData } = req.body;

  // Convert boardType string to lowercase for service layer
  const normalizedBoardType = typeof boardType === 'string'
    ? boardType.toLowerCase()
    : ['front', 'rear', 'side', 'internal'][BoardType] || 'front';

  // Use GroupId as the primary key (matches .NET behavior)
  const groupId = GroupId || routeName;

  if (!groupId) {
    return res.status(400).json({
      success: false,
      error: { message: 'GroupId or routeName is required' }
    });
  }

  logger.info('Saving display configuration', { groupId, boardType: normalizedBoardType });

  // Add BoardType number to config data for DB
  const boardTypeNumber = typeof boardType === 'number'
    ? boardType
    : { front: 0, rear: 1, side: 2, internal: 3 }[normalizedBoardType] ?? 0;

  const config = await displayService.saveDisplayConfig(
    normalizedBoardType,
    groupId,
    { ...configData, GroupId: groupId, BoardType: boardTypeNumber }
  );

  res.status(200).json({
    success: true,
    message: 'Display configuration saved successfully',
    data: config
  });
});

/**
 * @desc    Get all displays for a group
 * @route   GET /api/v1/displays/group/:groupId
 * @access  Private
 */
export const getDisplaysByGroup = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  logger.debug('Fetching display configs for group', { groupId });

  const result = await displayService.getAllDisplayConfigsByGroup(groupId);

  res.status(200).json({
    success: true,
    message: 'Display configurations fetched successfully',
    data: result
  });
});

/**
 * @desc    Update display configuration
 * @route   PUT /api/v1/displays/:routeName/:boardType
 * @access  Private/Admin or Operator
 */
export const updateDisplay = asyncHandler(async (req, res) => {
  const { routeName, boardType } = req.params;
  const configData = req.body;

  logger.info('Updating display configuration', { routeName, boardType });

  const result = await displayService.updateDisplayConfig(boardType, routeName, configData);

  res.status(200).json({
    success: true,
    message: result.message,
    count: result.count
  });
});

/**
 * @desc    Delete display configuration
 * @route   DELETE /api/v1/displays/:routeName/:boardType
 * @access  Private/Admin
 */
export const deleteDisplay = asyncHandler(async (req, res) => {
  const { routeName, boardType } = req.params;

  logger.info('Deleting display configuration', { routeName, boardType });

  await displayService.deleteDisplayConfig(boardType, routeName);

  res.status(200).json({
    success: true,
    message: 'Display configuration deleted successfully'
  });
});

/**
 * @desc    Preview display configuration on hardware
 * @route   POST /api/v1/displays/:type/preview
 * @access  Private/Admin or Operator
 */
export const previewDisplay = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const configData = req.body;

  logger.info('Previewing display configuration', { type });

  const result = await displayService.previewDisplay(type, configData);

  res.status(200).json({
    success: true,
    message: 'Display preview sent successfully',
    data: result
  });
});

/**
 * @desc    Sync display configurations to hardware
 * @route   POST /api/v1/displays/sync/:groupId
 * @access  Private/Admin or Operator
 */
export const syncDisplays = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  logger.info('Syncing displays to hardware', { groupId });

  const result = await displayService.syncDisplays(groupId);

  res.status(200).json({
    success: true,
    message: 'Displays synchronized successfully',
    data: result
  });
});

/**
 * @desc    Get board address configuration for a group
 * @route   GET /api/v1/displays/board-address/:groupId
 * @access  Private
 */
export const getBoardAddress = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  logger.debug('Fetching board address', { groupId });
  const config = await displayService.getBoardAddress(groupId);

  if (!config) {
    return res.status(200).json({
      success: true,
      message: 'No board address configuration found',
      data: null
    });
  }

  res.status(200).json({
    success: true,
    message: 'Board address fetched successfully',
    data: config
  });
});

/**
 * @desc    Save board address configuration (upsert)
 * @route   POST /api/v1/displays/board-address
 * @access  Private/Admin or Operator
 */
export const saveBoardAddress = asyncHandler(async (req, res) => {
  const { GroupId, groupId, ...addressData } = req.body;
  const id = GroupId || groupId;

  if (!id) {
    return res.status(400).json({
      success: false,
      error: { message: 'GroupId is required' }
    });
  }

  logger.info('Saving board address', { groupId: id });
  const config = await displayService.saveBoardAddress(id, addressData);

  res.status(200).json({
    success: true,
    message: 'Board address saved successfully',
    data: config
  });
});

/**
 * @desc    Get board address presets (Normal, Articulated)
 * @route   GET /api/v1/displays/board-address-presets
 * @access  Private
 */
export const getBoardAddressPresets = asyncHandler(async (req, res) => {
  const presets = await displayService.getBoardAddressPresets();

  res.status(200).json({
    success: true,
    message: 'Board address presets fetched successfully',
    data: presets
  });
});

/**
 * @desc    Get all board address configurations
 * @route   GET /api/v1/displays/board-addresses
 * @access  Private
 */
export const getAllBoardAddresses = asyncHandler(async (req, res) => {
  const addresses = await displayService.getAllBoardAddresses();

  res.status(200).json({
    success: true,
    message: 'All board addresses fetched successfully',
    data: addresses
  });
});

/**
 * @desc    Delete board address configuration for a group
 * @route   DELETE /api/v1/displays/board-address/:groupId
 * @access  Private/Admin
 */
export const deleteBoardAddress = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  logger.info('Deleting board address', { groupId });
  await displayService.deleteBoardAddress(groupId);

  res.status(200).json({
    success: true,
    message: 'Board address deleted successfully'
  });
});

export default {
  getAllDisplays,
  getDisplays,
  getDisplaysByGroup,
  getDisplay,
  saveDisplay,
  updateDisplay,
  deleteDisplay,
  previewDisplay,
  syncDisplays,
  getBoardAddress,
  saveBoardAddress,
  getBoardAddressPresets,
  getAllBoardAddresses,
  deleteBoardAddress
};