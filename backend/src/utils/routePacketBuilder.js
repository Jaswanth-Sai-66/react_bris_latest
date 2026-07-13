import { getSrcDesViaType, applySrcDesViaType } from './srcDesVia.js';

/**
 * Build language array for route packets.
 * CRITICAL: .NET frmRouteConfig.cs uses the SAME route number variable (lRouteNo) across
 * all language blocks, but regional language route numbers are ALWAYS empty because
 * the original .NET only has ONE route number field in the UI, and the regional route
 * number arrays (obj_dis_brd[1].RouteNo, obj_dis_brd[2].RouteNo) are populated only if
 * the user explicitly enters regional route numbers (chkRouteLang1/chkRouteLang2).
 * By default, Reg1/Reg2 route numbers are empty. Only source/dest/via stations vary per language.
 * (matches frmRouteConfig.cs:568 - RouteNoLen > 0 condition, 617-621 - zero-length default)
 *
 * KEY: Regional station names are derived from the station lookup table, NOT from route-level
 * fields. The original .NET uses get_reg1_name() / get_reg2_name() which search
 * obj_stop_details_info for a matching English station name and return the regional name.
 * (matches frmRouteConfig.cs:1844-1874)
 *
 * @param {object} route - Route detail record (from RouteDetail model)
 * @param {Array} stationMapLookup - Array of {StationName, Reg1StationName, Reg2StationName}
 * @param {object|null} boardSettings - Display board settings (from Front/Side/RearDisplayBoard model)
 * @returns {Array} Array of language objects for packet generation
 */
export function buildRouteLanguageArray(route, stationMapLookup, boardSettings = null) {
  const languages = [];

  // Resolve SrcDesViaType
  const srcDesViaType = getSrcDesViaType(route);

  // Original station names
  let origSource = route.SrcName || '';
  let origDest = route.DesName || '';
  let origVia = route.ViaName || '';

  // Apply SrcDesViaType combination
  const combined = applySrcDesViaType(origSource, origDest, origVia, srcDesViaType);
  origSource = combined.sourceStn;
  origDest = combined.destStn;
  origVia = combined.viaStn;

  // Language enable flags from board settings (matches .NET chkEnglish/chkReg1/chkReg2)
  const chkEnglish = boardSettings?.chkEnglish !== false;
  const chkReg1 = boardSettings?.chkReg1 === true;
  const chkReg2 = boardSettings?.chkReg2 === true;

  // English (enabled by default)
  // Original .NET frmRouteConfig.cs writes English block FIRST with full source/dest/via,
  // then regional blocks follow independently. English is NEVER cleared when regional
  // data exists (see frmRouteConfig.cs:332-395 for English block, 568-714 for regional).
  if (chkEnglish) {
    languages.push({
      code: 'en',
      routeNo: route.RouteNo || route.RouteName,
      sourceStn: origSource,
      destStn: origDest,
      viaStn: origVia,
    });
  }

  // Helper: look up regional name by English station name
  // Matches .NET get_reg1_name() / get_reg2_name() (frmRouteConfig.cs:1844-1874)
  function getRegionalName(engName, langNo) {
    if (!engName || !stationMapLookup) return '';
    const key = langNo === 'reg1' ? 'Reg1StationName' : 'Reg2StationName';
    for (const station of stationMapLookup) {
      if (station.StationName && station.StationName.toUpperCase() === engName.toUpperCase()) {
        return station[key] || '';
      }
    }
    return '';
  }

  // Helper: resolve regional source/dest/via names
  // Tries route-level fields first, falls back to station map lookup (original .NET behavior)
  // Applies per-field checkbox filtering (matches original .NET: stop_names_details[].chkSource/chkDest/chkVia)
  function resolveRegionalNames(langNo) {
    // Route-level regional names (if explicitly set in RouteDetail)
    const routeSrc = (langNo === 'reg1' ? route.Reg1SrcName : route.Reg2SrcName) || '';
    const routeDes = (langNo === 'reg1' ? route.Reg1DesName : route.Reg2DesName) || '';
    const routeVia = (langNo === 'reg1' ? route.Reg1ViaName : route.Reg2ViaName) || '';

    // Apply SrcDesViaType to route-level regional names
    const routeCombined = applySrcDesViaType(routeSrc, routeDes, routeVia, srcDesViaType);

    let result;
    if (routeCombined.sourceStn || routeCombined.destStn || routeCombined.viaStn) {
      // Use route-level data if available
      result = { ...routeCombined };
    } else {
      // FALLBACK: Derive from station lookup (matches original .NET behavior)
      // Original .NET: reg1_src_stn_name = get_reg1_name(src_name) (frmRouteConfig.cs:4102-4103)
      const srcName = origSource;
      const desName = origDest;
      const viaName = origVia;

      const regSrc = getRegionalName(srcName, langNo);
      const regDes = getRegionalName(desName, langNo);

      // For via: split by delimiter (~) and look up each station individually
      // Matches .NET: iterates via stations and builds reg1_via_stns / reg2_via_stns
      // (frmRouteConfig.cs:5625-5645, 5652-5672)
      let regVia = '';
      if (viaName) {
        const delimiter = viaName.includes('~') ? '~' : (viaName.includes('-') ? ' - ' : '~');
        const viaStations = viaName.split(delimiter).map(s => s.trim()).filter(Boolean);
        const regViaParts = viaStations.map(s => getRegionalName(s, langNo)).filter(Boolean);
        regVia = regViaParts.join(delimiter === ' - ' ? ' - ' : delimiter);
      }

      result = { sourceStn: regSrc, destStn: regDes, viaStn: regVia };
    }

    // Apply per-field checkbox filtering
    // Matches original .NET: stop_names_details[lang].chkSource/chkDest/chkVia
    // Only include data for a field if its per-field checkbox is checked
    if (boardSettings) {
      const srcKey = langNo === 'reg1' ? 'ChkReg1Src' : 'ChkReg2Src';
      const desKey = langNo === 'reg1' ? 'ChkReg1Des' : 'ChkReg2Des';
      const viaKey = langNo === 'reg1' ? 'ChkReg1Via' : 'ChkReg2Via';

      if (!boardSettings[srcKey]) result.sourceStn = '';
      if (!boardSettings[desKey]) result.destStn = '';
      if (!boardSettings[viaKey]) result.viaStn = '';
    }

    return result;
  }

  // Reg1: Always include when checked, even with empty station data.
  // Matches original .NET: when chkReg1 is checked, a language block is written
  // with zero-length placeholders (0x00, 0x00) for each empty field.
  if (chkReg1) {
    const reg1Names = resolveRegionalNames('reg1');
    const reg1Source = (reg1Names.sourceStn || '').trim();
    const reg1Dest = (reg1Names.destStn || '').trim();
    const reg1Via = (reg1Names.viaStn || '').trim();

    languages.push({
      code: 'reg1',
      routeNo: route.RouteNo || route.RouteName || '',
      sourceStn: reg1Source,
      destStn: reg1Dest,
      viaStn: reg1Via,
    });
  }

  // Reg2: Always include when checked, even with empty station data.
  // Matches original .NET: when chkReg2 is checked, a language block is written
  // with zero-length placeholders (0x00, 0x00) for each empty field.
  if (chkReg2) {
    const reg2Names = resolveRegionalNames('reg2');
    const reg2Source = (reg2Names.sourceStn || '').trim();
    const reg2Dest = (reg2Names.destStn || '').trim();
    const reg2Via = (reg2Names.viaStn || '').trim();

    languages.push({
      code: 'reg2',
      routeNo: route.RouteNo || route.RouteName || '',
      sourceStn: reg2Source,
      destStn: reg2Dest,
      viaStn: reg2Via,
    });
  }

  return languages;
}

/**
 * Fetch station lookup data for regional language resolution.
 * @param {any} prisma - Prisma client instance
 * @returns {Promise<Array>} Array of {StationName, Reg1StationName, Reg2StationName}
 */
export async function fetchStationMap(prisma) {
  const allStops = await prisma.stopDetail.findMany({
    select: {
      StopName: true,
      Reg1StopName: true,
      Reg2StopName: true,
    },
  });
  return allStops.map(station => ({
    StationName: station.StopName,
    Reg1StationName: station.Reg1StopName || '',
    Reg2StationName: station.Reg2StopName || '',
  }));
}

/**
 * Fetch display board settings for a group and route.
 * @param {any} prisma - Prisma client instance
 * @param {string} groupId - Group ID
 * @param {string} routeName - Route name (for RouteNo matching)
 * @returns {Promise<{frontSettings, sideSettings, rearSettings}>}
 */
export async function fetchBoardSettings(prisma, groupId, routeName = null) {
  const [frontSettings, sideSettings, rearSettings] = await Promise.all([
    prisma.frontDisplayBoard.findFirst({ where: { GroupId: String(groupId) } }),
    prisma.sideDisplayBoard.findFirst({ where: { GroupId: String(groupId) } }),
    prisma.rearDisplayBoard.findFirst({ where: { GroupId: String(groupId) } }),
  ]);

  return { frontSettings, sideSettings, rearSettings };
}
