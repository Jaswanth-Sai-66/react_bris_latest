/**
 * SrcDesViaType utility
 *
 * Handles how Source / Destination / Via names are combined based on the
 * selected display mode.  The value is stored in the route's `Extra` field
 * (JSON string) and controls packet generation in exportService.js,
 * routePacketBuilder.js, and simulationService.js.
 *
 * Modes (matches .NET cmbSrcDesVia.SelectedIndex):
 *   0 / "src"          – Source, Destination, Via shown separately
 *   1 / "src-dest"     – Source+Destination combined, Via separate
 *   2 / "src-dest-via" – Everything combined into a single via-style field
 */

const DEFAULT_TYPE = 'src';

/**
 * Parse SrcDesViaType from a route's Extra field.
 * @param {object} route
 * @returns {string} "src" | "src-dest" | "src-dest-via"
 */
export function getSrcDesViaType(route) {
  if (!route || !route.Extra) return DEFAULT_TYPE;
  try {
    const extra = typeof route.Extra === 'string'
      ? JSON.parse(route.Extra)
      : route.Extra;
    return extra.srcDesViaType || DEFAULT_TYPE;
  } catch {
    return DEFAULT_TYPE;
  }
}

/**
 * Merge SrcDesViaType into the Extra field.
 * @param {object} route
 * @param {string} type
 * @returns {string} Updated Extra JSON string
 */
export function setSrcDesViaType(route, type) {
  let extra = {};
  if (route?.Extra) {
    try { extra = JSON.parse(route.Extra); } catch {}
  }
  extra.srcDesViaType = type;
  return JSON.stringify(extra);
}

/**
 * Apply the SrcDesViaType and return the resolved { sourceStn, destStn, viaStn }.
 * @param {string} src   – Source name
 * @param {string} des   – Destination name
 * @param {string} via   – Via name
 * @param {string} type  – "src" | "src-dest" | "src-dest-via"
 * @returns {{ sourceStn: string, destStn: string, viaStn: string }}
 */
export function applySrcDesViaType(src, des, via, type) {
  src = src || '';
  des = des || '';
  via = via || '';

  switch (type) {
    case 'src-dest':
      return {
        sourceStn: src.trim() && des.trim() ? `${src}, ${des}` : (src.trim() || des.trim()),
        destStn: '',
        viaStn: via,
      };
    case 'src-dest-via': {
      const parts = [src, des, via].filter(Boolean).map(s => s.trim());
      return {
        sourceStn: '',
        destStn: '',
        viaStn: parts.join(', '),
      };
    }
    case 'src':
    default:
      return { sourceStn: src, destStn: des, viaStn: via };
  }
}