/**
 * Calculates great-circle distance in meters between two GPS coordinates
 * using the Haversine formula.
 */
function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const EARTH_RADIUS_METERS = 6371000;
  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Verifies whether the employee's coordinates fall within the 50m office radius.
 */
function isWithinOfficeRadius(empLat, empLon, officeLat, officeLon, allowedRadius = 50) {
  const distance = calculateDistanceMeters(empLat, empLon, officeLat, officeLon);
  return {
    allowed: distance <= allowedRadius,
    distanceMeters: Math.round(distance * 100) / 100,
  };
}

module.exports = { calculateDistanceMeters, isWithinOfficeRadius };